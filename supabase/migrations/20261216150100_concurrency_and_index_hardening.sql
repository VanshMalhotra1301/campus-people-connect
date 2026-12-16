-- Phase 8 Concurrency, Idempotency & Query Index Hardening
-- 1. Serialize concurrent RSVPs on capped events with row-level FOR UPDATE lock.
-- 2. Serialize concurrent poll votes and enforce published confession poll permissions.
-- 3. Serialize follow/follow-request race conditions using advisory transaction lock.
-- 4. Add composite covering indexes for active notifications, followers, stories, and comments.

CREATE OR REPLACE FUNCTION public.rsvp_event(
  p_event_id uuid,
  p_status text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ev record;
  v_actor record;
  v_going_count integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF p_status NOT IN ('going', 'interested', 'withdrawn') THEN
    RAISE EXCEPTION 'Invalid RSVP status.';
  END IF;

  -- Lock event row for the duration of the RSVP transaction to prevent last-spot race overshoot
  SELECT * INTO v_ev FROM public.events WHERE id = p_event_id FOR UPDATE;
  IF NOT FOUND OR NOT public.can_view_event(p_event_id, v_uid) THEN
    RAISE EXCEPTION 'Event unavailable.';
  END IF;
  IF v_ev.status <> 'scheduled' THEN
    RAISE EXCEPTION 'Cannot RSVP to a cancelled or past event.';
  END IF;

  IF p_status = 'going' AND v_ev.participant_limit IS NOT NULL THEN
    SELECT COUNT(*)::int INTO v_going_count
    FROM public.event_rsvps
    WHERE event_id = p_event_id AND status = 'going' AND user_id <> v_uid;

    IF v_going_count >= v_ev.participant_limit THEN
      RAISE EXCEPTION 'This event has reached its participant capacity.';
    END IF;
  END IF;

  INSERT INTO public.event_rsvps (event_id, user_id, status)
  VALUES (p_event_id, v_uid, p_status)
  ON CONFLICT (event_id, user_id) DO UPDATE
    SET status = EXCLUDED.status, updated_at = now();

  IF p_status = 'going' AND v_ev.organizer_id <> v_uid THEN
    SELECT display_name INTO v_actor FROM public.profiles WHERE id = v_uid;
    PERFORM public.internal_create_notification(
      v_ev.organizer_id,
      'event'::public.vybe_notification_type,
      'community',
      'New RSVP to your event',
      COALESCE(v_actor.display_name, 'A student') || ' is going to ' || v_ev.title || '.',
      '/events',
      v_uid,
      NULL,
      'event_rsvp:' || p_event_id::text
    );
  END IF;

  RETURN jsonb_build_object(
    'status', p_status,
    'rsvpCount', (SELECT rsvp_count FROM public.events WHERE id = p_event_id)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.cast_poll_vote(
  p_poll_id uuid,
  p_option_id uuid
)
RETURNS TABLE (
  option_id uuid,
  label text,
  vote_count bigint,
  viewer_voted boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_poll record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to vote on polls.';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('poll_vote:' || p_poll_id::text || ':' || v_uid::text));

  SELECT * INTO v_poll FROM public.polls WHERE id = p_poll_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Poll not found.';
  END IF;

  IF v_poll.post_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = v_poll.post_id
        AND p.deleted_at IS NULL
        AND p.moderation_status <> 'removed'
        AND NOT public.is_blocked_between(p.user_id, v_uid)
        AND (p.user_id = v_uid OR public.can_view_full_social_content(p.user_id, v_uid))
    ) THEN
      RAISE EXCEPTION 'You cannot vote on this post poll.';
    END IF;
  ELSIF v_poll.circle_post_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.circle_posts cp
      WHERE cp.id = v_poll.circle_post_id
        AND cp.deleted_at IS NULL
        AND public.is_circle_active_member(cp.circle_id, v_uid)
    ) THEN
      RAISE EXCEPTION 'Join the circle to vote on this poll.';
    END IF;
  ELSIF v_poll.confession_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.confessions c
      WHERE c.id = v_poll.confession_id
        AND c.status = 'published'
        AND c.moderation_status <> 'removed'
    ) THEN
      RAISE EXCEPTION 'This confession poll is no longer active.';
    END IF;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.poll_options po
    WHERE po.id = p_option_id AND po.poll_id = p_poll_id
  ) THEN
    RAISE EXCEPTION 'Invalid poll option.';
  END IF;

  INSERT INTO public.poll_votes (poll_id, option_id, user_id)
  VALUES (p_poll_id, p_option_id, v_uid)
  ON CONFLICT (poll_id, user_id) DO UPDATE
    SET option_id = EXCLUDED.option_id,
        created_at = now();

  RETURN QUERY
  SELECT
    po.id AS option_id,
    po.label,
    (SELECT count(*) FROM public.poll_votes pv WHERE pv.option_id = po.id) AS vote_count,
    EXISTS (
      SELECT 1 FROM public.poll_votes pv2
      WHERE pv2.option_id = po.id AND pv2.user_id = v_uid
    ) AS viewer_voted
  FROM public.poll_options po
  WHERE po.poll_id = p_poll_id
  ORDER BY po.position ASC;
