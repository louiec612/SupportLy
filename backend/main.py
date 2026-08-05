from fastapi import APIRouter, FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from starlette.middleware.sessions import SessionMiddleware
from pydantic import BaseModel
import psycopg2
import os
from dotenv import load_dotenv
from db import get_db
from auth import router as auth_router
from threads import router as threads_router
from messages import router as messages_router

app = FastAPI()
app.include_router(auth_router)
app.include_router(threads_router)
app.include_router(messages_router)

IS_PRODUCTION = os.getenv("ENVIRONMENT", "development") == "production"
app.add_middleware(
    SessionMiddleware,
    secret_key=os.getenv('SESSION_SECRET_KEY'),
    same_site="none" if IS_PRODUCTION else "lax",
    https_only=IS_PRODUCTION,
)
_default_origins = "http://localhost:5173,http://127.0.0.1:5173"
_allowed_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", _default_origins).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "PATCH", "POST"],
    allow_headers=["*"],
)

@app.get('/health')
def health():
    return{"status":"ok"}
