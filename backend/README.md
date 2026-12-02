# My Circle — Backend API

Plain-JavaScript Node.js + Express + PostgreSQL REST API for the User Networking System ("My Circle").

## Stack
- **Runtime**: Node.js
- **Framework**: Express 4
- **Database**: PostgreSQL (`pg` driver, parameterized SQL, explicit transactions)
- **Auth & Security**: `bcrypt` password hashing, JWT Bearer auth (`jsonwebtoken`), `helmet`, `cors`, `express-rate-limit`

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your PostgreSQL connection string (`DATABASE_URL`) and a strong `JWT_SECRET`.

3. Run database migrations:
   ```bash
   npm run db:migrate
   ```
   *(Optional)* Seed sample users and connections:
   ```bash
   npm run db:seed
   ```

4. Start the server:
   ```bash
   npm run dev
   ```
   API runs at `http://localhost:4000` by default.

## Scripts
- `npm start` — Run production server
- `npm run dev` — Run with `node --watch`
- `npm run db:migrate` — Apply SQL migrations in `src/db/migrations/`
- `npm run db:seed` — Seed demo users (`Password123!`)
- `npm test` — Run integration tests (`TEST_DATABASE_URL` uses real Postgres; otherwise uses `pg-mem`)
- `npm run test:concurrency` — Fire parallel duplicate `POST /api/connections` requests against a running server (`BASE_URL=http://localhost:4000`)

## API Endpoints
- `GET /api/health` — Database connectivity healthcheck
- `POST /api/auth/register` — Create account
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Get current user profile
- `GET /api/users?q=&page=&limit=` — Search users by name/email with relationship state
- `PATCH /api/users/me` — Update name, bio, avatarUrl, and privacySetting
- `GET /api/circle/overview` — Active connection counts + pending request tab counts
- `GET /api/circle/following` — People I have added (`status = 'active'`)
- `GET /api/circle/followers` — People who added me (`status = 'active'`)
- `GET /api/circle/requests/sent` — Outgoing pending requests
- `GET /api/circle/requests/received` — Incoming pending requests
- `POST /api/connections` — Add user (`active` if target is `anyone`, `pending` if `approval`)
- `POST /api/connections/circle-back` — Create separate outgoing connection to a follower
- `POST /api/connections/:id/accept` — Accept incoming pending request (recipient only)
- `POST /api/connections/:id/reject` — Reject incoming pending request (recipient only)
- `POST /api/connections/:id/cancel` — Withdraw outgoing pending request (sender only)
- `DELETE /api/connections/:id` — Remove active outgoing connection (sender only; never touches reverse edge)
- `GET /api/blocks`, `POST /api/blocks`, `DELETE /api/blocks/:targetUserId` — Block/unblock users
- `GET /api/activity` — Paginated activity timeline

## Consistent Error Shape
```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Human-readable error message",
    "details": []
  }
}
```
