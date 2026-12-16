-- Phase 7 Migration 2: Strict RBAC Security Helpers, Enforcement Triggers, RLS Policies & Admin Control Centre RPCs

-- ===========================================================================
-- 1. ENABLE RLS ON EVERY NEW PHASE 7 ADMINISTRATIVE TABLE
-- ===========================================================================
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_role_permission_matrix ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_user_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_restrictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderator_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_appeals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.confession_investigation_access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_evidence_access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.privacy_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_error_events ENABLE ROW LEVEL SECURITY;

-- ===========================================================================
-- 2. TRUSTED RBAC HELPER FUNCTIONS & AUDIT LOGGER
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.get_admin_role(p_uid uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT aa.role_key
  FROM public.admin_assignments aa
  JOIN public.private_profiles pp ON pp.user_id = aa.user_id
  WHERE aa.user_id = p_uid
    AND aa.status = 'active'
    AND pp.account_status = 'active'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_admin_permissions(p_uid uuid)
RETURNS text[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH active_assign AS (
    SELECT aa.role_key, aa.extra_permissions, aa.revoked_permissions
    FROM public.admin_assignments aa
    JOIN public.private_profiles pp ON pp.user_id = aa.user_id
    WHERE aa.user_id = p_uid
      AND aa.status = 'active'
      AND pp.account_status = 'active'
    LIMIT 1
  ),
  combined AS (
    SELECT m.permission_key
    FROM active_assign a
    JOIN public.admin_role_permission_matrix m ON m.role_key = a.role_key
    UNION
    SELECT unnest(a.extra_permissions) AS permission_key
    FROM active_assign a
  )
  SELECT COALESCE(array_agg(DISTINCT c.permission_key ORDER BY c.permission_key), ARRAY[]::text[])
  FROM combined c
  WHERE NOT (c.permission_key = ANY(COALESCE((SELECT revoked_permissions FROM active_assign), ARRAY[]::text[])));
$$;

CREATE OR REPLACE FUNCTION public.has_admin_permission(
  p_uid uuid,
  p_permission text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p_permission = ANY(public.get_admin_permissions(p_uid));
$$;

CREATE OR REPLACE FUNCTION public.require_admin_permission(p_permission text)
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required for administrative access.';
  END IF;
  IF NOT public.has_admin_permission(v_uid, p_permission) THEN
    RAISE EXCEPTION 'Permission denied: requires "%".', p_permission;
  END IF;
  RETURN v_uid;
END;
$$;

-- Upgrade existing is_moderator helper to recognize Phase 7 RBAC roles while preserving legacy moderator role
CREATE OR REPLACE FUNCTION public.is_moderator(uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.get_admin_role(uid) IN ('super_admin', 'platform_admin', 'moderator')
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = uid AND ur.role = 'moderator'
    );
$$;

-- Upgrade is_dating_eligible to enforce dating_restricted and active status
CREATE OR REPLACE FUNCTION public.is_dating_eligible(uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.private_profiles pp ON pp.user_id = p.id
    JOIN public.user_privacy_settings ups ON ups.user_id = p.id
    JOIN public.dating_preferences dp ON dp.user_id = p.id
    WHERE p.id = uid
      AND pp.age_confirmed_18_plus = true
      AND pp.account_status = 'active'
      AND pp.dating_restricted = false
      AND (p.age IS NULL OR p.age >= 18)
      AND ups.profile_visibility <> 'hidden'
      AND ups.dating_discovery_visible = true
      AND dp.dating_enabled = true
      AND dp.is_paused = false
      AND dp.discovery_mode IN ('dating', 'both')
  );
$$;

CREATE OR REPLACE FUNCTION public.internal_append_audit_log(
  p_actor_admin_id uuid,
  p_action text,
  p_target_type text,
  p_target_id text,
  p_reason text,
  p_before_state jsonb DEFAULT NULL,
  p_after_state jsonb DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
BEGIN
  INSERT INTO public.admin_audit_logs (
    actor_admin_id,
    action,
    target_type,
    target_id,
    reason,
    before_state,
    after_state,
    metadata
  ) VALUES (
    p_actor_admin_id,
    p_action,
    p_target_type,
    p_target_id,
    COALESCE(NULLIF(trim(p_reason), ''), 'Administrative action recorded'),
    p_before_state,
    p_after_state,
    COALESCE(p_metadata, '{}'::jsonb)
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- ===========================================================================
-- 3. SAFETY ENFORCEMENT & EVIDENCE SNAPSHOT TRIGGERS
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.capture_message_report_snapshot()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_msg record;
BEGIN
  SELECT m.id, m.conversation_id, m.sender_id, m.message_type, m.content, m.created_at
  INTO v_msg
  FROM public.messages m
  WHERE m.id = NEW.message_id;

  IF FOUND THEN
    NEW.evidence_snapshot := jsonb_build_object(
      'messageId', v_msg.id,
      'conversationId', v_msg.conversation_id,
      'senderId', v_msg.sender_id,
      'messageType', v_msg.message_type,
      'contentExcerpt', left(COALESCE(v_msg.content, ''), 1200),
      'messageCreatedAt', v_msg.created_at,
      'capturedAt', now()
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_message_reports_snapshot ON public.message_reports;
CREATE TRIGGER trg_message_reports_snapshot
  BEFORE INSERT OR UPDATE OF message_id ON public.message_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.capture_message_report_snapshot();

-- Automatically populate reported_user_id for non-anonymous entities while NEVER linking anonymous confession authors
CREATE OR REPLACE FUNCTION public.populate_reported_user_on_report()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.reported_user_id IS NULL THEN
    IF NEW.target_type = 'profile' THEN
      NEW.reported_user_id := NEW.target_id;
    ELSIF NEW.target_type = 'post' THEN
      SELECT user_id INTO NEW.reported_user_id FROM public.posts WHERE id = NEW.target_id;
    ELSIF NEW.target_type = 'comment' THEN
      SELECT user_id INTO NEW.reported_user_id FROM public.post_comments WHERE id = NEW.target_id;
    ELSIF NEW.target_type = 'story' THEN
      SELECT user_id INTO NEW.reported_user_id FROM public.stories WHERE id = NEW.target_id;
    ELSIF NEW.target_type = 'circle_post' THEN
      SELECT user_id INTO NEW.reported_user_id FROM public.circle_posts WHERE id = NEW.target_id;
    ELSIF NEW.target_type = 'circle_comment' THEN
      SELECT user_id INTO NEW.reported_user_id FROM public.circle_comments WHERE id = NEW.target_id;
    ELSIF NEW.target_type = 'event' THEN
      SELECT organizer_id INTO NEW.reported_user_id FROM public.events WHERE id = NEW.target_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reports_populate_owner ON public.reports;
CREATE TRIGGER trg_reports_populate_owner
  BEFORE INSERT ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.populate_reported_user_on_report();

-- Enforce user restrictions, suspensions, bans & feature flags on user-generated mutations
CREATE OR REPLACE FUNCTION public.enforce_user_write_restrictions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid;
  v_pp record;
  v_flag text;
  v_flag_enabled boolean := true;
BEGIN
  v_uid := CASE
    WHEN TG_TABLE_NAME IN ('posts', 'post_comments', 'stories', 'circle_posts', 'circle_comments') THEN NEW.user_id
    WHEN TG_TABLE_NAME = 'messages' THEN NEW.sender_id
    WHEN TG_TABLE_NAME = 'conversation_requests' THEN NEW.sender_id
    WHEN TG_TABLE_NAME = 'follow_requests' THEN NEW.requester_id
    ELSE auth.uid()
  END;

  IF v_uid IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT account_status, suspended_until, posting_restricted, commenting_restricted, messaging_restricted
  INTO v_pp
  FROM public.private_profiles
  WHERE user_id = v_uid;

  IF FOUND THEN
    -- Automatically restore expired temporary suspensions
    IF v_pp.account_status = 'suspended' AND v_pp.suspended_until IS NOT NULL AND v_pp.suspended_until <= now() THEN
      UPDATE public.private_profiles
      SET account_status = 'active',
          suspended_until = NULL,
          suspension_reason = NULL
      WHERE user_id = v_uid;
      v_pp.account_status := 'active';
    END IF;

    IF v_pp.account_status IN ('suspended', 'banned') THEN
      RAISE EXCEPTION 'Your account is currently % and cannot perform this action.', v_pp.account_status;
    END IF;

    IF TG_TABLE_NAME IN ('posts', 'stories', 'circle_posts') AND v_pp.posting_restricted THEN
      RAISE EXCEPTION 'Posting privileges are temporarily restricted on your account.';
    END IF;

    IF TG_TABLE_NAME IN ('post_comments', 'circle_comments') AND v_pp.commenting_restricted THEN
      RAISE EXCEPTION 'Commenting privileges are temporarily restricted on your account.';
    END IF;

    IF TG_TABLE_NAME IN ('messages', 'conversation_requests') AND v_pp.messaging_restricted THEN
      RAISE EXCEPTION 'Messaging privileges are temporarily restricted on your account.';
    END IF;
  END IF;

  v_flag := CASE
    WHEN TG_TABLE_NAME = 'stories' THEN 'stories_enabled'
    WHEN TG_TABLE_NAME IN ('circle_posts', 'circle_comments') THEN 'circles_enabled'
    WHEN TG_TABLE_NAME IN ('messages', 'conversation_requests') THEN 'messaging_enabled'
    WHEN TG_TABLE_NAME = 'follow_requests' THEN 'following_enabled'
    ELSE NULL
  END;

  IF v_flag IS NOT NULL THEN
    SELECT is_enabled INTO v_flag_enabled FROM public.feature_flags WHERE flag_key = v_flag;
    IF v_flag_enabled = false THEN
      RAISE EXCEPTION 'This platform feature is temporarily disabled by administrators.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_posts_enforce_restrictions ON public.posts;
CREATE TRIGGER trg_posts_enforce_restrictions
  BEFORE INSERT ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_user_write_restrictions();

DROP TRIGGER IF EXISTS trg_post_comments_enforce_restrictions ON public.post_comments;
CREATE TRIGGER trg_post_comments_enforce_restrictions
  BEFORE INSERT ON public.post_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_user_write_restrictions();

DROP TRIGGER IF EXISTS trg_stories_enforce_restrictions ON public.stories;
CREATE TRIGGER trg_stories_enforce_restrictions
  BEFORE INSERT ON public.stories
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_user_write_restrictions();

DROP TRIGGER IF EXISTS trg_circle_posts_enforce_restrictions ON public.circle_posts;
CREATE TRIGGER trg_circle_posts_enforce_restrictions
  BEFORE INSERT ON public.circle_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_user_write_restrictions();

DROP TRIGGER IF EXISTS trg_circle_comments_enforce_restrictions ON public.circle_comments;
CREATE TRIGGER trg_circle_comments_enforce_restrictions
  BEFORE INSERT ON public.circle_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_user_write_restrictions();

DROP TRIGGER IF EXISTS trg_messages_enforce_restrictions ON public.messages;
CREATE TRIGGER trg_messages_enforce_restrictions
  BEFORE INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_user_write_restrictions();

-- ===========================================================================
-- 4. STRICT RLS POLICIES ON ALL PHASE 7 TABLES
-- ===========================================================================
DROP POLICY IF EXISTS admin_roles_select_admin ON public.admin_roles;
CREATE POLICY admin_roles_select_admin ON public.admin_roles
  FOR SELECT TO authenticated
  USING (public.get_admin_role(auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS role_permissions_select_admin ON public.role_permissions;
CREATE POLICY role_permissions_select_admin ON public.role_permissions
  FOR SELECT TO authenticated
  USING (public.get_admin_role(auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS admin_matrix_select_admin ON public.admin_role_permission_matrix;
CREATE POLICY admin_matrix_select_admin ON public.admin_role_permission_matrix
  FOR SELECT TO authenticated
  USING (public.get_admin_role(auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS admin_assignments_select_permitted ON public.admin_assignments;
CREATE POLICY admin_assignments_select_permitted ON public.admin_assignments
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), 'admins.manage')
  );

DROP POLICY IF EXISTS admin_invitations_select_permitted ON public.admin_invitations;
CREATE POLICY admin_invitations_select_permitted ON public.admin_invitations
  FOR SELECT TO authenticated
  USING (public.has_admin_permission(auth.uid(), 'admins.manage'));

DROP POLICY IF EXISTS admin_user_notes_select_permitted ON public.admin_user_notes;
CREATE POLICY admin_user_notes_select_permitted ON public.admin_user_notes
  FOR SELECT TO authenticated
  USING (public.has_admin_permission(auth.uid(), 'users.notes'));

DROP POLICY IF EXISTS user_restrictions_select_own_or_admin ON public.user_restrictions;
CREATE POLICY user_restrictions_select_own_or_admin ON public.user_restrictions
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), 'users.view')
  );

DROP POLICY IF EXISTS moderation_actions_select_mod ON public.moderation_actions;
CREATE POLICY moderation_actions_select_mod ON public.moderation_actions
  FOR SELECT TO authenticated
  USING (
    public.has_admin_permission(auth.uid(), 'reports.review')
    OR public.has_admin_permission(auth.uid(), 'appeals.review')
  );

DROP POLICY IF EXISTS moderator_notes_select_mod ON public.moderator_notes;
CREATE POLICY moderator_notes_select_mod ON public.moderator_notes
  FOR SELECT TO authenticated
  USING (
    public.has_admin_permission(auth.uid(), 'reports.review')
    OR public.has_admin_permission(auth.uid(), 'appeals.review')
  );

DROP POLICY IF EXISTS moderation_appeals_select_own_or_reviewer ON public.moderation_appeals;
CREATE POLICY moderation_appeals_select_own_or_reviewer ON public.moderation_appeals
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), 'appeals.review')
  );

DROP POLICY IF EXISTS moderation_appeals_insert_own ON public.moderation_appeals;
CREATE POLICY moderation_appeals_insert_own ON public.moderation_appeals
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS confession_investigation_logs_select_audit ON public.confession_investigation_access_logs;
CREATE POLICY confession_investigation_logs_select_audit ON public.confession_investigation_access_logs
  FOR SELECT TO authenticated
  USING (public.has_admin_permission(auth.uid(), 'audit_logs.view'));

DROP POLICY IF EXISTS msg_evidence_logs_select_audit ON public.message_evidence_access_logs;
CREATE POLICY msg_evidence_logs_select_audit ON public.message_evidence_access_logs
  FOR SELECT TO authenticated
  USING (public.has_admin_permission(auth.uid(), 'audit_logs.view'));

DROP POLICY IF EXISTS admin_audit_logs_select_audit ON public.admin_audit_logs;
CREATE POLICY admin_audit_logs_select_audit ON public.admin_audit_logs
  FOR SELECT TO authenticated
  USING (public.has_admin_permission(auth.uid(), 'audit_logs.view'));

DROP POLICY IF EXISTS platform_announcements_select_permitted ON public.platform_announcements;
CREATE POLICY platform_announcements_select_permitted ON public.platform_announcements
  FOR SELECT TO authenticated
  USING (
    status = 'published'
    OR public.has_admin_permission(auth.uid(), 'notifications.publish')
  );

DROP POLICY IF EXISTS platform_settings_select_auth ON public.platform_settings;
CREATE POLICY platform_settings_select_auth ON public.platform_settings
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS feature_flags_select_auth ON public.feature_flags;
CREATE POLICY feature_flags_select_auth ON public.feature_flags
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS privacy_requests_select_own_or_admin ON public.privacy_requests;
CREATE POLICY privacy_requests_select_own_or_admin ON public.privacy_requests
  FOR SELECT TO authenticated
  USING (
    requester_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), 'privacy_requests.manage')
  );

DROP POLICY IF EXISTS privacy_requests_insert_own ON public.privacy_requests;
CREATE POLICY privacy_requests_insert_own ON public.privacy_requests
  FOR INSERT TO authenticated
  WITH CHECK (requester_id = auth.uid());

DROP POLICY IF EXISTS app_error_events_select_ops ON public.application_error_events;
CREATE POLICY app_error_events_select_ops ON public.application_error_events
  FOR SELECT TO authenticated
  USING (public.has_admin_permission(auth.uid(), 'operations.view'));

-- Also update message_reports SELECT so authorized messaging safety moderators can inspect reported snapshots
DROP POLICY IF EXISTS message_reports_select_safety ON public.message_reports;
CREATE POLICY message_reports_select_safety ON public.message_reports
  FOR SELECT TO authenticated
  USING (
    reporter_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), 'messaging.safety_view')
  );

