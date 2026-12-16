-- Phase 6 Migration 2: Strict RLS Policies, Privacy-Safe Notification Engine,
-- Following Graph, Text-Only Stories, Explore Search, Activity History, Campus Circles & Events

-- ===========================================================================
-- 1. ENABLE RLS ON EVERY NEW PHASE 6 TABLE
-- ===========================================================================
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.close_friends ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_hidden_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circle_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circle_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circle_post_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circle_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;

-- ===========================================================================
-- 2. SECURITY & PRIVACY HELPER FUNCTIONS
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.is_following(
  p_follower_id uuid,
  p_following_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p_follower_id IS NOT NULL
    AND p_following_id IS NOT NULL
    AND p_follower_id <> p_following_id
    AND NOT public.is_blocked_between(p_follower_id, p_following_id)
    AND EXISTS (
      SELECT 1
      FROM public.follows f
      WHERE f.follower_id = p_follower_id
        AND f.following_id = p_following_id
    );
$$;

CREATE OR REPLACE FUNCTION public.is_close_friend(
  p_owner_id uuid,
  p_friend_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p_owner_id IS NOT NULL
    AND p_friend_id IS NOT NULL
    AND p_owner_id <> p_friend_id
    AND NOT public.is_blocked_between(p_owner_id, p_friend_id)
    AND EXISTS (
      SELECT 1
      FROM public.close_friends cf
      WHERE cf.owner_id = p_owner_id
        AND cf.friend_id = p_friend_id
    );
$$;

-- Distinguishes public profile card discovery (can_view_profile) from full private social content access.
CREATE OR REPLACE FUNCTION public.can_view_full_social_content(
  p_target_id uuid,
  p_viewer_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_viewer_id IS NULL OR p_target_id IS NULL THEN false
    WHEN p_target_id = p_viewer_id THEN true
    WHEN public.is_blocked_between(p_target_id, p_viewer_id) THEN false
    ELSE COALESCE((
      SELECT CASE
        WHEN ups.profile_visibility = 'hidden' THEN false
        WHEN ups.profile_visibility = 'everyone' THEN true
        WHEN ups.profile_visibility = 'connections' THEN public.is_following(p_viewer_id, p_target_id)
        ELSE false
      END
      FROM public.user_privacy_settings ups
      WHERE ups.user_id = p_target_id
    ), true)
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_view_story(
  p_story_id uuid,
  p_viewer_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_story record;
  v_ups record;
BEGIN
  IF p_viewer_id IS NULL OR p_story_id IS NULL THEN
    RETURN false;
  END IF;

  SELECT id, user_id, visibility, expires_at, deleted_at
  INTO v_story
  FROM public.stories
  WHERE id = p_story_id;

  IF NOT FOUND OR v_story.deleted_at IS NOT NULL OR v_story.expires_at <= now() THEN
    RETURN false;
  END IF;

  IF v_story.user_id = p_viewer_id THEN
    RETURN true;
  END IF;

  IF public.is_blocked_between(v_story.user_id, p_viewer_id) THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.story_hidden_users shu
    WHERE shu.story_owner_id = v_story.user_id
      AND shu.hidden_user_id = p_viewer_id
  ) THEN
    RETURN false;
  END IF;

  SELECT profile_visibility, who_can_see_stories
  INTO v_ups
  FROM public.user_privacy_settings
  WHERE user_id = v_story.user_id;

  IF v_ups.profile_visibility = 'hidden' OR v_ups.who_can_see_stories = 'hidden' THEN
    RETURN false;
  END IF;

  IF v_story.visibility = 'close_friends' OR v_ups.who_can_see_stories = 'close_friends' THEN
    RETURN public.is_close_friend(v_story.user_id, p_viewer_id);
  END IF;

  IF v_story.visibility = 'followers'
     OR v_ups.who_can_see_stories = 'followers'
     OR v_ups.profile_visibility = 'connections' THEN
    RETURN public.is_following(p_viewer_id, v_story.user_id);
  END IF;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_circle_active_member(
  p_circle_id uuid,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p_circle_id IS NOT NULL
    AND p_user_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.circle_members cm
      WHERE cm.circle_id = p_circle_id
        AND cm.user_id = p_user_id
        AND cm.status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_circle_moderator(
  p_circle_id uuid,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p_circle_id IS NOT NULL
    AND p_user_id IS NOT NULL
    AND (
      EXISTS (
        SELECT 1 FROM public.circles c
        WHERE c.id = p_circle_id AND c.created_by = p_user_id
      )
      OR EXISTS (
        SELECT 1 FROM public.circle_members cm
        WHERE cm.circle_id = p_circle_id
          AND cm.user_id = p_user_id
          AND cm.status = 'active'
          AND cm.role IN ('moderator', 'admin')
      )
    );
$$;

CREATE OR REPLACE FUNCTION public.can_view_circle(
  p_circle_id uuid,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p_circle_id IS NOT NULL
    AND p_user_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.circles c
      WHERE c.id = p_circle_id
        AND NOT public.is_blocked_between(c.created_by, p_user_id)
        AND (
          c.visibility = 'public'
          OR c.created_by = p_user_id
          OR public.is_circle_active_member(c.id, p_user_id)
        )
    );
$$;

CREATE OR REPLACE FUNCTION public.can_view_event(
  p_event_id uuid,
  p_viewer_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p_event_id IS NOT NULL
    AND p_viewer_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.events e
      WHERE e.id = p_event_id
        AND NOT public.is_blocked_between(e.organizer_id, p_viewer_id)
        AND (
          e.organizer_id = p_viewer_id
          OR (e.visibility = 'public' AND public.can_view_profile(e.organizer_id, p_viewer_id))
          OR (e.visibility = 'followers' AND public.is_following(p_viewer_id, e.organizer_id))
          OR (e.visibility = 'circle' AND e.circle_id IS NOT NULL AND public.is_circle_active_member(e.circle_id, p_viewer_id))
        )
    );
$$;

CREATE OR REPLACE FUNCTION public.is_notification_type_enabled(
  p_user_id uuid,
  p_type public.vybe_notification_type
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((
    SELECT CASE
      WHEN p_type = 'like' THEN unp.likes_enabled
      WHEN p_type IN ('post_comment', 'comment_reply', 'post_mention') THEN unp.comments_enabled
      WHEN p_type IN ('new_follower', 'follow_request', 'follow_accepted') THEN unp.followers_enabled
      WHEN p_type IN ('mutual_match', 'compliment_received', 'secret_reveal', 'blind_reveal', 'match_unmatched') THEN unp.matches_enabled
      WHEN p_type IN ('new_message', 'message_request', 'message_request_accepted') THEN unp.messages_enabled
      WHEN p_type IN ('story_reaction', 'story_reply') THEN unp.stories_enabled
      WHEN p_type IN ('circle_invite', 'community') THEN unp.communities_enabled
      WHEN p_type = 'event' THEN unp.events_enabled
      ELSE true
    END
    FROM public.user_notification_preferences unp
    WHERE unp.user_id = p_user_id
  ), true);
$$;

CREATE OR REPLACE FUNCTION public.internal_create_notification(
  p_recipient_id uuid,
  p_type public.vybe_notification_type,
  p_category text,
  p_title text,
  p_description text,
  p_href text,
  p_related_user_id uuid DEFAULT NULL,
  p_related_match_id uuid DEFAULT NULL,
  p_group_key text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_id uuid;
  v_new_id uuid;
  v_safe_cat text := CASE
    WHEN p_category IN ('social', 'dating', 'messaging', 'community') THEN p_category
    ELSE 'social'
  END;
BEGIN
  IF p_recipient_id IS NULL THEN
    RETURN NULL;
  END IF;

  IF p_related_user_id IS NOT NULL THEN
    IF p_recipient_id = p_related_user_id THEN
      RETURN NULL;
    END IF;
    IF public.is_blocked_between(p_recipient_id, p_related_user_id) THEN
      RETURN NULL;
    END IF;
  END IF;

  IF NOT public.is_notification_type_enabled(p_recipient_id, p_type) THEN
    RETURN NULL;
  END IF;

  -- Deduplicate/coalesce rapid events with the same group key while unread
  IF p_group_key IS NOT NULL THEN
    SELECT id INTO v_existing_id
    FROM public.notifications
    WHERE user_id = p_recipient_id
      AND group_key = p_group_key
      AND is_read = false
      AND deleted_at IS NULL
      AND created_at > now() - interval '6 hours'
    ORDER BY created_at DESC
    LIMIT 1;

    IF v_existing_id IS NOT NULL THEN
      UPDATE public.notifications
      SET
        title = p_title,
        description = p_description,
        href = COALESCE(NULLIF(trim(p_href), ''), href),
        related_user_id = COALESCE(p_related_user_id, related_user_id),
        created_at = now()
      WHERE id = v_existing_id;
      RETURN v_existing_id;
    END IF;
  END IF;

  INSERT INTO public.notifications (
    user_id,
    type,
    category,
    title,
    description,
    href,
    related_match_id,
    related_user_id,
    group_key
  ) VALUES (
    p_recipient_id,
    p_type,
    v_safe_cat,
    p_title,
    p_description,
    COALESCE(NULLIF(trim(p_href), ''), '/notifications'),
    p_related_match_id,
    p_related_user_id,
    p_group_key
  )
  RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.cleanup_expired_stories()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer := 0;
BEGIN
  DELETE FROM public.stories
  WHERE expires_at <= now() - interval '2 hours'
     OR (deleted_at IS NOT NULL AND deleted_at <= now() - interval '2 hours');

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- ===========================================================================
-- 3. RLS POLICIES (PRIVATE PROFILE FEED INTEGRITY + ALL PHASE 6 TABLES)
-- ===========================================================================

-- Upgrade post/comment/poll policies so private profiles restrict full posts to followers
DROP POLICY IF EXISTS posts_select_permitted ON public.posts;
CREATE POLICY posts_select_permitted ON public.posts
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND moderation_status <> 'removed'
    AND NOT public.is_blocked_between(user_id, auth.uid())
    AND (
      user_id = auth.uid()
      OR (visibility = 'public' AND public.can_view_full_social_content(user_id, auth.uid()))
      OR (visibility = 'connections' AND public.is_following(auth.uid(), user_id) AND public.can_view_profile(user_id, auth.uid()))
    )
  );

DROP POLICY IF EXISTS post_comments_select_permitted ON public.post_comments;
CREATE POLICY post_comments_select_permitted ON public.post_comments
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND moderation_status <> 'removed'
    AND NOT public.is_blocked_between(user_id, auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND p.deleted_at IS NULL
        AND p.moderation_status <> 'removed'
        AND NOT public.is_blocked_between(p.user_id, auth.uid())
        AND (
          p.user_id = auth.uid()
          OR (p.visibility = 'public' AND public.can_view_full_social_content(p.user_id, auth.uid()))
          OR (p.visibility = 'connections' AND public.is_following(auth.uid(), p.user_id) AND public.can_view_profile(p.user_id, auth.uid()))
        )
    )
  );

DROP POLICY IF EXISTS post_comments_insert_permitted ON public.post_comments;
CREATE POLICY post_comments_insert_permitted ON public.post_comments
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND p.deleted_at IS NULL
        AND p.moderation_status <> 'removed'
        AND NOT public.is_blocked_between(p.user_id, auth.uid())
        AND (
          p.user_id = auth.uid()
          OR (p.visibility = 'public' AND public.can_view_full_social_content(p.user_id, auth.uid()))
          OR (p.visibility = 'connections' AND public.is_following(auth.uid(), p.user_id) AND public.can_view_profile(p.user_id, auth.uid()))
        )
    )
  );

DROP POLICY IF EXISTS post_reactions_select_permitted ON public.post_reactions;
CREATE POLICY post_reactions_select_permitted ON public.post_reactions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND p.deleted_at IS NULL
        AND p.moderation_status <> 'removed'
        AND NOT public.is_blocked_between(p.user_id, auth.uid())
        AND (
          p.user_id = auth.uid()
          OR (p.visibility = 'public' AND public.can_view_full_social_content(p.user_id, auth.uid()))
          OR (p.visibility = 'connections' AND public.is_following(auth.uid(), p.user_id) AND public.can_view_profile(p.user_id, auth.uid()))
        )
    )
  );

DROP POLICY IF EXISTS post_reactions_insert_own ON public.post_reactions;
CREATE POLICY post_reactions_insert_own ON public.post_reactions
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND p.deleted_at IS NULL
        AND p.moderation_status <> 'removed'
        AND NOT public.is_blocked_between(p.user_id, auth.uid())
        AND (
          p.user_id = auth.uid()
          OR (p.visibility = 'public' AND public.can_view_full_social_content(p.user_id, auth.uid()))
          OR (p.visibility = 'connections' AND public.is_following(auth.uid(), p.user_id) AND public.can_view_profile(p.user_id, auth.uid()))
        )
    )
  );

DROP POLICY IF EXISTS polls_select_permitted ON public.polls;
CREATE POLICY polls_select_permitted ON public.polls
  FOR SELECT TO authenticated
  USING (
    (
      post_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.posts p
        WHERE p.id = post_id
          AND p.deleted_at IS NULL
          AND p.moderation_status <> 'removed'
          AND NOT public.is_blocked_between(p.user_id, auth.uid())
          AND (
            p.user_id = auth.uid()
            OR (p.visibility = 'public' AND public.can_view_full_social_content(p.user_id, auth.uid()))
            OR (p.visibility = 'connections' AND public.is_following(auth.uid(), p.user_id))
          )
      )
    )
    OR (
      confession_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.confessions c
        WHERE c.id = confession_id AND c.status = 'published' AND c.moderation_status <> 'removed'
      )
    )
    OR (
      circle_post_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.circle_posts cp
        WHERE cp.id = circle_post_id
          AND cp.deleted_at IS NULL
          AND cp.moderation_status <> 'removed'
          AND public.can_view_circle(cp.circle_id, auth.uid())
      )
    )
  );

