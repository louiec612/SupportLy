from fastapi import APIRouter, FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse, FileResponse
from fastapi.staticfiles import StaticFiles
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
# Namespaced under /api — the frontend's own client-side route is /threads/:id,
# identical to this API's /threads/{id}. Serving both from one origin means a
# hard refresh on a ticket page would otherwise hit this route first and get
# raw JSON back instead of index.html. auth_router stays unprefixed since
# /auth is already registered as the OAuth redirect URI with Google.
app.include_router(threads_router, prefix="/api")
app.include_router(messages_router, prefix="/api")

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

# Serves the built frontend (frontend/dist, copied into ./static by the
# Dockerfile's build stage). Registered last, after every API router, so
# FastAPI matches /threads, /auth, /health etc. against their real routes
# first — this catch-all only runs for whatever's left over, i.e. actual
# frontend paths like /threads/5 that only make sense client-side.
STATIC_DIR = "static"
if os.path.isdir(STATIC_DIR):
    app.mount("/assets", StaticFiles(directory=os.path.join(STATIC_DIR, "assets")), name="assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        candidate = os.path.join(STATIC_DIR, full_path)
        if full_path and os.path.isfile(candidate):
            return FileResponse(candidate)
        return FileResponse(os.path.join(STATIC_DIR, "index.html"))