-- ===========================================================================
-- 5. RBAC SESSION & COMMAND CENTRE ANALYTICS RPCS
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.admin_get_my_session()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((
    SELECT jsonb_build_object(
      'isAdmin', true,
      'userId', aa.user_id,
      'roleKey', aa.role_key,
      'displayName', ar.display_name,
      'hierarchyRank', ar.hierarchy_rank,
      'status', aa.status,
      'permissions', public.get_admin_permissions(aa.user_id)
    )
    FROM public.admin_assignments aa
    JOIN public.admin_roles ar ON ar.role_key = aa.role_key
    JOIN public.private_profiles pp ON pp.user_id = aa.user_id
    WHERE aa.user_id = auth.uid()
      AND aa.status = 'active'
      AND pp.account_status = 'active'
    LIMIT 1
  ), jsonb_build_object(
    'isAdmin', false,
    'userId', auth.uid(),
    'roleKey', null,
    'displayName', null,
    'hierarchyRank', 0,
    'status', null,
    'permissions', '[]'::jsonb
  ));
$$;

CREATE OR REPLACE FUNCTION public.admin_get_command_centre(p_days integer DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_days integer := GREATEST(1, LEAST(COALESCE(p_days, 30), 365));
  v_role text;
  v_perms text[];
  v_start timestamptz := now() - make_interval(days => v_days);
  v_can_view_audit boolean;
  v_can_view_reports boolean;
  v_can_view_ops boolean;
  v_metrics jsonb;
  v_series jsonb;
  v_live jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  v_role := public.get_admin_role(v_uid);
  IF v_role IS NULL THEN
    RAISE EXCEPTION 'Administrative access required.';
  END IF;
  v_perms := public.get_admin_permissions(v_uid);

  v_can_view_audit := 'audit_logs.view' = ANY(v_perms);
  v_can_view_reports := 'reports.review' = ANY(v_perms);
  v_can_view_ops := 'operations.view' = ANY(v_perms);

  SELECT jsonb_build_object(
    'totalUsers', (SELECT COUNT(*)::int FROM public.profiles),
    'activeUsersToday', (
      SELECT COUNT(DISTINCT actor_id)::int FROM (
        SELECT user_id AS actor_id FROM public.posts WHERE created_at >= CURRENT_DATE
        UNION ALL SELECT user_id FROM public.post_comments WHERE created_at >= CURRENT_DATE
        UNION ALL SELECT sender_id FROM public.messages WHERE created_at >= CURRENT_DATE
        UNION ALL SELECT user_id FROM public.stories WHERE created_at >= CURRENT_DATE
      ) a
    ),
    'activeUsersWeek', (
      SELECT COUNT(DISTINCT actor_id)::int FROM (
        SELECT user_id AS actor_id FROM public.posts WHERE created_at >= now() - interval '7 days'
        UNION ALL SELECT user_id FROM public.post_comments WHERE created_at >= now() - interval '7 days'
        UNION ALL SELECT sender_id FROM public.messages WHERE created_at >= now() - interval '7 days'
        UNION ALL SELECT user_id FROM public.stories WHERE created_at >= now() - interval '7 days'
      ) a2
    ),
    'newRegistrationsToday', (SELECT COUNT(*)::int FROM public.profiles WHERE created_at >= CURRENT_DATE),
    'newRegistrationsMonth', (SELECT COUNT(*)::int FROM public.profiles WHERE created_at >= now() - interval '30 days'),
    'suspendedAccounts', (SELECT COUNT(*)::int FROM public.private_profiles WHERE account_status = 'suspended'),
    'bannedAccounts', (SELECT COUNT(*)::int FROM public.private_profiles WHERE account_status = 'banned'),
    'pendingReports', (
      (SELECT COUNT(*)::int FROM public.reports WHERE case_status IN ('pending', 'in_review', 'escalated'))
      + (SELECT COUNT(*)::int FROM public.message_reports WHERE case_status IN ('pending', 'in_review', 'escalated'))
    ),
    'resolvedReports', (
      (SELECT COUNT(*)::int FROM public.reports WHERE case_status IN ('resolved', 'dismissed'))
      + (SELECT COUNT(*)::int FROM public.message_reports WHERE case_status IN ('resolved', 'dismissed'))
    ),
    'pendingAppeals', (SELECT COUNT(*)::int FROM public.moderation_appeals WHERE status IN ('pending', 'in_review', 'escalated')),
    'pendingPrivacyRequests', (SELECT COUNT(*)::int FROM public.privacy_requests WHERE status IN ('pending', 'in_review')),
    'totalPosts', (SELECT COUNT(*)::int FROM public.posts WHERE deleted_at IS NULL),
    'totalConfessions', (SELECT COUNT(*)::int FROM public.confessions WHERE status = 'published'),
    'activeDatingProfiles', (SELECT COUNT(*)::int FROM public.dating_preferences dp JOIN public.private_profiles pp ON pp.user_id = dp.user_id WHERE dp.dating_enabled = true AND dp.is_paused = false AND pp.account_status = 'active' AND pp.dating_restricted = false),
    'totalMatches', (SELECT COUNT(*)::int FROM public.matches WHERE status = 'active'),
    'activeConversations', (SELECT COUNT(*)::int FROM public.conversations WHERE status = 'active'),
    'messagesInPeriod', (SELECT COUNT(*)::int FROM public.messages WHERE created_at >= v_start AND deleted_at IS NULL),
    'activeCircles', (SELECT COUNT(*)::int FROM public.circles),
    'upcomingEvents', (SELECT COUNT(*)::int FROM public.events WHERE status = 'scheduled' AND event_date >= CURRENT_DATE)
  ) INTO v_metrics;

  WITH days AS (
    SELECT generate_series(
      (CURRENT_DATE - make_interval(days => LEAST(v_days - 1, 89)))::date,
      CURRENT_DATE,
      interval '1 day'
    )::date AS d
  )
  SELECT jsonb_agg(jsonb_build_object(
    'date', to_char(days.d, 'YYYY-MM-DD'),
    'registrations', (SELECT COUNT(*)::int FROM public.profiles p WHERE p.created_at::date = days.d),
    'posts', (SELECT COUNT(*)::int FROM public.posts po WHERE po.created_at::date = days.d AND po.deleted_at IS NULL),
    'confessions', (SELECT COUNT(*)::int FROM public.confessions c WHERE c.created_at::date = days.d),
    'matches', (SELECT COUNT(*)::int FROM public.matches m WHERE m.matched_at::date = days.d),
    'messages', (SELECT COUNT(*)::int FROM public.messages ms WHERE ms.created_at::date = days.d AND ms.deleted_at IS NULL),
    'reports', (SELECT COUNT(*)::int FROM public.reports rp WHERE rp.created_at::date = days.d)
  ) ORDER BY days.d ASC)
  INTO v_series
  FROM days;

  SELECT jsonb_build_object(
    'latestRegistrations', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'userId', p.id,
        'username', p.username,
        'displayName', p.display_name,
        'createdAt', p.created_at
      ) ORDER BY p.created_at DESC), '[]'::jsonb)
      FROM (SELECT * FROM public.profiles ORDER BY created_at DESC LIMIT 5) p
    ),
    'latestReports', CASE WHEN v_can_view_reports THEN (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', r.id,
        'targetType', r.target_type,
        'reason', r.reason,
        'priority', r.priority,
        'caseStatus', r.case_status,
        'createdAt', r.created_at
      ) ORDER BY r.created_at DESC), '[]'::jsonb)
      FROM (SELECT * FROM public.reports ORDER BY created_at DESC LIMIT 6) r
    ) ELSE '[]'::jsonb END,
    'recentModerationActions', CASE WHEN v_can_view_reports THEN (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', ma.id,
        'targetType', ma.target_type,
        'actionTaken', ma.action_taken,
        'reason', ma.reason,
        'actorUsername', prof.username,
        'createdAt', ma.created_at
      ) ORDER BY ma.created_at DESC), '[]'::jsonb)
      FROM (SELECT * FROM public.moderation_actions ORDER BY created_at DESC LIMIT 6) ma
      LEFT JOIN public.profiles prof ON prof.id = ma.actor_admin_id
    ) ELSE '[]'::jsonb END,
    'recentAuditLogs', CASE WHEN v_can_view_audit THEN (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', al.id,
        'action', al.action,
        'targetType', al.target_type,
        'reason', al.reason,
        'actorUsername', prof.username,
        'createdAt', al.created_at
      ) ORDER BY al.created_at DESC), '[]'::jsonb)
      FROM (SELECT * FROM public.admin_audit_logs ORDER BY created_at DESC LIMIT 6) al
      LEFT JOIN public.profiles prof ON prof.id = al.actor_admin_id
    ) ELSE '[]'::jsonb END,
    'recentErrors', CASE WHEN v_can_view_ops THEN (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', er.id,
        'source', er.source,
        'severity', er.severity,
        'message', er.message,
        'status', er.status,
        'createdAt', er.created_at
      ) ORDER BY er.created_at DESC), '[]'::jsonb)
      FROM (SELECT * FROM public.application_error_events ORDER BY created_at DESC LIMIT 5) er
    ) ELSE '[]'::jsonb END
  ) INTO v_live;

  RETURN jsonb_build_object(
    'metrics', v_metrics,
    'series', COALESCE(v_series, '[]'::jsonb),
    'live', v_live
  );