-- follows: read permitted edges, delete own edges; inserts go strictly through validated RPCs
DROP POLICY IF EXISTS follows_select_permitted ON public.follows;
CREATE POLICY follows_select_permitted ON public.follows
  FOR SELECT TO authenticated
  USING (
    NOT public.is_blocked_between(follower_id, auth.uid())
    AND NOT public.is_blocked_between(following_id, auth.uid())
    AND (
      follower_id = auth.uid()
      OR following_id = auth.uid()
      OR public.can_view_full_social_content(following_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS follows_delete_own ON public.follows;
CREATE POLICY follows_delete_own ON public.follows
  FOR DELETE TO authenticated
  USING (follower_id = auth.uid() OR following_id = auth.uid());

-- follow_requests: participants only; mutations go via validated RPCs
DROP POLICY IF EXISTS follow_requests_select_participant ON public.follow_requests;
CREATE POLICY follow_requests_select_participant ON public.follow_requests
  FOR SELECT TO authenticated
  USING (requester_id = auth.uid() OR target_id = auth.uid());

-- close_friends: strictly owner only!
DROP POLICY IF EXISTS close_friends_owner_only ON public.close_friends;
CREATE POLICY close_friends_owner_only ON public.close_friends
  FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid() AND friend_id <> auth.uid());

-- stories: privacy & active expiry enforced directly at RLS layer
DROP POLICY IF EXISTS stories_select_permitted ON public.stories;
CREATE POLICY stories_select_permitted ON public.stories
  FOR SELECT TO authenticated
  USING (public.can_view_story(id, auth.uid()));

DROP POLICY IF EXISTS stories_insert_own ON public.stories;
CREATE POLICY stories_insert_own ON public.stories
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS stories_update_own ON public.stories;
CREATE POLICY stories_update_own ON public.stories
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS stories_delete_own ON public.stories;
CREATE POLICY stories_delete_own ON public.stories
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- story_hidden_users: owner only
DROP POLICY IF EXISTS story_hidden_users_owner_only ON public.story_hidden_users;
CREATE POLICY story_hidden_users_owner_only ON public.story_hidden_users
  FOR ALL TO authenticated
  USING (story_owner_id = auth.uid())
  WITH CHECK (story_owner_id = auth.uid() AND hidden_user_id <> auth.uid());

-- story_views: ONLY the story owner sees viewer records; viewers see only their own view receipt
DROP POLICY IF EXISTS story_views_select_owner_or_self ON public.story_views;
CREATE POLICY story_views_select_owner_or_self ON public.story_views
  FOR SELECT TO authenticated
  USING (
    viewer_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.stories s
      WHERE s.id = story_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS story_views_insert_permitted ON public.story_views;
CREATE POLICY story_views_insert_permitted ON public.story_views
  FOR INSERT TO authenticated
  WITH CHECK (viewer_id = auth.uid() AND public.can_view_story(story_id, auth.uid()));

-- story_reactions: owner + self
DROP POLICY IF EXISTS story_reactions_select_owner_or_self ON public.story_reactions;
CREATE POLICY story_reactions_select_owner_or_self ON public.story_reactions
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.stories s
      WHERE s.id = story_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS story_reactions_manage_self ON public.story_reactions;
CREATE POLICY story_reactions_manage_self ON public.story_reactions
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND public.can_view_story(story_id, auth.uid()));

-- story_replies: owner + sender
DROP POLICY IF EXISTS story_replies_select_owner_or_self ON public.story_replies;
CREATE POLICY story_replies_select_owner_or_self ON public.story_replies
  FOR SELECT TO authenticated
  USING (
    sender_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.stories s
      WHERE s.id = story_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS story_replies_insert_self ON public.story_replies;
CREATE POLICY story_replies_insert_self ON public.story_replies
  FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND public.can_view_story(story_id, auth.uid()));

-- user_notification_preferences: strictly owner only
DROP POLICY IF EXISTS user_notification_preferences_owner_only ON public.user_notification_preferences;
CREATE POLICY user_notification_preferences_owner_only ON public.user_notification_preferences
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- notifications: owner reads non-deleted items and can update read/deleted state
DROP POLICY IF EXISTS notifications_select_own ON public.notifications;
CREATE POLICY notifications_select_own ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND deleted_at IS NULL);

DROP POLICY IF EXISTS notifications_update_own ON public.notifications;
CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- circles
DROP POLICY IF EXISTS circles_select_permitted ON public.circles;
CREATE POLICY circles_select_permitted ON public.circles
  FOR SELECT TO authenticated
  USING (public.can_view_circle(id, auth.uid()));

DROP POLICY IF EXISTS circles_insert_own ON public.circles;
CREATE POLICY circles_insert_own ON public.circles
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS circles_update_moderator ON public.circles;
CREATE POLICY circles_update_moderator ON public.circles
  FOR UPDATE TO authenticated
  USING (public.is_circle_moderator(id, auth.uid()))
  WITH CHECK (public.is_circle_moderator(id, auth.uid()));

-- circle_members
DROP POLICY IF EXISTS circle_members_select_permitted ON public.circle_members;
CREATE POLICY circle_members_select_permitted ON public.circle_members
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.can_view_circle(circle_id, auth.uid())
  );

-- circle_posts
DROP POLICY IF EXISTS circle_posts_select_permitted ON public.circle_posts;
CREATE POLICY circle_posts_select_permitted ON public.circle_posts
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND moderation_status <> 'removed'
    AND NOT public.is_blocked_between(user_id, auth.uid())
    AND public.can_view_circle(circle_id, auth.uid())
  );

DROP POLICY IF EXISTS circle_posts_insert_member ON public.circle_posts;
CREATE POLICY circle_posts_insert_member ON public.circle_posts
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND public.is_circle_active_member(circle_id, auth.uid())
  );

DROP POLICY IF EXISTS circle_posts_update_owner_or_mod ON public.circle_posts;
CREATE POLICY circle_posts_update_owner_or_mod ON public.circle_posts
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.is_circle_moderator(circle_id, auth.uid()))
  WITH CHECK (user_id = auth.uid() OR public.is_circle_moderator(circle_id, auth.uid()));

-- circle_post_reactions
DROP POLICY IF EXISTS circle_post_reactions_select_permitted ON public.circle_post_reactions;
CREATE POLICY circle_post_reactions_select_permitted ON public.circle_post_reactions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.circle_posts cp
      WHERE cp.id = circle_post_id
        AND cp.deleted_at IS NULL
        AND cp.moderation_status <> 'removed'
        AND public.can_view_circle(cp.circle_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS circle_post_reactions_manage_own ON public.circle_post_reactions;
CREATE POLICY circle_post_reactions_manage_own ON public.circle_post_reactions
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.circle_posts cp
      WHERE cp.id = circle_post_id
        AND cp.deleted_at IS NULL
        AND public.is_circle_active_member(cp.circle_id, auth.uid())
    )
  );

-- circle_comments
DROP POLICY IF EXISTS circle_comments_select_permitted ON public.circle_comments;
CREATE POLICY circle_comments_select_permitted ON public.circle_comments
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND moderation_status <> 'removed'
    AND NOT public.is_blocked_between(user_id, auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.circle_posts cp
      WHERE cp.id = circle_post_id
        AND cp.deleted_at IS NULL
        AND public.can_view_circle(cp.circle_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS circle_comments_insert_member ON public.circle_comments;
CREATE POLICY circle_comments_insert_member ON public.circle_comments
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.circle_posts cp
      WHERE cp.id = circle_post_id
        AND cp.deleted_at IS NULL
        AND public.is_circle_active_member(cp.circle_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS circle_comments_update_owner_or_mod ON public.circle_comments;
CREATE POLICY circle_comments_update_owner_or_mod ON public.circle_comments
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.circle_posts cp
      WHERE cp.id = circle_post_id AND public.is_circle_moderator(cp.circle_id, auth.uid())
    )
  )
  WITH CHECK (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.circle_posts cp
      WHERE cp.id = circle_post_id AND public.is_circle_moderator(cp.circle_id, auth.uid())
    )
  );

-- events & event_rsvps
DROP POLICY IF EXISTS events_select_permitted ON public.events;
CREATE POLICY events_select_permitted ON public.events
  FOR SELECT TO authenticated
  USING (public.can_view_event(id, auth.uid()));

DROP POLICY IF EXISTS events_insert_own ON public.events;
CREATE POLICY events_insert_own ON public.events
  FOR INSERT TO authenticated
  WITH CHECK (organizer_id = auth.uid());

DROP POLICY IF EXISTS events_update_own ON public.events;
CREATE POLICY events_update_own ON public.events
  FOR UPDATE TO authenticated
  USING (organizer_id = auth.uid())
  WITH CHECK (organizer_id = auth.uid());

DROP POLICY IF EXISTS event_rsvps_select_permitted ON public.event_rsvps;
CREATE POLICY event_rsvps_select_permitted ON public.event_rsvps
  FOR SELECT TO authenticated
  USING (
    (user_id = auth.uid() OR public.can_view_event(event_id, auth.uid()))
    AND NOT public.is_blocked_between(user_id, auth.uid())
  );

DROP POLICY IF EXISTS event_rsvps_manage_own ON public.event_rsvps;
CREATE POLICY event_rsvps_manage_own ON public.event_rsvps
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND public.can_view_event(event_id, auth.uid()));

-- ===========================================================================
-- 4. NOTIFICATION CATEGORY, REALTIME BROADCAST & TRIGGER SUITE
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.set_notification_category_defaults()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.type IN ('mutual_match', 'compliment_received', 'secret_reveal', 'blind_reveal', 'match_unmatched') THEN
    NEW.category := 'dating';
  ELSIF NEW.type IN ('new_message', 'message_request', 'message_request_accepted') THEN
    NEW.category := 'messaging';
  ELSIF NEW.type IN ('circle_invite', 'community', 'event') THEN
    NEW.category := 'community';
  ELSE
    NEW.category := 'social';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notifications_category_defaults ON public.notifications;
CREATE TRIGGER trg_notifications_category_defaults
  BEFORE INSERT ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.set_notification_category_defaults();

