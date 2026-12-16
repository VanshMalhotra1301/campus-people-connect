# VYBE Security Architecture & Operational Policy

## 1. Environment & Credential Boundaries
- **Public Browser Config (`NEXT_PUBLIC_*`):** Contains only `NEXT_PUBLIC_APP_*`, `NEXT_PUBLIC_DEFAULT_THEME`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Never expose private tokens or passwords here.
- **Server-Only Secrets:** `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, and `DATABASE_URL` (CLI only) are never imported in `"use client"` components and never committed to Git.
- **Fail-Closed Production Mode:** `src/lib/config/env.ts` forces `supabase` mode whenever `NODE_ENV === "production"`. `src/lib/supabase/proxy.ts` refuses unconfigured production protected/API requests with HTTP `503` instead of falling back to local demo accounts.

---

## 2. Authentication, Sessions & Transport Security
- **Cookie-Backed SSR Sessions:** Powered by `@supabase/ssr` across `src/proxy.ts`, `src/lib/supabase/server.ts`, and `src/app/api/auth/*`. No production auth tokens are stored in `localStorage`.
- **Anti-Enumeration:** Login errors return generic `"Invalid login credentials."`; password reset returns generic acceptance wording; optional username-to-email resolution runs exclusively server-side via `resolve_login_email`.
- **HTTP Security Headers (`next.config.ts`) & Private Caching (`src/lib/supabase/proxy.ts`):**
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Cache-Control: private, no-store, max-age=0` on protected student, admin, and API responses.

---

## 3. PostgreSQL Row Level Security & Privacy Guarantees
- **RLS Everywhere:** Every table in `public` has RLS enabled.
- **Account Enforcement:** Suspended or banned accounts (`private_profiles.account_status IN ('suspended', 'banned')`) are blocked at both `proxy.ts` redirect boundaries and database write triggers (`enforce_user_write_restrictions`), and routed to `/suspended`.
- **Anonymous Confessions:** `confessions` and `confession_comments` store pseudonyms only. Authorship mappings (`confession_authorship`, `confession_comment_authorship`) cannot be read by ordinary users and require elevated `confessions.investigate_author` permission with mandatory Case ID, rationale, and permanent audit logging (`confession_investigation_access_logs`).
- **One-Sided Secret Crushes:** `secret_likes` never reveals pending senders to recipients via queries or notifications until a reciprocal like triggers a mutual match.
- **Private Messaging:** Protected by participant membership checks, block enforcement, private Supabase Realtime channels (`realtime.messages`), and bounded (+/-3 message) reported safety excerpt inspection (`admin_inspect_reported_message_context`).

---

## 4. Administrative RBAC Governance
- Five distinct roles (`super_admin`, `platform_admin`, `moderator`, `support_agent`, `analyst`) stored in `admin_assignments` + `admin_role_permission_matrix`.
- Zero automatic or domain-based admin promotion on registration. Initial `super_admin` is provisioned explicitly via `scripts/bootstrap-super-admin.mjs`.
- `admin_audit_logs` is append-only (`prevent_audit_log_mutation()` trigger blocks `UPDATE` and `DELETE`).

---

## 5. Incident Response & Key Rotation
If any credential is ever suspected exposed:
1. Rotate the Supabase publishable/service keys and database password immediately in the Supabase Dashboard.
2. Rotate `CRON_SECRET` via `vercel env rm` / `vercel env add`.
3. Update `.env.local` and redeploy `vercel --prod`.
4. Review `admin_audit_logs` and `confession_investigation_access_logs` in `/admin/audit-logs`.
