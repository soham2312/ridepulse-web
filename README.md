# RidePulse Web (`ridepulse-web`)

Next.js 15 (App Router) + React 19 + TypeScript + Redux Toolkit (**RTK Query**) + Tailwind CSS v4 frontend for **RidePulse**.

All authentication and database operations flow strictly through the Spring Boot backend (`ridepulse-api`).

---

## Routes & User Flows

| Route | Access | Purpose |
| :--- | :--- | :--- |
| `/` | Public (Read-Only for Guests) | **Trips Home** — Ongoing, Upcoming & Completed tabs, pack telemetry counters, and two-level preference filtering |
| `/login` | Public | **Returning Rider Login** — Google OAuth2 popup; redirects existing riders directly to `/` |
| `/signup` | Public | **New Rider Sign-Up** — Google OAuth2 popup; routes new riders to `/onboarding` without creating premature DB rows |
| `/onboarding` | Verified New Google User | **Create Rider Profile** — Avatar picker/uploader, live `@handle` availability check, motorcycle, and 2-level Ride DNA; creates DB account atomically and opens `/` |
| `/profile` | Authenticated Riders | **Rider Profile & Ride DNA Studio** — Change avatar anytime, edit handle/motorcycle, toggle two-level preferences, and add custom Level 2 tags |

---

## Architecture & Latency Optimizations

```text
src/
├── api/                        # Domain-split RTK Query endpoint slices
│   ├── client.ts               # Shared `baseApi` (5-min cache, Bearer auth) + error formatter
│   ├── auth.api.ts             # Google OAuth & atomic complete-signup mutations
│   ├── health.api.ts           # Background container warmup query
│   ├── preferences.api.ts      # 2-level catalog query + optimistic custom option mutation
│   ├── riders.api.ts           # Profile, optimistic updates & username availability query
│   └── rides.api.ts            # All/ongoing/upcoming/completed trips query
├── app/                        # Next.js App Router pages (/, /login, /signup, /onboarding, /profile)
├── components/                 # Feature-scoped declarative UI components
│   ├── auth/                   # AuthSplitShell, GoogleAuthButton (OAuth2 initTokenClient)
│   ├── home/                   # HomeHero, TripStatusTabs, PreferenceFilterBar, RideCard
│   ├── layout/                 # Sticky glassmorphic Navbar, Footer
│   ├── profile/                # AvatarPicker (upload, presets, URL, Google restore)
│   └── ui/                     # AlertBanner, GlobalFlashBanner
├── config/                     # Sanitized ENV (`env.ts`) & SVG avatar presets (`avatars.ts`)
├── hooks/                      # `useAuthSession`, `useDebouncedUsernameCheck`
├── lib/                        # SSR-safe storage helpers (`storage.ts`)
├── store/                      # Redux store, typed hooks, `authSlice`, `StoreProvider`
└── types/                      # Strict domain TypeScript contracts
```

### Built-In UI Latency Optimizations
* **RTK Query Caching (`keepUnusedDataFor: 300`):** Navigating between `/`, `/login`, `/signup`, `/onboarding`, and `/profile` renders cached trips, preference categories, and rider profile in `0ms`.
* **Cold-Start Container Warmup:** `StoreProvider` fires non-blocking `/api/health`, `/api/preferences`, and `/api/rides?status=all` requests on boot so Render wakes up before the user clicks Google Sign-In.
* **Sub-Millisecond Client Filtering (`useMemo` + `useDeferredValue`):** Switching between *All / Ongoing / Upcoming / Completed*, clicking Level 2 preference chips, toggling *Matched to My Ride DNA*, and typing search queries filter in `<1ms` with zero network waterfalls.
* **Optimistic Cache Updates:** Profile/avatar edits and custom preference creation patch the RTK Query cache immediately.

---

## Local Verification

```bash
npm install
npm run typecheck
npm test
npm run build
```