CREATE OR REPLACE FUNCTION public.broadcast_notification_realtime()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, realtime
AS $$
BEGIN
  IF NEW.deleted_at IS NULL THEN
    PERFORM realtime.send(
      jsonb_build_object(
        'notificationId', NEW.id,
        'type', NEW.type,
        'category', NEW.category,
        'title', NEW.title,
        'href', NEW.href,
        'createdAt', NEW.created_at
      ),
      'notification_created',
      'user:' || NEW.user_id::text,
      true
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notifications_realtime_push ON public.notifications;
CREATE TRIGGER trg_notifications_realtime_push
  AFTER INSERT OR UPDATE ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.broadcast_notification_realtime();

-- Follow notifications
CREATE OR REPLACE FUNCTION public.notify_on_follow_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_follower record;
BEGIN
  SELECT username, display_name INTO v_follower FROM public.profiles WHERE id = NEW.follower_id;
  IF FOUND THEN
    PERFORM public.internal_create_notification(
      NEW.following_id,
      'new_follower'::public.vybe_notification_type,
      'social',
      'New follower',
      v_follower.display_name || ' (@' || v_follower.username || ') started following you.',
      '/profile/' || v_follower.username,
      NEW.follower_id,
      NULL,
      'follow:' || NEW.follower_id::text
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_follows_notify ON public.follows;
CREATE TRIGGER trg_follows_notify
  AFTER INSERT ON public.follows
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_follow_insert();

CREATE OR REPLACE FUNCTION public.notify_on_follow_request_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req record;
  v_target record;
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'pending' THEN
    SELECT username, display_name INTO v_req FROM public.profiles WHERE id = NEW.requester_id;
    IF FOUND THEN
      PERFORM public.internal_create_notification(
        NEW.target_id,
        'follow_request'::public.vybe_notification_type,
        'social',
        'Follow request',
        v_req.display_name || ' (@' || v_req.username || ') requested to follow you.',
        '/settings/followers',
        NEW.requester_id,
        NULL,
        'follow_req:' || NEW.requester_id::text
      );
    END IF;
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status = 'accepted' THEN
    SELECT username, display_name INTO v_target FROM public.profiles WHERE id = NEW.target_id;
    IF FOUND THEN
      PERFORM public.internal_create_notification(
        NEW.requester_id,
        'follow_accepted'::public.vybe_notification_type,
        'social',
        'Follow request accepted',
        v_target.display_name || ' accepted your follow request.',
        '/profile/' || v_target.username,
        NEW.target_id,
        NULL,
        'follow_acc:' || NEW.target_id::text
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_follow_requests_notify ON public.follow_requests;
CREATE TRIGGER trg_follow_requests_notify
  AFTER INSERT OR UPDATE OF status ON public.follow_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_follow_request_change();

-- Post reaction notification (grouped by post)
CREATE OR REPLACE FUNCTION public.notify_on_post_reaction()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_post_owner uuid;
  v_actor record;
BEGIN
  SELECT user_id INTO v_post_owner FROM public.posts WHERE id = NEW.post_id;
  SELECT display_name, username INTO v_actor FROM public.profiles WHERE id = NEW.user_id;
  IF v_post_owner IS NOT NULL AND v_actor.display_name IS NOT NULL THEN
    PERFORM public.internal_create_notification(
      v_post_owner,
      'like'::public.vybe_notification_type,
      'social',
      'New reaction on your post',
      v_actor.display_name || ' reacted (' || NEW.reaction_type::text || ') to your post.',
      '/home',
      NEW.user_id,
      NULL,
      'post_like:' || NEW.post_id::text
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_post_reactions_notify ON public.post_reactions;
CREATE TRIGGER trg_post_reactions_notify
  AFTER INSERT ON public.post_reactions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_post_reaction();

-- Post comment, reply & @mention notifications
CREATE OR REPLACE FUNCTION public.notify_on_post_comment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_post_owner uuid;
  v_parent_owner uuid;
  v_actor record;
  v_mention_match text[];
  v_mentioned_id uuid;
BEGIN
  SELECT user_id INTO v_post_owner FROM public.posts WHERE id = NEW.post_id;
  SELECT display_name, username INTO v_actor FROM public.profiles WHERE id = NEW.user_id;

  IF v_actor.display_name IS NULL THEN
    RETURN NEW;
  END IF;

  IF v_post_owner IS NOT NULL AND v_post_owner <> NEW.user_id THEN
    PERFORM public.internal_create_notification(
      v_post_owner,
      'post_comment'::public.vybe_notification_type,
      'social',
      'New comment on your post',
      v_actor.display_name || ' commented on your post.',
      '/home',
      NEW.user_id,
      NULL,
      'post_comment:' || NEW.post_id::text
    );
  END IF;

  IF NEW.parent_comment_id IS NOT NULL THEN
    SELECT user_id INTO v_parent_owner FROM public.post_comments WHERE id = NEW.parent_comment_id;
    IF v_parent_owner IS NOT NULL AND v_parent_owner <> NEW.user_id AND v_parent_owner <> v_post_owner THEN
      PERFORM public.internal_create_notification(
        v_parent_owner,
        'comment_reply'::public.vybe_notification_type,
        'social',
        'New reply to your comment',
        v_actor.display_name || ' replied to your comment.',
        '/home',
        NEW.user_id,
        NULL,
        'comment_reply:' || NEW.parent_comment_id::text
      );
    END IF;
  END IF;

  FOR v_mention_match IN
    SELECT DISTINCT regexp_matches(lower(NEW.content), '@([a-z0-9._]{3,24})', 'g')
  LOOP
    SELECT id INTO v_mentioned_id FROM public.profiles WHERE lower(username) = v_mention_match[1] LIMIT 1;
    IF v_mentioned_id IS NOT NULL
       AND v_mentioned_id <> NEW.user_id
       AND public.can_view_full_social_content(v_post_owner, v_mentioned_id) THEN
      PERFORM public.internal_create_notification(
        v_mentioned_id,
        'post_mention'::public.vybe_notification_type,
        'social',
        'You were mentioned',
        v_actor.display_name || ' mentioned you in a comment.',
        '/home',
        NEW.user_id,
        NULL,
        'mention_comment:' || NEW.post_id::text || ':' || v_mentioned_id::text
      );
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_post_comments_notify ON public.post_comments;
CREATE TRIGGER trg_post_comments_notify
  AFTER INSERT ON public.post_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_post_comment();

CREATE OR REPLACE FUNCTION public.notify_on_post_mentions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor record;
  v_mention_match text[];
  v_mentioned_id uuid;
BEGIN
  SELECT display_name, username INTO v_actor FROM public.profiles WHERE id = NEW.user_id;
  IF v_actor.display_name IS NULL THEN
    RETURN NEW;
  END IF;

  FOR v_mention_match IN
    SELECT DISTINCT regexp_matches(lower(NEW.content), '@([a-z0-9._]{3,24})', 'g')
  LOOP
    SELECT id INTO v_mentioned_id FROM public.profiles WHERE lower(username) = v_mention_match[1] LIMIT 1;
    IF v_mentioned_id IS NOT NULL
       AND v_mentioned_id <> NEW.user_id
       AND public.can_view_full_social_content(NEW.user_id, v_mentioned_id) THEN
      PERFORM public.internal_create_notification(
        v_mentioned_id,
        'post_mention'::public.vybe_notification_type,
        'social',
        'Mentioned in a post',
        v_actor.display_name || ' mentioned you in a campus post.',
        '/home',
        NEW.user_id,
        NULL,
        'mention_post:' || NEW.id::text || ':' || v_mentioned_id::text
      );
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_posts_mentions_notify ON public.posts;
CREATE TRIGGER trg_posts_mentions_notify
  AFTER INSERT ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_post_mentions();

-- Story reaction & reply notifications
CREATE OR REPLACE FUNCTION public.notify_on_story_interaction()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner uuid;
  v_actor_id uuid;
  v_actor record;
BEGIN
  SELECT user_id INTO v_owner FROM public.stories WHERE id = NEW.story_id;
  IF v_owner IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'story_reactions' THEN
    v_actor_id := NEW.user_id;
    SELECT display_name INTO v_actor FROM public.profiles WHERE id = v_actor_id;
    PERFORM public.internal_create_notification(
      v_owner,
      'story_reaction'::public.vybe_notification_type,
      'social',
      'Story reaction',
      COALESCE(v_actor.display_name, 'Someone') || ' reacted ' || NEW.reaction || ' to your story.',
      '/stories',
      v_actor_id,
      NULL,
      'story_react:' || NEW.story_id::text
    );
  ELSE
    v_actor_id := NEW.sender_id;
    SELECT display_name INTO v_actor FROM public.profiles WHERE id = v_actor_id;
    PERFORM public.internal_create_notification(
      v_owner,
      'story_reply'::public.vybe_notification_type,
      'social',
      'New reply to your story',
      COALESCE(v_actor.display_name, 'Someone') || ' replied to your story.',
      '/stories',
      v_actor_id,
      NULL,
      'story_reply:' || NEW.story_id::text || ':' || v_actor_id::text
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_story_reactions_notify ON public.story_reactions;
CREATE TRIGGER trg_story_reactions_notify
  AFTER INSERT ON public.story_reactions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_story_interaction();

DROP TRIGGER IF EXISTS trg_story_replies_notify ON public.story_replies;
CREATE TRIGGER trg_story_replies_notify
  AFTER INSERT ON public.story_replies
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_story_interaction();

-- Privacy-safe Messaging notifications (NEVER expose raw DM message text in notifications)
CREATE OR REPLACE FUNCTION public.notify_on_new_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sender record;
  v_recipient uuid;
BEGIN
  IF NEW.message_type = 'system' THEN
    RETURN NEW;
  END IF;

  SELECT display_name INTO v_sender FROM public.profiles WHERE id = NEW.sender_id;

  FOR v_recipient IN
    SELECT cm.user_id
    FROM public.conversation_members cm
    WHERE cm.conversation_id = NEW.conversation_id
      AND cm.user_id <> NEW.sender_id
      AND cm.deleted_at IS NULL
      AND cm.is_muted = false
  LOOP
    PERFORM public.internal_create_notification(
      v_recipient,
      'new_message'::public.vybe_notification_type,
      'messaging',
      'New message',
      COALESCE(v_sender.display_name, 'Someone') || ' sent you a new message.',
      '/messages/' || NEW.conversation_id::text,
      NEW.sender_id,
      NULL,
      'dm:' || NEW.conversation_id::text
    );
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_messages_notify ON public.messages;
CREATE TRIGGER trg_messages_notify
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_new_message();

CREATE OR REPLACE FUNCTION public.notify_on_conversation_request()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor record;
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'pending' THEN
    SELECT display_name INTO v_actor FROM public.profiles WHERE id = NEW.sender_id;
    PERFORM public.internal_create_notification(
      NEW.receiver_id,
      'message_request'::public.vybe_notification_type,
      'messaging',
      'New message request',
      COALESCE(v_actor.display_name, 'Someone') || ' sent you a message request.',
      '/message-requests',
      NEW.sender_id,
      NULL,
      'msg_req:' || NEW.sender_id::text
    );
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status = 'accepted' THEN
    SELECT display_name INTO v_actor FROM public.profiles WHERE id = NEW.receiver_id;
    PERFORM public.internal_create_notification(
      NEW.sender_id,
      'message_request_accepted'::public.vybe_notification_type,
      'messaging',
      'Message request accepted',
      COALESCE(v_actor.display_name, 'Someone') || ' accepted your message request.',
      '/messages',
      NEW.receiver_id,
      NULL,
      'msg_req_acc:' || NEW.receiver_id::text
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_conversation_requests_notify ON public.conversation_requests;
CREATE TRIGGER trg_conversation_requests_notify
  AFTER INSERT OR UPDATE OF status ON public.conversation_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_conversation_request();

-- Phase 6 Block Cleanup Trigger: severs follows, follow requests, close friends & notifications
CREATE OR REPLACE FUNCTION public.handle_user_block_social_cleanup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.follows
  WHERE (follower_id = NEW.blocker_id AND following_id = NEW.blocked_id)
     OR (follower_id = NEW.blocked_id AND following_id = NEW.blocker_id);

  UPDATE public.follow_requests
  SET status = 'declined', responded_at = now()
  WHERE status = 'pending'
    AND (
      (requester_id = NEW.blocker_id AND target_id = NEW.blocked_id)
      OR (requester_id = NEW.blocked_id AND target_id = NEW.blocker_id)
    );

  DELETE FROM public.close_friends
  WHERE (owner_id = NEW.blocker_id AND friend_id = NEW.blocked_id)
     OR (owner_id = NEW.blocked_id AND friend_id = NEW.blocker_id);

  UPDATE public.notifications
  SET deleted_at = now()
  WHERE deleted_at IS NULL
    AND (
      (user_id = NEW.blocker_id AND related_user_id = NEW.blocked_id)
      OR (user_id = NEW.blocked_id AND related_user_id = NEW.blocker_id)
    );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_blocks_social_cleanup ON public.user_blocks;
CREATE TRIGGER trg_user_blocks_social_cleanup
  AFTER INSERT ON public.user_blocks
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_user_block_social_cleanup();

-- ===========================================================================
-- 5. FOLLOWING & CLOSE FRIENDS RPCS
-- ===========================================================================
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

CREATE OR REPLACE FUNCTION public.unfollow_user(p_target_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  DELETE FROM public.follows
  WHERE follower_id = v_uid AND following_id = p_target_id;

  UPDATE public.follow_requests
  SET status = 'cancelled', responded_at = now()
  WHERE requester_id = v_uid AND target_id = p_target_id AND status = 'pending';

  RETURN jsonb_build_object('isFollowing', false, 'requestStatus', null);
END;
$$;

CREATE OR REPLACE FUNCTION public.remove_follower(p_follower_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  DELETE FROM public.follows
  WHERE follower_id = p_follower_id AND following_id = v_uid;

  DELETE FROM public.close_friends
  WHERE owner_id = v_uid AND friend_id = p_follower_id;

  RETURN jsonb_build_object('removed', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.respond_follow_request(
  p_request_id uuid,
  p_decision text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_req record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF p_decision NOT IN ('accept', 'decline', 'cancel') THEN
    RAISE EXCEPTION 'Invalid follow request decision.';
  END IF;

  SELECT * INTO v_req FROM public.follow_requests WHERE id = p_request_id;
  IF NOT FOUND OR v_req.status <> 'pending' THEN
    RAISE EXCEPTION 'Follow request is no longer pending.';
  END IF;

  IF p_decision = 'cancel' THEN
    IF v_req.requester_id <> v_uid THEN
      RAISE EXCEPTION 'Only the requester can cancel this request.';
    END IF;
    UPDATE public.follow_requests SET status = 'cancelled', responded_at = now() WHERE id = p_request_id;
    RETURN jsonb_build_object('status', 'cancelled');
  END IF;

  IF v_req.target_id <> v_uid THEN
    RAISE EXCEPTION 'Only the recipient can accept or decline this request.';
  END IF;

  IF p_decision = 'accept' THEN
    IF public.is_blocked_between(v_req.requester_id, v_req.target_id) THEN
      UPDATE public.follow_requests SET status = 'declined', responded_at = now() WHERE id = p_request_id;
      RAISE EXCEPTION 'Cannot accept request due to block settings.';
    END IF;

    INSERT INTO public.follows (follower_id, following_id)
    VALUES (v_req.requester_id, v_req.target_id)
    ON CONFLICT DO NOTHING;

    UPDATE public.follow_requests SET status = 'accepted', responded_at = now() WHERE id = p_request_id;
    RETURN jsonb_build_object('status', 'accepted');
  END IF;

  UPDATE public.follow_requests SET status = 'declined', responded_at = now() WHERE id = p_request_id;
  RETURN jsonb_build_object('status', 'declined');
END;
$$;

CREATE OR REPLACE FUNCTION public.get_follow_relationship(p_target_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_out_status text;
  v_in_id uuid;
  v_can_view_full boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT status INTO v_out_status
  FROM public.follow_requests
  WHERE requester_id = v_uid AND target_id = p_target_id AND status = 'pending';

  SELECT id INTO v_in_id
  FROM public.follow_requests
  WHERE requester_id = p_target_id AND target_id = v_uid AND status = 'pending';

  v_can_view_full := public.can_view_full_social_content(p_target_id, v_uid);

  RETURN jsonb_build_object(
    'isFollowing', public.is_following(v_uid, p_target_id),
    'isFollowedBy', public.is_following(p_target_id, v_uid),
    'outgoingRequestStatus', v_out_status,
    'incomingRequestId', v_in_id,
    'isCloseFriend', public.is_close_friend(v_uid, p_target_id),
    'canViewFullSocialContent', v_can_view_full,
    'isMatched', public.is_matched_between(v_uid, p_target_id)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.list_follow_connections(
  p_user_id uuid,
  p_kind text DEFAULT 'followers',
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
  v_uid uuid := auth.uid();
  v_clean_search text := lower(trim(COALESCE(p_search, '')));
  v_items jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF p_kind NOT IN ('followers', 'following') THEN
    RAISE EXCEPTION 'Invalid list type.';
  END IF;
  IF NOT public.can_view_full_social_content(p_user_id, v_uid) THEN
    RETURN jsonb_build_object('restricted', true, 'items', '[]'::jsonb);
  END IF;

  IF p_kind = 'followers' THEN
    SELECT COALESCE(jsonb_agg(row_json ORDER BY created_at DESC), '[]'::jsonb)
    INTO v_items
    FROM (
      SELECT
        f.created_at,
        jsonb_build_object(
          'id', p.id,
          'username', p.username,
          'displayName', p.display_name,
          'avatarPath', p.avatar_path,
          'bio', CASE WHEN ups.bio_visibility = 'everyone' OR public.is_following(v_uid, p.id) OR p.id = v_uid THEN p.bio ELSE NULL END,
          'collegeName', CASE WHEN ups.college_visibility = 'everyone' OR public.is_following(v_uid, p.id) OR p.id = v_uid THEN p.college_name ELSE NULL END,
          'isFollowing', public.is_following(v_uid, p.id),
          'isFollowedBy', public.is_following(p.id, v_uid),
          'isCloseFriend', public.is_close_friend(v_uid, p.id),
          'followedAt', f.created_at
        ) AS row_json
      FROM public.follows f
      JOIN public.profiles p ON p.id = f.follower_id
      JOIN public.user_privacy_settings ups ON ups.user_id = p.id
      WHERE f.following_id = p_user_id
        AND NOT public.is_blocked_between(v_uid, p.id)
        AND (
          v_clean_search = ''
          OR lower(p.username) LIKE '%' || v_clean_search || '%'
          OR lower(p.display_name) LIKE '%' || v_clean_search || '%'
        )
      ORDER BY f.created_at DESC
      LIMIT GREATEST(1, LEAST(p_limit, 100))
    ) t;
  ELSE
    SELECT COALESCE(jsonb_agg(row_json ORDER BY created_at DESC), '[]'::jsonb)
    INTO v_items
    FROM (
      SELECT
        f.created_at,
        jsonb_build_object(
          'id', p.id,
          'username', p.username,
          'displayName', p.display_name,
          'avatarPath', p.avatar_path,
          'bio', CASE WHEN ups.bio_visibility = 'everyone' OR public.is_following(v_uid, p.id) OR p.id = v_uid THEN p.bio ELSE NULL END,
          'collegeName', CASE WHEN ups.college_visibility = 'everyone' OR public.is_following(v_uid, p.id) OR p.id = v_uid THEN p.college_name ELSE NULL END,
          'isFollowing', public.is_following(v_uid, p.id),
          'isFollowedBy', public.is_following(p.id, v_uid),
          'isCloseFriend', public.is_close_friend(v_uid, p.id),
          'followedAt', f.created_at
        ) AS row_json
      FROM public.follows f
      JOIN public.profiles p ON p.id = f.following_id
      JOIN public.user_privacy_settings ups ON ups.user_id = p.id
      WHERE f.follower_id = p_user_id
        AND NOT public.is_blocked_between(v_uid, p.id)
        AND (
          v_clean_search = ''
          OR lower(p.username) LIKE '%' || v_clean_search || '%'
          OR lower(p.display_name) LIKE '%' || v_clean_search || '%'
        )
      ORDER BY f.created_at DESC
      LIMIT GREATEST(1, LEAST(p_limit, 100))
    ) t;
  END IF;

  RETURN jsonb_build_object('restricted', false, 'items', v_items);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_follow_requests_overview()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_incoming jsonb;
  v_outgoing jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'requestId', fr.id,
    'userId', p.id,
    'username', p.username,
    'displayName', p.display_name,
    'avatarPath', p.avatar_path,
    'collegeName', CASE WHEN ups.college_visibility = 'everyone' THEN p.college_name ELSE NULL END,
    'createdAt', fr.created_at
  ) ORDER BY fr.created_at DESC), '[]'::jsonb)
  INTO v_incoming
  FROM public.follow_requests fr
  JOIN public.profiles p ON p.id = fr.requester_id
  JOIN public.user_privacy_settings ups ON ups.user_id = p.id
  WHERE fr.target_id = v_uid
    AND fr.status = 'pending'
    AND NOT public.is_blocked_between(v_uid, p.id);

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'requestId', fr.id,
    'userId', p.id,
    'username', p.username,
    'displayName', p.display_name,
    'avatarPath', p.avatar_path,
    'createdAt', fr.created_at
  ) ORDER BY fr.created_at DESC), '[]'::jsonb)
  INTO v_outgoing
  FROM public.follow_requests fr
  JOIN public.profiles p ON p.id = fr.target_id
  WHERE fr.requester_id = v_uid
    AND fr.status = 'pending'
    AND NOT public.is_blocked_between(v_uid, p.id);

  RETURN jsonb_build_object('incoming', v_incoming, 'outgoing', v_outgoing);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_follow_suggestions(p_limit integer DEFAULT 8)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH me AS (
    SELECT p.id, p.college_name
    FROM public.profiles p
    WHERE p.id = auth.uid()
  ),
  my_interests AS (
    SELECT pi.interest_id FROM public.profile_interests pi WHERE pi.profile_id = auth.uid()
  )
  SELECT COALESCE(jsonb_agg(row_obj ORDER BY score DESC, followers_count DESC), '[]'::jsonb)
  FROM (
    SELECT
      p.followers_count,
      (
        (SELECT COUNT(*) FROM public.profile_interests pi WHERE pi.profile_id = p.id AND pi.interest_id IN (SELECT interest_id FROM my_interests)) * 4
        + CASE WHEN (SELECT college_name FROM me) IS NOT NULL AND p.college_name = (SELECT college_name FROM me) THEN 3 ELSE 0 END
        + CASE WHEN EXISTS (SELECT 1 FROM public.follows f2 WHERE f2.follower_id = p.id AND f2.following_id = auth.uid()) THEN 5 ELSE 0 END
      ) AS score,
      jsonb_build_object(
        'id', p.id,
        'username', p.username,
        'displayName', p.display_name,
        'avatarPath', p.avatar_path,
        'bio', CASE WHEN ups.bio_visibility = 'everyone' THEN p.bio ELSE NULL END,
        'collegeName', CASE WHEN ups.college_visibility = 'everyone' THEN p.college_name ELSE NULL END,
        'followersCount', p.followers_count,
        'isPrivate', (ups.profile_visibility = 'connections' OR ups.who_can_follow = 'approval_required'),
        'followsYou', EXISTS (SELECT 1 FROM public.follows f2 WHERE f2.follower_id = p.id AND f2.following_id = auth.uid()),
        'sharedInterestsCount', (
          SELECT COUNT(*)::int FROM public.profile_interests pi
          WHERE pi.profile_id = p.id AND pi.interest_id IN (SELECT interest_id FROM my_interests)
        ),
        'requestedByMe', EXISTS (
          SELECT 1 FROM public.follow_requests fr
          WHERE fr.requester_id = auth.uid() AND fr.target_id = p.id AND fr.status = 'pending'
        )
      ) AS row_obj
    FROM public.profiles p
    JOIN public.user_privacy_settings ups ON ups.user_id = p.id
    JOIN public.private_profiles pp ON pp.user_id = p.id
    WHERE auth.uid() IS NOT NULL
      AND p.id <> auth.uid()
      AND pp.account_status = 'active'
      AND ups.profile_visibility <> 'hidden'
      AND ups.who_can_follow <> 'nobody'
      AND NOT public.is_blocked_between(auth.uid(), p.id)
      AND NOT EXISTS (
        SELECT 1 FROM public.follows f
        WHERE f.follower_id = auth.uid() AND f.following_id = p.id
      )
    ORDER BY score DESC, p.followers_count DESC, p.created_at DESC
    LIMIT GREATEST(1, LEAST(p_limit, 24))
  ) ranked;
$$;

CREATE OR REPLACE FUNCTION public.manage_close_friend(
  p_friend_id uuid,
  p_action text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF p_friend_id IS NULL OR p_friend_id = v_uid THEN
    RAISE EXCEPTION 'Invalid Close Friend account.';
  END IF;
  IF p_action NOT IN ('add', 'remove') THEN
    RAISE EXCEPTION 'Invalid Close Friends action.';
  END IF;

  IF p_action = 'add' THEN
    IF public.is_blocked_between(v_uid, p_friend_id) THEN
      RAISE EXCEPTION 'Cannot add blocked account to Close Friends.';
    END IF;
    INSERT INTO public.close_friends (owner_id, friend_id)
    VALUES (v_uid, p_friend_id)
    ON CONFLICT DO NOTHING;
    RETURN jsonb_build_object('isCloseFriend', true);
  END IF;

  DELETE FROM public.close_friends WHERE owner_id = v_uid AND friend_id = p_friend_id;
  RETURN jsonb_build_object('isCloseFriend', false);
END;
$$;

CREATE OR REPLACE FUNCTION public.list_close_friends()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', p.id,
    'username', p.username,
    'displayName', p.display_name,
    'avatarPath', p.avatar_path,
    'collegeName', p.college_name,
    'addedAt', cf.created_at
  ) ORDER BY cf.created_at DESC), '[]'::jsonb)
  FROM public.close_friends cf
  JOIN public.profiles p ON p.id = cf.friend_id
  WHERE cf.owner_id = auth.uid()
    AND NOT public.is_blocked_between(auth.uid(), p.id);
$$;

-- ===========================================================================
-- 6. FOLLOWING-BASED, RANKED & TRENDING SOCIAL FEED RPC (CURSOR PAGINATED)
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.get_social_feed(
  p_tab text DEFAULT 'for-you',
  p_limit integer DEFAULT 10,
  p_cursor timestamptz DEFAULT NULL,
  p_search text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_tab text := COALESCE(NULLIF(trim(p_tab), ''), 'for-you');
  v_clean_search text := lower(trim(COALESCE(p_search, '')));
  v_limit integer := GREATEST(1, LEAST(p_limit, 30));
  v_rows jsonb;
  v_next_cursor timestamptz;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  WITH viewer_interests AS (
    SELECT interest_id FROM public.profile_interests WHERE profile_id = v_uid
  ),
  eligible AS (
    SELECT
      p.*,
      prof.username AS author_username,
      prof.display_name AS author_display_name,
      prof.avatar_path AS author_avatar_path,
      CASE
        WHEN prof.id = v_uid OR ups.college_visibility = 'everyone' OR public.is_following(v_uid, prof.id)
        THEN prof.college_name
        ELSE NULL
      END AS author_college,
      (SELECT COUNT(*)::int FROM public.post_reactions pr WHERE pr.post_id = p.id) AS reactions_count,
      (SELECT COUNT(*)::int FROM public.post_comments pc WHERE pc.post_id = p.id AND pc.deleted_at IS NULL AND pc.moderation_status <> 'removed') AS comments_count,
      (
        SELECT pr2.reaction_type::text
        FROM public.post_reactions pr2
        WHERE pr2.post_id = p.id AND pr2.user_id = v_uid
        LIMIT 1
      ) AS viewer_reaction,
      EXISTS (
        SELECT 1 FROM public.post_bookmarks pb WHERE pb.post_id = p.id AND pb.user_id = v_uid
      ) AS is_bookmarked,
      EXISTS (
        SELECT 1 FROM public.follows f WHERE f.follower_id = v_uid AND f.following_id = p.user_id
      ) AS viewer_follows_author,
      (
        SELECT COALESCE(array_agg(h.name ORDER BY h.name), ARRAY[]::text[])
        FROM public.post_hashtags ph
        JOIN public.hashtags h ON h.id = ph.hashtag_id
        WHERE ph.post_id = p.id
      ) AS tag_list,
      (
        SELECT COUNT(*)::int
        FROM public.profile_interests pi
        WHERE pi.profile_id = p.user_id
          AND pi.interest_id IN (SELECT interest_id FROM viewer_interests)
      ) AS shared_interest_count
    FROM public.posts p
    JOIN public.profiles prof ON prof.id = p.user_id
    JOIN public.user_privacy_settings ups ON ups.user_id = p.user_id
    WHERE p.deleted_at IS NULL
      AND p.moderation_status <> 'removed'
      AND NOT public.is_blocked_between(p.user_id, v_uid)
      AND (
        p.user_id = v_uid
        OR (p.visibility = 'public' AND public.can_view_full_social_content(p.user_id, v_uid))
        OR (p.visibility = 'connections' AND public.is_following(v_uid, p.user_id) AND ups.profile_visibility <> 'hidden')
      )
      AND (p_cursor IS NULL OR p.created_at < p_cursor)
      AND (
        v_clean_tab <> 'following'
        OR p.user_id = v_uid
        OR public.is_following(v_uid, p.user_id)
      )
      AND (
        v_clean_tab <> 'trending'
        OR p.created_at >= now() - interval '14 days'
      )
      AND (
        v_clean_search = ''
        OR lower(p.content) LIKE '%' || v_clean_search || '%'
        OR lower(prof.username) LIKE '%' || v_clean_search || '%'
        OR lower(prof.display_name) LIKE '%' || v_clean_search || '%'
        OR lower(COALESCE(p.mood, '')) LIKE '%' || v_clean_search || '%'
        OR EXISTS (
          SELECT 1 FROM public.post_hashtags ph2
          JOIN public.hashtags h2 ON h2.id = ph2.hashtag_id
          WHERE ph2.post_id = p.id AND h2.name LIKE '%' || replace(v_clean_search, '#', '') || '%'
        )
      )
  ),
  scored AS (
    SELECT
      e.*,
      CASE
        WHEN v_clean_tab = 'trending' THEN (e.reactions_count * 2 + e.comments_count * 3)::numeric
        WHEN v_clean_tab = 'for-you' THEN (
          (e.reactions_count * 1.5 + e.comments_count * 2.5)
          + CASE WHEN e.viewer_follows_author THEN 6 ELSE 0 END
          + LEAST(e.shared_interest_count * 2, 8)
          + GREATEST(0, 48 - EXTRACT(EPOCH FROM (now() - e.created_at)) / 3600.0) * 0.45
        )
        ELSE 0
      END AS feed_score
    FROM eligible e
  ),
  limited AS (
    SELECT *
    FROM scored
    ORDER BY
      CASE WHEN v_clean_tab IN ('trending', 'for-you') THEN feed_score ELSE 0 END DESC,
      created_at DESC,
      id DESC
    LIMIT v_limit
  )
  SELECT
    COALESCE(jsonb_agg(jsonb_build_object(
      'id', l.id,
      'userId', l.user_id,
      'author', jsonb_build_object(
        'id', l.user_id,
        'username', l.author_username,
        'displayName', l.author_display_name,
        'avatarPath', l.author_avatar_path,
        'collegeName', l.author_college
      ),
      'content', l.content,
      'mood', l.mood,
      'locationTag', l.location_tag,
      'visibility', l.visibility,
      'createdAt', l.created_at,
      'updatedAt', l.updated_at,
      'reactionsCount', l.reactions_count,
      'commentsCount', l.comments_count,
      'viewerReaction', l.viewer_reaction,
      'isBookmarked', l.is_bookmarked,
      'hashtags', l.tag_list,
      'isOwner', (l.user_id = v_uid),
      'viewerFollowsAuthor', l.viewer_follows_author
    ) ORDER BY
      CASE WHEN v_clean_tab IN ('trending', 'for-you') THEN l.feed_score ELSE 0 END DESC,
      l.created_at DESC,
      l.id DESC
    ), '[]'::jsonb),
    MIN(l.created_at)
  INTO v_rows, v_next_cursor
  FROM limited l;

  RETURN jsonb_build_object(
    'items', v_rows,
    'nextCursor', v_next_cursor,
    'hasMore', jsonb_array_length(v_rows) >= v_limit
  );
END;
$$;

-- ===========================================================================
-- 7. TEXT-ONLY STORIES RPCS (24H EXPIRY, PRIVACY, CLOSE FRIENDS, OWNER VIEWERS)
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.create_text_story(
  p_text_content text,
  p_story_kind text DEFAULT 'thought',
  p_emoji_accent text DEFAULT NULL,
  p_bg_style text DEFAULT 'midnight-plum',
  p_font_style text DEFAULT 'sans',
  p_text_align text DEFAULT 'center',
  p_visibility text DEFAULT 'everyone',
  p_expires_hours integer DEFAULT 24
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean text := trim(COALESCE(p_text_content, ''));
  v_hours integer := GREATEST(1, LEAST(COALESCE(p_expires_hours, 24), 48));
  v_story record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF char_length(v_clean) < 1 OR char_length(v_clean) > 380 THEN
    RAISE EXCEPTION 'Story text must be between 1 and 380 characters.';
  END IF;

  INSERT INTO public.stories (
    user_id,
    story_kind,
    text_content,
    emoji_accent,
    bg_style,
    font_style,
    text_align,
    visibility,
    expires_at
  ) VALUES (
    v_uid,
    CASE WHEN p_story_kind IN ('thought', 'mood', 'question', 'quote', 'update') THEN p_story_kind ELSE 'thought' END,
    v_clean,
    NULLIF(trim(COALESCE(p_emoji_accent, '')), ''),
    CASE WHEN p_bg_style IN ('midnight-plum', 'velvet-rose', 'obsidian-violet', 'burgundy-glow', 'lavender-dusk', 'coral-sunset') THEN p_bg_style ELSE 'midnight-plum' END,
    CASE WHEN p_font_style IN ('sans', 'display', 'mono', 'serif') THEN p_font_style ELSE 'sans' END,
    CASE WHEN p_text_align IN ('left', 'center') THEN p_text_align ELSE 'center' END,
    CASE WHEN p_visibility IN ('everyone', 'followers', 'close_friends') THEN p_visibility ELSE 'everyone' END,
    now() + make_interval(hours => v_hours)
  )
  RETURNING * INTO v_story;

  RETURN jsonb_build_object(
    'id', v_story.id,
    'userId', v_story.user_id,
    'storyKind', v_story.story_kind,
    'textContent', v_story.text_content,
    'emojiAccent', v_story.emoji_accent,
    'bgStyle', v_story.bg_style,
    'fontStyle', v_story.font_style,
    'textAlign', v_story.text_align,
    'visibility', v_story.visibility,
    'expiresAt', v_story.expires_at,
    'createdAt', v_story.created_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_active_stories_tray()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_groups jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  -- Perform lazy non-blocking expiry hygiene occasionally on read
  DELETE FROM public.stories
  WHERE expires_at <= now() - interval '6 hours';

  WITH visible_stories AS (
    SELECT
      s.*,
      p.username,
      p.display_name,
      p.avatar_path,
      EXISTS (
        SELECT 1 FROM public.story_views sv WHERE sv.story_id = s.id AND sv.viewer_id = v_uid
      ) AS is_viewed,
      (
        SELECT sr.reaction FROM public.story_reactions sr WHERE sr.story_id = s.id AND sr.user_id = v_uid LIMIT 1
      ) AS my_reaction,
      CASE WHEN s.user_id = v_uid THEN (
        SELECT COUNT(*)::int FROM public.story_views sv2 WHERE sv2.story_id = s.id AND sv2.viewer_id <> v_uid
      ) ELSE NULL END AS views_count,
      CASE WHEN s.user_id = v_uid THEN (
        SELECT COUNT(*)::int FROM public.story_reactions sr2 WHERE sr2.story_id = s.id
      ) ELSE NULL END AS reactions_count,
      CASE WHEN s.user_id = v_uid THEN (
        SELECT COUNT(*)::int FROM public.story_replies srep WHERE srep.story_id = s.id
      ) ELSE NULL END AS replies_count
    FROM public.stories s
    JOIN public.profiles p ON p.id = s.user_id
    WHERE public.can_view_story(s.id, v_uid)
  ),
  grouped AS (
    SELECT
      vs.user_id,
      (vs.user_id = v_uid) AS is_own,
      MIN(vs.username) AS username,
      MIN(vs.display_name) AS display_name,
      MIN(vs.avatar_path) AS avatar_path,
      bool_or(NOT vs.is_viewed) AS has_unseen,
      MAX(vs.created_at) AS latest_at,
      jsonb_agg(jsonb_build_object(
        'id', vs.id,
        'userId', vs.user_id,
        'storyKind', vs.story_kind,
        'textContent', vs.text_content,
        'emojiAccent', vs.emoji_accent,
        'bgStyle', vs.bg_style,
        'fontStyle', vs.font_style,
        'textAlign', vs.text_align,
        'visibility', vs.visibility,
        'expiresAt', vs.expires_at,
        'createdAt', vs.created_at,
        'isViewed', vs.is_viewed,
        'myReaction', vs.my_reaction,
        'viewsCount', vs.views_count,
        'reactionsCount', vs.reactions_count,
        'repliesCount', vs.replies_count
      ) ORDER BY vs.created_at ASC) AS slides
    FROM visible_stories vs
    GROUP BY vs.user_id
  )
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'userId', g.user_id,
    'isOwn', g.is_own,
    'username', g.username,
    'displayName', g.display_name,
    'avatarPath', g.avatar_path,
    'hasUnseen', g.has_unseen,
    'latestAt', g.latest_at,
    'stories', g.slides
  ) ORDER BY g.is_own DESC, g.has_unseen DESC, g.latest_at DESC), '[]'::jsonb)
  INTO v_groups
  FROM grouped g;

  RETURN v_groups;
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_story_viewed(p_story_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF NOT public.can_view_story(p_story_id, v_uid) THEN
    RAISE EXCEPTION 'Story is no longer available or not permitted.';
  END IF;

  INSERT INTO public.story_views (story_id, viewer_id)
  VALUES (p_story_id, v_uid)
  ON CONFLICT (story_id, viewer_id) DO NOTHING;

  RETURN jsonb_build_object('viewed', true);
END;
$$;

-- Owner-only viewer analytics & story replies
CREATE OR REPLACE FUNCTION public.get_story_viewers(p_story_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_viewers jsonb;
  v_replies jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT user_id INTO v_owner FROM public.stories WHERE id = p_story_id AND deleted_at IS NULL;
  IF NOT FOUND OR v_owner <> v_uid THEN
    RAISE EXCEPTION 'Only the story owner can access individual story viewer details.';
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'viewerId', p.id,
    'username', p.username,
    'displayName', p.display_name,
    'avatarPath', p.avatar_path,
    'viewedAt', sv.viewed_at,
    'reaction', (SELECT sr.reaction FROM public.story_reactions sr WHERE sr.story_id = p_story_id AND sr.user_id = p.id LIMIT 1)
  ) ORDER BY sv.viewed_at DESC), '[]'::jsonb)
  INTO v_viewers
  FROM public.story_views sv
  JOIN public.profiles p ON p.id = sv.viewer_id
  WHERE sv.story_id = p_story_id
    AND sv.viewer_id <> v_uid
    AND NOT public.is_blocked_between(v_uid, p.id);

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', r.id,
    'senderId', p.id,
    'username', p.username,
    'displayName', p.display_name,
    'avatarPath', p.avatar_path,
    'content', r.content,
    'createdAt', r.created_at
  ) ORDER BY r.created_at DESC), '[]'::jsonb)
  INTO v_replies
  FROM public.story_replies r
  JOIN public.profiles p ON p.id = r.sender_id
  WHERE r.story_id = p_story_id
    AND NOT public.is_blocked_between(v_uid, p.id);

  RETURN jsonb_build_object('viewers', v_viewers, 'replies', v_replies);
END;
$$;

CREATE OR REPLACE FUNCTION public.react_to_story(
  p_story_id uuid,
  p_reaction text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean text := trim(COALESCE(p_reaction, ''));
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF NOT public.can_view_story(p_story_id, v_uid) THEN
    RAISE EXCEPTION 'Story is unavailable.';
  END IF;
  IF char_length(v_clean) < 1 OR char_length(v_clean) > 16 THEN
    RAISE EXCEPTION 'Invalid reaction.';
  END IF;

  INSERT INTO public.story_reactions (story_id, user_id, reaction)
  VALUES (p_story_id, v_uid, v_clean)
  ON CONFLICT (story_id, user_id) DO UPDATE
    SET reaction = EXCLUDED.reaction,
        created_at = now();

  RETURN jsonb_build_object('reaction', v_clean);
END;
$$;

CREATE OR REPLACE FUNCTION public.reply_to_story(
  p_story_id uuid,
  p_content text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean text := trim(COALESCE(p_content, ''));
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF NOT public.can_view_story(p_story_id, v_uid) THEN
    RAISE EXCEPTION 'Story is unavailable.';
  END IF;
  IF char_length(v_clean) < 1 OR char_length(v_clean) > 360 THEN
    RAISE EXCEPTION 'Reply must be between 1 and 360 characters.';
  END IF;

  INSERT INTO public.story_replies (story_id, sender_id, content)
  VALUES (p_story_id, v_uid, v_clean)
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('replyId', v_id, 'content', v_clean);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_story(p_story_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  UPDATE public.stories
  SET deleted_at = now()
  WHERE id = p_story_id AND user_id = v_uid AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Story not found or not owned by you.';
  END IF;

  RETURN jsonb_build_object('deleted', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.manage_story_hidden_user(
  p_target_id uuid,
  p_hide boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF p_target_id IS NULL OR p_target_id = v_uid THEN
    RAISE EXCEPTION 'Invalid account.';
  END IF;

  IF p_hide THEN
    INSERT INTO public.story_hidden_users (story_owner_id, hidden_user_id)
    VALUES (v_uid, p_target_id)
    ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM public.story_hidden_users
    WHERE story_owner_id = v_uid AND hidden_user_id = p_target_id;
  END IF;

  RETURN jsonb_build_object('hidden', p_hide);
END;
$$;

CREATE OR REPLACE FUNCTION public.list_story_hidden_users()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', p.id,
    'username', p.username,
    'displayName', p.display_name,
    'avatarPath', p.avatar_path,
    'hiddenAt', shu.created_at
  ) ORDER BY shu.created_at DESC), '[]'::jsonb)
  FROM public.story_hidden_users shu
  JOIN public.profiles p ON p.id = shu.hidden_user_id
  WHERE shu.story_owner_id = auth.uid();
$$;

-- ===========================================================================
-- 8. NOTIFICATIONS CENTRE, GLOBAL SEARCH & EXPLORE, AND PERSONAL ACTIVITY
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.get_notifications_centre(
  p_category text DEFAULT 'all',
  p_unread_only boolean DEFAULT false,
  p_limit integer DEFAULT 40
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_items jsonb;
  v_unread_count integer;
  v_prefs jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT COUNT(*)::int INTO v_unread_count
  FROM public.notifications
  WHERE user_id = v_uid AND deleted_at IS NULL AND is_read = false;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', n.id,
    'type', n.type,
    'category', n.category,
    'title', n.title,
    'description', n.description,
    'href', n.href,
    'isRead', n.is_read,
    'createdAt', n.created_at,
    'relatedUser', CASE WHEN p.id IS NOT NULL THEN jsonb_build_object(
      'id', p.id,
      'username', p.username,
      'displayName', p.display_name,
      'avatarPath', p.avatar_path
    ) ELSE NULL END
  ) ORDER BY n.created_at DESC), '[]'::jsonb)
  INTO v_items
  FROM (
    SELECT *
    FROM public.notifications n2
    WHERE n2.user_id = v_uid
      AND n2.deleted_at IS NULL
      AND (p_category = 'all' OR n2.category = p_category)
      AND (NOT p_unread_only OR n2.is_read = false)
    ORDER BY n2.created_at DESC
    LIMIT GREATEST(1, LEAST(p_limit, 100))
  ) n
  LEFT JOIN public.profiles p ON p.id = n.related_user_id;

  SELECT jsonb_build_object(
    'likesEnabled', unp.likes_enabled,
    'commentsEnabled', unp.comments_enabled,
    'followersEnabled', unp.followers_enabled,
    'matchesEnabled', unp.matches_enabled,
    'messagesEnabled', unp.messages_enabled,
    'storiesEnabled', unp.stories_enabled,
    'communitiesEnabled', unp.communities_enabled,
    'eventsEnabled', unp.events_enabled
  )
  INTO v_prefs
  FROM public.user_notification_preferences unp
  WHERE unp.user_id = v_uid;

  RETURN jsonb_build_object(
    'unreadCount', v_unread_count,
    'items', v_items,
    'preferences', COALESCE(v_prefs, jsonb_build_object(
      'likesEnabled', true,
      'commentsEnabled', true,
      'followersEnabled', true,
      'matchesEnabled', true,
      'messagesEnabled', true,
      'storiesEnabled', true,
      'communitiesEnabled', true,
      'eventsEnabled', true
    ))
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_notification_read(p_notification_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  UPDATE public.notifications
  SET is_read = true
  WHERE id = p_notification_id AND user_id = v_uid AND deleted_at IS NULL;

  RETURN jsonb_build_object('updated', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_all_notifications_read(p_category text DEFAULT 'all')
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_count integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  UPDATE public.notifications
  SET is_read = true
  WHERE user_id = v_uid
    AND deleted_at IS NULL
    AND is_read = false
    AND (p_category = 'all' OR category = p_category);

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN jsonb_build_object('markedCount', v_count);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_notification(p_notification_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  UPDATE public.notifications
  SET deleted_at = now(), is_read = true
  WHERE id = p_notification_id AND user_id = v_uid;

  RETURN jsonb_build_object('deleted', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_notification_preferences(p_patch jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  INSERT INTO public.user_notification_preferences (user_id)
  VALUES (v_uid)
  ON CONFLICT (user_id) DO NOTHING;

  UPDATE public.user_notification_preferences
  SET
    likes_enabled = COALESCE((p_patch ->> 'likesEnabled')::boolean, likes_enabled),
    comments_enabled = COALESCE((p_patch ->> 'commentsEnabled')::boolean, comments_enabled),
    followers_enabled = COALESCE((p_patch ->> 'followersEnabled')::boolean, followers_enabled),
    matches_enabled = COALESCE((p_patch ->> 'matchesEnabled')::boolean, matches_enabled),
    messages_enabled = COALESCE((p_patch ->> 'messagesEnabled')::boolean, messages_enabled),
    stories_enabled = COALESCE((p_patch ->> 'storiesEnabled')::boolean, stories_enabled),
    communities_enabled = COALESCE((p_patch ->> 'communitiesEnabled')::boolean, communities_enabled),
    events_enabled = COALESCE((p_patch ->> 'eventsEnabled')::boolean, events_enabled)
  WHERE user_id = v_uid
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'likesEnabled', v_row.likes_enabled,
    'commentsEnabled', v_row.comments_enabled,
    'followersEnabled', v_row.followers_enabled,
    'matchesEnabled', v_row.matches_enabled,
    'messagesEnabled', v_row.messages_enabled,
    'storiesEnabled', v_row.stories_enabled,
    'communitiesEnabled', v_row.communities_enabled,
    'eventsEnabled', v_row.events_enabled
  );
END;
$$;

-- Global search & explore (strictly public-safe fields, excludes hidden/blocked accounts & secret matches)
CREATE OR REPLACE FUNCTION public.global_explore_search(
  p_query text DEFAULT '',
  p_category text DEFAULT 'all',
  p_limit integer DEFAULT 12
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_q text := lower(trim(COALESCE(p_query, '')));
  v_tag_q text := replace(v_q, '#', '');
  v_lim integer := GREATEST(1, LEAST(p_limit, 30));
  v_people jsonb := '[]'::jsonb;
  v_posts jsonb := '[]'::jsonb;
  v_hashtags jsonb := '[]'::jsonb;
  v_confessions jsonb := '[]'::jsonb;
  v_circles jsonb := '[]'::jsonb;
  v_events jsonb := '[]'::jsonb;
  v_interests jsonb := '[]'::jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF p_category IN ('all', 'people') THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', p.id,
      'username', p.username,
      'displayName', p.display_name,
      'avatarPath', p.avatar_path,
      'bio', CASE WHEN ups.bio_visibility = 'everyone' OR public.is_following(v_uid, p.id) OR p.id = v_uid THEN p.bio ELSE NULL END,
      'collegeName', CASE WHEN ups.college_visibility = 'everyone' OR public.is_following(v_uid, p.id) OR p.id = v_uid THEN p.college_name ELSE NULL END,
      'followersCount', p.followers_count,
      'isPrivate', (ups.profile_visibility = 'connections'),
      'isFollowing', public.is_following(v_uid, p.id)
    ) ORDER BY p.followers_count DESC, p.created_at DESC), '[]'::jsonb)
    INTO v_people
    FROM (
      SELECT p2.*
      FROM public.profiles p2
      JOIN public.user_privacy_settings ups2 ON ups2.user_id = p2.id
      JOIN public.private_profiles pp2 ON pp2.user_id = p2.id
      WHERE pp2.account_status = 'active'
        AND ups2.profile_visibility <> 'hidden'
        AND NOT public.is_blocked_between(v_uid, p2.id)
        AND (
          v_q = ''
          OR lower(p2.username) LIKE '%' || v_q || '%'
          OR lower(p2.display_name) LIKE '%' || v_q || '%'
          OR (ups2.college_visibility = 'everyone' AND lower(COALESCE(p2.college_name, '')) LIKE '%' || v_q || '%')
        )
      ORDER BY p2.followers_count DESC, p2.created_at DESC
      LIMIT v_lim
    ) p
    JOIN public.user_privacy_settings ups ON ups.user_id = p.id;
  END IF;

  IF p_category IN ('all', 'posts') THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', po.id,
      'content', po.content,
      'mood', po.mood,
      'createdAt', po.created_at,
      'authorUsername', pr.username,
      'authorDisplayName', pr.display_name,
      'authorAvatarPath', pr.avatar_path,
      'reactionsCount', (SELECT COUNT(*)::int FROM public.post_reactions r WHERE r.post_id = po.id),
      'commentsCount', (SELECT COUNT(*)::int FROM public.post_comments c WHERE c.post_id = po.id AND c.deleted_at IS NULL)
    ) ORDER BY po.created_at DESC), '[]'::jsonb)
    INTO v_posts
    FROM (
      SELECT po2.*
      FROM public.posts po2
      WHERE po2.deleted_at IS NULL
        AND po2.moderation_status <> 'removed'
        AND NOT public.is_blocked_between(v_uid, po2.user_id)
        AND (
          po2.user_id = v_uid
          OR (po2.visibility = 'public' AND public.can_view_full_social_content(po2.user_id, v_uid))
        )
        AND (
          v_q = ''
          OR lower(po2.content) LIKE '%' || v_q || '%'
          OR EXISTS (
            SELECT 1 FROM public.post_hashtags ph JOIN public.hashtags h ON h.id = ph.hashtag_id
            WHERE ph.post_id = po2.id AND h.name LIKE '%' || v_tag_q || '%'
          )
        )
      ORDER BY po2.created_at DESC
      LIMIT v_lim
    ) po
    JOIN public.profiles pr ON pr.id = po.user_id;
  END IF;

  IF p_category IN ('all', 'hashtags', 'posts') THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'name', h.name,
      'postCount', tag_counts.cnt
    ) ORDER BY tag_counts.cnt DESC, h.name ASC), '[]'::jsonb)
    INTO v_hashtags
    FROM (
      SELECT h2.id, COUNT(*)::int AS cnt
      FROM public.post_hashtags ph2
      JOIN public.hashtags h2 ON h2.id = ph2.hashtag_id
      JOIN public.posts po3 ON po3.id = ph2.post_id
      WHERE po3.deleted_at IS NULL
        AND po3.moderation_status <> 'removed'
        AND (v_tag_q = '' OR h2.name LIKE '%' || v_tag_q || '%')
      GROUP BY h2.id
      ORDER BY cnt DESC
      LIMIT v_lim
    ) tag_counts
    JOIN public.hashtags h ON h.id = tag_counts.id;
  END IF;

  IF p_category IN ('all', 'confessions') THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', c.id,
      'category', c.category,
      'content', c.content,
      'anonymousDisplayName', c.anonymous_display_name,
      'createdAt', c.created_at,
      'reactionsCount', (SELECT COUNT(*)::int FROM public.confession_reactions cr WHERE cr.confession_id = c.id),
      'commentsCount', (SELECT COUNT(*)::int FROM public.confession_comments cc WHERE cc.confession_id = c.id AND cc.moderation_status <> 'removed')
    ) ORDER BY c.created_at DESC), '[]'::jsonb)
    INTO v_confessions
    FROM (
      SELECT c2.*
      FROM public.confessions c2
      WHERE c2.status = 'published'
        AND c2.moderation_status <> 'removed'
        AND (v_q = '' OR lower(c2.content) LIKE '%' || v_q || '%' OR lower(c2.category) LIKE '%' || v_q || '%')
      ORDER BY c2.created_at DESC
      LIMIT v_lim
    ) c;
  END IF;

  IF p_category IN ('all', 'circles') THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', c.id,
      'slug', c.slug,
      'name', c.name,
      'category', c.category,
      'description', c.description,
      'themeStyle', c.theme_style,
      'visibility', c.visibility,
      'membersCount', c.members_count,
      'postsCount', c.posts_count,
      'isMember', public.is_circle_active_member(c.id, v_uid)
    ) ORDER BY c.members_count DESC, c.created_at DESC), '[]'::jsonb)
    INTO v_circles
    FROM (
      SELECT c2.*
      FROM public.circles c2
      WHERE (c2.visibility = 'public' OR public.is_circle_active_member(c2.id, v_uid))
        AND NOT public.is_blocked_between(v_uid, c2.created_by)
        AND (
          v_q = ''
          OR lower(c2.name) LIKE '%' || v_q || '%'
          OR lower(c2.category) LIKE '%' || v_q || '%'
          OR lower(c2.description) LIKE '%' || v_q || '%'
        )
      ORDER BY c2.members_count DESC
      LIMIT v_lim
    ) c;
  END IF;

  IF p_category IN ('all', 'events') THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', e.id,
      'title', e.title,
      'category', e.category,
      'eventDate', e.event_date,
      'startTime', e.start_time,
      'generalVenue', e.general_venue,
      'rsvpCount', e.rsvp_count,
      'status', e.status
    ) ORDER BY e.event_date ASC, e.rsvp_count DESC), '[]'::jsonb)
    INTO v_events
    FROM (
      SELECT e2.*
      FROM public.events e2
      WHERE e2.status = 'scheduled'
        AND e2.event_date >= CURRENT_DATE
        AND public.can_view_event(e2.id, v_uid)
        AND (
          v_q = ''
          OR lower(e2.title) LIKE '%' || v_q || '%'
          OR lower(e2.category) LIKE '%' || v_q || '%'
          OR lower(e2.general_venue) LIKE '%' || v_q || '%'
        )
      ORDER BY e2.event_date ASC, e2.rsvp_count DESC
      LIMIT v_lim
    ) e;
  END IF;

  IF p_category IN ('all', 'interests') THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', i.id,
      'name', i.name,
      'category', i.category,
      'memberCount', ic.cnt
    ) ORDER BY ic.cnt DESC, i.name ASC), '[]'::jsonb)
    INTO v_interests
    FROM (
      SELECT i2.id, COUNT(pi.profile_id)::int AS cnt
      FROM public.interests i2
      LEFT JOIN public.profile_interests pi ON pi.interest_id = i2.id
      WHERE v_q = '' OR lower(i2.name) LIKE '%' || v_q || '%' OR lower(i2.category) LIKE '%' || v_q || '%'
      GROUP BY i2.id
      ORDER BY cnt DESC, i2.name ASC
      LIMIT v_lim
    ) ic
    JOIN public.interests i ON i.id = ic.id;
  END IF;

  RETURN jsonb_build_object(
    'people', v_people,
    'posts', v_posts,
    'hashtags', v_hashtags,
    'confessions', v_confessions,
    'circles', v_circles,
    'events', v_events,
    'interests', v_interests
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_personal_activity(
  p_filter text DEFAULT 'all',
  p_limit integer DEFAULT 40
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_items jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  WITH activity_stream AS (
    -- Own recent posts
    SELECT
      p.id::text AS id,
      'post'::text AS kind,
      'Published a post'::text AS title,
      left(p.content, 110) AS summary,
      '/home'::text AS href,
      p.created_at AS created_at
    FROM public.posts p
    WHERE p.user_id = v_uid AND p.deleted_at IS NULL

    UNION ALL

    -- Own recent comments
    SELECT
      pc.id::text AS id,
      'comment'::text AS kind,
      'Commented on a post'::text AS title,
      left(pc.content, 110) AS summary,
      '/home'::text AS href,
      pc.created_at AS created_at
    FROM public.post_comments pc
    WHERE pc.user_id = v_uid AND pc.deleted_at IS NULL

    UNION ALL

    -- Own recent post reactions
    SELECT
      pr.id::text AS id,
      'reaction'::text AS kind,
      'Reacted (' || pr.reaction_type::text || ') to a post'::text AS title,
      left(po.content, 90) AS summary,
      '/home'::text AS href,
      pr.created_at AS created_at
    FROM public.post_reactions pr
    JOIN public.posts po ON po.id = pr.post_id
    WHERE pr.user_id = v_uid AND po.deleted_at IS NULL

    UNION ALL

    -- New followers received
    SELECT
      'follower:' || f.follower_id::text AS id,
      'follower'::text AS kind,
      'New follower'::text AS title,
      prof.display_name || ' (@' || prof.username || ') followed you' AS summary,
      '/profile/' || prof.username AS href,
      f.created_at AS created_at
    FROM public.follows f
    JOIN public.profiles prof ON prof.id = f.follower_id
    WHERE f.following_id = v_uid
      AND NOT public.is_blocked_between(v_uid, prof.id)

    UNION ALL

    -- Recent mutual matches (non-blocked active)
    SELECT
      'match:' || m.id::text AS id,
      'match'::text AS kind,
      'Mutual match'::text AS title,
      'Matched with ' || prof.display_name || ' (@' || prof.username || ')' AS summary,
      '/matches'::text AS href,
      m.matched_at AS created_at
    FROM public.matches m
    JOIN public.profiles prof ON prof.id = CASE WHEN m.user_one_id = v_uid THEN m.user_two_id ELSE m.user_one_id END
    WHERE (m.user_one_id = v_uid OR m.user_two_id = v_uid)
      AND m.status = 'active'
      AND NOT public.is_blocked_between(v_uid, prof.id)

    UNION ALL

    -- Circle participation
    SELECT
      'circle:' || cm.circle_id::text AS id,
      'circle'::text AS kind,
      'Joined circle'::text AS title,
      'Joined ' || c.name || ' (' || c.category || ')' AS summary,
      '/circles'::text AS href,
      cm.joined_at AS created_at
    FROM public.circle_members cm
    JOIN public.circles c ON c.id = cm.circle_id
    WHERE cm.user_id = v_uid AND cm.status = 'active'

    UNION ALL

    -- Own stories & replies
    SELECT
      'story:' || s.id::text AS id,
      'story'::text AS kind,
      'Posted a text story'::text AS title,
      left(s.text_content, 100) AS summary,
      '/stories'::text AS href,
      s.created_at AS created_at
    FROM public.stories s
    WHERE s.user_id = v_uid AND s.deleted_at IS NULL
  )
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', a.id,
    'kind', a.kind,
    'title', a.title,
    'summary', a.summary,
    'href', a.href,
    'createdAt', a.created_at
  ) ORDER BY a.created_at DESC), '[]'::jsonb)
  INTO v_items
  FROM (
    SELECT *
    FROM activity_stream
    WHERE p_filter = 'all' OR kind = p_filter
    ORDER BY created_at DESC
    LIMIT GREATEST(1, LEAST(p_limit, 80))
  ) a;

  RETURN v_items;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_my_submitted_reports()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', r.id,
    'targetType', r.target_type,
    'reason', r.reason,
    'status', r.moderation_status,
    'createdAt', r.created_at
  ) ORDER BY r.created_at DESC), '[]'::jsonb)
  FROM public.reports r
  WHERE r.reporter_user_id = auth.uid()
  LIMIT 30;
