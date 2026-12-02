# User Networking System ("My Circle")

A full-stack, plain-JavaScript web application where users build **one-way** connections ("My Circle"), search and discover other users, choose their privacy level (*Anyone can add me* vs. *Ask me first*), manage incoming/outgoing requests, block/unblock users, and view an activity timeline.

The repository is structured as **two separate projects** communicating exclusively over a JSON REST API:
- [`backend/`](./backend) — Node.js + Express + PostgreSQL REST API
- [`frontend/`](./frontend) — Next.js (App Router) + Tailwind CSS UI

---

## Architecture & Design Decisions

### 1. Why PostgreSQL
- **Directed relationship modeling**: `connections (requester_id -> recipient_id)` models one-way edges cleanly without creating reverse edges.
- **Database-enforced invariants**:
  - `CHECK (requester_id <> recipient_id)` prevents self-connections even below the application layer.
  - `UNIQUE (requester_id, recipient_id)` guarantees zero duplicates under simultaneous parallel requests.
  - `SELECT ... FOR UPDATE` inside explicit `BEGIN ... COMMIT` transactions prevents race conditions on accept/reject/cancel/remove and privacy changes.
  - Foreign keys with `ON DELETE CASCADE` keep graphs consistent.

### 2. Service Layer & Thin Controllers
- **Controllers** (`backend/src/controllers/`) only parse HTTP inputs and return status codes/JSON.
- **Services** (`backend/src/services/`) enforce all business rules and manage PostgreSQL transactions.
- **Consistent Error Shape**: Every `400`, `401`, `403`, `404`, `409`, and `500` error returns:
  ```json
  {
    "error": {
      "code": "CONFLICT",
      "message": "Human-readable explanation",
      "details": []
    }
  }
  ```

### 3. Key Assumptions & Behavioral Rules
- **Privacy Setting Transitions (`PATCH /api/users/me`)**:
  - **`approval` -> `anyone`**: Inside a single transaction, all currently `pending` incoming requests for that user are automatically promoted to `active` (`accepted_at = NOW()`) and recorded as `'accepted'` in `activity_logs`. This prevents waiting requests from being stranded after a user opens their profile.
  - **`anyone` -> `approval`**: Existing `active` connections remain active; the approval requirement applies to future incoming additions.
- **Cancel / Reject / Remove Semantics**:
  - Cancelling a pending request (sender only), rejecting a pending request (recipient only), or removing an active outgoing connection (sender only) deletes the row from `connections` while recording the event in `activity_logs` inside the same transaction.
  - This keeps `UNIQUE (requester_id, recipient_id)` simple and airtight against race conditions while still allowing someone to re-request later if appropriate.
  - Removing an outgoing connection never touches the reverse `(recipient -> sender)` connection.
- **Active-Only Connection Counts**:
  - `GET /api/circle/overview` reports `followingCount` and `followersCount` strictly for `status = 'active'`. Pending requests are tracked separately for UI tab badges and never inflate active counts.
- **Blocking & Privacy (`nice-to-have`)**:
  - Blocking someone inside a transaction inserts into `blocks`, deletes any active or pending `connections` in **both** directions, and records `'blocked'` in `activity_logs`.
  - The blocker is hidden from the blocked user in Discover search, and direct add/circle-back attempts from a blocked user return `404 User not found` so block status is not leaked.
- **Simultaneous Duplicate Requests (`nice-to-have`)**:
  - `POST /api/connections` runs inside a transaction and relies on `UNIQUE (requester_id, recipient_id)`. PostgreSQL serializes competing inserts for the same pair: one succeeds (`201 Created`) and the others hit SQLSTATE `23505`, which is translated to `409 Conflict`.

---

## Database Schema & Migrations
- Schema snapshot: [`backend/src/db/schema.sql`](./backend/src/db/schema.sql)
- Initial migration: [`backend/src/db/migrations/001_initial_schema.sql`](./backend/src/db/migrations/001_initial_schema.sql)
- Migration runner: `npm run db:migrate` (tracks applied files in `schema_migrations`)

Tables: `users`, `connections`, `blocks`, `activity_logs`.

---

## Local Setup

### Prerequisites
- Node.js 20+ (tested on Node 24)
- PostgreSQL 14+ (tested with PostgreSQL 18)

### 1. Database & Backend
```bash
cd backend
npm install
cp .env.example .env
# Update DATABASE_URL and JWT_SECRET in backend/.env

# Create tables
npm run db:migrate

# (Optional) Seed sample users (password for all demo users: Password123!)
npm run db:seed

# Start API on http://localhost:4000
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env.local
# Ensure NEXT_PUBLIC_API_URL=http://localhost:4000/api

# Start Next.js on http://localhost:3000
npm run dev
```

### 3. Tests & Concurrency Verification
- **Backend test suite** (runs against `TEST_DATABASE_URL` if provided, or `pg-mem` in-memory PostgreSQL adapter otherwise):
  ```bash
  cd backend
  npm test
  ```
- **Simultaneous duplicate request proof script** (requires backend server running against PostgreSQL):
  ```bash
  cd backend
  npm run test:concurrency
  ```
- **Frontend production build**:
  ```bash
  cd frontend
  npm run build
  ```

---

## Deployment Notes

A clean, production-ready split deployment setup:

1. **PostgreSQL — Neon or Supabase**
   - Create a PostgreSQL database and copy the pooled/direct SSL connection string (`?sslmode=require`).
   - Run `DATABASE_URL="<your-prod-url>" npm run db:migrate` from `backend/` once to apply the schema.

2. **Backend API — Render or Railway**
   - Root directory: `backend`
   - Build command: `npm install`
   - Start command: `npm start`
   - Environment variables:
     - `NODE_ENV=production`
     - `DATABASE_URL=<Neon/Supabase connection string>`
     - `DB_SSL=true`
     - `JWT_SECRET=<64-char random secret>`
     - `JWT_EXPIRES_IN=7d`
     - `CORS_ORIGIN=https://<your-vercel-app>.vercel.app`
     - `BCRYPT_ROUNDS=10`
   - Health check path: `/api/health`

3. **Frontend — Vercel**
   - Root directory: `frontend`
   - Framework preset: `Next.js`
   - Environment variable:
     - `NEXT_PUBLIC_API_URL=https://<your-render-or-railway-domain>/api`
