# VYBE Architecture — Phase 3

## 1. Hybrid Clean Architecture (`supabase` + `demo` Isolation)

VYBE keeps UI components independent from raw SQL or PostgREST queries through layered repositories and services, controlled by `BACKEND_MODE` (`supabase` vs. `demo`):

1. **Authentication & SSR Session Proxy (`src/proxy.ts`, `src/lib/supabase/`):**
   - `@supabase/ssr` manages cookie-based sessions across Next.js 16 `proxy.ts`, Server Route Handlers (`/api/auth/login`, `/api/auth/logout`), and browser clients (`createBrowserClient`).
   - Protected routes redirect unauthenticated requests server-side via `src/proxy.ts` when `BACKEND_MODE=supabase`.
   - Username-based login (when enabled with server-only `SUPABASE_SERVICE_ROLE_KEY`) resolves emails strictly server-side via `resolve_login_email` (`REVOKE ALL FROM PUBLIC, anon, authenticated`), preventing email enumeration.
2. **Versioned PostgreSQL Migrations (`supabase/migrations/`):**
   - `20261216103000_user_profiles_and_roles.sql`: User profiles, `private_profiles`, `interests`, `profile_interests`, `profile_prompts`, `profile_media`, `user_privacy_settings`, `user_roles`, `user_blocks`, `user_consents`, security helpers, and `handle_new_auth_user` signup trigger.
   - `20261216103100_social_feed_and_polls.sql`: `posts`, `post_media`, `post_comments`, `post_reactions`, `post_bookmarks`, `hashtags`, `post_hashtags`, and feed/cursor indexes.
   - `20261216103200_confessions_polls_and_safety.sql`: `confessions`, `confession_authorship`, `confession_comments`, `confession_comment_authorship`, `confession_reactions`, `confession_bookmarks`, `polls`, `poll_options`, `poll_votes`, `reports`, `content_moderation_status`, and `SECURITY DEFINER` anonymous RPCs.
   - `20261216103300_rls_and_storage_policies.sql`: Enables RLS across all 28 `public` tables, defines granular ownership/visibility/blocking policies, creates private buckets (`avatars`, `post-media`, `confession-media`), and enforces folder-scoped storage RLS.
3. **Strict Anonymous Confession Architecture:**
   - `confessions` and `confession_comments` contain **no** `author_user_id` columns.
   - Authorship mappings live solely in `confession_authorship` and `confession_comment_authorship`, accessible exclusively to moderators (`is_moderator(auth.uid())`).
   - Creation and feed queries execute via `SECURITY DEFINER` PostgreSQL RPCs (`create_anonymous_confession`, `create_anonymous_confession_comment`, `get_confession_feed`) returning only generated pseudonyms (`Anonymous Rose #142`).
4. **Private Storage & Free-Plan Optimization (`src/repositories/media/`, `src/services/media/`):**
   - Client-side Canvas resizing & WebP/AVIF compression before upload.
   - Bucket limits: `avatars` (2 MB), `post-media` (5 MB), `confession-media` (5 MB).
   - Private bucket reads use cached signed URLs (`createSignedUrl`) + lazy image loading + cursor-based keyset pagination across feeds.

---

## 2. Repository & Service Layers (`src/`)

```text
src/
├── proxy.ts                                   # Next.js 16 session refresh & server route protection
├── lib/supabase/
│   ├── client.ts                              # @supabase/ssr browser client
│   ├── server.ts                              # @supabase/ssr server client (async cookies)
│   ├── proxy.ts                               # Session verification middleware helper
│   └── database.types.ts                      # Generated TypeScript definitions from remote schema
├── repositories/
│   ├── auth/supabase-auth.repository.ts
│   ├── profiles/supabase-profile.repository.ts
│   ├── posts/supabase-post.repository.ts
│   ├── comments/supabase-comment.repository.ts
│   ├── reactions/supabase-reaction.repository.ts
│   ├── confessions/supabase-confession.repository.ts
│   ├── media/supabase-storage.adapter.ts
│   └── reports/supabase-report.repository.ts
└── services/
    ├── auth/
    ├── profiles/
    ├── feed/feed.service.ts
    ├── confessions/confession.service.ts
    ├── media/media.service.ts
    └── moderation/report-block.service.ts
```

---

## 3. Phases 4–7 Extensions (Dating, Text Messaging, Core Social & Master Admin RBAC)

- **Text-First Social & Messaging (Phases 5–6):**
  - Replaced user-uploaded media in posts, confessions, and stories with text-first formats, gradient/SVG avatar styles (`public/branding/`), bundled SVG stickers, Supabase Realtime private channels (`Broadcast` typing + `Presence`), following graphs (`follows`, `follow_requests`), expiring 24h text `stories`, `close_friends`, `campus_circles`, `campus_events`, and unified `notifications`.
- **Opt-In Dating Engine (Phase 4):**
  - Requires `age_confirmed_18_plus` + explicit opt-in via `dating_preferences`. Deterministic server-side matching RPCs prevent self-matches, blocks, and one-sided `secret_likes` exposure.
- **Master Admin Control Centre & RBAC (Phase 7):**
  - **Migrations:** `20261216140000_admin_rbac_schema.sql` & `20261216140100_admin_rbac_rls_and_rpcs.sql`.
  - **5 Roles & 32 Permissions:** `super_admin`, `platform_admin`, `moderator`, `support_agent`, `analyst` stored in `admin_roles`, `role_permissions`, `admin_role_permission_matrix`, and `admin_assignments` (protected by RLS + `REVOKE ALL` / `SECURITY DEFINER` verification).
  - **Server Gating (`src/lib/admin/server-auth.ts`, `src/components/admin/admin-permission-gate.tsx`, `src/app/api/admin/export/route.ts`):** Every `/admin/**` page and export route verifies `@supabase/ssr` `supabase.auth.getUser()` and `admin_get_my_session` server-side.
  - **Immutable Audit & Safe Investigations:** `admin_audit_logs` prevents `UPDATE` and `DELETE` via PostgreSQL trigger `prevent_audit_log_mutation()`. Anonymous confession author lookups require `confessions.investigate_author`, mandatory Case ID, justification, and append to `confession_investigation_access_logs`. Reported chat inspection only reads +/-3 excerpt messages around the reported message ID via `admin_inspect_reported_message_context`.

---

## 4. Phase 8 Productionization Layer (Vercel + GitHub Actions)

- **Strict Production Isolation (`src/lib/config/env.ts`, `src/lib/supabase/proxy.ts`):** Forces `"supabase"` backend mode whenever `NODE_ENV === "production"`, fails closed with `HTTP 503` on missing env configuration, enforces `Cache-Control: private, no-store, max-age=0` on protected/API routes, and redirects suspended/banned sessions cleanly to `/suspended`.
- **Resilience & Security Headers (`next.config.ts`, `src/app/global-error.tsx`, `/unauthorized`, `/suspended`):** Root + route error boundaries, HTTP hardening headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`), and `metadataBase` HTTPS resolution (`VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` / `NEXT_PUBLIC_APP_URL`).
- **Scheduled Maintenance (`vercel.json`, `src/app/api/cron/cleanup/route.ts`):** Daily Vercel Cron (`0 3 * * *`) protected by `Authorization: Bearer <CRON_SECRET>` invoking `cleanup_expired_stories()` and lifting expired suspensions cleanly via `SUPABASE_SERVICE_ROLE_KEY`.