$$;

-- ===========================================================================
-- 9. CAMPUS CIRCLES & CAMPUS EVENTS RPCS + SECURE POLL VOTE GUARD
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.create_circle(
  p_name text,
  p_category text,
  p_description text,
  p_rules text DEFAULT NULL,
  p_visibility text DEFAULT 'public',
  p_theme_style text DEFAULT 'midnight-plum'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_name text := trim(COALESCE(p_name, ''));
  v_base_slug text;
  v_slug text;
  v_circle record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF char_length(v_clean_name) < 3 OR char_length(v_clean_name) > 64 THEN
    RAISE EXCEPTION 'Circle name must be between 3 and 64 characters.';
  END IF;

  v_base_slug := lower(regexp_replace(v_clean_name, '[^a-zA-Z0-9]+', '-', 'g'));
  v_base_slug := regexp_replace(v_base_slug, '^-+|-+$', '', 'g');
  IF char_length(v_base_slug) < 3 THEN
    v_base_slug := 'vybe-circle';
  END IF;
  v_slug := left(v_base_slug, 40) || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);

  INSERT INTO public.circles (
    slug, name, category, description, rules, theme_style, visibility, created_by
  ) VALUES (
    v_slug,
    v_clean_name,
    p_category,
    trim(p_description),
    NULLIF(trim(COALESCE(p_rules, '')), ''),
    CASE WHEN p_theme_style IN ('midnight-plum', 'velvet-rose', 'obsidian-violet', 'burgundy-glow', 'lavender-dusk', 'coral-sunset') THEN p_theme_style ELSE 'midnight-plum' END,
    CASE WHEN p_visibility IN ('public', 'private') THEN p_visibility ELSE 'public' END,
    v_uid
  )
  RETURNING * INTO v_circle;

  INSERT INTO public.circle_members (circle_id, user_id, role, status)
  VALUES (v_circle.id, v_uid, 'admin', 'active')
  ON CONFLICT DO NOTHING;

  RETURN jsonb_build_object(
    'id', v_circle.id,
    'slug', v_circle.slug,
    'name', v_circle.name,
    'category', v_circle.category,
    'visibility', v_circle.visibility
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.list_circles(
  p_category text DEFAULT 'All',
  p_search text DEFAULT ''
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'slug', c.slug,
    'name', c.name,
    'category', c.category,
    'description', c.description,
    'rules', c.rules,
    'themeStyle', c.theme_style,
    'visibility', c.visibility,
    'membersCount', c.members_count,
    'postsCount', c.posts_count,
    'createdBy', c.created_by,
    'createdAt', c.created_at,
    'myStatus', (SELECT cm.status FROM public.circle_members cm WHERE cm.circle_id = c.id AND cm.user_id = auth.uid()),
    'myRole', (SELECT cm.role FROM public.circle_members cm WHERE cm.circle_id = c.id AND cm.user_id = auth.uid())
  ) ORDER BY
    (SELECT cm.status = 'active' FROM public.circle_members cm WHERE cm.circle_id = c.id AND cm.user_id = auth.uid()) DESC NULLS LAST,
    c.members_count DESC,
    c.created_at DESC
  ), '[]'::jsonb)
  FROM public.circles c
  WHERE auth.uid() IS NOT NULL
    AND NOT public.is_blocked_between(auth.uid(), c.created_by)
    AND (p_category = 'All' OR c.category = p_category)
    AND (
      trim(COALESCE(p_search, '')) = ''
      OR lower(c.name) LIKE '%' || lower(trim(p_search)) || '%'
      OR lower(c.description) LIKE '%' || lower(trim(p_search)) || '%'
    );
