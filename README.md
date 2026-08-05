# SupportLy

AI-powered customer support triage system. Inbound support emails are ingested in real time (Gmail Pub/Sub → n8n), classified by Gemini (category/urgency/sentiment/summary), stored in Postgres, and served to a web dashboard where agents can triage, reply, and resolve tickets — with AI-drafted replies available per thread.

This repo is the **backend + frontend**. The n8n/GCP ingestion pipeline that feeds it is a separate system — see `ARCHITECTURE.md` for the full picture, including the pipeline this backend depends on.

## Stack

- **Backend:** FastAPI, PostgreSQL (Railway-hosted, shared with n8n), psycopg2, Google OAuth (Authlib)
- **Frontend:** React 19 + TypeScript + Vite, Tailwind 4, TanStack Query, React Router

## Project structure

```
backend/    FastAPI app — routes, auth, DB access
frontend/   React + Vite app
docs/       Agent-workflow docs (issue tracker, domain docs — see CLAUDE.md)
ARCHITECTURE.md   Full system design: ingestion pipeline, DB schema, API routes, frontend structure
CLAUDE.md         Conventions followed when developing this project with an AI coding assistant
```

Teaching/learning materials for this project (lessons, notes, reference docs) are kept **outside** this repo, in a sibling `Supportly-Teaching` folder — they're learning artifacts, not part of the application.

## Getting started

### Prerequisites

- Python 3.11+ and Node.js 18+
- A PostgreSQL database (this project targets a Railway-hosted instance — see "Known gotchas" in `ARCHITECTURE.md` for the internal-vs-public-proxy hostname note)
- A Google Cloud OAuth client (Client ID + Secret) for login
- Optional, for full functionality: an n8n reply webhook and a Gemini API key (AI-drafted replies and sending replies won't work without these, but browsing/filtering tickets will)

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows; use `source venv/bin/activate` on macOS/Linux
pip install -r requirements.txt
cp .env.example .env         # then fill in real values
uvicorn main:app --reload
```

Runs on `http://localhost:8000` by default.

### Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env.local`:

```
VITE_API_BASE_URL=http://localhost:8000
```

```bash
npm run dev
```

Runs on `http://localhost:5173` by default.

## Environment variables

`backend/.env` (see `backend/.env.example`):

| Variable | Purpose |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Postgres connection |
| `CORS_ORIGINS` | Comma-separated origins allowed to call the API (the frontend's dev/prod URL) |
| `SESSION_SECRET_KEY` | Signs the session cookie used for login state |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Google OAuth app credentials |
| `FRONTEND_URL` | Where the OAuth callback redirects back to; defaults to `http://localhost:5173` |
| `ENVIRONMENT` | Set to `production` on a real deploy — switches the session cookie to `SameSite=None; Secure=True` for cross-site auth over HTTPS |
| `N8N_REPLY_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET` | n8n webhook that actually sends a reply through Gmail |
| `GEMINI_API_KEY` | Used by `POST /threads/{id}/draft` to generate an AI-drafted reply |

`frontend/.env.local`:

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Base URL of the backend API |

Never commit `.env` files with real values — `.gitignore` excludes them; `.env.example` documents required keys with no real values.

## Architecture

See `ARCHITECTURE.md` for the full design: the n8n/GCP ingestion pipeline, the `threads`/`messages` database schema, every API route, the frontend's component/data layer, the planned-but-not-yet-built frontend work, and known gotchas.