END;
$$;

-- ===========================================================================
-- 6. ADVANCED USER MANAGEMENT RPCS
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.admin_list_users(
  p_search text DEFAULT '',
  p_filter text DEFAULT 'all',
  p_limit integer DEFAULT 30,
  p_offset integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('users.view');
  v_can_email boolean := public.has_admin_permission(v_uid, 'users.view_email');
  v_q text := lower(trim(COALESCE(p_search, '')));
  v_lim integer := GREATEST(1, LEAST(p_limit, 100));
  v_off integer := GREATEST(0, COALESCE(p_offset, 0));
  v_items jsonb;
  v_total integer;
BEGIN
  WITH base AS (
    SELECT
      p.id,
      p.username,
      p.display_name,
      p.avatar_path,
      p.followers_count,
      p.following_count,
      p.posts_count,
      p.created_at,
      pp.account_status,
      pp.suspended_until,
      pp.posting_restricted,
      pp.commenting_restricted,
      pp.messaging_restricted,
      pp.dating_restricted,
      ups.profile_visibility,
      dp.dating_enabled,
      CASE WHEN v_can_email THEN au.email ELSE NULL END AS email,
      (
        SELECT COUNT(*)::int FROM public.reports r
        WHERE (r.reported_user_id = p.id OR (r.target_type = 'profile' AND r.target_id = p.id))
      ) AS reports_count,
      (
        SELECT COUNT(*)::int FROM public.user_restrictions ur
        WHERE ur.user_id = p.id
      ) AS moderation_count,
      (SELECT aa.role_key FROM public.admin_assignments aa WHERE aa.user_id = p.id AND aa.status = 'active') AS admin_role,
      au.last_sign_in_at
    FROM public.profiles p
    JOIN public.private_profiles pp ON pp.user_id = p.id
    JOIN public.user_privacy_settings ups ON ups.user_id = p.id
    LEFT JOIN public.dating_preferences dp ON dp.user_id = p.id
    JOIN auth.users au ON au.id = p.id
    WHERE (
      v_q = ''
      OR lower(p.username) LIKE '%' || v_q || '%'
      OR lower(p.display_name) LIKE '%' || v_q || '%'
      OR p.id::text = v_q
      OR (v_can_email AND lower(COALESCE(au.email, '')) LIKE '%' || v_q || '%')
    )
    AND (
      p_filter = 'all'
      OR (p_filter = 'active' AND pp.account_status = 'active')
      OR (p_filter = 'suspended' AND pp.account_status = 'suspended')
      OR (p_filter = 'banned' AND pp.account_status = 'banned')
      OR (p_filter = 'recent' AND p.created_at >= now() - interval '7 days')
      OR (p_filter = 'private' AND ups.profile_visibility <> 'everyone')
      OR (p_filter = 'dating_enabled' AND COALESCE(dp.dating_enabled, false) = true)
      OR (p_filter = 'multi_reported' AND (
        SELECT COUNT(*) FROM public.reports r2
        WHERE r2.reported_user_id = p.id OR (r2.target_type = 'profile' AND r2.target_id = p.id)
      ) >= 2)
      OR (p_filter = 'moderated' AND EXISTS (SELECT 1 FROM public.user_restrictions ur2 WHERE ur2.user_id = p.id))
    )
  )
  SELECT
    (SELECT COUNT(*)::int FROM base),
    COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'userId', b.id,
        'username', b.username,
        'displayName', b.display_name,
        'avatarPath', b.avatar_path,
        'email', b.email,
        'accountStatus', b.account_status,
        'suspendedUntil', b.suspended_until,
        'profileVisibility', b.profile_visibility,
        'datingEnabled', COALESCE(b.dating_enabled, false),
        'followersCount', b.followers_count,
        'postsCount', b.posts_count,
        'reportsCount', b.reports_count,
        'moderationCount', b.moderation_count,
        'adminRole', b.admin_role,
        'restrictions', jsonb_build_object(
          'posting', b.posting_restricted,
          'commenting', b.commenting_restricted,
          'messaging', b.messaging_restricted,
          'dating', b.dating_restricted
        ),
        'lastSignInAt', b.last_sign_in_at,
        'createdAt', b.created_at
      ) ORDER BY
        CASE WHEN p_filter = 'most_active' THEN b.posts_count + b.followers_count ELSE 0 END DESC,
        b.created_at DESC
      )
      FROM (SELECT * FROM base LIMIT v_lim OFFSET v_off) b
    ), '[]'::jsonb)
  INTO v_total, v_items;

  RETURN jsonb_build_object('total', v_total, 'items', v_items);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_get_user_detail(p_target_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('users.view');
  v_can_email boolean := public.has_admin_permission(v_uid, 'users.view_email');
  v_can_notes boolean := public.has_admin_permission(v_uid, 'users.notes');
  v_row record;
  v_notes jsonb := '[]'::jsonb;
  v_restrictions jsonb;
  v_reports jsonb;
BEGIN
  SELECT
    p.*,
    pp.account_status,
    pp.age_confirmed_18_plus,
    pp.suspended_until,
    pp.suspension_reason,
    pp.banned_at,
    pp.ban_reason,
    pp.posting_restricted,
    pp.commenting_restricted,
    pp.messaging_restricted,
    pp.dating_restricted,
    pp.force_reauth_after,
    ups.profile_visibility,
    ups.dating_discovery_visible,
    dp.dating_enabled,
    dp.discovery_mode,
    au.email,
    au.last_sign_in_at,
    au.email_confirmed_at,
    (SELECT aa.role_key FROM public.admin_assignments aa WHERE aa.user_id = p.id AND aa.status = 'active') AS admin_role
  INTO v_row
  FROM public.profiles p
  JOIN public.private_profiles pp ON pp.user_id = p.id
  JOIN public.user_privacy_settings ups ON ups.user_id = p.id
  LEFT JOIN public.dating_preferences dp ON dp.user_id = p.id
  JOIN auth.users au ON au.id = p.id
  WHERE p.id = p_target_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User account not found.';
  END IF;

  IF v_can_notes THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', n.id,
      'note', n.note,
      'authorUsername', ap.username,
      'createdAt', n.created_at
    ) ORDER BY n.created_at DESC), '[]'::jsonb)
    INTO v_notes
    FROM public.admin_user_notes n
    LEFT JOIN public.profiles ap ON ap.id = n.author_admin_id
    WHERE n.user_id = p_target_id;
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', ur.id,
    'actionType', ur.action_type,
    'restrictionsApplied', ur.restrictions_applied,
    'reason', ur.reason,
    'expiresAt', ur.expires_at,
    'liftedAt', ur.lifted_at,
    'liftReason', ur.lift_reason,
    'issuedByUsername', ip.username,
    'createdAt', ur.created_at
  ) ORDER BY ur.created_at DESC), '[]'::jsonb)
  INTO v_restrictions
  FROM public.user_restrictions ur
  LEFT JOIN public.profiles ip ON ip.id = ur.issued_by
  WHERE ur.user_id = p_target_id;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', r.id,
    'targetType', r.target_type,
    'reason', r.reason,
    'caseStatus', r.case_status,
    'priority', r.priority,
    'createdAt', r.created_at
  ) ORDER BY r.created_at DESC), '[]'::jsonb)
  INTO v_reports
  FROM public.reports r
  WHERE r.reported_user_id = p_target_id OR (r.target_type = 'profile' AND r.target_id = p_target_id);

  RETURN jsonb_build_object(
    'account', jsonb_build_object(
      'userId', v_row.id,
      'username', v_row.username,
      'displayName', v_row.display_name,
      'avatarPath', v_row.avatar_path,
      'bio', v_row.bio,
      'collegeName', v_row.college_name,
      'email', CASE WHEN v_can_email THEN v_row.email ELSE NULL END,
      'accountStatus', v_row.account_status,
      'ageConfirmed18Plus', v_row.age_confirmed_18_plus,
      'suspendedUntil', v_row.suspended_until,
      'suspensionReason', v_row.suspension_reason,
      'bannedAt', v_row.banned_at,
      'banReason', v_row.ban_reason,
      'profileVisibility', v_row.profile_visibility,
      'adminRole', v_row.admin_role,
      'lastSignInAt', v_row.last_sign_in_at,
      'createdAt', v_row.created_at,
      'restrictions', jsonb_build_object(
        'posting', v_row.posting_restricted,
        'commenting', v_row.commenting_restricted,
        'messaging', v_row.messaging_restricted,
        'dating', v_row.dating_restricted
      )
    ),
    'socialSummary', jsonb_build_object(
      'followersCount', v_row.followers_count,
      'followingCount', v_row.following_count,
      'postsCount', v_row.posts_count,
      'commentsCount', (SELECT COUNT(*)::int FROM public.post_comments WHERE user_id = p_target_id AND deleted_at IS NULL),
      'storiesCount', (SELECT COUNT(*)::int FROM public.stories WHERE user_id = p_target_id AND deleted_at IS NULL),
      'circlesCount', (SELECT COUNT(*)::int FROM public.circle_members WHERE user_id = p_target_id AND status = 'active'),
      'eventsRsvpCount', (SELECT COUNT(*)::int FROM public.event_rsvps WHERE user_id = p_target_id AND status = 'going')
    ),
    'datingSummary', jsonb_build_object(
      'datingEnabled', COALESCE(v_row.dating_enabled, false),
      'discoveryMode', COALESCE(v_row.discovery_mode::text, 'friendship'),
      'matchesCount', (SELECT COUNT(*)::int FROM public.matches WHERE (user_one_id = p_target_id OR user_two_id = p_target_id) AND status = 'active'),
      'swipesGivenCount', (SELECT COUNT(*)::int FROM public.dating_swipes WHERE actor_id = p_target_id)
    ),
    'restrictionsHistory', v_restrictions,
    'reportHistory', v_reports,
    'notes', v_notes
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_user_action(
  p_target_id uuid,
  p_action text,
  p_reason text,
  p_suspend_days integer DEFAULT 7,
  p_restrictions jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_req_perm text;
  v_clean_reason text := trim(COALESCE(p_reason, ''));
  v_actor_rank integer;
  v_target_rank integer;
  v_before jsonb;
  v_after jsonb;
  v_expires timestamptz;
  v_restr_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;
  IF char_length(v_clean_reason) < 3 THEN
    RAISE EXCEPTION 'A detailed reason (at least 3 characters) is mandatory for every user enforcement action.';
  END IF;
  IF p_target_id = v_uid AND p_action IN ('suspend', 'ban') THEN
    RAISE EXCEPTION 'Administrators cannot suspend or ban their own account.';
  END IF;

  v_req_perm := CASE p_action
    WHEN 'warning' THEN 'users.warn'
    WHEN 'suspend' THEN 'users.suspend'
    WHEN 'ban' THEN 'users.ban'
    WHEN 'restore' THEN 'users.restore'
    WHEN 'lift_suspension' THEN 'users.restore'
    WHEN 'restrict' THEN 'users.restrict'
    WHEN 'force_reauth' THEN 'users.restrict'
    WHEN 'request_deletion' THEN 'users.delete_request'
    ELSE NULL
  END;

  IF v_req_perm IS NULL THEN
    RAISE EXCEPTION 'Unsupported administrative user action: %', p_action;
  END IF;

  PERFORM public.require_admin_permission(v_req_perm);

  -- Hierarchy protection: cannot enforce against an equal/higher active admin (unless self warning? No!)
  SELECT COALESCE(ar.hierarchy_rank, 0) INTO v_actor_rank
  FROM public.admin_assignments aa JOIN public.admin_roles ar ON ar.role_key = aa.role_key
  WHERE aa.user_id = v_uid AND aa.status = 'active';

  SELECT COALESCE(ar.hierarchy_rank, 0) INTO v_target_rank
  FROM public.admin_assignments aa JOIN public.admin_roles ar ON ar.role_key = aa.role_key
  WHERE aa.user_id = p_target_id AND aa.status = 'active';

  IF COALESCE(v_target_rank, 0) >= COALESCE(v_actor_rank, 0) AND p_target_id <> v_uid THEN
    RAISE EXCEPTION 'Cannot perform enforcement actions against an administrator of equal or higher authority.';
  END IF;

  SELECT jsonb_build_object(
    'accountStatus', account_status,
    'postingRestricted', posting_restricted,
    'commentingRestricted', commenting_restricted,
    'messagingRestricted', messaging_restricted,
    'datingRestricted', dating_restricted
  ) INTO v_before
  FROM public.private_profiles
  WHERE user_id = p_target_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target user account does not exist.';
  END IF;

  IF p_action = 'suspend' THEN
    v_expires := now() + make_interval(days => GREATEST(1, LEAST(COALESCE(p_suspend_days, 7), 365)));
    UPDATE public.private_profiles
    SET account_status = 'suspended',
        suspended_until = v_expires,
        suspension_reason = v_clean_reason
    WHERE user_id = p_target_id;
  ELSIF p_action = 'ban' THEN
    UPDATE public.private_profiles
    SET account_status = 'banned',
        banned_at = now(),
        ban_reason = v_clean_reason
    WHERE user_id = p_target_id;
  ELSIF p_action IN ('restore', 'lift_suspension') THEN
    UPDATE public.private_profiles
    SET account_status = 'active',
        suspended_until = NULL,
        suspension_reason = NULL,
        banned_at = NULL,
        ban_reason = NULL,
        posting_restricted = false,
        commenting_restricted = false,
        messaging_restricted = false,
        dating_restricted = false
    WHERE user_id = p_target_id;

    UPDATE public.user_restrictions
    SET lifted_at = now(), lifted_by = v_uid, lift_reason = v_clean_reason
    WHERE user_id = p_target_id AND lifted_at IS NULL;
  ELSIF p_action = 'restrict' THEN
    UPDATE public.private_profiles
    SET posting_restricted = COALESCE((p_restrictions ->> 'posting')::boolean, posting_restricted),
        commenting_restricted = COALESCE((p_restrictions ->> 'commenting')::boolean, commenting_restricted),
        messaging_restricted = COALESCE((p_restrictions ->> 'messaging')::boolean, messaging_restricted),
        dating_restricted = COALESCE((p_restrictions ->> 'dating')::boolean, dating_restricted)
    WHERE user_id = p_target_id;
  ELSIF p_action = 'force_reauth' THEN
    UPDATE public.private_profiles
    SET force_reauth_after = now()
    WHERE user_id = p_target_id;
  ELSIF p_action = 'request_deletion' THEN
    UPDATE public.private_profiles
    SET account_status = 'deletion_requested'
    WHERE user_id = p_target_id;

    INSERT INTO public.privacy_requests (requester_id, request_type, details, status, assigned_to)
    VALUES (p_target_id, 'account_deletion', v_clean_reason, 'in_review', v_uid);
  END IF;

  INSERT INTO public.user_restrictions (
    user_id,
    action_type,
    restrictions_applied,
    reason,
    expires_at,
    issued_by
  ) VALUES (
    p_target_id,
    CASE
      WHEN p_action = 'warning' THEN 'warning'
      WHEN p_action = 'suspend' THEN 'suspension'
      WHEN p_action = 'ban' THEN 'ban'
      WHEN p_action IN ('restore', 'lift_suspension') THEN 'restore'
      ELSE 'privilege_restriction'
    END,
    COALESCE(p_restrictions, '{}'::jsonb),
    v_clean_reason,
    v_expires,
    v_uid
  )
  RETURNING id INTO v_restr_id;

  SELECT jsonb_build_object(
    'accountStatus', account_status,
    'postingRestricted', posting_restricted,
    'commentingRestricted', commenting_restricted,
    'messagingRestricted', messaging_restricted,
    'datingRestricted', dating_restricted
  ) INTO v_after
  FROM public.private_profiles
  WHERE user_id = p_target_id;

  PERFORM public.internal_append_audit_log(
    v_uid,
    'user.' || p_action,
    'user',
    p_target_id::text,
    v_clean_reason,
    v_before,
    v_after,
    jsonb_build_object('restrictionId', v_restr_id)
  );

  PERFORM public.internal_create_notification(
    p_target_id,
    'moderation_notice'::public.vybe_notification_type,
    'social',
    CASE
      WHEN p_action IN ('restore', 'lift_suspension') THEN 'Account access restored'
      WHEN p_action = 'warning' THEN 'Community safety warning'
      ELSE 'Account safety action applied'
    END,
    v_clean_reason,
    '/settings/account',
    NULL,
    NULL,
    'mod_user:' || p_target_id::text || ':' || v_restr_id::text
  );

  RETURN jsonb_build_object('restrictionId', v_restr_id, 'after', v_after);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_add_user_note(
  p_target_id uuid,
  p_note text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('users.notes');
  v_id uuid;
BEGIN
  INSERT INTO public.admin_user_notes (user_id, author_admin_id, note)
  VALUES (p_target_id, v_uid, trim(p_note))
  RETURNING id INTO v_id;

  PERFORM public.internal_append_audit_log(
    v_uid, 'user.note_added', 'user', p_target_id::text, 'Internal administrative note added', NULL, NULL
  );

  RETURN jsonb_build_object('id', v_id);
END;
$$;

-- ===========================================================================
-- 7. MODERATION QUEUE, CONTENT MANAGER, CONFESSION INVESTIGATIONS & APPEALS
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.admin_list_reports_queue(
  p_status text DEFAULT 'all',
  p_target_type text DEFAULT 'all',
  p_priority text DEFAULT 'all',
  p_limit integer DEFAULT 40
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('reports.review');
  v_items jsonb;
BEGIN
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', r.id,
    'targetType', r.target_type,
    'targetId', r.target_id,
    'reason', r.reason,
    'details', r.details,
    'priority', r.priority,
    'caseStatus', r.case_status,
    'reporterUsername', rp.username,
    'reportedUserId', r.reported_user_id,
    'reportedUsername', tup.username,
    'assignedToUsername', ap.username,
    'resolutionReason', r.resolution_reason,
    'createdAt', r.created_at,
    'resolvedAt', r.resolved_at,
    -- Safe content preview: NEVER joins confession_authorship!
    'contentPreview', CASE
      WHEN r.target_type = 'post' THEN (SELECT left(content, 240) FROM public.posts WHERE id = r.target_id)
      WHEN r.target_type = 'comment' THEN (SELECT left(content, 240) FROM public.post_comments WHERE id = r.target_id)
      WHEN r.target_type = 'confession' THEN (SELECT left(content, 240) FROM public.confessions WHERE id = r.target_id)
      WHEN r.target_type = 'confession_comment' THEN (SELECT left(content, 240) FROM public.confession_comments WHERE id = r.target_id)
      WHEN r.target_type = 'story' THEN (SELECT left(text_content, 240) FROM public.stories WHERE id = r.target_id)
      WHEN r.target_type = 'circle_post' THEN (SELECT left(content, 240) FROM public.circle_posts WHERE id = r.target_id)
      WHEN r.target_type = 'event' THEN (SELECT title FROM public.events WHERE id = r.target_id)
      WHEN r.target_type = 'profile' THEN (SELECT COALESCE(display_name || ' (@' || username || ')', '') FROM public.profiles WHERE id = r.target_id)
      ELSE NULL
    END
  ) ORDER BY
    (r.priority = 'urgent') DESC,
    (r.priority = 'high') DESC,
    r.created_at DESC
  ), '[]'::jsonb)
  INTO v_items
  FROM public.reports r
  LEFT JOIN public.profiles rp ON rp.id = r.reporter_user_id
  LEFT JOIN public.profiles tup ON tup.id = r.reported_user_id
  LEFT JOIN public.profiles ap ON ap.id = r.assigned_to
  WHERE (p_status = 'all' OR r.case_status = p_status)
    AND (p_target_type = 'all' OR r.target_type::text = p_target_type)
    AND (p_priority = 'all' OR r.priority = p_priority)
  LIMIT GREATEST(1, LEAST(p_limit, 100));

  RETURN v_items;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_moderate_report(
  p_report_id uuid,
  p_action text,
  p_reason text,
  p_note text DEFAULT NULL,
  p_priority text DEFAULT NULL,
  p_assign_to uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_rep record;
  v_clean_reason text := trim(COALESCE(p_reason, ''));
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;
  IF p_action NOT IN ('assign', 'in_review', 'escalate', 'resolve', 'dismiss', 'remove_content', 'restore_content', 'add_note') THEN
    RAISE EXCEPTION 'Invalid moderation action.';
  END IF;

  IF p_action IN ('resolve', 'dismiss', 'remove_content', 'restore_content', 'escalate') THEN
    PERFORM public.require_admin_permission('reports.resolve');
  ELSE
    PERFORM public.require_admin_permission('reports.review');
  END IF;

  IF char_length(v_clean_reason) < 3 THEN
    RAISE EXCEPTION 'A moderation decision reason is required.';
  END IF;

  SELECT * INTO v_rep FROM public.reports WHERE id = p_report_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Report case not found.';
  END IF;

  IF p_note IS NOT NULL AND char_length(trim(p_note)) >= 2 THEN
    INSERT INTO public.moderator_notes (report_id, author_admin_id, note)
    VALUES (p_report_id, v_uid, trim(p_note));
  END IF;

  IF p_priority IN ('low', 'normal', 'high', 'urgent') THEN
    UPDATE public.reports SET priority = p_priority WHERE id = p_report_id;
  END IF;

  IF p_action = 'assign' THEN
    PERFORM public.require_admin_permission('reports.assign');
    UPDATE public.reports SET assigned_to = COALESCE(p_assign_to, v_uid), case_status = 'in_review' WHERE id = p_report_id;
  ELSIF p_action = 'in_review' THEN
    UPDATE public.reports SET case_status = 'in_review', assigned_to = COALESCE(assigned_to, v_uid) WHERE id = p_report_id;
  ELSIF p_action = 'escalate' THEN
    UPDATE public.reports SET case_status = 'escalated', priority = 'urgent' WHERE id = p_report_id;
  ELSIF p_action = 'dismiss' THEN
    UPDATE public.reports
    SET case_status = 'dismissed', moderation_status = 'active', resolved_by = v_uid, resolved_at = now(), resolution_reason = v_clean_reason
    WHERE id = p_report_id;
  ELSIF p_action = 'resolve' THEN
    UPDATE public.reports
    SET case_status = 'resolved', moderation_status = 'active', resolved_by = v_uid, resolved_at = now(), resolution_reason = v_clean_reason
    WHERE id = p_report_id;
  ELSIF p_action = 'remove_content' THEN
    PERFORM public.require_admin_permission(
      CASE WHEN v_rep.target_type::text LIKE 'confession%' THEN 'confessions.moderate' ELSE 'posts.remove' END
    );
    IF v_rep.target_type = 'post' THEN
      UPDATE public.posts SET moderation_status = 'removed' WHERE id = v_rep.target_id;
    ELSIF v_rep.target_type = 'comment' THEN
      UPDATE public.post_comments SET moderation_status = 'removed' WHERE id = v_rep.target_id;
    ELSIF v_rep.target_type = 'confession' THEN
      UPDATE public.confessions SET moderation_status = 'removed' WHERE id = v_rep.target_id;
    ELSIF v_rep.target_type = 'confession_comment' THEN
      UPDATE public.confession_comments SET moderation_status = 'removed' WHERE id = v_rep.target_id;
    ELSIF v_rep.target_type = 'story' THEN
      UPDATE public.stories SET deleted_at = now() WHERE id = v_rep.target_id;
    ELSIF v_rep.target_type = 'circle_post' THEN
      UPDATE public.circle_posts SET moderation_status = 'removed' WHERE id = v_rep.target_id;
    ELSIF v_rep.target_type = 'circle_comment' THEN
      UPDATE public.circle_comments SET moderation_status = 'removed' WHERE id = v_rep.target_id;
    ELSIF v_rep.target_type = 'event' THEN
      UPDATE public.events SET status = 'cancelled' WHERE id = v_rep.target_id;
    END IF;

    UPDATE public.reports
    SET case_status = 'resolved', moderation_status = 'removed', resolved_by = v_uid, resolved_at = now(), resolution_reason = v_clean_reason
    WHERE id = p_report_id;
  ELSIF p_action = 'restore_content' THEN
    PERFORM public.require_admin_permission('posts.restore');
    IF v_rep.target_type = 'post' THEN
      UPDATE public.posts SET moderation_status = 'active', deleted_at = NULL WHERE id = v_rep.target_id;
    ELSIF v_rep.target_type = 'comment' THEN
      UPDATE public.post_comments SET moderation_status = 'active', deleted_at = NULL WHERE id = v_rep.target_id;
    ELSIF v_rep.target_type = 'confession' THEN
      UPDATE public.confessions SET moderation_status = 'active' WHERE id = v_rep.target_id;
    ELSIF v_rep.target_type = 'confession_comment' THEN
      UPDATE public.confession_comments SET moderation_status = 'active' WHERE id = v_rep.target_id;
    ELSIF v_rep.target_type = 'circle_post' THEN
      UPDATE public.circle_posts SET moderation_status = 'active', deleted_at = NULL WHERE id = v_rep.target_id;
    END IF;
    UPDATE public.reports SET case_status = 'resolved', moderation_status = 'active', resolved_by = v_uid, resolved_at = now(), resolution_reason = v_clean_reason WHERE id = p_report_id;
  END IF;

  INSERT INTO public.moderation_actions (
    report_id, actor_admin_id, target_type, target_id, action_taken, reason
  ) VALUES (
    p_report_id, v_uid, v_rep.target_type::text, v_rep.target_id::text, p_action, v_clean_reason
  );

  PERFORM public.internal_append_audit_log(
    v_uid, 'report.' || p_action, v_rep.target_type::text, v_rep.target_id::text, v_clean_reason, NULL, NULL,
    jsonb_build_object('reportId', p_report_id)
  );

  RETURN jsonb_build_object('ok', true, 'reportId', p_report_id, 'action', p_action);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_content(
  p_kind text,
  p_search text DEFAULT '',
  p_limit integer DEFAULT 40
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_q text := lower(trim(COALESCE(p_search, '')));
  v_lim integer := GREATEST(1, LEAST(p_limit, 100));
  v_items jsonb := '[]'::jsonb;
BEGIN
  IF p_kind = 'confessions' THEN
    PERFORM public.require_admin_permission('confessions.moderate');
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', c.id,
      'kind', 'confession',
      'authorUsername', c.anonymous_display_name,
      'category', c.category,
      'content', c.content,
      'status', c.moderation_status,
      'createdAt', c.created_at
    ) ORDER BY c.created_at DESC), '[]'::jsonb)
    INTO v_items
    FROM (
      SELECT * FROM public.confessions
      WHERE v_q = '' OR lower(content) LIKE '%' || v_q || '%' OR lower(category) LIKE '%' || v_q || '%'
      ORDER BY created_at DESC LIMIT v_lim
    ) c;
    RETURN v_items;
  END IF;

  PERFORM public.require_admin_permission('posts.view');

  IF p_kind = 'posts' THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', po.id,
      'kind', 'post',
      'authorUserId', po.user_id,
      'authorUsername', pr.username,
      'content', po.content,
      'visibility', po.visibility,
      'status', po.moderation_status,
      'deletedAt', po.deleted_at,
      'createdAt', po.created_at
    ) ORDER BY po.created_at DESC), '[]'::jsonb)
    INTO v_items
    FROM (
      SELECT * FROM public.posts
      WHERE v_q = '' OR lower(content) LIKE '%' || v_q || '%'
      ORDER BY created_at DESC LIMIT v_lim
    ) po
    JOIN public.profiles pr ON pr.id = po.user_id;
  ELSIF p_kind = 'comments' THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', pc.id,
      'kind', 'comment',
      'authorUserId', pc.user_id,
      'authorUsername', pr.username,
      'content', pc.content,
      'status', pc.moderation_status,
      'deletedAt', pc.deleted_at,
      'createdAt', pc.created_at
    ) ORDER BY pc.created_at DESC), '[]'::jsonb)
    INTO v_items
    FROM (
      SELECT * FROM public.post_comments
      WHERE v_q = '' OR lower(content) LIKE '%' || v_q || '%'
      ORDER BY created_at DESC LIMIT v_lim
    ) pc
    JOIN public.profiles pr ON pr.id = pc.user_id;
  ELSIF p_kind = 'stories' THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', s.id,
      'kind', 'story',
      'authorUserId', s.user_id,
      'authorUsername', pr.username,
      'content', s.text_content,
      'visibility', s.visibility,
      'status', CASE WHEN s.deleted_at IS NOT NULL THEN 'removed' WHEN s.expires_at <= now() THEN 'expired' ELSE 'active' END,
      'expiresAt', s.expires_at,
      'createdAt', s.created_at
    ) ORDER BY s.created_at DESC), '[]'::jsonb)
    INTO v_items
    FROM (
      SELECT * FROM public.stories
      WHERE v_q = '' OR lower(text_content) LIKE '%' || v_q || '%'
      ORDER BY created_at DESC LIMIT v_lim
    ) s
    JOIN public.profiles pr ON pr.id = s.user_id;
  ELSIF p_kind = 'circles' THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', c.id,
      'kind', 'circle',
      'authorUsername', pr.username,
      'category', c.category,
      'content', c.name || ' — ' || c.description,
      'visibility', c.visibility,
      'membersCount', c.members_count,
      'status', 'active',
      'createdAt', c.created_at
    ) ORDER BY c.created_at DESC), '[]'::jsonb)
    INTO v_items
    FROM public.circles c
    JOIN public.profiles pr ON pr.id = c.created_by
    WHERE v_q = '' OR lower(c.name) LIKE '%' || v_q || '%' OR lower(c.description) LIKE '%' || v_q || '%'
    LIMIT v_lim;
  ELSIF p_kind = 'events' THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', e.id,
      'kind', 'event',
      'authorUsername', pr.username,
      'category', e.category,
      'content', e.title || ' @ ' || e.general_venue || ' (' || e.event_date::text || ')',
      'status', e.status,
      'rsvpCount', e.rsvp_count,
      'createdAt', e.created_at
    ) ORDER BY e.event_date DESC), '[]'::jsonb)
    INTO v_items
    FROM public.events e
    JOIN public.profiles pr ON pr.id = e.organizer_id
    WHERE v_q = '' OR lower(e.title) LIKE '%' || v_q || '%' OR lower(e.general_venue) LIKE '%' || v_q || '%'
    LIMIT v_lim;
  END IF;

  RETURN v_items;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_content_action(
  p_kind text,
  p_target_id uuid,
  p_action text,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_reason text := trim(COALESCE(p_reason, ''));
BEGIN
  IF char_length(v_clean_reason) < 3 THEN
    RAISE EXCEPTION 'A detailed reason is required.';
  END IF;
  IF p_action NOT IN ('remove', 'restore') THEN
    RAISE EXCEPTION 'Invalid content action.';
  END IF;

  IF p_kind IN ('confession', 'confession_comment') THEN
    PERFORM public.require_admin_permission('confessions.moderate');
  ELSIF p_kind = 'event' THEN
    PERFORM public.require_admin_permission('events.manage');
  ELSIF p_action = 'remove' THEN
    PERFORM public.require_admin_permission('posts.remove');
  ELSE
    PERFORM public.require_admin_permission('posts.restore');
  END IF;

  IF p_kind = 'post' THEN
    UPDATE public.posts
    SET moderation_status = CASE WHEN p_action = 'remove' THEN 'removed'::public.moderation_status_type ELSE 'active'::public.moderation_status_type END,
        deleted_at = CASE WHEN p_action = 'restore' THEN NULL ELSE deleted_at END
    WHERE id = p_target_id;
  ELSIF p_kind = 'comment' THEN
    UPDATE public.post_comments
    SET moderation_status = CASE WHEN p_action = 'remove' THEN 'removed'::public.moderation_status_type ELSE 'active'::public.moderation_status_type END
    WHERE id = p_target_id;
  ELSIF p_kind = 'confession' THEN
    UPDATE public.confessions
    SET moderation_status = CASE WHEN p_action = 'remove' THEN 'removed'::public.moderation_status_type ELSE 'active'::public.moderation_status_type END
    WHERE id = p_target_id;
  ELSIF p_kind = 'story' THEN
    UPDATE public.stories
    SET deleted_at = CASE WHEN p_action = 'remove' THEN now() ELSE NULL END
    WHERE id = p_target_id;
  ELSIF p_kind = 'event' THEN
    UPDATE public.events
    SET status = CASE WHEN p_action = 'remove' THEN 'cancelled' ELSE 'scheduled' END
    WHERE id = p_target_id;
  END IF;

  INSERT INTO public.moderation_actions (actor_admin_id, target_type, target_id, action_taken, reason)
  VALUES (v_uid, p_kind, p_target_id::text, p_action, v_clean_reason);

  PERFORM public.internal_append_audit_log(
    v_uid, 'content.' || p_action, p_kind, p_target_id::text, v_clean_reason
  );

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- Restricted Anonymous Confession Investigation (Elevated permission + mandatory Case ID + permanent Audit Log)
CREATE OR REPLACE FUNCTION public.admin_investigate_confession_author(
  p_target_kind text,
  p_target_id uuid,
  p_case_id text,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('confessions.investigate_author');
  v_case text := trim(COALESCE(p_case_id, ''));
  v_reason text := trim(COALESCE(p_reason, ''));
  v_author_id uuid;
  v_prof record;
BEGIN
  IF char_length(v_case) < 3 THEN
    RAISE EXCEPTION 'A formal safety Case ID (at least 3 characters) is mandatory.';
  END IF;
  IF char_length(v_reason) < 10 THEN
    RAISE EXCEPTION 'A detailed investigation justification (at least 10 characters) is mandatory.';
  END IF;

  IF p_target_kind = 'confession' THEN
    SELECT author_user_id INTO v_author_id FROM public.confession_authorship WHERE confession_id = p_target_id;
  ELSIF p_target_kind = 'confession_comment' THEN
    SELECT author_user_id INTO v_author_id FROM public.confession_comment_authorship WHERE comment_id = p_target_id;
  ELSE
    RAISE EXCEPTION 'Invalid investigation target kind.';
  END IF;

  INSERT INTO public.confession_investigation_access_logs (
    confession_id,
    comment_id,
    case_id,
    reason,
    admin_id
  ) VALUES (
    CASE WHEN p_target_kind = 'confession' THEN p_target_id ELSE NULL END,
    CASE WHEN p_target_kind = 'confession_comment' THEN p_target_id ELSE NULL END,
    v_case,
    v_reason,
    v_uid
  );

  PERFORM public.internal_append_audit_log(
    v_uid,
    'confession.authorship_investigated',
    p_target_kind,
    p_target_id::text,
    v_reason,
    NULL,
    NULL,
    jsonb_build_object('caseId', v_case)
  );

  IF v_author_id IS NULL THEN
    RETURN jsonb_build_object('found', false, 'caseId', v_case);
  END IF;

  SELECT id, username, display_name INTO v_prof FROM public.profiles WHERE id = v_author_id;
  RETURN jsonb_build_object(
    'found', true,
    'caseId', v_case,
    'authorUserId', v_prof.id,
    'username', v_prof.username,
    'displayName', v_prof.display_name,
    'loggedAt', now()
  );
END;
$$;

-- User & Admin Appeals Workflows
CREATE OR REPLACE FUNCTION public.submit_moderation_appeal(
  p_restriction_id uuid,
  p_justification text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_restr record;
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;
  SELECT * INTO v_restr FROM public.user_restrictions WHERE id = p_restriction_id AND user_id = v_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Restriction record not found for your account.';
  END IF;

  INSERT INTO public.moderation_appeals (
    user_id, restriction_id, original_actor_id, original_decision, original_reason, user_justification
  ) VALUES (
    v_uid, v_restr.id, v_restr.issued_by, v_restr.action_type, v_restr.reason, trim(p_justification)
  )
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('appealId', v_id, 'status', 'pending');
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_appeals(p_status text DEFAULT 'all')
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.require_admin_permission('appeals.review');

  RETURN COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'id', ma.id,
      'userId', ma.user_id,
      'username', up.username,
      'displayName', up.display_name,
      'originalDecision', ma.original_decision,
      'originalReason', ma.original_reason,
      'originalActorUsername', op.username,
      'userJustification', ma.user_justification,
      'status', ma.status,
      'reviewedByUsername', rp.username,
      'decisionReason', ma.decision_reason,
      'createdAt', ma.created_at,
      'reviewedAt', ma.reviewed_at
    ) ORDER BY (ma.status = 'pending') DESC, ma.created_at DESC)
    FROM public.moderation_appeals ma
    JOIN public.profiles up ON up.id = ma.user_id
    LEFT JOIN public.profiles op ON op.id = ma.original_actor_id
    LEFT JOIN public.profiles rp ON rp.id = ma.reviewed_by
    WHERE p_status = 'all' OR ma.status = p_status
    LIMIT 60
  ), '[]'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_resolve_appeal(
  p_appeal_id uuid,
  p_decision text,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('appeals.resolve');
  v_app record;
  v_clean text := trim(COALESCE(p_reason, ''));
BEGIN
  IF p_decision NOT IN ('approved', 'rejected', 'escalated') THEN
    RAISE EXCEPTION 'Invalid appeal decision.';
  END IF;
  IF char_length(v_clean) < 5 THEN
    RAISE EXCEPTION 'Decision rationale (at least 5 characters) is mandatory.';
  END IF;

  SELECT * INTO v_app FROM public.moderation_appeals WHERE id = p_appeal_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Appeal not found.';
  END IF;

  -- Require explicit escalation or second reviewer when reviewing own earlier decision unless Super Admin with explicit override reason
  IF v_app.original_actor_id = v_uid AND public.get_admin_role(v_uid) <> 'super_admin' AND p_decision <> 'escalated' THEN
    RAISE EXCEPTION 'Original moderator cannot resolve their own enforcement action; escalate to senior review.';
  END IF;

  UPDATE public.moderation_appeals
  SET status = p_decision,
      reviewed_by = v_uid,
      decision_reason = v_clean,
      reviewed_at = now()
  WHERE id = p_appeal_id;

  IF p_decision = 'approved' THEN
    UPDATE public.private_profiles
    SET account_status = 'active',
        suspended_until = NULL,
        suspension_reason = NULL,
        banned_at = NULL,
        ban_reason = NULL,
        posting_restricted = false,
        commenting_restricted = false,
        messaging_restricted = false,
        dating_restricted = false
    WHERE user_id = v_app.user_id;

    UPDATE public.user_restrictions
    SET lifted_at = now(), lifted_by = v_uid, lift_reason = 'Appeal approved: ' || v_clean
    WHERE user_id = v_app.user_id AND lifted_at IS NULL;
  END IF;

  PERFORM public.internal_append_audit_log(
    v_uid, 'appeal.' || p_decision, 'appeal', p_appeal_id::text, v_clean,
    jsonb_build_object('previousStatus', v_app.status),
    jsonb_build_object('status', p_decision)
  );

  PERFORM public.internal_create_notification(
    v_app.user_id,
    'appeal_update'::public.vybe_notification_type,
    'social',
    CASE WHEN p_decision = 'approved' THEN 'Appeal approved — privileges restored' ELSE 'Moderation appeal update' END,
    v_clean,
    '/settings/account',
    NULL,
    NULL,
    'appeal:' || p_appeal_id::text
  );

  RETURN jsonb_build_object('ok', true, 'status', p_decision);
END;
$$;

-- ===========================================================================
-- 8. DATING MANAGEMENT & PRIVACY-PROTECTED MESSAGING SAFETY CONSOLE
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.admin_get_dating_overview(p_search text DEFAULT '')
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_q text := lower(trim(COALESCE(p_search, '')));
BEGIN
  PERFORM public.require_admin_permission('dating.moderate');

  RETURN jsonb_build_object(
    'metrics', jsonb_build_object(
      'activeDatingProfiles', (SELECT COUNT(*)::int FROM public.dating_preferences dp JOIN public.private_profiles pp ON pp.user_id = dp.user_id WHERE dp.dating_enabled = true AND dp.is_paused = false AND pp.account_status = 'active' AND pp.dating_restricted = false),
      'pausedDatingProfiles', (SELECT COUNT(*)::int FROM public.dating_preferences WHERE dating_enabled = true AND is_paused = true),
      'restrictedDatingProfiles', (SELECT COUNT(*)::int FROM public.private_profiles WHERE dating_restricted = true),
      'totalLikesAndSuperLikes', (SELECT COUNT(*)::int FROM public.dating_swipes WHERE action_type IN ('like', 'super_like')),
      'activeMutualMatches', (SELECT COUNT(*)::int FROM public.matches WHERE status = 'active'),
      'datingProfileReports', (SELECT COUNT(*)::int FROM public.reports WHERE target_type = 'profile' AND case_status IN ('pending', 'in_review', 'escalated'))
    ),
    -- Strictly non-secret discovery settings & restriction status; NEVER exposes incoming/secret likes!
    'profiles', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'userId', p.id,
        'username', p.username,
        'displayName', p.display_name,
        'ageConfirmed18Plus', pp.age_confirmed_18_plus,
        'datingEnabled', dp.dating_enabled,
        'isPaused', dp.is_paused,
        'discoveryMode', dp.discovery_mode,
        'datingRestricted', pp.dating_restricted,
        'accountStatus', pp.account_status,
        'reportsCount', (SELECT COUNT(*)::int FROM public.reports r WHERE r.target_type = 'profile' AND r.target_id = p.id)
      ) ORDER BY dp.updated_at DESC)
      FROM public.dating_preferences dp
      JOIN public.profiles p ON p.id = dp.user_id
      JOIN public.private_profiles pp ON pp.user_id = dp.user_id
      WHERE dp.dating_enabled = true
        AND (v_q = '' OR lower(p.username) LIKE '%' || v_q || '%' OR lower(p.display_name) LIKE '%' || v_q || '%')
      LIMIT 40
    ), '[]'::jsonb)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_message_reports(p_status text DEFAULT 'all')
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.require_admin_permission('messaging.safety_view');

  RETURN COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'id', mr.id,
      'messageId', mr.message_id,
      'reason', mr.reason,
      'description', mr.description,
      'caseStatus', mr.case_status,
      'priority', mr.priority,
      'reporterUsername', rp.username,
      'senderId', (mr.evidence_snapshot ->> 'senderId'),
      'senderUsername', sp.username,
      'evidenceSnapshot', mr.evidence_snapshot,
      'resolutionReason', mr.resolution_reason,
      'createdAt', mr.created_at,
      'resolvedAt', mr.resolved_at
    ) ORDER BY (mr.case_status = 'pending') DESC, mr.created_at DESC)
    FROM public.message_reports mr
    JOIN public.profiles rp ON rp.id = mr.reporter_id
    LEFT JOIN public.profiles sp ON sp.id::text = (mr.evidence_snapshot ->> 'senderId')
    WHERE p_status = 'all' OR mr.case_status = p_status
    LIMIT 50
  ), '[]'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_inspect_reported_message_context(
  p_message_report_id uuid,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('messaging.investigate_context');
  v_clean text := trim(COALESCE(p_reason, ''));
  v_rep record;
  v_msg record;
  v_excerpt jsonb;
BEGIN
  IF char_length(v_clean) < 10 THEN
    RAISE EXCEPTION 'A detailed investigation reason (at least 10 characters) is required to view reported conversation context.';
  END IF;

  SELECT * INTO v_rep FROM public.message_reports WHERE id = p_message_report_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Message report not found.'; END IF;

  SELECT id, conversation_id, created_at INTO v_msg FROM public.messages WHERE id = v_rep.message_id;

  INSERT INTO public.message_evidence_access_logs (message_report_id, admin_id, access_scope, reason)
  VALUES (p_message_report_id, v_uid, 'thread_context', v_clean);

  PERFORM public.internal_append_audit_log(
    v_uid, 'messaging.context_inspected', 'message_report', p_message_report_id::text, v_clean
  );

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', m.id,
    'senderUsername', pr.username,
    'content', m.content,
    'isReportedTarget', (m.id = v_rep.message_id),
    'createdAt', m.created_at
  ) ORDER BY m.created_at ASC), '[]'::jsonb)
  INTO v_excerpt
  FROM (
    SELECT * FROM public.messages m2
    WHERE m2.conversation_id = v_msg.conversation_id
      AND m2.created_at BETWEEN (v_msg.created_at - interval '15 minutes') AND (v_msg.created_at + interval '15 minutes')
    ORDER BY m2.created_at ASC
    LIMIT 12
  ) m
  JOIN public.profiles pr ON pr.id = m.sender_id;

  RETURN jsonb_build_object('reportId', p_message_report_id, 'messages', v_excerpt);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_moderate_message_report(
  p_report_id uuid,
  p_action text,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('messaging.safety_view');
  v_rep record;
  v_clean text := trim(COALESCE(p_reason, ''));
  v_sender_id uuid;
BEGIN
  IF char_length(v_clean) < 3 THEN RAISE EXCEPTION 'Moderation reason is required.'; END IF;
  IF p_action NOT IN ('resolve', 'dismiss', 'escalate', 'remove_message', 'restrict_sender_messaging') THEN
    RAISE EXCEPTION 'Invalid messaging moderation action.';
  END IF;
  IF p_action IN ('resolve', 'dismiss', 'remove_message', 'restrict_sender_messaging') THEN
    PERFORM public.require_admin_permission('reports.resolve');
  END IF;

  SELECT * INTO v_rep FROM public.message_reports WHERE id = p_report_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Message report not found.'; END IF;

  v_sender_id := NULLIF(v_rep.evidence_snapshot ->> 'senderId', '')::uuid;

  IF p_action = 'escalate' THEN
    UPDATE public.message_reports SET case_status = 'escalated', priority = 'urgent' WHERE id = p_report_id;
  ELSIF p_action = 'remove_message' THEN
    UPDATE public.messages SET deleted_at = now() WHERE id = v_rep.message_id;
    UPDATE public.message_reports SET case_status = 'resolved', status = 'removed', resolved_by = v_uid, resolved_at = now(), resolution_reason = v_clean WHERE id = p_report_id;
  ELSIF p_action = 'restrict_sender_messaging' AND v_sender_id IS NOT NULL THEN
    PERFORM public.require_admin_permission('users.restrict');
    UPDATE public.private_profiles SET messaging_restricted = true WHERE user_id = v_sender_id;
    UPDATE public.message_reports SET case_status = 'resolved', resolved_by = v_uid, resolved_at = now(), resolution_reason = v_clean WHERE id = p_report_id;
    INSERT INTO public.user_restrictions (user_id, action_type, restrictions_applied, reason, issued_by)
    VALUES (v_sender_id, 'privilege_restriction', '{"messaging": true}'::jsonb, v_clean, v_uid);
  ELSE
    UPDATE public.message_reports SET case_status = CASE WHEN p_action = 'dismiss' THEN 'dismissed' ELSE 'resolved' END, resolved_by = v_uid, resolved_at = now(), resolution_reason = v_clean WHERE id = p_report_id;
  END IF;

  INSERT INTO public.moderation_actions (message_report_id, actor_admin_id, target_type, target_id, action_taken, reason)
  VALUES (p_report_id, v_uid, 'message_report', p_report_id::text, p_action, v_clean);

  PERFORM public.internal_append_audit_log(
    v_uid, 'message_report.' || p_action, 'message_report', p_report_id::text, v_clean
  );

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- ===========================================================================
-- 9. CIRCLES ADMIN, ANNOUNCEMENTS, ADVANCED ANALYTICS, RBAC MANAGEMENT, AUDIT LOGS, SETTINGS, PRIVACY & OPS
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.admin_manage_circle(
  p_circle_id uuid,
  p_action text,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('communities.manage');
  v_clean text := trim(COALESCE(p_reason, ''));
BEGIN
  IF char_length(v_clean) < 3 THEN RAISE EXCEPTION 'Reason required.'; END IF;
  IF p_action = 'make_private' THEN
    UPDATE public.circles SET visibility = 'private' WHERE id = p_circle_id;
  ELSIF p_action = 'make_public' THEN
    UPDATE public.circles SET visibility = 'public' WHERE id = p_circle_id;
  ELSE
    RAISE EXCEPTION 'Unsupported circle admin action.';
  END IF;
  PERFORM public.internal_append_audit_log(v_uid, 'circle.' || p_action, 'circle', p_circle_id::text, v_clean);
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_announcements()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', pa.id,
    'title', pa.title,
    'body', pa.body,
    'category', pa.category,
    'targetAudience', pa.target_audience,
    'status', pa.status,
    'scheduledFor', pa.scheduled_for,
    'publishedAt', pa.published_at,
    'createdByUsername', pr.username,
    'createdAt', pa.created_at
  ) ORDER BY pa.created_at DESC), '[]'::jsonb)
  FROM public.platform_announcements pa
  LEFT JOIN public.profiles pr ON pr.id = pa.created_by
  WHERE public.has_admin_permission(auth.uid(), 'notifications.publish');
