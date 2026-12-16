# VYBE Deployment Guide

This guide covers taking VYBE from local verification through GitHub integration, Supabase production alignment, and Vercel deployment.

## Architecture Overview in Production

- **Frontend & SSR Runtime:** Next.js App Router on Vercel (`npm run build`), using `@supabase/ssr` cookie-backed session handling via `src/proxy.ts`.
- **Database, Auth, Realtime & RBAC:** Managed remote PostgreSQL + Supabase Auth + Supabase Realtime (private channels) + Row Level Security (`supabase/migrations/`).
- **Scheduled Maintenance (`vercel.json`):** Daily cron sweep (`0 3 * * *`) hitting `GET /api/cron/cleanup` when `CRON_SECRET` and `SUPABASE_SERVICE_ROLE_KEY` are configured.
- **Strict Production Isolation:** When `NODE_ENV === "production"`, `src/lib/config/env.ts` disables all local demo-auth fallbacks and forces `supabase` backend mode. If `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is missing, protected/API routes fail closed with HTTP `503`.

---

## Step-by-Step Release Sequence

1. **Apply & Verify Migrations (`DATABASE_SETUP.md`):**
   Ensure all SQL migrations in `supabase/migrations/` are applied to the remote Supabase database (additive pushes only — never run `supabase db reset`).
2. **Configure Supabase Auth URLs (`DATABASE_SETUP.md`):**
   Set **Site URL** and **Redirect URLs** in Supabase Dashboard to match your Vercel production domain (`https://<your-vercel-domain>/auth/reset-password` and `https://<your-vercel-domain>/**`).
3. **Verify Locally & Scan Secrets:**
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```
4. **Push to GitHub (`GITHUB_SETUP.md`):**
   Commit verified application code (never `.env.local`) and push `main` to `https://github.com/VanshMalhotra1301/campus-people-connect.git`.
5. **Link & Configure Vercel via CLI (`VERCEL_SETUP.md`):**
   Run `npx vercel login`, `npx vercel link`, add production environment variables via `npx vercel env add ... production`, and deploy with `npx vercel --prod`.
6. **Bootstrap Initial Super Admin (Optional One-Time CLI):**
   Register your owner account in the deployed app, then promote it safely via:
   ```bash
   npm run admin:bootstrap -- --email "owner@example.com" --reason "Initial production Super Admin bootstrap"
   ```
7. **Run Post-Deploy Verification (`PRODUCTION_CHECKLIST.md`):**
   Test `/`, `/signup`, `/login`, `/home`, `/discover`, `/confessions`, `/messages`, `/admin` authorization isolation, and mobile layouts directly on the live Vercel HTTPS URL.
