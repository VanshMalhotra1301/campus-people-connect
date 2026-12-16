# VYBE Production Readiness Checklist

Complete every verification item before opening VYBE to live users.

## Repository & Build Integrity
- [ ] `git remote -v` points `origin` to `https://github.com/VanshMalhotra1301/campus-people-connect.git`
- [ ] `.env.local` and `.vercel/` are ignored by `.gitignore` and absent from `git ls-files`
- [ ] Secret scan passed across source, migrations, config, and docs
- [ ] `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` pass with zero errors
- [ ] GitHub Actions CI (`.github/workflows/ci.yml`) runs cleanly on `main`

## Environment & Vercel Deployment
- [ ] `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` set in Vercel `production`
- [ ] `BACKEND_MODE=supabase` and `NEXT_PUBLIC_BACKEND_MODE=supabase` set (production never falls back to demo data)
- [ ] Optional `SUPABASE_SERVICE_ROLE_KEY` & `CRON_SECRET` added without `NEXT_PUBLIC_` prefix if username login or `/api/cron/cleanup` is active
- [ ] `NEXT_PUBLIC_APP_URL` set to the live HTTPS Vercel production URL
- [ ] Production deployment built cleanly via `npx vercel --prod`

## Supabase Configuration
- [ ] All SQL migrations in `supabase/migrations/` applied cleanly (verified with `--dry-run`)
- [ ] RLS enabled on all `public` tables
- [ ] Supabase Auth **Confirm email** disabled (per independent open onboarding spec) or configured intentionally
- [ ] Supabase **Site URL** set to the live Vercel production URL
- [ ] Supabase **Redirect URLs** include `https://<production-domain>/auth/reset-password` and `https://<production-domain>/**`
- [ ] Supabase Realtime private channel authorization enabled and tested

## Live Production Smoke Test
- [ ] Public `/` landing page renders without console errors on desktop & mobile
- [ ] `/signup` & `/login` create real Supabase sessions and persist cookies across page reload
- [ ] Protected routes (`/home`, `/discover`, `/messages`, `/admin`) redirect unauthenticated users to `/login`
- [ ] `/home`, `/confessions`, `/discover`, `/matches`, `/secret-admirers`, `/messages`, `/notifications`, `/circles`, `/events`, `/stories`, and `/settings` operate cleanly against live Supabase
- [ ] Anonymous confession API responses do not expose author identity to regular users
- [ ] One-sided `secret_likes` are invisible until mutual reveal
- [ ] Non-admin users cannot access `/admin` routes, admin RPCs, or `/api/admin/export`
- [ ] `/unauthorized`, `/suspended`, and 404/error routes render cleanly
