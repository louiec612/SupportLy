from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from auth import get_current_user
from db import get_db
import os
import httpx


router = APIRouter()

class DraftCreate(BaseModel):
    instructions: str | None = None

class ReplyCreate(BaseModel):
    body: str


@router.get("/threads/{thread_id}/messages")
def get_thread_messages(thread_id: int, user: dict = Depends(get_current_user)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM messages WHERE thread_id = %s ORDER BY created_at",(thread_id,))
        rows = cursor.fetchall()

    messages = []
    for row in rows:
        messages.append({
            "id":row[0],
            "thread_id":row[1],
            "sender_email":row[2],
            "body":row[3],
            "gid": row[4],
            "created_at": row[5]
        })
    return messages


@router.post("/threads/{thread_id}/messages")
def create_reply(thread_id: int, reply: ReplyCreate, user: dict = Depends(get_current_user)):

    #get gmail information
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT thread_id, subject FROM threads WHERE id = %s", (thread_id,))
        row = cursor.fetchone()

    if not row:
        raise HTTPException(status_code=404,detail="Thread doesn't exist")

    #insert gmail information using inside a payload which would be used later for the webhook
    payload = {
        "thread_gmail_id": row[0],
        "subject" : f"Re: {row[1]}",
        "body": reply.body
    }

    #call the n8n's reply webhook
    try:
        resp = httpx.post(
            os.getenv("N8N_REPLY_WEBHOOK_URL"),
            json = payload,
            headers={"X-Webhook-Secret": os.getenv("N8N_WEBHOOK_SECRET")},
            timeout=15
        )
    except httpx.RequestError:
        raise HTTPException(status_code=502,detail="Could not reach n8n to send reply")

    if resp.status_code != 200:
        raise HTTPException(status_code=502,detail="n8n failed to send reply")

    sent = resp.json()

    if "gmail_message_id" not in sent:
        raise HTTPException(status_code=502,detail="n8n failed to return")

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("INSERT INTO messages (thread_id,sender_email, body, gmail_message_id) VALUES (%s,%s,%s,%s) RETURNING id, created_at",(thread_id,user["email"],reply.body,sent["gmail_message_id"]))
        new_row = cursor.fetchone()
        cursor.execute("UPDATE threads SET updated_at = NOW() WHERE id = %s",(thread_id,))
        conn.commit()

    return {
        "id": new_row[0],
        "thread_id": thread_id,
        "sender_email": user["email"],
        "body": reply.body,
        "gid": sent["gmail_message_id"],
        "created_at": new_row[1]
    }


@router.post("/threads/{thread_id}/draft")
def create_draft(thread_id: int, draft_request: DraftCreate, user: dict = Depends(get_current_user)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT sender_email, subject FROM threads WHERE id = %s",(thread_id,))
        thread = cursor.fetchone()

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT sender_email, body, name FROM messages WHERE thread_id = %s ORDER BY created_at",(thread_id,))
        rows = cursor.fetchall()

    if not rows:
        raise HTTPException(status_code=404,detail='Messages not found')

    transcript= ""
    for row in rows:
            name = row[2]
            speaker = name if thread[0] == row[0] else "Agent"
            transcript += f"{speaker}: {row[1]}\n\n"

    prompt_text = transcript + "\n Write the agent's next reply and only the reply."
    if draft_request.instructions:
        prompt_text +=  f"\n\nAdditional guidance from the agent: {draft_request.instructions}"

    payload = {
        "system_instruction": {
            "parts": [{"text": """You are a professional customer support agent. Based on the email thread provided, write a clear, concise, professional reply to the customer's most recent message.
Output your reply as clean HTML, using only these tags: <p>, <strong>, <em>, <ul>, <li>, <br>. Do not include <html>, <head>, or <body> tags — only the reply content itself, ready to be inserted directly into a rich text editor.
If the user is the last part of the message, do not add an additional continuation informative reply."""}]
        },
        "contents": [
            {"role":"user", "parts": [{"text":prompt_text}]}
        ]
    }

    try:
        resp = httpx.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key={os.getenv('GEMINI_API_KEY')}",
            json=payload,
            timeout=15
        )
    except httpx.RequestError:
        raise HTTPException(status_code=502,detail="Request Error")

    if resp.status_code != 200:
        raise HTTPException(status_code=502,detail="Gemini failed to respond")

    draft = resp.json()["candidates"][0]["content"]["parts"][0]["text"]

    return {"draft": draft}
