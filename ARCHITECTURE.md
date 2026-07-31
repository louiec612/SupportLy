# SupportLy — Architecture

## Overview
AI-powered customer support triage system. Real-time email ingestion via Gmail Pub/Sub push, 
classified by Gemini AI, orchestrated by n8n, served to a web frontend via a FastAPI backend.

## Components

### 1. Ingestion Pipeline (n8n, self-hosted on Railway)
- Gmail account (`louie.supportdemo@gmail.com`) has `watch()` registered against a GCP Pub/Sub topic
- New emails trigger a Pub/Sub push notification → n8n Webhook node (JWT-verified via Google's tokeninfo endpoint)
- n8n fetches the real message via Gmail API (`history.list` + `messages.get`), using a persisted 
  `historyId` baseline (n8n workflow static data)
- n8n calls Gemini API (`gemini-3.5-flash-lite`, via native Google Gemini node) to classify: 
  category, urgency, sentiment, summary
- n8n inserts the classified ticket into Postgres `tickets` table
- **Status: fully working end-to-end**

### 2. Database (Postgres, hosted on Railway)
Shared Postgres instance also used internally by n8n itself (separate tables/schema).
Connect via Railway's PUBLIC proxy address (not `.railway.internal`, which only works 
from inside Railway's network) — see `.env.example`.

The original one-row-per-message `tickets` table was split into `threads` (one row per 
conversation) and `messages` (one row per message within a thread), to support multi-message 
conversations in the frontend.

**`threads` table** (columns as read/written by `backend/tickets.py`):
- `id` (PK), `thread_id` (Gmail thread id), `sender_email`, `name` (sender display name), `subject`
- `category`, `urgency`, `sentiment`, `summary` — set by the n8n/Gemini classification step
- `assigned` (INTEGER REFERENCES users.id, nullable) — see assignment routes below
- `status` (`'open'` / `'resolved'`), `resolved_by` (INTEGER REFERENCES users.id, nullable)
- `created_at`, `updated_at`

**`messages` table** (columns as read/written by `backend/tickets.py`):
- `id` (PK), `thread_id` (REFERENCES threads.id), `sender_email`, `body`, `gmail_message_id` (Gmail 
  message id — exposed as `gid` in API responses), `created_at`
- `body` is the quote-stripped message text — the n8n Code node strips everything from the 
  first `On ... wrote:` quote header onward before inserting, so replies-within-replies don't 
  duplicate the whole thread history in each row

**`gmail_watch_state` table:** (internal, n8n-managed)
- Stores the persisted `historyId` baseline for incremental Gmail history fetching

**`users` table:** (staff allowlist for app login — separate from the Gmail inbox n8n reads)
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  picture TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```
- Rows are added manually (no self-signup) — existence of a row is what grants login access
- `name`/`picture` are auto-updated from Google's profile info on every successful login

### 3. Backend API (FastAPI, Python) — `backend/`
Split across four files:
- `main.py` — creates the `FastAPI` app, adds `SessionMiddleware` + `CORSMiddleware` 
  (`allow_credentials=True`, required for the frontend's cross-origin session cookie), 
  defines `/health`, and wires in the two routers below via `include_router`
- `db.py` — a `psycopg2.pool.ThreadedConnectionPool`-backed `get_db()` context manager 
  (connections are borrowed/returned via the pool, not opened fresh per request)
- `auth.py` (`APIRouter`) — Google OAuth login, via Authlib:
  - `GET /login` — redirects to Google's consent screen
  - `GET /auth` — OAuth callback; exchanges the code for tokens, checks the caller's email 
    against the `users` table (rejects with `401` if not allowlisted), upserts name/picture, 
    sets the session
  - `GET /me` — returns the logged-in user's info from the session, `401` if not logged in
  - `GET /logout` — clears the session
  - `get_current_user` — a `Depends()`-based dependency used to protect routes
- `tickets.py` (`APIRouter`), all routes protected via `Depends(get_current_user)`, now built 
  around `threads`/`messages` rather than the old single `tickets` table:
  - `GET /threads` — threads, newest-updated first; optional `category`/`urgency`/`sentiment`/`status` 
    query filters, plus `limit`/`offset` pagination (backs the frontend's infinite scroll)
  - `GET /threads/{id}` — one thread, `404` if not found
  - `GET /threads/{id}/messages` — all messages in a thread, oldest first
  - `PATCH /threads/{id}/urgency` — updates a thread's urgency
  - `PATCH /threads/{id}/assign` — self-assign (sets `assigned` to the current user's id)
  - `PATCH /threads/{id}/unassign` — clears `assigned`
  - `PATCH /threads/{id}/reassign` — assign to any given user id
  - `PATCH /threads/{id}/resolve` — sets `status='resolved'` and `resolved_by`
  - `POST /threads/{id}/messages` — agent reply: posts the reply to n8n's reply webhook 
    (`N8N_REPLY_WEBHOOK_URL`, authenticated via `N8N_WEBHOOK_SECRET`) to actually send it through 
    Gmail, then inserts the sent message into `messages` once n8n confirms
  - `POST /threads/{id}/draft` — AI draft reply: builds a transcript from the thread's messages plus 
    optional agent instructions, calls Gemini directly from the backend (`GEMINI_API_KEY`, separate 
    from n8n's own Gemini use in ingestion) and returns a draft reply for the agent to edit/send
- **Status: all of the above built, tested, working**, including reply-sending and AI drafting.

### 4. Frontend — `frontend/`
Built and working (React 19, Tailwind 4, TanStack Query, react-router, Tiptap for rich text). What's 
built so far is a simpler two-panel shell — not yet the full "15:25:60" design described below, which 
is still the target (retractable side nav with filters/search still to be built — see "Not yet built").

`AppShell` (`frontend/src/components/layout/`): header (app name + dark-mode toggle via `ThemeToggle`/
`useTheme`, persisted to `localStorage`) + a fixed-width ticket-list sidebar + a main detail panel.

Key components (`frontend/src/components/tickets/`): `TicketList` (infinite-scroll list, loads more via 
an `IntersectionObserver` sentinel as the user scrolls), `TicketListItem`, `TicketDetail` (thread header 
with an Actions dropdown for assign/resolve, a collapsible AI-classification summary, and the message 
thread), `TicketDetailRoot` (redirects `/` to the most recent thread), `TicketDetailEmpty`, `EmailBody` 
(renders messages as chat bubbles, sanitized via DOMPurify since reply bodies are rich-text HTML; long 
threads collapse to the first message + latest 3), `ReplyBox` (Tiptap rich-text editor — bold/italic/
underline/lists/links — plus an AI-draft button that calls the draft endpoint and fills the editor), 
`Badge` (colors via `lib/badgeColors.ts`), `ConfirmDialog` (guards reassigning a ticket already assigned 
to someone else). Shared UI primitives (`components/ui/`): `Spinner`, `ErrorState` (with retry), 
`EmptyState`.

API layer (`frontend/src/api/`): `tickets.ts` (fetch functions + TanStack Query hooks — `useThreadsInfinite` 
for pagination, plus optimistic-update-with-rollback mutations for assign/resolve/reply), `client.ts` 
(`apiFetch` wrapper with credentialed fetch + `ApiError`), `types.ts` (`Thread`, `Messages` types matching 
the `threads`/`messages` tables). `hooks/useReadyThreads.ts` wraps the infinite list with prefetching: the 
3 most recent tickets' thread + messages are warmed immediately, the rest trickle in one at a time during 
browser idle time.

Original target design for reference — still the target; the shell above is a starting point, not a 
replacement:

**Two view modes, both to be supported:**
- **"15:25:60" mode** — a three-panel layout, named for its column-width ratio:
  - Retractable side nav (~15%): "Tickets" with a dropdown filter (In Progress / Closed / All), 
    plus Logout. The logged-in user's own photo (circular) + name shown at the top of the app 
    (already available from `GET /me`).
  - Ticket list panel (~25%): a search bar at the top, tickets rendered as floating cards 
    (each showing its ticket ID), not plain table rows.
  - Ticket detail panel (~60%, takes the most space): client's username/email/date-time, 
    ticket details (category, urgency, sentiment, summary) on the left side of the panel, 
    and the actual conversation rendered as chat bubbles — since a ticket can have more 
    than one message (a client may reply again), a ticket is a *thread*, not a single message. 
    Below the bubbles, a reply text box styled like a modern AI-chat input, supporting file/
    image attachments.
- **"Compact" mode** — same retractable side nav, but the ticket list becomes a table with 
  filters above it (denser, easier to scan many tickets at once). Clicking a row opens the 
  ticket as a floating card/modal, visually identical to the 60%-panel detail view from 
  15:25:60 mode, just as an overlay instead of a permanent panel.

The `threads`/`messages` schema described in "Database" above (the split from the original one-row-
per-message `tickets` table) was the resolution to the data-model question originally raised here, 
and both view modes are designed against it.

## Not yet built
- Retractable side nav (filter dropdown + logout) and the ticket-list search bar from "15:25:60" mode 
  — immediate next frontend target
- "Compact" table view mode (see Frontend section above) — still planned, not started
- RAG over FAQ documents
- Model-selection setting (Claude/Gemini/GPT toggle for AI drafting)
- Idempotency/deduplication handling in n8n for inbound messages
- `watch()` weekly renewal automation (currently manual trigger)
- DB query result caching (Redis) — considered, explicitly not needed at current scale

## Known gotchas (learned the hard way)
- Railway internal hostnames (`.railway.internal`) only work from services inside Railway's 
  network. Local development needs the public proxy address instead.
- Gemini's `history.list` requires a persisted, correctly-tracked `startHistoryId` baseline — 
  using the notification's own historyId directly returns empty results.
- n8n v2.0 has a Save/Publish desync bug — always explicitly Unpublish → Publish after node edits.