from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from auth import get_current_user
from db import get_db
from typing import Literal


router = APIRouter()

class UrgencyUpdate(BaseModel):
    urgency: str

class ReassignUpdate(BaseModel):
    assigned: int


@router.get("/threads")
def get_threads(
    user: dict = Depends(get_current_user),
    category: Literal["billing","technical","general","complaint","spam"] | None = None,
    urgency: Literal["low","medium","high"] | None = None,
    sentiment: Literal["positive","neutral","negative"] | None = None,
    status: Literal["open","resolved"] | None = None,
    search: str | None = None,
    mine: bool = False,
    unassigned: bool = False,
    sort: Literal["newest","oldest"] = "newest",
    limit: int = 10,
    offset: int = 0,
    ):

    #For Frontend Filters
    conditions = []
    values = []
    if mine:
        conditions.append("assigned = %s")
        values.append(user["id"])
    if unassigned:
        conditions.append("assigned IS NULL")
    if category:
        conditions.append("category = %s")
        values.append(category)
    if urgency:
        conditions.append("urgency = %s")
        values.append(urgency)
    if sentiment:
        conditions.append("sentiment = %s")
        values.append(sentiment)
    if status:
        conditions.append("status = %s")
        values.append(status)
    if search:
        conditions.append("(subject ILIKE %s OR sender_email ILIKE %s OR name ILIKE %s)")
        like = f"%{search}%"
        values.extend([like, like, like])

    query = "SELECT id, thread_id, sender_email, name,subject, category, urgency, sentiment, summary, assigned, status, resolved_by, updated_at, created_at FROM threads"
    if conditions:
        query += " WHERE " + " AND ".join(conditions)
    direction = "ASC" if sort == "oldest" else "DESC"
    query += f" ORDER BY updated_at {direction} LIMIT %s OFFSET %s"
    values.append(limit)
    values.append(offset)

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(query,tuple(values))
        rows = cursor.fetchall()

    threads = []
    for row in rows:
        threads.append({
            "id": row[0],
            "threadid": row[1],
            "sender_email": row[2],
            "name": row[3],
            "subject": row[4],
            "category": row[5],
            "urgency": row[6],
            "sentiment": row[7],
            "summary": row[8],
            "assigned": row[9],
            "status": row[10],
            "resolved_by": row[11],
            "updated_at": row[12],
            "created_at": row[13]
        })

    return threads

@router.get("/threads/{thread_id}")
def get_thread(thread_id: int, user: dict = Depends(get_current_user)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT t.id, t.thread_id, t.sender_email, t.name, t.subject, t.category,
                   t.urgency, t.sentiment, t.summary, t.assigned, t.status, t.resolved_by,
                   t.updated_at, t.created_at, u.name
            FROM threads t
            LEFT JOIN users u ON u.id = t.assigned
            WHERE t.id = %s
            """,
            (thread_id,),
        )
        row = cursor.fetchone()

    if row:
        return {
            "id": row[0],
            "threadid": row[1],
            "sender_email": row[2],
            "name": row[3],
            "subject": row[4],
            "category": row[5],
            "urgency": row[6],
            "sentiment": row[7],
            "summary": row[8],
            "assigned": row[9],
            "status": row[10],
            "resolved_by": row[11],
            "updated_at": row[12],
            "created_at": row[13],
            "assigned_name": row[14]
        }
    else:
        raise HTTPException(status_code=404, detail="Email not found")

@router.patch("/threads/{thread_id}/urgency")
def update_urgency(thread_id:int, urgency_update: UrgencyUpdate, user: dict = Depends(get_current_user)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("Update threads set urgency = %s where id = %s" , (urgency_update.urgency,thread_id))
        conn.commit()

    if cursor.rowcount==0:
        raise HTTPException(status_code=404, detail="Email not found")

    return {"id": thread_id, "urgency": urgency_update.urgency}

@router.patch("/threads/{thread_id}/assign")
def assign(thread_id: int, user: dict = Depends(get_current_user)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("UPDATE threads set assigned = %s WHERE id = %s",(user["id"],thread_id))
        conn.commit()

    if cursor.rowcount == 0:
        raise HTTPException(status_code = 404,detail='Email doesnt exist')

    return {"id": thread_id,"assigned": user["id"]}

@router.patch("/threads/{thread_id}/unassign")
def unassign(thread_id:int, user: dict = Depends(get_current_user)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("UPDATE threads set assigned = NULL WHERE id = %s",(thread_id,))
        conn.commit()

    if cursor.rowcount == 0:
        raise HTTPException(status_code = 404,detail='Email doesnt exist')

    return {"message":"Removed assign value"}

@router.patch("/threads/{thread_id}/reassign")
def reassign(thread_id: int, reassign_update: ReassignUpdate, user: dict = Depends(get_current_user)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("Update threads set assigned = %s WHERE id = %s",(reassign_update.assigned,thread_id))
        conn.commit()

    if cursor.rowcount == 0:
        raise HTTPException(status_code=404,detail="Email doesn't exist")

    return {"id":thread_id,"assigned":reassign_update.assigned}

@router.patch("/threads/{thread_id}/resolve")
def resolve(thread_id: int, user: dict = Depends(get_current_user)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT assigned FROM threads WHERE id = %s", (thread_id,))
        row = cursor.fetchone()

    if not row:
        raise HTTPException(status_code=404,detail="Email doesn't exist")
    if row[0] != user['id']:
        raise HTTPException(status_code=403,detail="Assign this ticket to yourself before resolving it")

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("Update threads SET resolved_by = %s, status=%s WHERE id = %s",(user['id'],"resolved",thread_id))
        conn.commit()

    if cursor.rowcount == 0:
        raise HTTPException(status_code=404,detail="Email doesn't exist")

    return {"id":thread_id,"resolved_by":user['id'],"status":"resolved"}