$$;

CREATE OR REPLACE FUNCTION public.admin_save_or_publish_announcement(
  p_id uuid DEFAULT NULL,
  p_title text DEFAULT '',
  p_body text DEFAULT '',
  p_category text DEFAULT 'Platform Updates',
  p_target_audience text DEFAULT 'all',
  p_status text DEFAULT 'draft'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('notifications.publish');
  v_ann record;
  v_target_uid uuid;
  v_sent integer := 0;
BEGIN
  IF p_id IS NULL THEN
    INSERT INTO public.platform_announcements (
      title, body, category, target_audience, status, published_at, created_by, updated_by
    ) VALUES (
      trim(p_title), trim(p_body), p_category, p_target_audience, p_status,
      CASE WHEN p_status = 'published' THEN now() ELSE NULL END,
      v_uid, v_uid
    )
    RETURNING * INTO v_ann;
  ELSE
    UPDATE public.platform_announcements
    SET title = COALESCE(NULLIF(trim(p_title), ''), title),
        body = COALESCE(NULLIF(trim(p_body), ''), body),
        category = COALESCE(NULLIF(trim(p_category), ''), category),
        target_audience = COALESCE(NULLIF(trim(p_target_audience), ''), target_audience),
        status = p_status,
        published_at = CASE WHEN p_status = 'published' AND published_at IS NULL THEN now() ELSE published_at END,
        updated_by = v_uid
    WHERE id = p_id
    RETURNING * INTO v_ann;
  END IF;

  IF p_status = 'published' THEN
    FOR v_target_uid IN
      SELECT p.id
      FROM public.profiles p
      JOIN public.private_profiles pp ON pp.user_id = p.id
      LEFT JOIN public.dating_preferences dp ON dp.user_id = p.id
      WHERE pp.account_status = 'active'
        AND (
          v_ann.target_audience = 'all'
          OR (v_ann.target_audience = 'active' AND pp.account_status = 'active')
          OR (v_ann.target_audience = 'dating_opt_in' AND COALESCE(dp.dating_enabled, false) = true)
          OR v_ann.target_audience = 'policy_affected'
        )
    LOOP
      PERFORM public.internal_create_notification(
        v_target_uid,
        'announcement'::public.vybe_notification_type,
        'community',
        '[' || v_ann.category || '] ' || v_ann.title,
        v_ann.body,
        '/notifications',
        NULL,
        NULL,
        'announcement:' || v_ann.id::text
      );
      v_sent := v_sent + 1;
    END LOOP;
  END IF;

  PERFORM public.internal_append_audit_log(
    v_uid,
    'announcement.' || p_status,
    'announcement',
    v_ann.id::text,
    'Announcement status set to ' || p_status || ' (' || v_ann.title || ')',
    NULL,
    jsonb_build_object('sentCount', v_sent, 'audience', v_ann.target_audience)
  );

  RETURN jsonb_build_object('id', v_ann.id, 'status', v_ann.status, 'notifiedCount', v_sent);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_get_advanced_analytics(p_days integer DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days integer := GREATEST(1, LEAST(COALESCE(p_days, 30), 365));
  v_start timestamptz := now() - make_interval(days => v_days);
BEGIN
  PERFORM public.require_admin_permission('analytics.view');

  RETURN jsonb_build_object(
    'windowDays', v_days,
    'userAnalytics', jsonb_build_object(
      'totalRegistrations', (SELECT COUNT(*)::int FROM public.profiles),
      'newInWindow', (SELECT COUNT(*)::int FROM public.profiles WHERE created_at >= v_start),
      'dau', (
        SELECT COUNT(DISTINCT uid)::int FROM (
          SELECT user_id AS uid FROM public.posts WHERE created_at >= CURRENT_DATE
          UNION ALL SELECT user_id FROM public.post_comments WHERE created_at >= CURRENT_DATE
          UNION ALL SELECT sender_id FROM public.messages WHERE created_at >= CURRENT_DATE
        ) x
      ),
      'wau', (
        SELECT COUNT(DISTINCT uid)::int FROM (
          SELECT user_id AS uid FROM public.posts WHERE created_at >= now() - interval '7 days'
          UNION ALL SELECT user_id FROM public.post_comments WHERE created_at >= now() - interval '7 days'
          UNION ALL SELECT sender_id FROM public.messages WHERE created_at >= now() - interval '7 days'
        ) x
      ),
      'mau', (
        SELECT COUNT(DISTINCT uid)::int FROM (
          SELECT user_id AS uid FROM public.posts WHERE created_at >= now() - interval '30 days'
          UNION ALL SELECT user_id FROM public.post_comments WHERE created_at >= now() - interval '30 days'
          UNION ALL SELECT sender_id FROM public.messages WHERE created_at >= now() - interval '30 days'
        ) x
      ),
      'suspensions', (SELECT COUNT(*)::int FROM public.private_profiles WHERE account_status = 'suspended'),
      'deletionRequests', (SELECT COUNT(*)::int FROM public.private_profiles WHERE account_status = 'deletion_requested')
    ),
    'socialAnalytics', jsonb_build_object(
      'posts', (SELECT COUNT(*)::int FROM public.posts WHERE created_at >= v_start AND deleted_at IS NULL),
      'comments', (SELECT COUNT(*)::int FROM public.post_comments WHERE created_at >= v_start AND deleted_at IS NULL),
      'reactions', (SELECT COUNT(*)::int FROM public.post_reactions WHERE created_at >= v_start),
      'confessions', (SELECT COUNT(*)::int FROM public.confessions WHERE created_at >= v_start),
      'stories', (SELECT COUNT(*)::int FROM public.stories WHERE created_at >= v_start),
      'follows', (SELECT COUNT(*)::int FROM public.follows WHERE created_at >= v_start)
    ),
    'datingAnalytics', jsonb_build_object(
      'optedInCount', (SELECT COUNT(*)::int FROM public.dating_preferences WHERE dating_enabled = true),
      'swipesInWindow', (SELECT COUNT(*)::int FROM public.dating_swipes WHERE created_at >= v_start),
      'mutualMatchesInWindow', (SELECT COUNT(*)::int FROM public.matches WHERE matched_at >= v_start),
      'activeMatchesTotal', (SELECT COUNT(*)::int FROM public.matches WHERE status = 'active'),
      'datingProfileReports', (SELECT COUNT(*)::int FROM public.reports WHERE target_type = 'profile' AND created_at >= v_start)
    ),
    'messagingAnalytics', jsonb_build_object(
      'messagesInWindow', (SELECT COUNT(*)::int FROM public.messages WHERE created_at >= v_start AND deleted_at IS NULL),
      'activeConversations', (SELECT COUNT(*)::int FROM public.conversations WHERE status = 'active'),
      'pendingRequests', (SELECT COUNT(*)::int FROM public.conversation_requests WHERE status = 'pending'),
      'acceptedRequests', (SELECT COUNT(*)::int FROM public.conversation_requests WHERE status = 'accepted' AND responded_at >= v_start),
      'reportedMessagesInWindow', (SELECT COUNT(*)::int FROM public.message_reports WHERE created_at >= v_start)
    ),
    'communityAnalytics', jsonb_build_object(
      'circlesTotal', (SELECT COUNT(*)::int FROM public.circles),
      'circleMemberships', (SELECT COUNT(*)::int FROM public.circle_members WHERE status = 'active'),
      'circlePostsInWindow', (SELECT COUNT(*)::int FROM public.circle_posts WHERE created_at >= v_start AND deleted_at IS NULL),
      'upcomingEvents', (SELECT COUNT(*)::int FROM public.events WHERE status = 'scheduled' AND event_date >= CURRENT_DATE),
      'eventRsvpsGoing', (SELECT COUNT(*)::int FROM public.event_rsvps WHERE status = 'going')
    ),
    'moderationAnalytics', jsonb_build_object(
      'reportsInWindow', (SELECT COUNT(*)::int FROM public.reports WHERE created_at >= v_start),
      'pendingReports', (SELECT COUNT(*)::int FROM public.reports WHERE case_status IN ('pending', 'in_review', 'escalated')),
      'resolvedReports', (SELECT COUNT(*)::int FROM public.reports WHERE case_status IN ('resolved', 'dismissed')),
      'avgResolutionHours', COALESCE((
        SELECT ROUND(AVG(EXTRACT(EPOCH FROM (resolved_at - created_at)) / 3600.0)::numeric, 1)
        FROM public.reports WHERE resolved_at IS NOT NULL
      ), 0),
      'appealsTotal', (SELECT COUNT(*)::int FROM public.moderation_appeals)
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_rbac_overview()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_can_manage boolean := public.has_admin_permission(v_uid, 'admins.manage');
BEGIN
  IF public.get_admin_role(v_uid) IS NULL THEN
    RAISE EXCEPTION 'Administrative access required.';
  END IF;

  RETURN jsonb_build_object(
    'roles', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'roleKey', ar.role_key,
        'displayName', ar.display_name,
        'description', ar.description,
        'hierarchyRank', ar.hierarchy_rank,
        'permissions', (
          SELECT COALESCE(array_agg(m.permission_key ORDER BY m.permission_key), ARRAY[]::text[])
          FROM public.admin_role_permission_matrix m WHERE m.role_key = ar.role_key
        )
      ) ORDER BY ar.hierarchy_rank DESC), '[]'::jsonb)
      FROM public.admin_roles ar
    ),
    'allPermissions', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'permissionKey', rp.permission_key,
        'category', rp.category,
        'description', rp.description
      ) ORDER BY rp.category, rp.permission_key), '[]'::jsonb)
      FROM public.role_permissions rp
    ),
    'admins', CASE WHEN v_can_manage THEN (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'userId', aa.user_id,
        'username', p.username,
        'displayName', p.display_name,
        'email', au.email,
        'roleKey', aa.role_key,
        'status', aa.status,
        'extraPermissions', aa.extra_permissions,
        'revokedPermissions', aa.revoked_permissions,
        'assignedReason', aa.assigned_reason,
        'createdAt', aa.created_at
      ) ORDER BY aa.created_at ASC), '[]'::jsonb)
      FROM public.admin_assignments aa
      JOIN public.profiles p ON p.id = aa.user_id
      JOIN auth.users au ON au.id = aa.user_id
    ) ELSE '[]'::jsonb END,
    'invitations', CASE WHEN v_can_manage THEN (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', ai.id,
        'email', ai.email,
        'roleKey', ai.role_key,
        'status', ai.status,
        'inviteReason', ai.invite_reason,
        'expiresAt', ai.expires_at,
        'createdAt', ai.created_at
      ) ORDER BY ai.created_at DESC), '[]'::jsonb)
      FROM public.admin_invitations ai
    ) ELSE '[]'::jsonb END
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_assign_or_update_role(
  p_target_user_id uuid,
  p_role_key text,
  p_status text,
  p_reason text,
  p_extra_permissions text[] DEFAULT ARRAY[]::text[],
  p_revoked_permissions text[] DEFAULT ARRAY[]::text[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('roles.assign');
  v_clean text := trim(COALESCE(p_reason, ''));
  v_actor_role text := public.get_admin_role(v_uid);
  v_existing record;
  v_active_super_count integer;
BEGIN
  PERFORM public.require_admin_permission('admins.manage');

  IF char_length(v_clean) < 5 THEN
    RAISE EXCEPTION 'A detailed reason (at least 5 characters) is mandatory for role changes.';
  END IF;
  IF p_role_key NOT IN ('super_admin', 'platform_admin', 'moderator', 'support_agent', 'analyst') THEN
    RAISE EXCEPTION 'Invalid administrative role key.';
  END IF;
  IF p_status NOT IN ('active', 'suspended', 'revoked') THEN
    RAISE EXCEPTION 'Invalid administrative assignment status.';
  END IF;

  -- Prevent self-escalation or non-super_admin assigning super_admin
  IF v_actor_role <> 'super_admin' THEN
    RAISE EXCEPTION 'Only an active Super Admin can assign or modify administrative roles.';
  END IF;
  IF p_target_user_id = v_uid AND (p_role_key <> 'super_admin' OR p_status <> 'active') THEN
    SELECT COUNT(*)::int INTO v_active_super_count
    FROM public.admin_assignments WHERE role_key = 'super_admin' AND status = 'active';
    IF v_active_super_count <= 1 THEN
      RAISE EXCEPTION 'Cannot revoke or downgrade the last active Super Admin.';
    END IF;
  END IF;

  SELECT * INTO v_existing FROM public.admin_assignments WHERE user_id = p_target_user_id;

  IF FOUND AND v_existing.role_key = 'super_admin' AND (p_role_key <> 'super_admin' OR p_status <> 'active') THEN
    SELECT COUNT(*)::int INTO v_active_super_count
    FROM public.admin_assignments WHERE role_key = 'super_admin' AND status = 'active';
    IF v_active_super_count <= 1 THEN
      RAISE EXCEPTION 'Cannot remove or downgrade the last active Super Admin.';
    END IF;
  END IF;

  INSERT INTO public.admin_assignments (
    user_id, role_key, status, extra_permissions, revoked_permissions, assigned_by, assigned_reason
  ) VALUES (
    p_target_user_id, p_role_key, p_status, COALESCE(p_extra_permissions, ARRAY[]::text[]), COALESCE(p_revoked_permissions, ARRAY[]::text[]), v_uid, v_clean
  )
  ON CONFLICT (user_id) DO UPDATE SET
    role_key = EXCLUDED.role_key,
    status = EXCLUDED.status,
    extra_permissions = EXCLUDED.extra_permissions,
    revoked_permissions = EXCLUDED.revoked_permissions,
    assigned_by = EXCLUDED.assigned_by,
    assigned_reason = EXCLUDED.assigned_reason,
    updated_at = now();

  -- Sync legacy user_roles table for backwards compatibility
  INSERT INTO public.user_roles (user_id, role)
  VALUES (
    p_target_user_id,
    CASE WHEN p_status = 'active' AND p_role_key IN ('super_admin', 'platform_admin', 'moderator')
      THEN 'moderator'::public.user_role
      ELSE 'student'::public.user_role
    END
  )
  ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role;

  -- Sync custom JWT app_metadata claim cleanly (NEVER user_metadata)
  UPDATE auth.users
  SET raw_app_meta_data = CASE
    WHEN p_status = 'active'
      THEN COALESCE(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('vybe_admin_role', p_role_key)
    ELSE COALESCE(raw_app_meta_data, '{}'::jsonb) - 'vybe_admin_role'
  END
  WHERE id = p_target_user_id;

  PERFORM public.internal_append_audit_log(
    v_uid,
    'rbac.role_assigned',
    'admin_assignment',
    p_target_user_id::text,
    v_clean,
    CASE WHEN FOUND THEN jsonb_build_object('roleKey', v_existing.role_key, 'status', v_existing.status) ELSE NULL END,
    jsonb_build_object('roleKey', p_role_key, 'status', p_status)
  );

  RETURN jsonb_build_object('ok', true, 'userId', p_target_user_id, 'roleKey', p_role_key, 'status', p_status);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_create_invitation(
  p_email text,
  p_role_key text,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('admins.manage');
  v_actor_role text := public.get_admin_role(v_uid);
  v_clean_email text := lower(trim(COALESCE(p_email, '')));
  v_inv_id uuid;
  v_existing_uid uuid;
BEGIN
  IF v_actor_role <> 'super_admin' THEN
    RAISE EXCEPTION 'Only Super Admin can create administrative invitations.';
  END IF;
  IF v_clean_email = '' OR position('@' IN v_clean_email) = 0 THEN
    RAISE EXCEPTION 'Valid email address required.';
  END IF;

  SELECT id INTO v_existing_uid FROM auth.users WHERE lower(email) = v_clean_email LIMIT 1;

  INSERT INTO public.admin_invitations (email, role_key, invited_by, invite_reason)
  VALUES (v_clean_email, p_role_key, v_uid, trim(p_reason))
  RETURNING id INTO v_inv_id;

  PERFORM public.internal_append_audit_log(
    v_uid, 'rbac.invitation_created', 'admin_invitation', v_inv_id::text, trim(p_reason),
    NULL, jsonb_build_object('email', v_clean_email, 'roleKey', p_role_key, 'existingUserFound', v_existing_uid IS NOT NULL)
  );

  RETURN jsonb_build_object('id', v_inv_id, 'existingUserId', v_existing_uid);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_audit_logs(
  p_action text DEFAULT 'all',
  p_search text DEFAULT '',
  p_limit integer DEFAULT 60
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_q text := lower(trim(COALESCE(p_search, '')));
BEGIN
  PERFORM public.require_admin_permission('audit_logs.view');

  RETURN jsonb_build_object(
    'auditLogs', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', al.id,
        'actorAdminId', al.actor_admin_id,
        'actorUsername', p.username,
        'action', al.action,
        'targetType', al.target_type,
        'targetId', al.target_id,
        'reason', al.reason,
        'beforeState', al.before_state,
        'afterState', al.after_state,
        'metadata', al.metadata,
        'createdAt', al.created_at
      ) ORDER BY al.created_at DESC)
      FROM public.admin_audit_logs al
      LEFT JOIN public.profiles p ON p.id = al.actor_admin_id
      WHERE (p_action = 'all' OR al.action LIKE p_action || '%')
        AND (
          v_q = ''
          OR al.id::text = v_q
          OR lower(al.action) LIKE '%' || v_q || '%'
          OR lower(al.reason) LIKE '%' || v_q || '%'
          OR lower(COALESCE(p.username, '')) LIKE '%' || v_q || '%'
          OR lower(COALESCE(al.target_id, '')) LIKE '%' || v_q || '%'
        )
      LIMIT GREATEST(1, LEAST(p_limit, 150))
    ), '[]'::jsonb),
    'confessionAccessLogs', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', cl.id,
        'confessionId', cl.confession_id,
        'commentId', cl.comment_id,
        'caseId', cl.case_id,
        'reason', cl.reason,
        'adminUsername', p.username,
        'createdAt', cl.created_at
      ) ORDER BY cl.created_at DESC)
      FROM public.confession_investigation_access_logs cl
      LEFT JOIN public.profiles p ON p.id = cl.admin_id
      LIMIT 40
    ), '[]'::jsonb)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_settings_and_flags()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.require_admin_permission('settings.manage');

  RETURN jsonb_build_object(
    'settings', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'key', ps.key,
        'value', ps.value,
        'category', ps.category,
        'description', ps.description,
        'updatedAt', ps.updated_at
      ) ORDER BY ps.category, ps.key)
      FROM public.platform_settings ps
    ), '[]'::jsonb),
    'flags', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'flagKey', ff.flag_key,
        'label', ff.label,
        'description', ff.description,
        'isEnabled', ff.is_enabled,
        'updatedAt', ff.updated_at
      ) ORDER BY ff.flag_key)
      FROM public.feature_flags ff
    ), '[]'::jsonb)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_update_setting(
  p_key text,
  p_value jsonb,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('settings.manage');
  v_prev jsonb;
BEGIN
  SELECT value INTO v_prev FROM public.platform_settings WHERE key = p_key;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown platform setting key: %', p_key; END IF;

  UPDATE public.platform_settings
  SET value = p_value, updated_by = v_uid
  WHERE key = p_key;

  PERFORM public.internal_append_audit_log(
    v_uid, 'settings.updated', 'platform_setting', p_key, trim(p_reason), v_prev, p_value
  );
  RETURN jsonb_build_object('ok', true, 'key', p_key, 'value', p_value);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_toggle_feature_flag(
  p_flag_key text,
  p_is_enabled boolean,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('settings.manage');
  v_prev boolean;
BEGIN
  SELECT is_enabled INTO v_prev FROM public.feature_flags WHERE flag_key = p_flag_key;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown feature flag: %', p_flag_key; END IF;

  UPDATE public.feature_flags
  SET is_enabled = p_is_enabled, updated_by = v_uid
  WHERE flag_key = p_flag_key;

  PERFORM public.internal_append_audit_log(
    v_uid, 'feature_flag.toggled', 'feature_flag', p_flag_key, trim(p_reason),
    to_jsonb(v_prev), to_jsonb(p_is_enabled)
  );
  RETURN jsonb_build_object('ok', true, 'flagKey', p_flag_key, 'isEnabled', p_is_enabled);
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_privacy_request(
  p_request_type text,
  p_details text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;
  INSERT INTO public.privacy_requests (requester_id, request_type, details)
  VALUES (v_uid, p_request_type, trim(COALESCE(p_details, '')))
  RETURNING id INTO v_id;
  RETURN jsonb_build_object('requestId', v_id, 'status', 'pending');
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_privacy_requests(p_status text DEFAULT 'all')
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.require_admin_permission('privacy_requests.manage');

  RETURN COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'id', pr.id,
      'requesterId', pr.requester_id,
      'requesterUsername', p.username,
      'requesterDisplayName', p.display_name,
      'requestType', pr.request_type,
      'details', pr.details,
      'status', pr.status,
      'resolutionNotes', pr.resolution_notes,
      'createdAt', pr.created_at,
      'resolvedAt', pr.resolved_at
    ) ORDER BY (pr.status = 'pending') DESC, pr.created_at DESC)
    FROM public.privacy_requests pr
    JOIN public.profiles p ON p.id = pr.requester_id
    WHERE p_status = 'all' OR pr.status = p_status
    LIMIT 60
  ), '[]'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_resolve_privacy_request(
  p_request_id uuid,
  p_status text,
  p_notes text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('privacy_requests.manage');
  v_clean text := trim(COALESCE(p_notes, ''));
  v_req record;
BEGIN
  IF p_status NOT IN ('in_review', 'completed', 'rejected') THEN
    RAISE EXCEPTION 'Invalid privacy request status.';
  END IF;
  IF char_length(v_clean) < 3 THEN
    RAISE EXCEPTION 'Resolution notes required.';
  END IF;

  UPDATE public.privacy_requests
  SET status = p_status,
      assigned_to = v_uid,
      resolution_notes = v_clean,
      resolved_at = CASE WHEN p_status IN ('completed', 'rejected') THEN now() ELSE NULL END
  WHERE id = p_request_id
  RETURNING * INTO v_req;

  IF NOT FOUND THEN RAISE EXCEPTION 'Privacy request not found.'; END IF;

  PERFORM public.internal_append_audit_log(
    v_uid, 'privacy_request.' || p_status, 'privacy_request', p_request_id::text, v_clean
  );
  RETURN jsonb_build_object('ok', true, 'status', v_req.status);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_get_operations_status(
  p_severity text DEFAULT 'all',
  p_status text DEFAULT 'all'
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.require_admin_permission('operations.view');

  RETURN jsonb_build_object(
    'databaseConnectivity', 'healthy',
    'checkedAt', now(),
    'expiredStoriesPendingCleanup', (SELECT COUNT(*)::int FROM public.stories WHERE expires_at <= now() AND deleted_at IS NULL),
    'expiredSuspensionsPendingLift', (SELECT COUNT(*)::int FROM public.private_profiles WHERE account_status = 'suspended' AND suspended_until <= now()),
    'openErrorsCount', (SELECT COUNT(*)::int FROM public.application_error_events WHERE status = 'open'),
    'errors', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', e.id,
        'source', e.source,
        'severity', e.severity,
        'errorCode', e.error_code,
        'message', e.message,
        'context', e.context,
        'status', e.status,
        'createdAt', e.created_at,
        'resolvedAt', e.resolved_at
      ) ORDER BY e.created_at DESC)
      FROM public.application_error_events e
      WHERE (p_severity = 'all' OR e.severity = p_severity)
        AND (p_status = 'all' OR e.status = p_status)
      LIMIT 60
    ), '[]'::jsonb)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_resolve_error_event(
  p_error_id uuid,
  p_status text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('operations.view');
BEGIN
  UPDATE public.application_error_events
  SET status = p_status,
      resolved_by = v_uid,
      resolved_at = CASE WHEN p_status = 'resolved' THEN now() ELSE NULL END
  WHERE id = p_error_id;

  PERFORM public.internal_append_audit_log(
    v_uid, 'operations.error_' || p_status, 'application_error', p_error_id::text, 'Operational error state updated'
  );
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_run_expired_maintenance()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := public.require_admin_permission('operations.view');
  v_stories_cleaned integer;
  v_suspensions_lifted integer;
BEGIN
  v_stories_cleaned := public.cleanup_expired_stories();

  UPDATE public.private_profiles
  SET account_status = 'active', suspended_until = NULL, suspension_reason = NULL
  WHERE account_status = 'suspended' AND suspended_until IS NOT NULL AND suspended_until <= now();
  GET DIAGNOSTICS v_suspensions_lifted = ROW_COUNT;

  PERFORM public.internal_append_audit_log(
    v_uid, 'operations.maintenance_run', 'system', 'maintenance',
    'Cleaned ' || v_stories_cleaned || ' expired stories and lifted ' || v_suspensions_lifted || ' expired suspensions.'
  );

  RETURN jsonb_build_object(
    'storiesCleaned', v_stories_cleaned,
    'suspensionsLifted', v_suspensions_lifted
  );
END;
$$;

-- ===========================================================================
-- 10. EXPLICIT EXECUTE GRANTS (STRICT AUTHENTICATED ONLY)
-- ===========================================================================
REVOKE ALL ON FUNCTION public.get_admin_role(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_admin_permissions(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.has_admin_permission(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.require_admin_permission(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.internal_append_audit_log(uuid, text, text, text, text, jsonb, jsonb, jsonb) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.get_admin_role(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_permissions(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_admin_permission(uuid, text) TO authenticated;

GRANT EXECUTE ON FUNCTION public.admin_get_my_session() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_command_centre(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_users(text, text, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_user_detail(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_user_action(uuid, text, text, integer, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_add_user_note(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_reports_queue(text, text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_moderate_report(uuid, text, text, text, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_content(text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_content_action(text, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_investigate_confession_author(text, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_moderation_appeal(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_appeals(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_resolve_appeal(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_dating_overview(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_message_reports(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_inspect_reported_message_context(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_moderate_message_report(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_manage_circle(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_announcements() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_save_or_publish_announcement(uuid, text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_advanced_analytics(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_rbac_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_assign_or_update_role(uuid, text, text, text, text[], text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_create_invitation(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_audit_logs(text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_settings_and_flags() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_setting(text, jsonb, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_toggle_feature_flag(text, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_privacy_request(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_privacy_requests(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_resolve_privacy_request(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_operations_status(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_resolve_error_event(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_run_expired_maintenance() TO authenticated;