$$;

CREATE OR REPLACE FUNCTION public.join_or_leave_circle(
  p_circle_id uuid,
  p_action text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_circle record;
  v_actor record;
  v_next_status text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF p_action NOT IN ('join', 'leave') THEN
    RAISE EXCEPTION 'Invalid action.';
  END IF;

  SELECT * INTO v_circle FROM public.circles WHERE id = p_circle_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Circle not found.';
  END IF;
  IF public.is_blocked_between(v_uid, v_circle.created_by) THEN
    RAISE EXCEPTION 'Unable to interact with this circle.';
  END IF;

  IF p_action = 'leave' THEN
    IF v_circle.created_by = v_uid THEN
      RAISE EXCEPTION 'The circle creator cannot leave without transferring ownership.';
    END IF;
    DELETE FROM public.circle_members WHERE circle_id = p_circle_id AND user_id = v_uid;
    RETURN jsonb_build_object('status', 'left');
  END IF;

  v_next_status := CASE WHEN v_circle.visibility = 'private' THEN 'pending' ELSE 'active' END;

  INSERT INTO public.circle_members (circle_id, user_id, role, status)
  VALUES (p_circle_id, v_uid, 'member', v_next_status)
  ON CONFLICT (circle_id, user_id) DO UPDATE
    SET status = CASE WHEN circle_members.status = 'removed' THEN 'pending' ELSE EXCLUDED.status END,
        updated_at = now();

  IF v_next_status = 'pending' THEN
    SELECT display_name INTO v_actor FROM public.profiles WHERE id = v_uid;
    PERFORM public.internal_create_notification(
      v_circle.created_by,
      'community'::public.vybe_notification_type,
      'community',
      'Circle join request',
      COALESCE(v_actor.display_name, 'A student') || ' requested to join ' || v_circle.name || '.',
      '/circles',
      v_uid,
      NULL,
      'circle_join:' || p_circle_id::text || ':' || v_uid::text
    );
  END IF;

  RETURN jsonb_build_object('status', v_next_status);
END;
$$;

CREATE OR REPLACE FUNCTION public.manage_circle_member(
  p_circle_id uuid,
  p_member_id uuid,
  p_action text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_circle record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF NOT public.is_circle_moderator(p_circle_id, v_uid) THEN
    RAISE EXCEPTION 'Moderator privileges required.';
  END IF;
  IF p_action NOT IN ('approve', 'remove', 'promote_mod', 'demote_member') THEN
    RAISE EXCEPTION 'Invalid moderation action.';
  END IF;

  SELECT * INTO v_circle FROM public.circles WHERE id = p_circle_id;
  IF p_member_id = v_circle.created_by THEN
    RAISE EXCEPTION 'Cannot modify the circle creator.';
  END IF;

  IF p_action = 'approve' THEN
    UPDATE public.circle_members SET status = 'active' WHERE circle_id = p_circle_id AND user_id = p_member_id;
    PERFORM public.internal_create_notification(
      p_member_id,
      'community'::public.vybe_notification_type,
      'community',
      'Circle request approved',
      'You are now a member of ' || v_circle.name || '.',
      '/circles',
      v_uid,
      NULL,
      'circle_acc:' || p_circle_id::text
    );
  ELSIF p_action = 'remove' THEN
    UPDATE public.circle_members SET status = 'removed' WHERE circle_id = p_circle_id AND user_id = p_member_id;
  ELSIF p_action = 'promote_mod' THEN
    UPDATE public.circle_members SET role = 'moderator', status = 'active' WHERE circle_id = p_circle_id AND user_id = p_member_id;
  ELSE
    UPDATE public.circle_members SET role = 'member' WHERE circle_id = p_circle_id AND user_id = p_member_id;
  END IF;

  RETURN jsonb_build_object('updated', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.create_circle_post(
  p_circle_id uuid,
  p_content text,
  p_poll_question text DEFAULT NULL,
  p_poll_options text[] DEFAULT NULL,
  p_poll_allow_multiple boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean text := trim(COALESCE(p_content, ''));
  v_post_id uuid;
  v_poll_id uuid;
  v_opt text;
  v_pos integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF NOT public.is_circle_active_member(p_circle_id, v_uid) THEN
    RAISE EXCEPTION 'Join this circle before posting.';
  END IF;
  IF char_length(v_clean) < 2 OR char_length(v_clean) > 1200 THEN
    RAISE EXCEPTION 'Post must be between 2 and 1200 characters.';
  END IF;

  INSERT INTO public.circle_posts (circle_id, user_id, content)
  VALUES (p_circle_id, v_uid, v_clean)
  RETURNING id INTO v_post_id;

  IF NULLIF(trim(COALESCE(p_poll_question, '')), '') IS NOT NULL
     AND p_poll_options IS NOT NULL
     AND array_length(p_poll_options, 1) >= 2 THEN
    INSERT INTO public.polls (circle_post_id, question, allow_multiple)
    VALUES (v_post_id, trim(p_poll_question), COALESCE(p_poll_allow_multiple, false))
    RETURNING id INTO v_poll_id;

    FOREACH v_opt IN ARRAY p_poll_options LOOP
      IF char_length(trim(v_opt)) >= 1 THEN
        INSERT INTO public.poll_options (poll_id, label, position)
        VALUES (v_poll_id, left(trim(v_opt), 100), v_pos);
        v_pos := v_pos + 1;
      END IF;
    END LOOP;
  END IF;

  RETURN jsonb_build_object('postId', v_post_id, 'pollId', v_poll_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.toggle_circle_post_reaction(
  p_circle_post_id uuid,
  p_reaction public.reaction_kind DEFAULT 'like'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_post record;
  v_existing public.reaction_kind;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  SELECT * INTO v_post FROM public.circle_posts WHERE id = p_circle_post_id AND deleted_at IS NULL;
  IF NOT FOUND OR NOT public.is_circle_active_member(v_post.circle_id, v_uid) THEN
    RAISE EXCEPTION 'Join the circle to react.';
  END IF;

  SELECT reaction_type INTO v_existing
  FROM public.circle_post_reactions
  WHERE circle_post_id = p_circle_post_id AND user_id = v_uid;

  IF v_existing IS NOT NULL AND v_existing = p_reaction THEN
    DELETE FROM public.circle_post_reactions WHERE circle_post_id = p_circle_post_id AND user_id = v_uid;
    RETURN jsonb_build_object('viewerReaction', null);
  END IF;

  INSERT INTO public.circle_post_reactions (circle_post_id, user_id, reaction_type)
  VALUES (p_circle_post_id, v_uid, p_reaction)
  ON CONFLICT (circle_post_id, user_id) DO UPDATE SET reaction_type = EXCLUDED.reaction_type;

  RETURN jsonb_build_object('viewerReaction', p_reaction);
END;
$$;

CREATE OR REPLACE FUNCTION public.add_circle_comment(
  p_circle_post_id uuid,
  p_content text,
  p_parent_comment_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_post record;
  v_clean text := trim(COALESCE(p_content, ''));
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  SELECT * INTO v_post FROM public.circle_posts WHERE id = p_circle_post_id AND deleted_at IS NULL;
  IF NOT FOUND OR NOT public.is_circle_active_member(v_post.circle_id, v_uid) THEN
    RAISE EXCEPTION 'Join the circle to comment.';
  END IF;
  IF char_length(v_clean) < 1 OR char_length(v_clean) > 600 THEN
    RAISE EXCEPTION 'Comment must be between 1 and 600 characters.';
  END IF;

  INSERT INTO public.circle_comments (circle_post_id, user_id, parent_comment_id, content)
  VALUES (p_circle_post_id, v_uid, p_parent_comment_id, v_clean)
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('commentId', v_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_circle_post(p_circle_post_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_post record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  SELECT * INTO v_post FROM public.circle_posts WHERE id = p_circle_post_id AND deleted_at IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Circle post not found.';
  END IF;
  IF v_post.user_id <> v_uid AND NOT public.is_circle_moderator(v_post.circle_id, v_uid) THEN
    RAISE EXCEPTION 'You do not have permission to delete this circle post.';
  END IF;

  UPDATE public.circle_posts SET deleted_at = now() WHERE id = p_circle_post_id;
  RETURN jsonb_build_object('deleted', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_circle_detail(p_circle_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_circle record;
  v_is_member boolean;
  v_is_mod boolean;
  v_my_status text;
  v_my_role text;
  v_members jsonb := '[]'::jsonb;
  v_pending jsonb := '[]'::jsonb;
  v_posts jsonb := '[]'::jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_circle FROM public.circles WHERE id = p_circle_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Circle not found.';
  END IF;

  SELECT status, role INTO v_my_status, v_my_role
  FROM public.circle_members
  WHERE circle_id = p_circle_id AND user_id = v_uid;

  v_is_member := (v_my_status = 'active');
  v_is_mod := public.is_circle_moderator(p_circle_id, v_uid);

  IF v_circle.visibility = 'private' AND NOT v_is_member AND v_circle.created_by <> v_uid THEN
    RETURN jsonb_build_object(
      'restricted', true,
      'circle', jsonb_build_object(
        'id', v_circle.id,
        'slug', v_circle.slug,
        'name', v_circle.name,
        'category', v_circle.category,
        'description', v_circle.description,
        'rules', v_circle.rules,
        'themeStyle', v_circle.theme_style,
        'visibility', v_circle.visibility,
        'membersCount', v_circle.members_count,
        'postsCount', v_circle.posts_count,
        'myStatus', v_my_status,
        'myRole', v_my_role
      ),
      'members', '[]'::jsonb,
      'pendingMembers', '[]'::jsonb,
      'posts', '[]'::jsonb
    );
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'userId', p.id,
    'username', p.username,
    'displayName', p.display_name,
    'avatarPath', p.avatar_path,
    'role', cm.role,
    'joinedAt', cm.joined_at
  ) ORDER BY (cm.role = 'admin') DESC, (cm.role = 'moderator') DESC, cm.joined_at ASC), '[]'::jsonb)
  INTO v_members
  FROM public.circle_members cm
  JOIN public.profiles p ON p.id = cm.user_id
  WHERE cm.circle_id = p_circle_id
    AND cm.status = 'active'
    AND NOT public.is_blocked_between(v_uid, p.id);

  IF v_is_mod THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'userId', p.id,
      'username', p.username,
      'displayName', p.display_name,
      'avatarPath', p.avatar_path,
      'requestedAt', cm.joined_at
    ) ORDER BY cm.joined_at ASC), '[]'::jsonb)
    INTO v_pending
    FROM public.circle_members cm
    JOIN public.profiles p ON p.id = cm.user_id
    WHERE cm.circle_id = p_circle_id
      AND cm.status = 'pending'
      AND NOT public.is_blocked_between(v_uid, p.id);
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', cp.id,
    'userId', cp.user_id,
    'content', cp.content,
    'createdAt', cp.created_at,
    'author', jsonb_build_object(
      'id', p.id,
      'username', p.username,
      'displayName', p.display_name,
      'avatarPath', p.avatar_path
    ),
    'reactionsCount', (SELECT COUNT(*)::int FROM public.circle_post_reactions r WHERE r.circle_post_id = cp.id),
    'viewerReaction', (SELECT r2.reaction_type::text FROM public.circle_post_reactions r2 WHERE r2.circle_post_id = cp.id AND r2.user_id = v_uid LIMIT 1),
    'poll', (
      SELECT jsonb_build_object(
        'id', pl.id,
        'question', pl.question,
        'options', (
          SELECT COALESCE(jsonb_agg(jsonb_build_object(
            'id', po.id,
            'label', po.label,
            'voteCount', (SELECT COUNT(*)::int FROM public.poll_votes pv WHERE pv.option_id = po.id),
            'viewerVoted', EXISTS (SELECT 1 FROM public.poll_votes pv2 WHERE pv2.option_id = po.id AND pv2.user_id = v_uid)
          ) ORDER BY po.position ASC), '[]'::jsonb)
          FROM public.poll_options po WHERE po.poll_id = pl.id
        )
      )
      FROM public.polls pl WHERE pl.circle_post_id = cp.id LIMIT 1
    ),
    'comments', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', cc.id,
        'userId', cc.user_id,
        'parentCommentId', cc.parent_comment_id,
        'content', cc.content,
        'createdAt', cc.created_at,
        'authorUsername', cp2.username,
        'authorDisplayName', cp2.display_name,
        'authorAvatarPath', cp2.avatar_path
      ) ORDER BY cc.created_at ASC), '[]'::jsonb)
      FROM public.circle_comments cc
      JOIN public.profiles cp2 ON cp2.id = cc.user_id
      WHERE cc.circle_post_id = cp.id
        AND cc.deleted_at IS NULL
        AND cc.moderation_status <> 'removed'
        AND NOT public.is_blocked_between(v_uid, cc.user_id)
    )
  ) ORDER BY cp.created_at DESC), '[]'::jsonb)
  INTO v_posts
  FROM public.circle_posts cp
  JOIN public.profiles p ON p.id = cp.user_id
  WHERE cp.circle_id = p_circle_id
    AND cp.deleted_at IS NULL
    AND cp.moderation_status <> 'removed'
    AND NOT public.is_blocked_between(v_uid, cp.user_id);

  RETURN jsonb_build_object(
    'restricted', false,
    'circle', jsonb_build_object(
      'id', v_circle.id,
      'slug', v_circle.slug,
      'name', v_circle.name,
      'category', v_circle.category,
      'description', v_circle.description,
      'rules', v_circle.rules,
      'themeStyle', v_circle.theme_style,
      'visibility', v_circle.visibility,
      'membersCount', v_circle.members_count,
      'postsCount', v_circle.posts_count,
      'createdBy', v_circle.created_by,
      'myStatus', v_my_status,
      'myRole', v_my_role,
      'isModerator', v_is_mod
    ),
    'members', v_members,
    'pendingMembers', v_pending,
    'posts', v_posts
  );
