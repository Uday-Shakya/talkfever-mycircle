# My Circle — Frontend

Plain-JavaScript Next.js (App Router) + Tailwind CSS frontend for the User Networking System ("My Circle").

## Stack
- **Framework**: Next.js 15 (App Router, plain JavaScript — no TypeScript)
- **Styling**: Tailwind CSS + `lucide-react` icons
- **Communication**: REST API client (`src/lib/api.js`) with JWT Bearer auth

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env.local
   ```
   Set `NEXT_PUBLIC_API_URL` to your running backend API base URL (default: `http://localhost:4000/api`).

3. Start the development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

## Pages
- `/login` and `/register` — Account creation and sign-in
- `/discover` — Paginated search by name/email with relationship badges and state-aware actions (`Add to Circle`, `Send Request`, `Cancel Request`, `Circle Back`, `Remove`, `Block`)
- `/circle` — Active-only count summary + 4 tabs (`Added by Me`, `Added Me`, `Requests Sent`, `Waiting on Me`)
- `/activity` — Timeline of Circle actions
- `/settings` — Profile & privacy editor plus Blocked Users management
