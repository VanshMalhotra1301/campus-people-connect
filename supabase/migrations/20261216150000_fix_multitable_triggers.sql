-- Fix multi-table PL/pgSQL triggers so shared trigger functions safely inspect dynamic
-- NEW record columns via to_jsonb(NEW) instead of binding non-existent table columns at runtime.

CREATE OR REPLACE FUNCTION public.enforce_user_write_restrictions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new jsonb := to_jsonb(NEW);
  v_uid uuid;
  v_pp record;
  v_flag text;
  v_flag_enabled boolean := true;
BEGIN
  IF TG_TABLE_NAME IN ('posts', 'post_comments', 'stories', 'circle_posts', 'circle_comments') THEN
    v_uid := NULLIF(v_new->>'user_id', '')::uuid;
  ELSIF TG_TABLE_NAME IN ('messages', 'conversation_requests') THEN
    v_uid := NULLIF(v_new->>'sender_id', '')::uuid;
  ELSIF TG_TABLE_NAME = 'follow_requests' THEN
    v_uid := NULLIF(v_new->>'requester_id', '')::uuid;
  ELSE
    v_uid := auth.uid();
  END IF;

  IF v_uid IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT account_status, suspended_until, posting_restricted, commenting_restricted, messaging_restricted
  INTO v_pp
  FROM public.private_profiles
  WHERE user_id = v_uid;

  IF FOUND THEN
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

CREATE OR REPLACE FUNCTION public.notify_on_story_interaction()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new jsonb := to_jsonb(NEW);
  v_story_id uuid := NULLIF(v_new->>'story_id', '')::uuid;
  v_owner uuid;
  v_actor_id uuid;
  v_actor record;
BEGIN
  IF v_story_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT user_id INTO v_owner FROM public.stories WHERE id = v_story_id;
  IF v_owner IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'story_reactions' THEN
    v_actor_id := NULLIF(v_new->>'user_id', '')::uuid;
    SELECT display_name INTO v_actor FROM public.profiles WHERE id = v_actor_id;
    PERFORM public.internal_create_notification(
      v_owner,
      'story_reaction'::public.vybe_notification_type,
      'social',
      'Story reaction',
      COALESCE(v_actor.display_name, 'Someone') || ' reacted ' || COALESCE(v_new->>'reaction', '') || ' to your story.',
      '/stories',
      v_actor_id,
      NULL,
      'story_react:' || v_story_id::text
    );
  ELSE
    v_actor_id := NULLIF(v_new->>'sender_id', '')::uuid;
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
      'story_reply:' || v_story_id::text || ':' || COALESCE(v_actor_id::text, '')
    );
  END IF;

  RETURN NEW;
END;
$$;