END;
$$;

-- Add target permission guard to poll voting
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

  SELECT * INTO v_poll FROM public.polls WHERE id = p_poll_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Poll not found.';
  END IF;

  IF v_poll.post_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = v_poll.post_id
        AND p.deleted_at IS NULL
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

-- Events RPCs (Public Campus Venues Only)
CREATE OR REPLACE FUNCTION public.create_event(
  p_title text,
  p_description text,
  p_category text,
  p_event_date date,
  p_start_time text,
  p_general_venue text,
  p_end_time text DEFAULT NULL,
  p_visibility text DEFAULT 'public',
  p_circle_id uuid DEFAULT NULL,
  p_participant_limit integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_event record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF p_event_date < CURRENT_DATE THEN
    RAISE EXCEPTION 'Event date cannot be in the past.';
  END IF;

  INSERT INTO public.events (
    organizer_id, title, description, category, event_date, start_time, end_time, general_venue, visibility, circle_id, participant_limit
  ) VALUES (
    v_uid,
    trim(p_title),
    trim(p_description),
    p_category,
    p_event_date,
    trim(p_start_time),
    NULLIF(trim(COALESCE(p_end_time, '')), ''),
    trim(p_general_venue),
    CASE WHEN p_visibility IN ('public', 'followers', 'circle') THEN p_visibility ELSE 'public' END,
    p_circle_id,
    p_participant_limit
  )
  RETURNING * INTO v_event;

  RETURN jsonb_build_object('id', v_event.id, 'title', v_event.title);
END;
$$;

CREATE OR REPLACE FUNCTION public.update_event(
  p_event_id uuid,
  p_patch jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ev record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  UPDATE public.events
  SET
    title = COALESCE(NULLIF(trim(p_patch ->> 'title'), ''), title),
    description = COALESCE(NULLIF(trim(p_patch ->> 'description'), ''), description),
    category = COALESCE(NULLIF(trim(p_patch ->> 'category'), ''), category),
    event_date = COALESCE((p_patch ->> 'eventDate')::date, event_date),
    start_time = COALESCE(NULLIF(trim(p_patch ->> 'startTime'), ''), start_time),
    end_time = CASE WHEN p_patch ? 'endTime' THEN NULLIF(trim(p_patch ->> 'endTime'), '') ELSE end_time END,
    general_venue = COALESCE(NULLIF(trim(p_patch ->> 'generalVenue'), ''), general_venue),
    visibility = COALESCE(NULLIF(trim(p_patch ->> 'visibility'), ''), visibility),
    participant_limit = CASE WHEN p_patch ? 'participantLimit' THEN NULLIF(p_patch ->> 'participantLimit', '')::integer ELSE participant_limit END
  WHERE id = p_event_id AND organizer_id = v_uid AND status <> 'cancelled'
  RETURNING * INTO v_ev;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Event not found or cannot be edited.';
  END IF;

  RETURN jsonb_build_object('id', v_ev.id, 'updatedAt', v_ev.updated_at);
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_event(p_event_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ev record;
  v_rsvp_user uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  UPDATE public.events
  SET status = 'cancelled'
  WHERE id = p_event_id AND organizer_id = v_uid
  RETURNING * INTO v_ev;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only the event organizer can cancel this event.';
  END IF;

  FOR v_rsvp_user IN
    SELECT user_id FROM public.event_rsvps
    WHERE event_id = p_event_id AND status IN ('going', 'interested') AND user_id <> v_uid
  LOOP
    PERFORM public.internal_create_notification(
      v_rsvp_user,
      'event'::public.vybe_notification_type,
      'community',
      'Event cancelled',
      v_ev.title || ' has been cancelled by its organizer.',
      '/events',
      v_uid,
      NULL,
      'event_cancel:' || p_event_id::text
    );
  END LOOP;

  RETURN jsonb_build_object('status', 'cancelled');
END;
$$;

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

  SELECT * INTO v_ev FROM public.events WHERE id = p_event_id;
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

CREATE OR REPLACE FUNCTION public.list_events(
  p_category text DEFAULT 'All',
  p_search text DEFAULT '',
  p_upcoming_only boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', e.id,
    'organizerId', e.organizer_id,
    'organizerUsername', p.username,
    'organizerDisplayName', p.display_name,
    'organizerAvatarPath', p.avatar_path,
    'title', e.title,
    'description', e.description,
    'category', e.category,
    'eventDate', e.event_date,
    'startTime', e.start_time,
    'endTime', e.end_time,
    'generalVenue', e.general_venue,
    'visibility', e.visibility,
    'circleId', e.circle_id,
    'participantLimit', e.participant_limit,
    'rsvpCount', e.rsvp_count,
    'status', e.status,
    'myRsvp', (SELECT er.status FROM public.event_rsvps er WHERE er.event_id = e.id AND er.user_id = auth.uid()),
    'isOrganizer', (e.organizer_id = auth.uid()),
    'createdAt', e.created_at
  ) ORDER BY (e.status = 'scheduled') DESC, e.event_date ASC, e.created_at DESC), '[]'::jsonb)
  FROM public.events e
  JOIN public.profiles p ON p.id = e.organizer_id
  WHERE auth.uid() IS NOT NULL
    AND public.can_view_event(e.id, auth.uid())
    AND (NOT p_upcoming_only OR (e.event_date >= CURRENT_DATE AND e.status = 'scheduled'))
    AND (p_category = 'All' OR e.category = p_category)
    AND (
      trim(COALESCE(p_search, '')) = ''
      OR lower(e.title) LIKE '%' || lower(trim(p_search)) || '%'
      OR lower(e.general_venue) LIKE '%' || lower(trim(p_search)) || '%'
      OR lower(e.description) LIKE '%' || lower(trim(p_search)) || '%'
    );
$$;

CREATE OR REPLACE FUNCTION public.get_event_attendees(p_event_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_items jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF NOT public.can_view_event(p_event_id, v_uid) THEN
    RAISE EXCEPTION 'Event unavailable.';
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'userId', p.id,
    'username', p.username,
    'displayName', p.display_name,
    'avatarPath', p.avatar_path,
    'status', er.status
  ) ORDER BY er.updated_at DESC), '[]'::jsonb)
  INTO v_items
  FROM public.event_rsvps er
  JOIN public.profiles p ON p.id = er.user_id
  WHERE er.event_id = p_event_id
    AND er.status IN ('going', 'interested')
    AND NOT public.is_blocked_between(v_uid, p.id)
    AND public.can_view_profile(p.id, v_uid);

  RETURN v_items;
