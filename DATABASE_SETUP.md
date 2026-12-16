# VYBE Database & Supabase Setup Guide

VYBE runs on PostgreSQL managed by Supabase using additive, version-controlled SQL migrations inside `supabase/migrations/`.

---

## 1. Migration Inventory (`supabase/migrations/`)

1. `20261216103000_user_profiles_and_roles.sql` — Profiles, `private_profiles`, interests, prompts, privacy settings, roles, blocks, consents, auth user signup trigger.
2. `20261216103100_social_feed_and_polls.sql` — Posts, comments, reactions, bookmarks, hashtags, polls.
3. `20261216103200_confessions_polls_and_safety.sql` — Anonymous confessions, isolated authorship tables, confession comments/reactions, reports.
4. `20261216103300_rls_and_storage_policies.sql` — Baseline RLS policies across all social/profile tables.
5. `20261216110000_dating_engine_schema.sql` & `20261216110100_dating_rls_and_matching.sql` — Dating preferences, swipes, transactional mutual match RPC, secret likes, compliments, blind matches.
6. `20261216120000_messaging_text_first_schema.sql` & `20261216120100_messaging_rls_realtime_and_rpcs.sql` — Text-first migration audit cleanup, private conversations, members, requests, messages, reactions, message reports, private Realtime authorization.
7. `20261216130000_phase6_social_core_schema.sql` & `20261216130100_phase6_rls_and_rpcs.sql` — Following/follow requests, Close Friends, 24h text Stories, Notifications Centre, Campus Circles, Campus Events, universal search helpers.
8. `20261216140000_admin_rbac_schema.sql`, `20261216140100_admin_rbac_rls_and_rpcs.sql`, `20261216140200_admin_audit_fk_immutability.sql`, `20261216150000_fix_multitable_triggers.sql`, `20261216150100_concurrency_and_index_hardening.sql` — Admin roles, granular permissions, appeals, restrictions, investigations, announcements, settings, feature flags, privacy requests, error logs, append-only audit triggers, multi-table trigger safety, concurrency locks, performance indexes, and admin RPCs.

---

## 2. Applying Migrations Safely

Never run `supabase db reset` on the remote production project. Always preview first:

```bash
npx supabase db push --remote="$DATABASE_URL" --dry-run
npx supabase db push --remote="$DATABASE_URL"
```

Regenerate TypeScript definitions after any additive migration:

```bash
npx supabase gen types typescript --remote="$DATABASE_URL" > src/lib/supabase/database.types.ts
```

---

## 3. Required Supabase Dashboard Configuration for Production

Once your Vercel URL (`https://<your-domain>.vercel.app`) is live, verify these settings in the Supabase Dashboard:

1. **Authentication → URL Configuration:**
   - **Site URL:** `https://<your-domain>.vercel.app`
   - **Redirect URLs:**
     - `https://<your-domain>.vercel.app/auth/reset-password`
     - `https://<your-domain>.vercel.app/**`
     - `http://localhost:3000/auth/reset-password` (for local development)
2. **Authentication → Providers → Email:**
   - **Confirm email:** Disabled (matches VYBE's open student registration without university verification or OTP blockers).
   - **Minimum password length:** `8`+.
3. **Database → Replication / Realtime:**
   - Ensure Realtime is enabled and `realtime.messages` RLS governs private chat & notification channels.

---

## 4. Trusted Super Admin Bootstrap

Run from a trusted environment with direct `DATABASE_URL` access:

```bash
npm run admin:bootstrap -- --email "owner@example.com" --reason "Production Super Admin bootstrap"
```
