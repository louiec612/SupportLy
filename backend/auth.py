from fastapi import APIRouter, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from dotenv import load_dotenv
from authlib.integrations.starlette_client import OAuth
from starlette.requests import Request
from db import get_db, db_pool
import psycopg2
import os

router = APIRouter()

FRONTEND_URL = os.getenv('FRONTEND_URL', 'http://localhost:5173')
# When set, used as-is instead of deriving the callback URL from the
# incoming request. Needed behind Railway's proxy: it terminates HTTPS at
# the edge and forwards over plain HTTP, so request.url_for('auth') would
# otherwise generate an http:// URL that can never match the https:// one
# registered in Google Cloud Console.
GOOGLE_REDIRECT_URI = os.getenv('GOOGLE_REDIRECT_URI')

oauth = OAuth()
oauth.register(
    name='google',
    client_id=os.getenv('GOOGLE_CLIENT_ID'),
    client_secret=os.getenv('GOOGLE_CLIENT_SECRET'),
    server_metadata_url='https://accounts.google.com/.well-known/openid-configuration',
    client_kwargs= {'scope':'openid email profile'}
)

def get_current_user(request: Request):
    user = request.session.get('user')
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user

@router.get('/login')
async def login(request: Request):
    redirect_uri = GOOGLE_REDIRECT_URI or request.url_for('auth')
    return await oauth.google.authorize_redirect(request, redirect_uri)

@router.get('/auth')
async def auth(request: Request):
    token = await oauth.google.authorize_access_token(request)
    user_info = token.get('userinfo')
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM users WHERE email= %s",(user_info['email'],))
        row = cursor.fetchone()

    if row:
        with get_db() as conn:
            cursor.execute("UPDATE users SET picture =%s, name = %s WHERE email = %s",(user_info['picture'],user_info['name'],user_info['email']))
            conn.commit()
        user_info['id'] = row[0]
        request.session['user'] = dict(user_info)
        return RedirectResponse(url=FRONTEND_URL)
    else:
        return RedirectResponse(url=f"{FRONTEND_URL}?error=account_not_found")


@router.get('/me')
def me(user: dict = Depends(get_current_user)):
    return user

@router.get('/logout')
def logout(request: Request):
    request.session.clear()
    return RedirectResponse(url=FRONTEND_URL)

