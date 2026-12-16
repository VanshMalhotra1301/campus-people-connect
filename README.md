# VYBE — Independent Student Social & Dating Platform

> **"Your Campus. Your People. Your Story."**

VYBE is an independent, student-focused social networking and dating application designed around the **Midnight Romance** dark palette (plus a **Light Rose** light theme).

**Current Status:** **Production-Ready Release (Phases 1–8 Complete)**  
VYBE is not affiliated with or managed by any university. Any eligible user (18+ self-declared for dating opt-in) can register with an ordinary email address and password — with **no university email verification or institutional approval required**.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack, TypeScript strict mode, `src/proxy.ts`)
- **Backend & Real-Time:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL with Row Level Security (RLS), Private Supabase Realtime channels
- **Text-First Media Model:** Built-in gradient/SVG avatar styles (`public/branding/`), bundled SVG stickers (`public/icons/`), zero user-uploaded binary storage dependency
- **UI & Styling:** React 19, Tailwind CSS v4, Radix UI primitives, shadcn/ui conventions
- **Animations & Icons:** Motion (`motion/react`), Lucide React
- **Forms & Validation:** React Hook Form, Zod, `@hookform/resolvers`
- **Testing & CI:** Vitest, ESLint, GitHub Actions (`.github/workflows/ci.yml`), Vercel Cron (`/api/cron/cleanup`)

---

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and set your Supabase Project URL and Publishable Key (`BACKEND_MODE=supabase` or `BACKEND_MODE=demo`). Never commit `.env.local` or place secrets in `NEXT_PUBLIC_*` variables.

3. **Supabase Email Auth Setting:**
   In your Supabase Dashboard, navigate to **Authentication → Providers → Email** and disable **Confirm email** so new signups receive an immediate authenticated session without email OTP/confirmation delays.

4. **Database Migrations (`supabase/migrations/`):**
   ```bash
   npx supabase db push --remote=<your-db-url> --dry-run
   npx supabase db push --remote=<your-db-url>
   ```

5. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

6. **Run Quality, Unit Tests & Production Build:**
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```

---

## Available Routes

- **Public & Status Routes:** `/`, `/unauthorized`, `/suspended`, 404/global error boundaries
- **Authentication:** `/login`, `/signup`, `/forgot-password`, `/auth/reset-password`
- **Onboarding (Protected):** `/onboarding` (10-step profile setup wizard)
- **Profiles & Safety Settings (Protected):** `/profile`, `/profile/[username]`, `/settings`, `/settings/account`, `/settings/profile`, `/settings/privacy`, `/settings/messaging`, `/settings/notifications`, `/settings/followers`
- **Social, Confessions, Stories, Explore & Communities (Protected):** `/home` (For You, Following, Latest, Trending, text posts, hashtags, polls, comments, reactions, bookmarks), `/confessions` (pseudonymous confession wall, anonymous comments & replies, reactions, polls, bookmarks), `/stories`, `/explore`, `/search`, `/notifications`, `/activity`, `/circles`, `/events`
- **Dating & Real-Time Text Messaging (Protected):** `/discover`, `/discover/profile/[username]`, `/matches`, `/crush-lab`, `/secret-admirers`, `/dating/preferences`, `/dating/likes`, `/messages`, `/messages/[conversationId]`, `/message-requests`
- **Master Admin Control Centre (RBAC Protected — `/admin`):**
  - `/admin` (Command Centre), `/admin/users`, `/admin/users/[id]`
  - `/admin/moderation`, `/admin/reports`, `/admin/appeals`, `/admin/messaging`
  - `/admin/social`, `/admin/content/posts`, `/admin/content/confessions`, `/admin/content/comments`, `/admin/content/stories`, `/admin/content/circles`, `/admin/content/events`
  - `/admin/dating`, `/admin/announcements`, `/admin/analytics`
  - `/admin/administrators`, `/admin/roles`, `/admin/audit-logs`, `/admin/settings`, `/admin/operations`, `/admin/privacy`

---

## Trusted Super Admin Bootstrap (Phase 7)

VYBE **never** grants administrative roles automatically on signup or via email domains. To promote an existing verified Supabase Auth user to `super_admin` via a trusted Postgres connection:

```bash
# Supply DATABASE_URL via your local shell session (never commit credentials)
npm run admin:bootstrap -- --user-id <AUTH_USER_UUID> --reason "Initial Super Admin bootstrap"
# Or by email:
npm run admin:bootstrap -- --email "owner@example.com" --reason "Initial Super Admin bootstrap"
```

After bootstrapping a `super_admin`, additional staff (`platform_admin`, `moderator`, `support_agent`, `analyst`) can be invited and assigned directly inside `/admin/administrators`.

---

## Backend Modes (`BACKEND_MODE`)

- **`supabase` (Default & Enforced in Production):** Uses `@supabase/ssr` cookie-backed sessions, PostgreSQL tables with strict RLS, text-first social/dating/messaging/stories architecture, and RBAC-verified `SECURITY DEFINER` admin RPCs. When `NODE_ENV === "production"`, demo mode is completely disabled and missing Supabase env vars fail closed (`HTTP 503`).
- **`demo` (Local Dev/Test Only):** Isolated local browser demo auth & storage provider for offline UI evaluation when `NODE_ENV !== "production"`.

---

## Operations & Deployment Documentation

- [`DEPLOYMENT.md`](./DEPLOYMENT.md) — End-to-end production release runbook
- [`VERCEL_SETUP.md`](./VERCEL_SETUP.md) — Vercel CLI linking, env configuration, and Cron setup
- [`GITHUB_SETUP.md`](./GITHUB_SETUP.md) — GitHub remote workflow and CI checks
- [`DATABASE_SETUP.md`](./DATABASE_SETUP.md) — Supabase migrations, Auth URLs, and Super Admin bootstrap
- [`SECURITY.md`](./SECURITY.md) — Security architecture, RLS boundaries, and key rotation
- [`PRODUCTION_CHECKLIST.md`](./PRODUCTION_CHECKLIST.md) — Pre-launch and post-deploy verification checklist
- [`TROUBLESHOOTING.md`](./TROUBLESHOOTING.md) — Common build, auth, cron, and deployment fixes
