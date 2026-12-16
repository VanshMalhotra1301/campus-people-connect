# VYBE Vercel CLI Setup & Environment Configuration

Vercel hosts the Next.js App Router runtime, Route Handlers, SSR proxy (`src/proxy.ts`), and scheduled daily cleanup (`vercel.json`).

---

## 1. Prerequisites

- Vercel account linked to GitHub repository `VanshMalhotra1301/campus-people-connect`.
- Supabase project URL and publishable key ready locally in `.env.local` (never commit `.env.local`).

Verify Vercel CLI works:

```bash
npx vercel --version
```

---

## 2. Authenticate & Link Project via CLI

```bash
# Opens browser / device flow to authenticate Vercel CLI
npx vercel login

# Verify authenticated identity
npx vercel whoami

# Link current local directory to your Vercel project (Next.js auto-detected)
npx vercel link
```

When prompted by `vercel link`:
- Select your Vercel personal account or team.
- Confirm root directory `./`.
- Allow Next.js build preset detection (`npm run build`, output `.next`).

---

## 3. Configure Environment Variables via CLI

Use `vercel env add` to securely enter production variables without copying secrets into code or commits:

### Required Public Variables (`production` & `preview`)

```bash
npx vercel env add NEXT_PUBLIC_APP_NAME production
# Value: VYBE

npx vercel env add NEXT_PUBLIC_APP_TAGLINE production
# Value: Your Campus. Your People. Your Story.

npx vercel env add NEXT_PUBLIC_BACKEND_MODE production
# Value: supabase

npx vercel env add BACKEND_MODE production
# Value: supabase

npx vercel env add NEXT_PUBLIC_DEFAULT_THEME production
# Value: midnight-romance

npx vercel env add NEXT_PUBLIC_SUPABASE_URL production
# Value: https://<your-project-ref>.supabase.co

npx vercel env add NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY production
# Value: <your-supabase-publishable-key>
```

> Note: Once Vercel assigns your production domain (`https://<project>.vercel.app`), set:
> ```bash
> npx vercel env add NEXT_PUBLIC_APP_URL production
> # Value: https://<your-vercel-domain>
> ```
> If omitted, `src/lib/config/env.ts` automatically falls back to `VERCEL_PROJECT_PRODUCTION_URL` or `VERCEL_URL` over HTTPS.

### Optional Server-Only Variables (Required ONLY for Username Login & Scheduled Cron)

```bash
npx vercel env add SUPABASE_SERVICE_ROLE_KEY production
npx vercel env add CRON_SECRET production
```

Never prefix `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, or `CRON_SECRET` with `NEXT_PUBLIC_`.

To confirm configured variable names without printing secret values:

```bash
npx vercel env ls
```

---

## 4. Deploy to Production

```bash
npx vercel --prod
```

After deployment succeeds, inspect the returned HTTPS URL and immediately configure your Supabase Auth Redirect URLs (`DATABASE_SETUP.md`).
