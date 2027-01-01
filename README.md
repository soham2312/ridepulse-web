# RidePulse Web (`ridepulse-web`)

Next.js (App Router) + TypeScript + Tailwind CSS frontend for **RidePulse**.

## Local Setup

1. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL` (your Spring Boot backend URL) and Supabase keys.
2. Install dependencies and run:
   ```bash
   npm install
   npm run dev
   ```
3. Open [http://localhost:3000](http://localhost:3000) to see the backend health check.

## Deployment

Deploy directly to **Vercel** and configure `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel Project Settings → Environment Variables.
