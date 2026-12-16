-- Phase 5 Migration 2: Strict Messaging RLS, Private Realtime Channel Policies & RPCs

-- ===========================================================================
-- 1. ENABLE ROW LEVEL SECURITY ON ALL MESSAGING TABLES
-- ===========================================================================
ALTER TABLE public.user_messaging_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_reports ENABLE ROW LEVEL SECURITY;

-- ===========================================================================
-- 2. AUTHORIZATION & REALTIME TOPIC HELPERS
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.is_conversation_participant(
  p_conversation_id uuid,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_conversation_id IS NULL OR p_user_id IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.conversation_members cm
      JOIN public.conversations c ON c.id = cm.conversation_id
      WHERE cm.conversation_id = p_conversation_id
        AND cm.user_id = p_user_id
        AND c.status <> 'blocked'
        AND NOT EXISTS (
          SELECT 1
          FROM public.conversation_members cm_other
          WHERE cm_other.conversation_id = cm.conversation_id
            AND cm_other.user_id <> p_user_id
            AND public.is_blocked_between(p_user_id, cm_other.user_id)
        )
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_access_realtime_topic(
  p_topic text,
  p_uid uuid
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_uid IS NULL OR p_topic IS NULL THEN
    RETURN false;
  END IF;

  IF p_topic ~ '^conversation:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
    RETURN public.is_conversation_participant(
      split_part(p_topic, ':', 2)::uuid,
      p_uid
    );
  END IF;

  IF p_topic = ('user:' || p_uid::text) THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

REVOKE ALL ON FUNCTION public.is_conversation_participant(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_conversation_participant(uuid, uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.can_access_realtime_topic(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_realtime_topic(text, uuid) TO authenticated;

-- ===========================================================================
-- 3. PRIVATE REALTIME CHANNEL RLS ON realtime.messages
-- ===========================================================================
DROP POLICY IF EXISTS vybe_realtime_messages_select ON realtime.messages;
CREATE POLICY vybe_realtime_messages_select ON realtime.messages
  FOR SELECT TO authenticated
  USING (public.can_access_realtime_topic(realtime.topic(), auth.uid()));

DROP POLICY IF EXISTS vybe_realtime_messages_insert ON realtime.messages;
CREATE POLICY vybe_realtime_messages_insert ON realtime.messages
  FOR INSERT TO authenticated
  WITH CHECK (public.can_access_realtime_topic(realtime.topic(), auth.uid()));

-- ===========================================================================
-- 4. RLS POLICIES FOR PUBLIC MESSAGING TABLES
-- ===========================================================================

-- user_messaging_settings: owner only
DROP POLICY IF EXISTS user_messaging_settings_select_own ON public.user_messaging_settings;
CREATE POLICY user_messaging_settings_select_own ON public.user_messaging_settings
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS user_messaging_settings_insert_own ON public.user_messaging_settings;
CREATE POLICY user_messaging_settings_insert_own ON public.user_messaging_settings
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS user_messaging_settings_update_own ON public.user_messaging_settings;
CREATE POLICY user_messaging_settings_update_own ON public.user_messaging_settings
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- conversations: participants only; created/closed via validated RPCs
DROP POLICY IF EXISTS conversations_select_participant ON public.conversations;
CREATE POLICY conversations_select_participant ON public.conversations
  FOR SELECT TO authenticated
  USING (public.is_conversation_participant(id, auth.uid()));

-- conversation_members: participants see members; user updates only own state
DROP POLICY IF EXISTS conversation_members_select_participant ON public.conversation_members;
CREATE POLICY conversation_members_select_participant ON public.conversation_members
  FOR SELECT TO authenticated
  USING (public.is_conversation_participant(conversation_id, auth.uid()));

DROP POLICY IF EXISTS conversation_members_update_own ON public.conversation_members;
CREATE POLICY conversation_members_update_own ON public.conversation_members
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- conversation_requests: strictly sender or receiver when non-blocked
DROP POLICY IF EXISTS conversation_requests_select_participant ON public.conversation_requests;
CREATE POLICY conversation_requests_select_participant ON public.conversation_requests
  FOR SELECT TO authenticated
  USING (
    (sender_id = auth.uid() OR receiver_id = auth.uid())
    AND NOT public.is_blocked_between(sender_id, receiver_id)
  );

-- messages: participants read; sender writes active chats only as self
DROP POLICY IF EXISTS messages_select_participant ON public.messages;
CREATE POLICY messages_select_participant ON public.messages
  FOR SELECT TO authenticated
  USING (public.is_conversation_participant(conversation_id, auth.uid()));

DROP POLICY IF EXISTS messages_insert_sender ON public.messages;
CREATE POLICY messages_insert_sender ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND message_type IN ('text', 'sticker')
    AND public.is_conversation_participant(conversation_id, auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
        AND c.status = 'active'
    )
  );

DROP POLICY IF EXISTS messages_update_own ON public.messages;
CREATE POLICY messages_update_own ON public.messages
  FOR UPDATE TO authenticated
  USING (
    sender_id = auth.uid()
    AND public.is_conversation_participant(conversation_id, auth.uid())
  )
  WITH CHECK (
    sender_id = auth.uid()
    AND public.is_conversation_participant(conversation_id, auth.uid())
  );

-- message_reactions: scoped to participants; owned by caller
DROP POLICY IF EXISTS message_reactions_select_participant ON public.message_reactions;
CREATE POLICY message_reactions_select_participant ON public.message_reactions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.messages m
      WHERE m.id = message_id
        AND public.is_conversation_participant(m.conversation_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS message_reactions_insert_own ON public.message_reactions;
CREATE POLICY message_reactions_insert_own ON public.message_reactions
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.messages m
      JOIN public.conversations c ON c.id = m.conversation_id
      WHERE m.id = message_id
        AND m.deleted_at IS NULL
        AND c.status = 'active'
        AND public.is_conversation_participant(m.conversation_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS message_reactions_delete_own ON public.message_reactions;
CREATE POLICY message_reactions_delete_own ON public.message_reactions
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- message_reports: caller can create for accessible messages and read own reports
DROP POLICY IF EXISTS message_reports_select_own ON public.message_reports;
CREATE POLICY message_reports_select_own ON public.message_reports
  FOR SELECT TO authenticated
  USING (reporter_id = auth.uid() OR public.is_moderator(auth.uid()));

DROP POLICY IF EXISTS message_reports_insert_participant ON public.message_reports;
CREATE POLICY message_reports_insert_participant ON public.message_reports
  FOR INSERT TO authenticated
  WITH CHECK (
    reporter_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.messages m
      WHERE m.id = message_id
        AND public.is_conversation_participant(m.conversation_id, auth.uid())
    )
  );

-- ===========================================================================
-- 5. REALTIME BROADCAST TRIGGERS (AUTHORITATIVE POSTGRES -> PRIVATE CHANNELS)
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.broadcast_chat_message_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, realtime
AS $$
DECLARE
  v_payload jsonb;
  v_member record;
BEGIN
  v_payload := jsonb_build_object(
    'op', TG_OP,
    'message', jsonb_build_object(
      'id', NEW.id,
      'conversationId', NEW.conversation_id,
      'senderId', NEW.sender_id,
      'messageType', NEW.message_type,
      'content', CASE WHEN NEW.deleted_at IS NOT NULL THEN 'Message unsent' ELSE NEW.content END,
      'replyToMessageId', NEW.reply_to_message_id,
      'createdAt', NEW.created_at,
      'editedAt', NEW.edited_at,
      'deletedAt', NEW.deleted_at
    )
  );

  PERFORM realtime.send(
    v_payload,
    'message_change',
    'conversation:' || NEW.conversation_id::text,
    true
  );

  FOR v_member IN
    SELECT cm.user_id
    FROM public.conversation_members cm
    WHERE cm.conversation_id = NEW.conversation_id
      AND cm.deleted_at IS NULL
  LOOP
    PERFORM realtime.send(
      jsonb_build_object(
        'conversationId', NEW.conversation_id,
        'messageId', NEW.id,
        'senderId', NEW.sender_id
      ),
      'inbox_update',
      'user:' || v_member.user_id::text,
      true
    );
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_messages_realtime_broadcast ON public.messages;
CREATE TRIGGER trg_messages_realtime_broadcast
  AFTER INSERT OR UPDATE ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.broadcast_chat_message_change();

CREATE OR REPLACE FUNCTION public.broadcast_message_reaction_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, realtime
AS $$
DECLARE
  v_msg_id uuid := COALESCE(NEW.message_id, OLD.message_id);
  v_conv_id uuid;
BEGIN
  SELECT conversation_id INTO v_conv_id FROM public.messages WHERE id = v_msg_id;
  IF v_conv_id IS NOT NULL THEN
    PERFORM realtime.send(
      jsonb_build_object(
        'op', TG_OP,
        'messageId', v_msg_id,
        'userId', COALESCE(NEW.user_id, OLD.user_id),
        'reaction', COALESCE(NEW.reaction, OLD.reaction)
      ),
      'reaction_change',
      'conversation:' || v_conv_id::text,
      true
    );
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_message_reactions_realtime_broadcast ON public.message_reactions;
CREATE TRIGGER trg_message_reactions_realtime_broadcast
  AFTER INSERT OR DELETE ON public.message_reactions
  FOR EACH ROW
  EXECUTE FUNCTION public.broadcast_message_reaction_change();

CREATE OR REPLACE FUNCTION public.broadcast_member_read_receipt()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, realtime
AS $$
DECLARE
  v_receipts_ok boolean;
BEGIN
  IF NEW.last_read_at IS DISTINCT FROM OLD.last_read_at
     OR NEW.last_read_message_id IS DISTINCT FROM OLD.last_read_message_id THEN
    SELECT COALESCE(read_receipts_enabled, true) INTO v_receipts_ok
    FROM public.user_messaging_settings
    WHERE user_id = NEW.user_id;

    IF COALESCE(v_receipts_ok, true) THEN
      PERFORM realtime.send(
        jsonb_build_object(
          'conversationId', NEW.conversation_id,
          'userId', NEW.user_id,
          'lastReadMessageId', NEW.last_read_message_id,
          'lastReadAt', NEW.last_read_at
        ),
        'read_receipt',
        'conversation:' || NEW.conversation_id::text,
        true
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_conversation_members_read_realtime ON public.conversation_members;
CREATE TRIGGER trg_conversation_members_read_realtime
  AFTER UPDATE OF last_read_at, last_read_message_id ON public.conversation_members
  FOR EACH ROW
  EXECUTE FUNCTION public.broadcast_member_read_receipt();

CREATE OR REPLACE FUNCTION public.broadcast_request_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, realtime
AS $$
BEGIN
  PERFORM realtime.send(
    jsonb_build_object('requestId', NEW.id, 'status', NEW.status),
    'request_change',
    'user:' || NEW.receiver_id::text,
    true
  );
  PERFORM realtime.send(
    jsonb_build_object('requestId', NEW.id, 'status', NEW.status),
    'request_change',
    'user:' || NEW.sender_id::text,
    true
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_conversation_requests_realtime ON public.conversation_requests;
CREATE TRIGGER trg_conversation_requests_realtime
  AFTER INSERT OR UPDATE ON public.conversation_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.broadcast_request_change();

-- ===========================================================================
-- 6. SAFE TEXT-FIRST UPDATE TO PHASE 4 DATING PROJECTION (ZERO STORAGE GALLERY)
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.internal_project_dating_candidate(
  p_viewer_id uuid,
  p_candidate_id uuid,
  p_is_connection boolean DEFAULT false,
  p_weights jsonb DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  vp record;
  cp record;
  cups record;
  cdp record;
  v_viewer_interests text[];
  v_cand_interests text[];
  v_shared_interests text[];
  v_viewer_hobbies text[];
  v_cand_hobbies text[];
  v_shared_hobbies_count integer := 0;
  v_viewer_prompts integer := 0;
  v_cand_prompts integer := 0;
  v_shared_intentions text[];
  v_signals jsonb := '[]'::jsonb;

  v_w_interests numeric := COALESCE((p_weights ->> 'interests')::numeric, 35);
  v_w_intentions numeric := COALESCE((p_weights ->> 'intentions')::numeric, 25);
  v_w_hobbies numeric := COALESCE((p_weights ->> 'hobbies')::numeric, 15);
  v_w_prompts numeric := COALESCE((p_weights ->> 'prompts')::numeric, 15);
  v_w_academic numeric := COALESCE((p_weights ->> 'academic')::numeric, 10);
  v_w_sum numeric;

  v_s_interests numeric := 0;
  v_s_intentions numeric := 0;
  v_s_hobbies numeric := 0;
  v_s_prompts numeric := 0;
  v_s_academic numeric := 0;
  v_total_score numeric := 0;
  v_comparable_facets integer := 0;
  v_has_enough_signals boolean := false;

  v_show_bio boolean;
  v_show_college boolean;
  v_show_interests boolean;
  v_prompts_json jsonb;
BEGIN
  SELECT p.*, dp.relationship_intentions AS pref_intentions
  INTO vp
  FROM public.profiles p
  LEFT JOIN public.dating_preferences dp ON dp.user_id = p.id
  WHERE p.id = p_viewer_id;

  SELECT p.* INTO cp FROM public.profiles p WHERE p.id = p_candidate_id;
  SELECT * INTO cups FROM public.user_privacy_settings WHERE user_id = p_candidate_id;
  SELECT * INTO cdp FROM public.dating_preferences WHERE user_id = p_candidate_id;

  IF cp IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(ARRAY(
    SELECT i.name
    FROM public.profile_interests pi
    JOIN public.interests i ON i.id = pi.interest_id
    WHERE pi.profile_id = p_viewer_id
  ), ARRAY[]::text[]) INTO v_viewer_interests;

  SELECT COALESCE(ARRAY(
    SELECT i.name
    FROM public.profile_interests pi
    JOIN public.interests i ON i.id = pi.interest_id
    WHERE pi.profile_id = p_candidate_id
  ), ARRAY[]::text[]) INTO v_cand_interests;

  SELECT COALESCE(ARRAY(
    SELECT x FROM unnest(v_viewer_interests) x
    WHERE x = ANY(v_cand_interests)
    ORDER BY x
  ), ARRAY[]::text[]) INTO v_shared_interests;

  SELECT COALESCE(ARRAY(
    SELECT lower(val)
    FROM jsonb_each_text(COALESCE(vp.personality, '{}'::jsonb)) AS t(k, val)
    WHERE NULLIF(trim(val), '') IS NOT NULL
  ), ARRAY[]::text[]) INTO v_viewer_hobbies;

  SELECT COALESCE(ARRAY(
    SELECT lower(val)
    FROM jsonb_each_text(COALESCE(cp.personality, '{}'::jsonb)) AS t(k, val)
    WHERE NULLIF(trim(val), '') IS NOT NULL
  ), ARRAY[]::text[]) INTO v_cand_hobbies;

  SELECT count(*) INTO v_shared_hobbies_count
  FROM unnest(v_viewer_hobbies) vh
  WHERE vh = ANY(v_cand_hobbies);

  SELECT count(*) INTO v_viewer_prompts FROM public.profile_prompts WHERE user_id = p_viewer_id;
  SELECT count(*) INTO v_cand_prompts FROM public.profile_prompts WHERE user_id = p_candidate_id;

  SELECT COALESCE(ARRAY(
    SELECT x FROM unnest(COALESCE(vp.pref_intentions, vp.social_intentions, ARRAY[]::text[])) x
    WHERE x = ANY(COALESCE(cdp.relationship_intentions, cp.social_intentions, ARRAY[]::text[]))
  ), ARRAY[]::text[]) INTO v_shared_intentions;

  v_w_sum := GREATEST(1, v_w_interests + v_w_intentions + v_w_hobbies + v_w_prompts + v_w_academic);

  IF cardinality(v_shared_interests) > 0 THEN
    v_s_interests := LEAST(
      1.0,
      cardinality(v_shared_interests)::numeric / GREATEST(1, LEAST(5, cardinality(v_viewer_interests)))
    );
    v_comparable_facets := v_comparable_facets + 1;
    v_signals := v_signals || jsonb_build_object(
      'label', format('%s shared %s', cardinality(v_shared_interests), CASE WHEN cardinality(v_shared_interests) = 1 THEN 'interest' ELSE 'interests' END),
      'detail', array_to_string(v_shared_interests[1:3], ', ')
    );
  END IF;

  IF cardinality(v_shared_intentions) > 0 THEN
    v_s_intentions := 1.0;
    v_comparable_facets := v_comparable_facets + 1;
    v_signals := v_signals || jsonb_build_object(
      'label', 'Similar relationship intentions',
      'detail', array_to_string(v_shared_intentions[1:2], ', ')
    );
  END IF;

  IF v_shared_hobbies_count > 0 THEN
    v_s_hobbies := LEAST(1.0, v_shared_hobbies_count::numeric / 4.0);
    v_comparable_facets := v_comparable_facets + 1;
    v_signals := v_signals || jsonb_build_object(
      'label', 'Aligned personality rhythm',
      'detail', format('%s matching daily vibe preferences', v_shared_hobbies_count)
    );
  END IF;

  IF v_viewer_prompts > 0 AND v_cand_prompts > 0 THEN
    v_s_prompts := LEAST(1.0, LEAST(v_viewer_prompts, v_cand_prompts)::numeric / 3.0);
    v_comparable_facets := v_comparable_facets + 1;
    v_signals := v_signals || jsonb_build_object(
      'label', 'Storytelling match',
      'detail', format('%s answered prompts ready to spark conversation', v_cand_prompts)
    );
  END IF;

  IF (
    (vp.university_name IS NOT NULL AND cp.university_name IS NOT NULL AND lower(vp.university_name) = lower(cp.university_name))
    OR (vp.college_name IS NOT NULL AND cp.college_name IS NOT NULL AND lower(vp.college_name) = lower(cp.college_name))
    OR (vp.graduation_year IS NOT NULL AND cp.graduation_year IS NOT NULL AND vp.graduation_year = cp.graduation_year)
  ) THEN
    v_s_academic := 1.0;
    v_comparable_facets := v_comparable_facets + 1;
    v_signals := v_signals || jsonb_build_object(
      'label', 'Campus overlap',
      'detail', COALESCE(cp.college_name, cp.university_name, 'Same cohort year')
    );
  END IF;

  v_total_score := round((
    (v_s_interests * v_w_interests)
    + (v_s_intentions * v_w_intentions)
    + (v_s_hobbies * v_w_hobbies)
    + (v_s_prompts * v_w_prompts)
    + (v_s_academic * v_w_academic)
  ) / v_w_sum * 100.0, 2);

  v_has_enough_signals := (
    cardinality(v_shared_interests) >= 1
    OR v_comparable_facets >= 2
  );

  v_show_bio := COALESCE(cups.bio_visibility::text, 'everyone') = 'everyone'
    OR (p_is_connection AND cups.bio_visibility::text = 'connections')
    OR p_viewer_id = p_candidate_id;

  v_show_college := COALESCE(cups.college_visibility::text, 'everyone') = 'everyone'
    OR (p_is_connection AND cups.college_visibility::text = 'connections')
    OR p_viewer_id = p_candidate_id;

  v_show_interests := COALESCE(cups.interests_visibility::text, 'everyone') = 'everyone'
    OR (p_is_connection AND cups.interests_visibility::text = 'connections')
    OR p_viewer_id = p_candidate_id;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', pr.id,
      'question', pr.prompt,
      'answer', pr.answer
    ) ORDER BY pr.display_order ASC
  ), '[]'::jsonb) INTO v_prompts_json
  FROM public.profile_prompts pr
  WHERE pr.user_id = p_candidate_id;

  RETURN jsonb_build_object(
    'userId', cp.id,
    'username', cp.username,
    'displayName', cp.display_name,
    'avatarPath', cp.avatar_path,
    'avatarObjectPosition', cp.avatar_object_position,
    'age', CASE WHEN cp.show_age AND cp.age >= 18 THEN cp.age ELSE NULL END,
    'showAge', cp.show_age,
    'gender', cp.gender,
    'pronouns', cp.pronouns,
    'bio', CASE WHEN v_show_bio THEN cp.bio ELSE '' END,
    'college', CASE WHEN v_show_college THEN jsonb_build_object(
      'collegeName', cp.college_name,
      'universityName', cp.university_name,
      'degree', cp.degree,
      'department', cp.department,
      'graduationYear', cp.graduation_year,
      'academicYear', cp.academic_year
    ) ELSE NULL END,
    'interests', CASE WHEN v_show_interests THEN to_jsonb(v_cand_interests) ELSE '[]'::jsonb END,
    'sharedInterests', to_jsonb(v_shared_interests),
    'personality', COALESCE(cp.personality, '{}'::jsonb),
    'favoriteMusic', cp.favorite_music,
    'favoriteMovies', cp.favorite_movies,
    'favoriteFood', cp.favorite_food,
    'languages', to_jsonb(COALESCE(cp.languages, ARRAY[]::text[])),
    'relationshipIntentions', to_jsonb(COALESCE(cdp.relationship_intentions, cp.social_intentions, ARRAY[]::text[])),
    'pinnedSong', cp.pinned_song,
    'prompts', v_prompts_json,
    'gallery', '[]'::jsonb,
    'compatibilityScore', v_total_score,
    'hasEnoughSignals', v_has_enough_signals,
    'signals', v_signals,
    'doubleDateReady', COALESCE(cdp.double_date_ready, false)
  );
END;
$$;

-- ===========================================================================
-- 7. MESSAGING RPCS (CONVERSATION CREATION, REQUESTS, THREADS, REACTIONS)
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.create_or_get_match_conversation(p_match_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_match public.matches;
  v_other_id uuid;
  v_conv public.conversations;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_match
  FROM public.matches
  WHERE id = p_match_id
    AND (user_one_id = v_uid OR user_two_id = v_uid)
    AND status = 'active';

  IF v_match.id IS NULL THEN
    RAISE EXCEPTION 'Active mutual match required to start chat';
  END IF;

  v_other_id := CASE WHEN v_match.user_one_id = v_uid THEN v_match.user_two_id ELSE v_match.user_one_id END;
  IF public.is_blocked_between(v_uid, v_other_id) THEN
    RAISE EXCEPTION 'Conversation unavailable due to block settings';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('match_conv:' || p_match_id::text));

  SELECT * INTO v_conv
  FROM public.conversations
  WHERE match_id = p_match_id;

  IF v_conv.id IS NULL THEN
    INSERT INTO public.conversations (
      conversation_type,
      created_by,
      match_id,
      status,
      last_message_at,
      last_message_preview
    ) VALUES (
      'match',
      v_uid,
      p_match_id,
      'active',
      now(),
      'Mutual VYBE match connected. Say hello!'
    )
    RETURNING * INTO v_conv;

    INSERT INTO public.conversation_members (conversation_id, user_id, last_read_at)
    VALUES
      (v_conv.id, v_match.user_one_id, now()),
      (v_conv.id, v_match.user_two_id, now())
    ON CONFLICT DO NOTHING;

    INSERT INTO public.messages (conversation_id, sender_id, message_type, content)
    VALUES (
      v_conv.id,
      NULL,
      'system',
      'Mutual VYBE match connected. Say hello!'
    );
  ELSE
    -- Re-open caller's personal archive/soft-delete view cleanly if they deleted it previously
    UPDATE public.conversation_members
    SET deleted_at = NULL, is_archived = false
    WHERE conversation_id = v_conv.id
      AND user_id = v_uid;
  END IF;

  RETURN jsonb_build_object(
    'conversationId', v_conv.id,
    'matchId', v_match.id,
    'status', v_conv.status
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.send_message_request(
  p_receiver_id uuid,
  p_initial_message text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sender uuid := auth.uid();
  v_clean_msg text := trim(COALESCE(p_initial_message, ''));
  v_allow_requests boolean;
  v_daily_count integer;
  v_existing_conv_id uuid;
  v_req public.conversation_requests;
BEGIN
  IF v_sender IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF v_sender = p_receiver_id THEN
    RAISE EXCEPTION 'Cannot send a message request to yourself';
  END IF;

  IF char_length(v_clean_msg) < 1 OR char_length(v_clean_msg) > 1000 THEN
    RAISE EXCEPTION 'Initial request note must be between 1 and 1000 characters';
  END IF;

  IF public.is_blocked_between(v_sender, p_receiver_id) THEN
    RAISE EXCEPTION 'Cannot send message request due to block settings';
  END IF;

  IF NOT public.can_view_profile(p_receiver_id, v_sender) THEN
    RAISE EXCEPTION 'Recipient is not accepting public interactions';
  END IF;

  SELECT COALESCE(allow_message_requests, true) INTO v_allow_requests
  FROM public.user_messaging_settings
  WHERE user_id = p_receiver_id;

  IF NOT COALESCE(v_allow_requests, true) THEN
    RAISE EXCEPTION 'This student has turned off incoming message requests';
  END IF;

  -- Check if active conversation already exists between pair
  SELECT c.id INTO v_existing_conv_id
  FROM public.conversations c
  JOIN public.conversation_members cm1 ON cm1.conversation_id = c.id AND cm1.user_id = v_sender
  JOIN public.conversation_members cm2 ON cm2.conversation_id = c.id AND cm2.user_id = p_receiver_id
  WHERE c.status = 'active'
  LIMIT 1;

  IF v_existing_conv_id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'alreadyConnected', true,
      'conversationId', v_existing_conv_id
    );
  END IF;

  SELECT count(*) INTO v_daily_count
  FROM public.conversation_requests
  WHERE sender_id = v_sender
    AND created_at > now() - interval '24 hours';

  IF v_daily_count >= 10 THEN
    RAISE EXCEPTION 'Daily message request limit reached (10 per 24 hours)';
  END IF;

  INSERT INTO public.conversation_requests (sender_id, receiver_id, initial_message, status)
  VALUES (v_sender, p_receiver_id, v_clean_msg, 'pending')
  RETURNING * INTO v_req;

  RETURN jsonb_build_object(
    'requestId', v_req.id,
    'status', v_req.status,
    'alreadyConnected', false
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.respond_to_message_request(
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
  v_req public.conversation_requests;
  v_conv public.conversations;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_decision NOT IN ('accept', 'decline', 'cancel') THEN
    RAISE EXCEPTION 'Invalid request decision';
  END IF;

  SELECT * INTO v_req
  FROM public.conversation_requests
  WHERE id = p_request_id;

  IF v_req.id IS NULL THEN
    RAISE EXCEPTION 'Message request not found';
  END IF;

  IF v_req.status <> 'pending' THEN
    RETURN jsonb_build_object(
      'requestId', v_req.id,
      'status', v_req.status,
      'conversationId', v_req.conversation_id
    );
  END IF;

  IF p_decision = 'cancel' THEN
    IF v_req.sender_id <> v_uid THEN
      RAISE EXCEPTION 'Only sender can cancel a sent request';
    END IF;
    UPDATE public.conversation_requests
    SET status = 'cancelled', responded_at = now()
    WHERE id = v_req.id;
    RETURN jsonb_build_object('requestId', v_req.id, 'status', 'cancelled');
  END IF;

  IF v_req.receiver_id <> v_uid THEN
    RAISE EXCEPTION 'Only recipient can accept or decline a request';
  END IF;

  IF public.is_blocked_between(v_req.sender_id, v_req.receiver_id) THEN
    UPDATE public.conversation_requests
    SET status = 'declined', responded_at = now()
    WHERE id = v_req.id;
    RAISE EXCEPTION 'Blocked interaction cannot be accepted';
  END IF;

  IF p_decision = 'decline' THEN
    UPDATE public.conversation_requests
    SET status = 'declined', responded_at = now()
    WHERE id = v_req.id;
    RETURN jsonb_build_object('requestId', v_req.id, 'status', 'declined');
  END IF;

  -- Accept -> upgrade cleanly into an active private conversation
  INSERT INTO public.conversations (
    conversation_type,
    created_by,
    status,
    last_message_at,
    last_message_preview
  ) VALUES (
    'request',
    v_req.sender_id,
    'active',
    v_req.created_at,
    left(v_req.initial_message, 120)
  )
  RETURNING * INTO v_conv;

  INSERT INTO public.conversation_members (conversation_id, user_id, last_read_at)
  VALUES
    (v_conv.id, v_req.sender_id, now()),
    (v_conv.id, v_req.receiver_id, now())
  ON CONFLICT DO NOTHING;

  INSERT INTO public.messages (conversation_id, sender_id, message_type, content, created_at)
  VALUES (
    v_conv.id,
    v_req.sender_id,
    'text',
    v_req.initial_message,
    v_req.created_at
  );

  UPDATE public.conversation_requests
  SET status = 'accepted', conversation_id = v_conv.id, responded_at = now()
  WHERE id = v_req.id;

  RETURN jsonb_build_object(
    'requestId', v_req.id,
    'status', 'accepted',
    'conversationId', v_conv.id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_message_requests_overview()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_incoming jsonb := '[]'::jsonb;
  v_sent jsonb := '[]'::jsonb;
  v_accepted jsonb := '[]'::jsonb;
  v_declined jsonb := '[]'::jsonb;
  v_row record;
  v_peer record;
  v_item jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  FOR v_row IN
    SELECT cr.*
    FROM public.conversation_requests cr
    WHERE (cr.sender_id = v_uid OR cr.receiver_id = v_uid)
      AND cr.status <> 'cancelled'
      AND NOT public.is_blocked_between(cr.sender_id, cr.receiver_id)
    ORDER BY cr.created_at DESC
    LIMIT 60
  LOOP
    SELECT id, username, display_name, avatar_path, college_name, university_name
    INTO v_peer
    FROM public.profiles
    WHERE id = CASE WHEN v_row.sender_id = v_uid THEN v_row.receiver_id ELSE v_row.sender_id END;

    IF v_peer.id IS NOT NULL THEN
      v_item := jsonb_build_object(
        'requestId', v_row.id,
        'status', v_row.status,
        'initialMessage', v_row.initial_message,
        'conversationId', v_row.conversation_id,
        'createdAt', v_row.created_at,
        'respondedAt', v_row.responded_at,
        'isIncoming', v_row.receiver_id = v_uid,
        'peer', jsonb_build_object(
          'userId', v_peer.id,
          'username', v_peer.username,
          'displayName', v_peer.display_name,
          'avatarPath', v_peer.avatar_path,
          'collegeName', COALESCE(v_peer.college_name, v_peer.university_name)
        )
      );

      IF v_row.status = 'pending' AND v_row.receiver_id = v_uid THEN
        v_incoming := v_incoming || v_item;
      ELSIF v_row.status = 'pending' AND v_row.sender_id = v_uid THEN
        v_sent := v_sent || v_item;
      ELSIF v_row.status = 'accepted' THEN
        v_accepted := v_accepted || v_item;
      ELSIF v_row.status = 'declined' THEN
        v_declined := v_declined || v_item;
      END IF;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'incoming', v_incoming,
    'sent', v_sent,
    'accepted', v_accepted,
    'declined', v_declined
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.list_my_conversations(
  p_filter text DEFAULT 'all',
  p_search text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_items jsonb := '[]'::jsonb;
  v_row record;
  v_search_lower text := NULLIF(lower(trim(COALESCE(p_search, ''))), '');
  v_unread integer;
  v_online_allowed boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  FOR v_row IN
    SELECT
      c.id AS conversation_id,
      c.conversation_type,
      c.match_id,
      c.status,
      c.last_message_at,
      c.last_message_preview,
      c.updated_at,
      my_cm.is_muted,
      my_cm.is_archived,
      my_cm.last_read_at,
      other_cm.user_id AS peer_id,
      p.username AS peer_username,
      p.display_name AS peer_display_name,
      p.avatar_path AS peer_avatar_path,
      p.last_active_at AS peer_last_active_at,
      p.college_name AS peer_college,
      p.university_name AS peer_uni,
      ups.online_visibility AS peer_privacy_online,
      ums.show_online_presence AS peer_msg_online
    FROM public.conversation_members my_cm
    JOIN public.conversations c ON c.id = my_cm.conversation_id
    JOIN public.conversation_members other_cm ON other_cm.conversation_id = c.id AND other_cm.user_id <> v_uid
    JOIN public.profiles p ON p.id = other_cm.user_id
    LEFT JOIN public.user_privacy_settings ups ON ups.user_id = p.id
    LEFT JOIN public.user_messaging_settings ums ON ums.user_id = p.id
    WHERE my_cm.user_id = v_uid
      AND my_cm.deleted_at IS NULL
      AND c.status <> 'blocked'
      AND NOT public.is_blocked_between(v_uid, other_cm.user_id)
      AND (
        (p_filter = 'archived' AND my_cm.is_archived = true)
        OR (p_filter <> 'archived' AND my_cm.is_archived = false)
      )
    ORDER BY COALESCE(c.last_message_at, c.updated_at) DESC
  LOOP
    SELECT count(*) INTO v_unread
    FROM public.messages m
    WHERE m.conversation_id = v_row.conversation_id
      AND m.sender_id IS DISTINCT FROM v_uid
      AND m.message_type <> 'system'
      AND m.deleted_at IS NULL
      AND (v_row.last_read_at IS NULL OR m.created_at > v_row.last_read_at);

    IF p_filter = 'unread' AND v_unread = 0 THEN
      CONTINUE;
    END IF;

    IF v_search_lower IS NOT NULL THEN
      IF position(v_search_lower in lower(v_row.peer_display_name)) = 0
         AND position(v_search_lower in lower(v_row.peer_username)) = 0
         AND position(v_search_lower in lower(COALESCE(v_row.last_message_preview, ''))) = 0 THEN
        CONTINUE;
      END IF;
    END IF;

    v_online_allowed := COALESCE(v_row.peer_privacy_online, true) AND COALESCE(v_row.peer_msg_online, true);

    v_items := v_items || jsonb_build_object(
      'conversationId', v_row.conversation_id,
      'conversationType', v_row.conversation_type,
      'matchId', v_row.match_id,
      'status', v_row.status,
      'lastMessageAt', COALESCE(v_row.last_message_at, v_row.updated_at),
      'lastMessagePreview', v_row.last_message_preview,
      'unreadCount', v_unread,
      'isMuted', v_row.is_muted,
      'isArchived', v_row.is_archived,
      'peer', jsonb_build_object(
        'userId', v_row.peer_id,
        'username', v_row.peer_username,
        'displayName', v_row.peer_display_name,
        'avatarPath', v_row.peer_avatar_path,
        'collegeName', COALESCE(v_row.peer_college, v_row.peer_uni),
        'onlineVisibilityAllowed', v_online_allowed,
        'lastActiveAt', CASE WHEN v_online_allowed THEN v_row.peer_last_active_at ELSE NULL END
      )
    );
  END LOOP;

  RETURN v_items;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_conversation_thread(
  p_conversation_id uuid,
  p_limit integer DEFAULT 35,
  p_cursor_created_at timestamptz DEFAULT NULL,
  p_search text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_conv public.conversations;
  v_my_cm public.conversation_members;
  v_other_cm public.conversation_members;
  v_peer_card jsonb;
  v_peer_online boolean;
  v_peer_receipts boolean;
  v_peer_last_active timestamptz;
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 35), 1), 60);
  v_search_lower text := NULLIF(lower(trim(COALESCE(p_search, ''))), '');
  v_messages jsonb := '[]'::jsonb;
  v_has_more boolean := false;
  v_next_cursor timestamptz := NULL;
  v_count integer := 0;
  v_row record;
  v_reactions jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT public.is_conversation_participant(p_conversation_id, v_uid) THEN
    RAISE EXCEPTION 'Conversation access denied';
  END IF;

  SELECT * INTO v_conv FROM public.conversations WHERE id = p_conversation_id;
  SELECT * INTO v_my_cm FROM public.conversation_members WHERE conversation_id = p_conversation_id AND user_id = v_uid;
  SELECT * INTO v_other_cm FROM public.conversation_members WHERE conversation_id = p_conversation_id AND user_id <> v_uid;

  IF v_my_cm.deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Conversation was removed from your view';
  END IF;

  v_peer_card := public.internal_project_dating_candidate(
    v_uid,
    v_other_cm.user_id,
    v_conv.conversation_type = 'match' OR v_conv.status = 'active',
    NULL
  );

  SELECT
    p.last_active_at,
    COALESCE(ups.online_visibility, true) AND COALESCE(ums.show_online_presence, true),
    COALESCE(ums.read_receipts_enabled, true)
  INTO v_peer_last_active, v_peer_online, v_peer_receipts
  FROM public.profiles p
  LEFT JOIN public.user_privacy_settings ups ON ups.user_id = p.id
  LEFT JOIN public.user_messaging_settings ums ON ums.user_id = p.id
  WHERE p.id = v_other_cm.user_id;

  FOR v_row IN
    SELECT
      m.*,
      reply.content AS reply_content,
      reply.sender_id AS reply_sender_id,
      reply.message_type AS reply_type,
      reply.deleted_at AS reply_deleted_at
    FROM public.messages m
    LEFT JOIN public.messages reply ON reply.id = m.reply_to_message_id
    WHERE m.conversation_id = p_conversation_id
      AND (p_cursor_created_at IS NULL OR m.created_at < p_cursor_created_at)
      AND (
        v_search_lower IS NULL
        OR (m.deleted_at IS NULL AND position(v_search_lower in lower(m.content)) > 0)
      )
    ORDER BY m.created_at DESC, m.id DESC
    LIMIT v_limit + 1
  LOOP
    v_count := v_count + 1;
    IF v_count <= v_limit THEN
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'reaction', agg.reaction,
          'count', agg.cnt,
          'viewerReacted', agg.viewer_reacted
        )
      ), '[]'::jsonb) INTO v_reactions
      FROM (
        SELECT
          mr.reaction,
          count(*)::integer AS cnt,
          bool_or(mr.user_id = v_uid) AS viewer_reacted
        FROM public.message_reactions mr
        WHERE mr.message_id = v_row.id
        GROUP BY mr.reaction
        ORDER BY min(mr.created_at) ASC
      ) agg;

      v_messages := v_messages || jsonb_build_object(
        'id', v_row.id,
        'conversationId', v_row.conversation_id,
        'senderId', v_row.sender_id,
        'messageType', v_row.message_type,
        'content', CASE WHEN v_row.deleted_at IS NOT NULL THEN 'Message unsent' ELSE v_row.content END,
        'replyToMessageId', v_row.reply_to_message_id,
        'replySnippet', CASE
          WHEN v_row.reply_to_message_id IS NULL THEN NULL
          WHEN v_row.reply_deleted_at IS NOT NULL THEN 'Unsent message'
          WHEN v_row.reply_type = 'sticker' THEN 'Sticker'
          ELSE left(COALESCE(v_row.reply_content, ''), 120)
        END,
        'createdAt', v_row.created_at,
        'editedAt', v_row.edited_at,
        'deletedAt', v_row.deleted_at,
        'reactions', v_reactions
      );
      v_next_cursor := v_row.created_at;
    ELSE
      v_has_more := true;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'conversation', jsonb_build_object(
      'conversationId', v_conv.id,
      'conversationType', v_conv.conversation_type,
      'matchId', v_conv.match_id,
      'status', v_conv.status,
      'isMuted', v_my_cm.is_muted,
      'isArchived', v_my_cm.is_archived,
      'myLastReadAt', v_my_cm.last_read_at,
      'partnerReadReceiptsAllowed', v_peer_receipts,
      'partnerLastReadAt', CASE WHEN v_peer_receipts THEN v_other_cm.last_read_at ELSE NULL END,
      'partnerLastReadMessageId', CASE WHEN v_peer_receipts THEN v_other_cm.last_read_message_id ELSE NULL END,
      'partnerOnlineAllowed', v_peer_online,
      'partnerLastActiveAt', CASE WHEN v_peer_online THEN v_peer_last_active ELSE NULL END
    ),
    'peerProfile', v_peer_card,
    'messagesDesc', v_messages,
    'hasMore', v_has_more,
    'nextCursor', CASE WHEN v_has_more THEN v_next_cursor ELSE NULL END
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.send_chat_message(
  p_conversation_id uuid,
  p_content text,
  p_message_type text DEFAULT 'text',
  p_reply_to_message_id uuid DEFAULT NULL,
  p_client_nonce text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_conv public.conversations;
  v_clean text := trim(COALESCE(p_content, ''));
  v_msg public.messages;
  v_preview text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT public.is_conversation_participant(p_conversation_id, v_uid) THEN
    RAISE EXCEPTION 'Not authorized for this conversation';
  END IF;

  SELECT * INTO v_conv FROM public.conversations WHERE id = p_conversation_id;
  IF v_conv.status <> 'active' THEN
    RAISE EXCEPTION 'Conversation is closed or blocked';
  END IF;

  IF p_message_type NOT IN ('text', 'sticker') THEN
    RAISE EXCEPTION 'Unsupported message type';
  END IF;

  IF char_length(v_clean) < 1 OR char_length(v_clean) > 4000 THEN
    RAISE EXCEPTION 'Message length must be between 1 and 4000 characters';
  END IF;

  IF p_message_type = 'sticker' AND NOT (v_clean ~ '^sticker:[a-z0-9-]+$') THEN
    RAISE EXCEPTION 'Invalid bundled sticker identifier';
  END IF;

  IF p_client_nonce IS NOT NULL THEN
    SELECT * INTO v_msg
    FROM public.messages
    WHERE conversation_id = p_conversation_id
      AND sender_id = v_uid
      AND client_nonce = p_client_nonce;

    IF v_msg.id IS NOT NULL THEN
      RETURN jsonb_build_object(
        'id', v_msg.id,
        'conversationId', v_msg.conversation_id,
        'senderId', v_msg.sender_id,
        'messageType', v_msg.message_type,
        'content', v_msg.content,
        'replyToMessageId', v_msg.reply_to_message_id,
        'createdAt', v_msg.created_at,
        'deduplicated', true
      );
    END IF;
  END IF;

  INSERT INTO public.messages (
    conversation_id,
    sender_id,
    message_type,
    content,
    reply_to_message_id,
    client_nonce
  ) VALUES (
    p_conversation_id,
    v_uid,
    p_message_type,
    v_clean,
    p_reply_to_message_id,
    NULLIF(trim(COALESCE(p_client_nonce, '')), '')
  )
  RETURNING * INTO v_msg;

  v_preview := CASE
    WHEN p_message_type = 'sticker' THEN 'Sent a sticker'
    ELSE left(v_clean, 120)
  END;

  UPDATE public.conversations
  SET last_message_at = v_msg.created_at, last_message_preview = v_preview
  WHERE id = p_conversation_id;

  -- Restore active recipient inbox visibility if they had cleared earlier & update sender read timestamp
  UPDATE public.conversation_members
  SET
    deleted_at = NULL,
    last_read_at = CASE WHEN user_id = v_uid THEN v_msg.created_at ELSE last_read_at END,
    last_read_message_id = CASE WHEN user_id = v_uid THEN v_msg.id ELSE last_read_message_id END
  WHERE conversation_id = p_conversation_id;

  UPDATE public.profiles SET last_active_at = now() WHERE id = v_uid;

  RETURN jsonb_build_object(
    'id', v_msg.id,
    'conversationId', v_msg.conversation_id,
    'senderId', v_msg.sender_id,
    'messageType', v_msg.message_type,
    'content', v_msg.content,
    'replyToMessageId', v_msg.reply_to_message_id,
    'createdAt', v_msg.created_at,
    'deduplicated', false
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.edit_chat_message(
  p_message_id uuid,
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
  v_msg public.messages;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF char_length(v_clean) < 1 OR char_length(v_clean) > 4000 THEN
    RAISE EXCEPTION 'Message length must be between 1 and 4000 characters';
  END IF;

  UPDATE public.messages
  SET content = v_clean, edited_at = now()
  WHERE id = p_message_id
    AND sender_id = v_uid
    AND message_type = 'text'
    AND deleted_at IS NULL
    AND public.is_conversation_participant(conversation_id, v_uid)
  RETURNING * INTO v_msg;

  IF v_msg.id IS NULL THEN
    RAISE EXCEPTION 'Message cannot be edited';
  END IF;

  RETURN jsonb_build_object('id', v_msg.id, 'content', v_msg.content, 'editedAt', v_msg.edited_at);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_chat_message(p_message_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_msg public.messages;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  UPDATE public.messages
  SET deleted_at = now(), content = 'Message unsent'
  WHERE id = p_message_id
    AND sender_id = v_uid
    AND deleted_at IS NULL
    AND public.is_conversation_participant(conversation_id, v_uid)
  RETURNING * INTO v_msg;

  IF v_msg.id IS NULL THEN
    RAISE EXCEPTION 'Message cannot be deleted';
  END IF;

  RETURN jsonb_build_object('id', v_msg.id, 'deletedAt', v_msg.deleted_at);
END;
$$;

CREATE OR REPLACE FUNCTION public.toggle_message_reaction(
  p_message_id uuid,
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
  v_conv_id uuid;
  v_exists boolean;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF char_length(v_clean) < 1 OR char_length(v_clean) > 16 THEN
    RAISE EXCEPTION 'Invalid reaction emoji';
  END IF;

  SELECT conversation_id INTO v_conv_id
  FROM public.messages
  WHERE id = p_message_id AND deleted_at IS NULL;

  IF v_conv_id IS NULL OR NOT public.is_conversation_participant(v_conv_id, v_uid) THEN
    RAISE EXCEPTION 'Message access denied';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.message_reactions
    WHERE message_id = p_message_id AND user_id = v_uid AND reaction = v_clean
  ) INTO v_exists;

  IF v_exists THEN
    DELETE FROM public.message_reactions
    WHERE message_id = p_message_id AND user_id = v_uid AND reaction = v_clean;
    RETURN jsonb_build_object('added', false, 'reaction', v_clean);
  ELSE
    INSERT INTO public.message_reactions (message_id, user_id, reaction)
    VALUES (p_message_id, v_uid, v_clean);
    RETURN jsonb_build_object('added', true, 'reaction', v_clean);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_conversation_read(
  p_conversation_id uuid,
  p_message_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_latest_id uuid;
  v_latest_at timestamptz;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT public.is_conversation_participant(p_conversation_id, v_uid) THEN
    RAISE EXCEPTION 'Conversation access denied';
  END IF;

  IF p_message_id IS NOT NULL THEN
    SELECT id, created_at INTO v_latest_id, v_latest_at
    FROM public.messages
    WHERE id = p_message_id AND conversation_id = p_conversation_id;
  END IF;

  IF v_latest_id IS NULL THEN
    SELECT id, created_at INTO v_latest_id, v_latest_at
    FROM public.messages
    WHERE conversation_id = p_conversation_id
    ORDER BY created_at DESC, id DESC
    LIMIT 1;
  END IF;

  UPDATE public.conversation_members
  SET
    last_read_message_id = COALESCE(v_latest_id, last_read_message_id),
    last_read_at = GREATEST(COALESCE(last_read_at, '-infinity'::timestamptz), COALESCE(v_latest_at, now()))
  WHERE conversation_id = p_conversation_id
    AND user_id = v_uid;

  RETURN jsonb_build_object('lastReadAt', COALESCE(v_latest_at, now()), 'lastReadMessageId', v_latest_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.update_conversation_member_state(
  p_conversation_id uuid,
  p_is_muted boolean DEFAULT NULL,
  p_is_archived boolean DEFAULT NULL,
  p_soft_delete boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.conversation_members;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  UPDATE public.conversation_members
  SET
    is_muted = COALESCE(p_is_muted, is_muted),
    is_archived = COALESCE(p_is_archived, is_archived),
    deleted_at = CASE WHEN p_soft_delete THEN now() ELSE deleted_at END
  WHERE conversation_id = p_conversation_id
    AND user_id = v_uid
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Conversation membership not found';
  END IF;

  RETURN jsonb_build_object(
    'isMuted', v_row.is_muted,
    'isArchived', v_row.is_archived,
    'deletedAt', v_row.deleted_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.report_chat_message(
  p_message_id uuid,
  p_reason public.report_reason_type,
  p_description text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_conv_id uuid;
  v_rep_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT conversation_id INTO v_conv_id FROM public.messages WHERE id = p_message_id;
  IF v_conv_id IS NULL OR NOT public.is_conversation_participant(v_conv_id, v_uid) THEN
    RAISE EXCEPTION 'Message access denied';
  END IF;

  INSERT INTO public.message_reports (message_id, reporter_id, reason, description)
  VALUES (p_message_id, v_uid, p_reason, left(trim(COALESCE(p_description, '')), 500))
  ON CONFLICT (message_id, reporter_id) DO UPDATE SET
    reason = EXCLUDED.reason,
    description = EXCLUDED.description
  RETURNING id INTO v_rep_id;

  RETURN jsonb_build_object('reportId', v_rep_id, 'status', 'flagged');
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_messaging_settings(
  p_allow_message_requests boolean,
  p_read_receipts_enabled boolean,
  p_show_online_presence boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.user_messaging_settings;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  INSERT INTO public.user_messaging_settings (
    user_id,
    allow_message_requests,
    read_receipts_enabled,
    show_online_presence
  ) VALUES (
    v_uid,
    p_allow_message_requests,
    p_read_receipts_enabled,
    p_show_online_presence
  )
  ON CONFLICT (user_id) DO UPDATE SET
    allow_message_requests = EXCLUDED.allow_message_requests,
    read_receipts_enabled = EXCLUDED.read_receipts_enabled,
    show_online_presence = EXCLUDED.show_online_presence,
    updated_at = now()
  RETURNING * INTO v_row;

  UPDATE public.user_privacy_settings
  SET online_visibility = p_show_online_presence, updated_at = now()
  WHERE user_id = v_uid;

  RETURN jsonb_build_object(
    'userId', v_row.user_id,
    'allowMessageRequests', v_row.allow_message_requests,
    'readReceiptsEnabled', v_row.read_receipts_enabled,
    'showOnlinePresence', v_row.show_online_presence,
    'updatedAt', v_row.updated_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.ping_online_presence()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.profiles SET last_active_at = now() WHERE id = auth.uid();
$$;

-- ===========================================================================
-- 8. RPC EXECUTION GRANTS
-- ===========================================================================
GRANT EXECUTE ON FUNCTION public.create_or_get_match_conversation(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.send_message_request(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_to_message_request(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_message_requests_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_my_conversations(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_conversation_thread(uuid, integer, timestamptz, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.send_chat_message(uuid, text, text, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.edit_chat_message(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_chat_message(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_message_reaction(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_conversation_read(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_conversation_member_state(uuid, boolean, boolean, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.report_chat_message(uuid, public.report_reason_type, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sync_messaging_settings(boolean, boolean, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ping_online_presence() TO authenticated;