END;
$$;

-- ===========================================================================
-- 10. EXPLICIT FUNCTION GRANTS (AUTHENTICATED ONLY)
-- ===========================================================================
REVOKE ALL ON FUNCTION public.is_following(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_close_friend(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_view_full_social_content(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_view_story(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_circle_active_member(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_circle_moderator(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_view_circle(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_view_event(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_notification_type_enabled(uuid, public.vybe_notification_type) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.internal_create_notification(uuid, public.vybe_notification_type, text, text, text, text, uuid, uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.cleanup_expired_stories() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_following(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_full_social_content(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_story(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_circle_active_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_circle_moderator(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_circle(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_event(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_stories() TO authenticated;

GRANT EXECUTE ON FUNCTION public.follow_user(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unfollow_user(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_follower(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_follow_request(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_follow_relationship(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_follow_connections(uuid, text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_follow_requests_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_follow_suggestions(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.manage_close_friend(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_close_friends() TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_social_feed(text, integer, timestamptz, text) TO authenticated;

GRANT EXECUTE ON FUNCTION public.create_text_story(text, text, text, text, text, text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_active_stories_tray() TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_story_viewed(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_story_viewers(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.react_to_story(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reply_to_story(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_story(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.manage_story_hidden_user(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_story_hidden_users() TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_notifications_centre(text, boolean, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_notification_read(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_all_notifications_read(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_notification(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sync_notification_preferences(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.global_explore_search(text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_personal_activity(text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_submitted_reports() TO authenticated;

GRANT EXECUTE ON FUNCTION public.create_circle(text, text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_circles(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_or_leave_circle(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.manage_circle_member(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_circle_post(uuid, text, text, text[], boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_circle_post_reaction(uuid, public.reaction_kind) TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_circle_comment(uuid, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_circle_post(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_circle_detail(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cast_poll_vote(uuid, uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION public.create_event(text, text, text, date, text, text, text, text, uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_event(uuid, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_event(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rsvp_event(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_events(text, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_event_attendees(uuid) TO authenticated;
