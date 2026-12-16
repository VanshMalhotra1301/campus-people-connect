# VYBE Production & Development Troubleshooting

## 1. "Service unavailable: Supabase configuration missing" (`HTTP 503`)
- **Cause:** `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is missing in Vercel production (`NODE_ENV=production` intentionally refuses to fall back to demo mode).
- **Fix:** Add both variables to Vercel `production` using `npx vercel env add`, then trigger `npx vercel --prod`.

## 2. Username Login Says Email Address Is Required
- **Cause:** `SUPABASE_SERVICE_ROLE_KEY` is not set in server environment variables, so `POST /api/auth/login` cannot call `resolve_login_email`.
- **Fix:** Either sign in with your email address or add `SUPABASE_SERVICE_ROLE_KEY` as a server-only environment variable via `npx vercel env add SUPABASE_SERVICE_ROLE_KEY production` (never prefix with `NEXT_PUBLIC_`).

## 3. Password Reset Link Redirects to `localhost:3000`
- **Cause:** Supabase Dashboard **Site URL** or **Redirect URLs** does not whitelist the live Vercel domain.
- **Fix:** In Supabase Dashboard → **Authentication → URL Configuration**, add `https://<your-domain>.vercel.app/auth/reset-password` and `https://<your-domain>.vercel.app/**`, and update **Site URL**.

## 4. Signup Shows Confirmation Needed Instead of Immediate Onboarding
- **Cause:** Supabase **Confirm email** setting is enabled in the project Auth provider settings.
- **Fix:** In Supabase Dashboard → **Authentication → Providers → Email**, disable **Confirm email** and verify with a fresh signup.

## 5. `/admin` Shows Access Denied for Platform Owner
- **Cause:** New registrations never receive automatic admin roles.
- **Fix:** Run `npm run admin:bootstrap -- --email "<your-email>" --reason "Initial bootstrap"` with `DATABASE_URL` set cleanly in your shell environment, then refresh `/admin`.

## 6. Vercel Cron Returns `401` or `503` on `/api/cron/cleanup`
- **Cause:** Missing `CRON_SECRET` or `SUPABASE_SERVICE_ROLE_KEY` in Vercel environment configuration.
- **Fix:** Set both server-only env vars in Vercel `production` (`npx vercel env add CRON_SECRET production`). Vercel automatically sends `Authorization: Bearer <CRON_SECRET>` when invoking scheduled crons.

## 7. Next.js 16 Dynamic Route Build Errors (`Uncached data accessed outside of <Suspense>`)
- **Cause:** A Server Component reading `cookies()`, `headers()`, `connection()`, or `await params` outside a `<Suspense>` boundary while `cacheComponents: true` is active.
- **Fix:** Wrap dynamic data loaders inside `<React.Suspense>` (see `src/components/admin/admin-permission-gate.tsx` and `src/app/admin/users/[id]/page.tsx`).

## 8. Secret Scan Triggered Locally Before Git Push
- **Fix:** Never commit `.env.local`, database connection strings, or tokens. If a key was ever committed earlier, immediately rotate the credential in Supabase/Vercel before pushing clean code.
