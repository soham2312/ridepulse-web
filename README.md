# RidePulse Web (`ridepulse-web`)

Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 frontend for **RidePulse**.

All data and authentication flow strictly through the Spring Boot backend (`ridepulse-api`) — the frontend never connects directly to Supabase.

---

## Project Architecture

```text
src/
├── api/                        # Domain-scoped HTTP modules (no UI state)
│   ├── client.ts               # Core `apiRequest<T>()` wrapper & typed `ApiError`
│   ├── auth.api.ts             # POST /api/auth/google
│   ├── health.api.ts           # GET  /api/health
│   ├── preferences.api.ts      # GET  /api/preferences, POST /api/preferences/:code/options
│   ├── riders.api.ts           # GET/PUT /api/riders/me, GET/PUT /api/riders/me/preferences
│   └── rides.api.ts            # GET  /api/rides
├── app/                        # Next.js App Router entrypoints
│   ├── globals.css             # Tailwind CSS v4 entry
│   ├── layout.tsx              # Root HTML shell & Google Identity Services script
│   └── page.tsx                # Thin page composition wiring hooks -> feature sections
├── components/                 # Declarative UI components grouped by feature
│   ├── auth/
│   │   └── GoogleSignInCard.tsx
│   ├── layout/
│   │   └── AppHeader.tsx
│   ├── preferences/
│   │   └── PreferenceCatalogSection.tsx
│   ├── rider/
│   │   └── RiderProfileCard.tsx
│   ├── rides/
│   │   └── CompletedRidesSection.tsx
│   └── ui/
│       └── AlertBanner.tsx
├── config/
│   └── env.ts                  # Normalized public env vars (`ENV`, `STORAGE_KEYS`)
├── hooks/                      # Single-responsibility state & data-fetching hooks
│   ├── useBackendHealth.ts
│   ├── useRideCatalog.ts
│   └── useRiderSession.ts
├── lib/
│   └── storage.ts              # SSR-safe localStorage helpers for RidePulse JWT
└── types/                      # Strict TypeScript contracts per domain
    ├── api.ts
    ├── auth.ts
    ├── google-gsi.d.ts
    ├── health.ts
    ├── preference.ts
    ├── ride.ts
    └── rider.ts
```

---

## Code Standards

1. **Domain Type Separation (`src/types/`):** Request payloads, API responses, and domain models live in dedicated files per domain (`rider.ts`, `preference.ts`, `ride.ts`, `auth.ts`, `health.ts`).
2. **Modular API Layer (`src/api/`):** Components never call `fetch()` directly. Every backend route belongs to a `<domain>.api.ts` module built on `apiRequest<T>()` in `src/api/client.ts`.
3. **Direct Imports (No Barrel `index.ts` Files):** Import directly from concrete module paths (e.g., `@/api/riders.api`, `@/types/rider`) for fast Next.js builds and clean tree-shaking.
4. **Hooks vs. Components (`src/hooks/` vs. `src/components/`):** Async workflows, parallel fetches (`Promise.all`), and token storage live in hooks; components stay focused on rendering and user interactions.
5. **Centralized Env Config (`src/config/env.ts`):** `NEXT_PUBLIC_*` variables are read and normalized once (automatically stripping trailing slashes from `NEXT_PUBLIC_API_URL`).

### How to Add a New Feature / Endpoint
1. Define request/response interfaces in `src/types/<domain>.ts`.
2. Add typed endpoint functions in `src/api/<domain>.api.ts` using `apiRequest<T>()`.
3. Orchestrate fetching/mutations in a hook under `src/hooks/`.
4. Render the UI in `src/components/<domain>/`.

---

## Local Development

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
3. Run quality checks (same checks enforced by GitHub Actions CI):
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

---

## Vercel Deployment

Configure these Environment Variables in **Vercel → Project Settings → Environment Variables**:

| Variable | Description |
| :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Deployed Spring Boot backend base URL (e.g. `https://ridepulse-api-s8w3.onrender.com`) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth 2.0 Web Client ID (must match `GOOGLE_CLIENT_ID` on the backend) |
