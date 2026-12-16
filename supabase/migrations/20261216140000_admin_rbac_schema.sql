-- Phase 7 Migration 1: Enterprise Admin Control Centre Schema, RBAC Matrix, Moderation Cases,
-- Appeals, Append-Only Audit Logs, Platform Settings, Feature Flags, Privacy Requests & Ops Logs.
-- Strictly additive migration preserving all Phase 1-6 user data and tables.

-- ---------------------------------------------------------------------------
-- 1. Extend Existing Enums Safely (Committed before functions reference values)
-- ---------------------------------------------------------------------------
ALTER TYPE public.report_reason_type ADD VALUE IF NOT EXISTS 'doxxing';
ALTER TYPE public.report_reason_type ADD VALUE IF NOT EXISTS 'fake_account';
ALTER TYPE public.report_reason_type ADD VALUE IF NOT EXISTS 'impersonation';
ALTER TYPE public.report_reason_type ADD VALUE IF NOT EXISTS 'non_consensual';

ALTER TYPE public.vybe_notification_type ADD VALUE IF NOT EXISTS 'announcement';
ALTER TYPE public.vybe_notification_type ADD VALUE IF NOT EXISTS 'moderation_notice';
ALTER TYPE public.vybe_notification_type ADD VALUE IF NOT EXISTS 'appeal_update';

-- ---------------------------------------------------------------------------
-- 2. Extend private_profiles for Account Lifecycle & Privilege Enforcement
-- ---------------------------------------------------------------------------
ALTER TABLE public.private_profiles
  DROP CONSTRAINT IF EXISTS private_profiles_account_status_check;

ALTER TABLE public.private_profiles
  ADD CONSTRAINT private_profiles_account_status_check
    CHECK (account_status IN ('active', 'suspended', 'banned', 'deletion_requested'));

ALTER TABLE public.private_profiles
  ADD COLUMN IF NOT EXISTS suspended_until timestamptz,
  ADD COLUMN IF NOT EXISTS suspension_reason text,
  ADD COLUMN IF NOT EXISTS banned_at timestamptz,
  ADD COLUMN IF NOT EXISTS ban_reason text,
  ADD COLUMN IF NOT EXISTS posting_restricted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS commenting_restricted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS messaging_restricted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS dating_restricted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS force_reauth_after timestamptz;

CREATE INDEX IF NOT EXISTS idx_private_profiles_status
  ON public.private_profiles (account_status, updated_at DESC);

-- ---------------------------------------------------------------------------
-- 3. Extend reports & message_reports for Full Case Triage & Evidence Snapshots
-- ---------------------------------------------------------------------------
ALTER TABLE public.reports
  ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'normal'
    CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  ADD COLUMN IF NOT EXISTS case_status text NOT NULL DEFAULT 'pending'
    CHECK (case_status IN ('pending', 'in_review', 'escalated', 'resolved', 'dismissed')),
  ADD COLUMN IF NOT EXISTS assigned_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reported_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS resolved_at timestamptz,
  ADD COLUMN IF NOT EXISTS resolution_reason text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DROP TRIGGER IF EXISTS trg_reports_updated_at ON public.reports;
CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_reports_case_queue
  ON public.reports (case_status, priority, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reports_reported_user
  ON public.reports (reported_user_id, created_at DESC);

ALTER TABLE public.message_reports
  ADD COLUMN IF NOT EXISTS evidence_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS case_status text NOT NULL DEFAULT 'pending'
    CHECK (case_status IN ('pending', 'in_review', 'escalated', 'resolved', 'dismissed')),
  ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'high'
    CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  ADD COLUMN IF NOT EXISTS assigned_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS resolved_at timestamptz,
  ADD COLUMN IF NOT EXISTS resolution_reason text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DROP TRIGGER IF EXISTS trg_message_reports_updated_at ON public.message_reports;
CREATE TRIGGER trg_message_reports_updated_at
  BEFORE UPDATE ON public.message_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_message_reports_queue
  ON public.message_reports (case_status, created_at DESC);

-- ---------------------------------------------------------------------------
-- 4. Enterprise Role-Based Access Control (RBAC) Tables & Matrix Seed
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_roles (
  role_key text PRIMARY KEY CHECK (
    role_key IN ('super_admin', 'platform_admin', 'moderator', 'support_agent', 'analyst')
  ),
  display_name text NOT NULL,
  description text NOT NULL,
  hierarchy_rank integer NOT NULL,
  is_system boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  permission_key text PRIMARY KEY,
  category text NOT NULL,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_role_permission_matrix (
  role_key text NOT NULL REFERENCES public.admin_roles(role_key) ON DELETE CASCADE,
  permission_key text NOT NULL REFERENCES public.role_permissions(permission_key) ON DELETE CASCADE,
  PRIMARY KEY (role_key, permission_key)
);

CREATE TABLE IF NOT EXISTS public.admin_assignments (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role_key text NOT NULL REFERENCES public.admin_roles(role_key),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'revoked')),
  extra_permissions text[] NOT NULL DEFAULT ARRAY[]::text[],
  revoked_permissions text[] NOT NULL DEFAULT ARRAY[]::text[],
  assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_admin_assignments_updated_at ON public.admin_assignments;
CREATE TRIGGER trg_admin_assignments_updated_at
  BEFORE UPDATE ON public.admin_assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.admin_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  role_key text NOT NULL REFERENCES public.admin_roles(role_key),
  extra_permissions text[] NOT NULL DEFAULT ARRAY[]::text[],
  invited_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  invite_reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_invitations_email_status
  ON public.admin_invitations (lower(email), status);

-- Seed system roles
INSERT INTO public.admin_roles (role_key, display_name, description, hierarchy_rank, is_system) VALUES
  ('super_admin', 'Super Admin', 'Full platform ownership, admin role management, security settings, and sensitive investigations.', 100, true),
  ('platform_admin', 'Platform Admin', 'Operational control over users, content, reports, communities, events, and announcements.', 80, true),
  ('moderator', 'Moderator', 'Reviews reported content, removes violating posts/confessions, issues warnings, and escalates serious cases.', 60, true),
  ('support_agent', 'Support Agent', 'Reviews user support/privacy requests and permitted account metadata with resolution notes.', 40, true),
  ('analyst', 'Analyst', 'Read-only access to aggregated growth, engagement, and moderation analytics.', 20, true)
ON CONFLICT (role_key) DO NOTHING;

-- Seed granular permissions
INSERT INTO public.role_permissions (permission_key, category, description) VALUES
  ('users.view', 'Users', 'View user directory and non-secret profile summaries'),
  ('users.view_email', 'Users', 'Inspect account email for authorized support and admin workflows'),
  ('users.warn', 'Users', 'Issue formal warnings to user accounts'),
  ('users.suspend', 'Users', 'Apply or lift temporary account suspensions'),
  ('users.ban', 'Users', 'Permanently ban policy-violating accounts'),
  ('users.restore', 'Users', 'Restore suspended or mistakenly banned accounts'),
  ('users.restrict', 'Users', 'Restrict specific posting, commenting, messaging, or dating privileges'),
  ('users.delete_request', 'Users', 'Initiate documented account deletion requests'),
  ('users.notes', 'Users', 'Read and append internal administrative account notes'),
  ('posts.view', 'Content', 'Search and view platform posts, comments, and stories'),
  ('posts.remove', 'Content', 'Remove policy-violating posts, comments, and stories'),
  ('posts.restore', 'Content', 'Restore mistakenly removed posts and comments'),
  ('confessions.moderate', 'Moderation', 'Review and moderate anonymous confession content (identity redacted)'),
  ('confessions.investigate_author', 'Investigations', 'Elevated safety access to confession authorship with mandatory case ID and audit log'),
  ('dating.moderate', 'Dating', 'Monitor dating metrics and restrict abusive dating accounts'),
  ('messaging.safety_view', 'Messaging Safety', 'Review user-submitted reported message snapshots'),
  ('messaging.investigate_context', 'Messaging Safety', 'Elevated safety access to conversation excerpt around a reported incident'),
  ('communities.manage', 'Communities', 'Manage Campus Circles and community moderator privileges'),
  ('events.manage', 'Events', 'Cancel policy-violating campus events and manage safety'),
  ('reports.review', 'Moderation', 'Inspect report queues, evidence, and add moderator notes'),
  ('reports.resolve', 'Moderation', 'Resolve, dismiss, or escalate moderation reports'),
  ('appeals.review', 'Appeals', 'Review user moderation appeals and original case history'),
  ('appeals.resolve', 'Appeals', 'Approve or reject user appeals and restore privileges'),
  ('notifications.publish', 'Communications', 'Draft, schedule, and publish official platform announcements'),
  ('analytics.view', 'Analytics', 'View aggregated platform engagement and growth analytics'),
  ('analytics.export', 'Analytics', 'Export non-sensitive aggregated analytics CSV/JSON summaries'),
  ('admins.manage', 'Governance', 'Invite, suspend, or revoke administrative team accounts'),
  ('roles.assign', 'Governance', 'Assign roles and granular permission overrides within authority'),
  ('settings.manage', 'System', 'Modify non-secret platform configuration, limits, and feature flags'),
  ('audit_logs.view', 'Compliance', 'Inspect append-only administrative audit logs'),
  ('privacy_requests.manage', 'Compliance', 'Process deletion, export, correction, and privacy complaint tickets'),
  ('operations.view', 'Operations', 'View application errors, database health, and expired content cleanup status')
ON CONFLICT (permission_key) DO NOTHING;

-- Seed Super Admin (all permissions)
INSERT INTO public.admin_role_permission_matrix (role_key, permission_key)
SELECT 'super_admin', permission_key FROM public.role_permissions
ON CONFLICT DO NOTHING;

-- Seed Platform Admin (all except admins.manage, roles.assign, settings.manage security ownership, confessions.investigate_author optional)
INSERT INTO public.admin_role_permission_matrix (role_key, permission_key)
SELECT 'platform_admin', permission_key FROM public.role_permissions
WHERE permission_key NOT IN ('admins.manage', 'roles.assign', 'settings.manage', 'confessions.investigate_author')
ON CONFLICT DO NOTHING;

-- Seed Moderator
INSERT INTO public.admin_role_permission_matrix (role_key, permission_key)
SELECT 'moderator', permission_key FROM public.role_permissions
WHERE permission_key IN (
  'users.view', 'users.warn', 'users.suspend', 'users.restrict', 'users.notes',
  'posts.view', 'posts.remove', 'posts.restore',
  'confessions.moderate', 'dating.moderate', 'messaging.safety_view',
  'communities.manage', 'events.manage',
  'reports.review', 'reports.resolve', 'appeals.review', 'analytics.view'
)
ON CONFLICT DO NOTHING;

-- Seed Support Agent
INSERT INTO public.admin_role_permission_matrix (role_key, permission_key)
SELECT 'support_agent', permission_key FROM public.role_permissions
WHERE permission_key IN (
  'users.view', 'users.view_email', 'users.notes',
  'reports.review', 'appeals.review', 'privacy_requests.manage'
)
ON CONFLICT DO NOTHING;

-- Seed Analyst
INSERT INTO public.admin_role_permission_matrix (role_key, permission_key)
SELECT 'analyst', permission_key FROM public.role_permissions
WHERE permission_key IN ('analytics.view', 'analytics.export')
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- 5. Moderation Cases, Restrictions, Appeals, Notes & Investigation Logs
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_user_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_admin_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  note text NOT NULL CHECK (char_length(trim(note)) >= 2 AND char_length(note) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_user_notes_user
  ON public.admin_user_notes (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.user_restrictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action_type text NOT NULL CHECK (
    action_type IN ('warning', 'suspension', 'ban', 'privilege_restriction', 'restore')
  ),
  restrictions_applied jsonb NOT NULL DEFAULT '{}'::jsonb,
  reason text NOT NULL CHECK (char_length(trim(reason)) >= 3 AND char_length(reason) <= 600),
  expires_at timestamptz,
  issued_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  lifted_at timestamptz,
  lifted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  lift_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_restrictions_user
  ON public.user_restrictions (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.moderation_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid REFERENCES public.reports(id) ON DELETE SET NULL,
  message_report_id uuid REFERENCES public.message_reports(id) ON DELETE SET NULL,
  actor_admin_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  target_type text NOT NULL,
  target_id text NOT NULL,
  action_taken text NOT NULL,
  reason text NOT NULL CHECK (char_length(trim(reason)) >= 3 AND char_length(reason) <= 600),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_moderation_actions_actor
  ON public.moderation_actions (actor_admin_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_moderation_actions_report
  ON public.moderation_actions (report_id, message_report_id);

CREATE TABLE IF NOT EXISTS public.moderator_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid REFERENCES public.reports(id) ON DELETE CASCADE,
  message_report_id uuid REFERENCES public.message_reports(id) ON DELETE CASCADE,
  appeal_id uuid,
  author_admin_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  note text NOT NULL CHECK (char_length(trim(note)) >= 2 AND char_length(note) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_moderator_notes_refs
  ON public.moderator_notes (report_id, message_report_id, appeal_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.moderation_appeals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  restriction_id uuid REFERENCES public.user_restrictions(id) ON DELETE SET NULL,
  report_id uuid REFERENCES public.reports(id) ON DELETE SET NULL,
  original_actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  original_decision text NOT NULL,
  original_reason text,
  user_justification text NOT NULL CHECK (char_length(trim(user_justification)) >= 10 AND char_length(user_justification) <= 1200),
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'in_review', 'escalated', 'approved', 'rejected')
  ),
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decision_reason text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_moderation_appeals_updated_at ON public.moderation_appeals;
CREATE TRIGGER trg_moderation_appeals_updated_at
  BEFORE UPDATE ON public.moderation_appeals
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_moderation_appeals_status
  ON public.moderation_appeals (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.confession_investigation_access_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  confession_id uuid REFERENCES public.confessions(id) ON DELETE SET NULL,
  comment_id uuid REFERENCES public.confession_comments(id) ON DELETE SET NULL,
  case_id text NOT NULL CHECK (char_length(trim(case_id)) >= 3 AND char_length(case_id) <= 80),
  reason text NOT NULL CHECK (char_length(trim(reason)) >= 10 AND char_length(reason) <= 600),
  admin_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.message_evidence_access_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_report_id uuid NOT NULL REFERENCES public.message_reports(id) ON DELETE CASCADE,
  admin_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  access_scope text NOT NULL CHECK (access_scope IN ('snapshot', 'thread_context')),
  reason text NOT NULL CHECK (char_length(trim(reason)) >= 5 AND char_length(reason) <= 600),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 6. Append-Only Admin Audit Logs, Announcements, Settings, Flags, Privacy & Ops
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_admin_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text,
  reason text NOT NULL,
  before_state jsonb,
  after_state jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created
  ON public.admin_audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_actor_action
  ON public.admin_audit_logs (actor_admin_id, action, created_at DESC);

-- Prevent ANY update or delete on admin_audit_logs (strict append-only immutability)
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'admin_audit_logs is strictly append-only and cannot be modified or deleted.';
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.admin_audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.admin_audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_mutation();

CREATE TABLE IF NOT EXISTS public.platform_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(trim(title)) >= 3 AND char_length(title) <= 120),
  body text NOT NULL CHECK (char_length(trim(body)) >= 5 AND char_length(body) <= 800),
  category text NOT NULL CHECK (category IN (
    'Platform Updates',
    'Maintenance',
    'Community Guidelines',
    'New Features',
    'Safety Notices'
  )),
  target_audience text NOT NULL DEFAULT 'all' CHECK (
    target_audience IN ('all', 'active', 'dating_opt_in', 'policy_affected')
  ),
  status text NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'scheduled', 'published', 'unpublished')
  ),
  scheduled_for timestamptz,
  published_at timestamptz,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_platform_announcements_updated_at ON public.platform_announcements;
CREATE TRIGGER trg_platform_announcements_updated_at
  BEFORE UPDATE ON public.platform_announcements
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.platform_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  category text NOT NULL CHECK (category IN ('platform', 'community', 'user', 'rate_limits')),
  description text NOT NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.feature_flags (
  flag_key text PRIMARY KEY,
  label text NOT NULL,
  description text NOT NULL,
  is_enabled boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.platform_settings (key, value, category, description) VALUES
  ('platform_name', '"VYBE"'::jsonb, 'platform', 'Public platform brand name'),
  ('platform_tagline', '"Your Campus. Your People. Your Story."'::jsonb, 'platform', 'Platform tagline displayed in headers and announcements'),
  ('maintenance_banner', '{"enabled": false, "message": ""}'::jsonb, 'platform', 'Optional non-blocking maintenance banner shown to users'),
  ('community_guidelines_summary', '"Be respectful, keep posts text-first, never share private addresses or non-consensual details."'::jsonb, 'community', 'Summary displayed across posting and confession modals'),
  ('max_post_chars', '1000'::jsonb, 'community', 'Maximum character limit for campus feed posts'),
  ('max_confession_chars', '700'::jsonb, 'community', 'Maximum character limit for anonymous confessions'),
  ('default_profile_visibility', '"everyone"'::jsonb, 'user', 'Default profile visibility on account initialization'),
  ('minimum_dating_age', '18'::jsonb, 'user', 'Hard minimum adult eligibility age for dating discovery'),
  ('rate_limit_posts_per_hour', '12'::jsonb, 'rate_limits', 'Maximum feed posts per user per hour'),
  ('rate_limit_confessions_per_day', '8'::jsonb, 'rate_limits', 'Maximum confessions per user per day'),
  ('rate_limit_follow_requests_per_hour', '30'::jsonb, 'rate_limits', 'Maximum follow requests per user per hour'),
  ('rate_limit_message_requests_per_day', '15'::jsonb, 'rate_limits', 'Maximum unsolicited message requests per user per day')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.feature_flags (flag_key, label, description, is_enabled) VALUES
  ('registration_enabled', 'New User Registrations', 'Allow new accounts to register via Supabase Auth', true),
  ('stories_enabled', 'Text-Only Stories', 'Enable 24h gradient text stories creation and tray', true),
  ('circles_enabled', 'Campus Circles', 'Enable interest-based communities and circle posts', true),
  ('events_enabled', 'Campus Events', 'Enable public meetup listings and RSVPs', true),
  ('dating_enabled', 'Dating Discovery (18+)', 'Enable 18+ opt-in swiping, Secret Admirers, and Crush Lab', true),
  ('confessions_enabled', 'Anonymous Confessions', 'Enable anonymous campus confessions and replies', true),
  ('following_enabled', 'Following & Connections', 'Enable follow and private follow request workflows', true),
  ('messaging_enabled', 'Private Text Messaging', 'Enable real-time 1:1 conversations and message requests', true)
ON CONFLICT (flag_key) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.privacy_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  request_type text NOT NULL CHECK (
    request_type IN ('account_deletion', 'data_export', 'privacy_complaint', 'data_correction')
  ),
  details text,
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'in_review', 'completed', 'rejected')
  ),
  assigned_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolution_notes text,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_privacy_requests_updated_at ON public.privacy_requests;
CREATE TRIGGER trg_privacy_requests_updated_at
  BEFORE UPDATE ON public.privacy_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_privacy_requests_status
  ON public.privacy_requests (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.application_error_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL,
  severity text NOT NULL DEFAULT 'error' CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  error_code text,
  message text NOT NULL,
  context jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved')),
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_app_errors_status_created
  ON public.application_error_events (status, severity, created_at DESC);

-- Backfill existing deletion_requested users into privacy_requests cleanly
INSERT INTO public.privacy_requests (requester_id, request_type, details, status)
SELECT pp.user_id, 'account_deletion', 'Existing account deletion request migrated into compliance queue.', 'pending'
FROM public.private_profiles pp
WHERE pp.account_status = 'deletion_requested'
  AND NOT EXISTS (
    SELECT 1 FROM public.privacy_requests pr
    WHERE pr.requester_id = pp.user_id AND pr.request_type = 'account_deletion'
  );
