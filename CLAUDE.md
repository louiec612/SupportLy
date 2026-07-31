# SupportLy

## Project Context
FastAPI backend + (planned) web frontend for an AI-powered customer support triage system.
See ARCHITECTURE.md for full system design, including the n8n/GCP ingestion pipeline 
(not part of this codebase, but this backend depends on its output).

## Stack
- Backend: Python, FastAPI, psycopg2, python-dotenv
- Database: PostgreSQL (Railway-hosted, shared with n8n)
- Frontend: React 19 + TypeScript + Vite, Tailwind 4, TanStack Query, react-router

## Conventions
- Type hints on all function parameters and route handlers
- Never commit secrets — `.env` is gitignored, `.env.example` shows required variables with no real values
- Parameterized SQL queries only (no f-string/direct interpolation into SQL — SQL injection risk)
- Read DB connection details from environment variables, never hardcoded

## What exists already
- `GET /health`, plus the `threads`/`messages` routes in `backend/tickets.py` (`GET /threads` with 
  filters + pagination, `GET /threads/{id}`, `GET /threads/{id}/messages`, `PATCH` routes for urgency/
  assign/unassign/reassign/resolve, `POST /threads/{id}/messages` to send an agent reply through n8n, 
  and `POST /threads/{id}/draft` for an AI-drafted reply via Gemini) — all working, tested manually
- Google OAuth login (`auth.py`) protecting all ticket routes
- `threads`/`messages` table schema documented in ARCHITECTURE.md
- Frontend ticket dashboard (two-panel shell — list sidebar + detail panel, not yet the full 
  "15:25:60" design) with infinite scroll, prefetching, optimistic updates, dark mode, and a rich-text 
  reply box with AI drafting

## What's next
- Sidebar and search bar functionality: the retractable side nav (filter dropdown + logout) and the 
  ticket-list search bar from the original "15:25:60" design
- "Compact" table view mode for the frontend
- Additional endpoints as needed (likely: model selection for AI drafting)

## Agent skills

### Issue tracker

Issues live as local markdown files under `.scratch/<feature-slug>/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context — `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.