END;
$$;

CREATE OR REPLACE FUNCTION public.follow_user(p_target_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ups record;
  v_requires_approval boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF p_target_id IS NULL OR p_target_id = v_uid THEN
    RAISE EXCEPTION 'You cannot follow yourself.';
  END IF;
  IF public.is_blocked_between(v_uid, p_target_id) THEN
    RAISE EXCEPTION 'Unable to follow this user due to block settings.';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('follow:' || v_uid::text || ':' || p_target_id::text));

  SELECT ups.profile_visibility, ups.who_can_follow
  INTO v_ups
  FROM public.user_privacy_settings ups
  WHERE ups.user_id = p_target_id;

  IF NOT FOUND OR v_ups.profile_visibility = 'hidden' OR v_ups.who_can_follow = 'nobody' THEN
    RAISE EXCEPTION 'This user is not accepting followers right now.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.follows WHERE follower_id = v_uid AND following_id = p_target_id
  ) THEN
    RETURN jsonb_build_object('action', 'already_following', 'isFollowing', true, 'requestStatus', null);
  END IF;

  v_requires_approval := (
    v_ups.who_can_follow = 'approval_required'
    OR (v_ups.who_can_follow = 'auto' AND v_ups.profile_visibility = 'connections')
  );

  IF v_requires_approval THEN
    INSERT INTO public.follow_requests (requester_id, target_id, status, created_at, responded_at)
    VALUES (v_uid, p_target_id, 'pending', now(), NULL)
    ON CONFLICT (requester_id, target_id) DO UPDATE
      SET status = 'pending',
          created_at = now(),
          responded_at = NULL;

    RETURN jsonb_build_object('action', 'requested', 'isFollowing', false, 'requestStatus', 'pending');
  END IF;

  INSERT INTO public.follows (follower_id, following_id)
  VALUES (v_uid, p_target_id)
  ON CONFLICT DO NOTHING;

  DELETE FROM public.follow_requests
  WHERE requester_id = v_uid AND target_id = p_target_id AND status = 'pending';

  RETURN jsonb_build_object('action', 'followed', 'isFollowing', true, 'requestStatus', null);
END;
$$;

-- Performance Indexes for Active Notifications, Followers, Active Stories & Comments
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications (user_id, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_follows_following
  ON public.follows (following_id, follower_id);

CREATE INDEX IF NOT EXISTS idx_stories_active_expires
  ON public.stories (expires_at, user_id)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_post_comments_active_post
  ON public.post_comments (post_id, created_at ASC)
  WHERE deleted_at IS NULL;
