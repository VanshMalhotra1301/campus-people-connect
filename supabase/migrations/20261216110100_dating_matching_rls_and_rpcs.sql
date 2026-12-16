-- Phase 4 Migration 2: Strict Dating RLS Policies, Privacy-Safe Matching RPCs, Secret Admirers, Crush Lab & Notifications

-- ===========================================================================
-- 1. ENABLE ROW LEVEL SECURITY ON ALL PHASE 4 TABLES
-- ===========================================================================
ALTER TABLE public.dating_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dating_swipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.secret_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compliments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blind_match_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discovery_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ===========================================================================
-- 2. ELIGIBILITY & PREFERENCE HELPER FUNCTIONS
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.is_adult_18_plus(uid uuid)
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
    WHERE p.id = uid
      AND pp.age_confirmed_18_plus = true
      AND pp.account_status = 'active'
      AND (p.age IS NULL OR p.age >= 18)
  );
$$;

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
      AND (p.age IS NULL OR p.age >= 18)
      AND ups.profile_visibility <> 'hidden'
      AND ups.dating_discovery_visible = true
      AND dp.dating_enabled = true
      AND dp.is_paused = false
      AND dp.discovery_mode IN ('dating', 'both')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_matched_between(a uuid, b uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.matches m
    WHERE m.user_one_id = LEAST(a, b)
      AND m.user_two_id = GREATEST(a, b)
      AND m.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.satisfies_mutual_dating_preferences(
  viewer_id uuid,
  candidate_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  vp record;
  cp record;
  v_open text[] := ARRAY['Open to possibilities', 'Not sure yet']::text[];
  v_viewer_strict boolean;
  v_cand_strict boolean;
BEGIN
  IF viewer_id IS NULL OR candidate_id IS NULL OR viewer_id = candidate_id THEN
    RETURN false;
  END IF;

  IF public.is_blocked_between(viewer_id, candidate_id) THEN
    RETURN false;
  END IF;

  IF NOT public.is_dating_eligible(viewer_id) OR NOT public.is_dating_eligible(candidate_id) THEN
    RETURN false;
  END IF;

  SELECT
    p.age,
    p.college_name,
    p.university_name,
    p.graduation_year,
    p.languages,
    dp.minimum_age,
    dp.maximum_age,
    dp.relationship_intentions,
    dp.preferred_colleges,
    dp.preferred_graduation_years,
    dp.preferred_languages
  INTO vp
  FROM public.profiles p
  JOIN public.dating_preferences dp ON dp.user_id = p.id
  WHERE p.id = viewer_id;

  SELECT
    p.age,
    p.college_name,
    p.university_name,
    p.graduation_year,
    p.languages,
    dp.minimum_age,
    dp.maximum_age,
    dp.relationship_intentions,
    dp.preferred_colleges,
    dp.preferred_graduation_years,
    dp.preferred_languages
  INTO cp
  FROM public.profiles p
  JOIN public.dating_preferences dp ON dp.user_id = p.id
  WHERE p.id = candidate_id;

  IF vp IS NULL OR cp IS NULL THEN
    RETURN false;
  END IF;

  -- Strict adult + bidirectional age range checks
  IF cp.age IS NOT NULL AND (cp.age < 18 OR cp.age < vp.minimum_age OR cp.age > vp.maximum_age) THEN
    RETURN false;
  END IF;

  IF vp.age IS NOT NULL AND (vp.age < 18 OR vp.age < cp.minimum_age OR vp.age > cp.maximum_age) THEN
    RETURN false;
  END IF;

  -- Optional viewer college filter
  IF COALESCE(cardinality(vp.preferred_colleges), 0) > 0 THEN
    IF NOT EXISTS (
      SELECT 1
      FROM unnest(vp.preferred_colleges) pc
      WHERE length(trim(pc)) > 0
        AND (
          lower(COALESCE(cp.college_name, '')) LIKE '%' || lower(trim(pc)) || '%'
          OR lower(COALESCE(cp.university_name, '')) LIKE '%' || lower(trim(pc)) || '%'
        )
    ) THEN
      RETURN false;
    END IF;
  END IF;

  -- Optional candidate college filter
  IF COALESCE(cardinality(cp.preferred_colleges), 0) > 0 THEN
    IF NOT EXISTS (
      SELECT 1
      FROM unnest(cp.preferred_colleges) pc
      WHERE length(trim(pc)) > 0
        AND (
          lower(COALESCE(vp.college_name, '')) LIKE '%' || lower(trim(pc)) || '%'
          OR lower(COALESCE(vp.university_name, '')) LIKE '%' || lower(trim(pc)) || '%'
        )
    ) THEN
      RETURN false;
    END IF;
  END IF;

  -- Optional graduation year filters
  IF COALESCE(cardinality(vp.preferred_graduation_years), 0) > 0 THEN
    IF cp.graduation_year IS NULL OR NOT (cp.graduation_year = ANY(vp.preferred_graduation_years)) THEN
      RETURN false;
    END IF;
  END IF;

  IF COALESCE(cardinality(cp.preferred_graduation_years), 0) > 0 THEN
    IF vp.graduation_year IS NULL OR NOT (vp.graduation_year = ANY(cp.preferred_graduation_years)) THEN
      RETURN false;
    END IF;
  END IF;

  -- Optional language filters
  IF COALESCE(cardinality(vp.preferred_languages), 0) > 0 THEN
    IF NOT (COALESCE(cp.languages, ARRAY[]::text[]) && vp.preferred_languages) THEN
      RETURN false;
    END IF;
  END IF;

  IF COALESCE(cardinality(cp.preferred_languages), 0) > 0 THEN
    IF NOT (COALESCE(vp.languages, ARRAY[]::text[]) && cp.preferred_languages) THEN
      RETURN false;
    END IF;
  END IF;

  -- Mutual relationship intention compatibility when both users specify strict intentions
  v_viewer_strict := COALESCE(cardinality(vp.relationship_intentions), 0) > 0
    AND NOT (vp.relationship_intentions && v_open);
  v_cand_strict := COALESCE(cardinality(cp.relationship_intentions), 0) > 0
    AND NOT (cp.relationship_intentions && v_open);

  IF v_viewer_strict AND v_cand_strict THEN
    IF NOT (vp.relationship_intentions && cp.relationship_intentions) THEN
      RETURN false;
    END IF;
  END IF;

  RETURN true;
END;
$$;

-- ===========================================================================
-- 3. RLS POLICIES (NO CLIENT EXPOSURE OF INCOMING LIKES OR SECRET ADMIRERS)
-- ===========================================================================

-- dating_preferences: strictly owner only; cannot enable dating without 18+ confirmation
DROP POLICY IF EXISTS dating_preferences_select_own ON public.dating_preferences;
CREATE POLICY dating_preferences_select_own ON public.dating_preferences
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS dating_preferences_insert_own ON public.dating_preferences;
CREATE POLICY dating_preferences_insert_own ON public.dating_preferences
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND minimum_age >= 18
    AND (NOT dating_enabled OR public.is_adult_18_plus(auth.uid()))
  );

DROP POLICY IF EXISTS dating_preferences_update_own ON public.dating_preferences;
CREATE POLICY dating_preferences_update_own ON public.dating_preferences
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND minimum_age >= 18
    AND (NOT dating_enabled OR public.is_adult_18_plus(auth.uid()))
  );

-- dating_swipes: strictly actor_id = auth.uid() so incoming likes remain hidden
DROP POLICY IF EXISTS dating_swipes_select_own ON public.dating_swipes;
CREATE POLICY dating_swipes_select_own ON public.dating_swipes
  FOR SELECT TO authenticated
  USING (actor_id = auth.uid());

DROP POLICY IF EXISTS dating_swipes_insert_own ON public.dating_swipes;
CREATE POLICY dating_swipes_insert_own ON public.dating_swipes
  FOR INSERT TO authenticated
  WITH CHECK (
    actor_id = auth.uid()
    AND actor_id <> target_id
    AND NOT public.is_blocked_between(actor_id, target_id)
    AND public.is_dating_eligible(actor_id)
    AND public.is_dating_eligible(target_id)
  );

DROP POLICY IF EXISTS dating_swipes_update_own ON public.dating_swipes;
CREATE POLICY dating_swipes_update_own ON public.dating_swipes
  FOR UPDATE TO authenticated
  USING (actor_id = auth.uid())
  WITH CHECK (actor_id = auth.uid());

-- matches: readable only by the two non-blocked participants; writes happen exclusively via trusted RPCs
DROP POLICY IF EXISTS matches_select_participant ON public.matches;
CREATE POLICY matches_select_participant ON public.matches
  FOR SELECT TO authenticated
  USING (
    (auth.uid() = user_one_id OR auth.uid() = user_two_id)
    AND NOT public.is_blocked_between(user_one_id, user_two_id)
  );

-- match_activity: readable only by match participants
DROP POLICY IF EXISTS match_activity_select_participant ON public.match_activity;
CREATE POLICY match_activity_select_participant ON public.match_activity
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.matches m
      WHERE m.id = match_activity.match_id
        AND (m.user_one_id = auth.uid() OR m.user_two_id = auth.uid())
        AND NOT public.is_blocked_between(m.user_one_id, m.user_two_id)
    )
  );

-- secret_likes: strictly sender_id = auth.uid() ONLY! Receiver NEVER has direct SELECT access
DROP POLICY IF EXISTS secret_likes_select_sender_only ON public.secret_likes;
CREATE POLICY secret_likes_select_sender_only ON public.secret_likes
  FOR SELECT TO authenticated
  USING (sender_id = auth.uid());

DROP POLICY IF EXISTS secret_likes_insert_sender_only ON public.secret_likes;
CREATE POLICY secret_likes_insert_sender_only ON public.secret_likes
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND sender_id <> receiver_id
    AND NOT public.is_blocked_between(sender_id, receiver_id)
    AND public.is_dating_eligible(sender_id)
    AND public.is_dating_eligible(receiver_id)
  );

DROP POLICY IF EXISTS secret_likes_update_sender_only ON public.secret_likes;
CREATE POLICY secret_likes_update_sender_only ON public.secret_likes
  FOR UPDATE TO authenticated
  USING (sender_id = auth.uid())
  WITH CHECK (sender_id = auth.uid());

-- compliments: readable by sender/receiver unless blocked; receiver may accept/dismiss
DROP POLICY IF EXISTS compliments_select_participants ON public.compliments;
CREATE POLICY compliments_select_participants ON public.compliments
  FOR SELECT TO authenticated
  USING (
    (sender_id = auth.uid() OR receiver_id = auth.uid())
    AND NOT public.is_blocked_between(sender_id, receiver_id)
  );

DROP POLICY IF EXISTS compliments_update_receiver ON public.compliments;
CREATE POLICY compliments_update_receiver ON public.compliments
  FOR UPDATE TO authenticated
  USING (
    receiver_id = auth.uid()
    AND NOT public.is_blocked_between(sender_id, receiver_id)
  )
  WITH CHECK (
    receiver_id = auth.uid()
    AND NOT public.is_blocked_between(sender_id, receiver_id)
  );

-- blind_match_sessions: directly selectable ONLY after mutual reveal (revealed_at IS NOT NULL)
DROP POLICY IF EXISTS blind_sessions_select_revealed_only ON public.blind_match_sessions;
CREATE POLICY blind_sessions_select_revealed_only ON public.blind_match_sessions
  FOR SELECT TO authenticated
  USING (
    revealed_at IS NOT NULL
    AND (user_one_id = auth.uid() OR user_two_id = auth.uid())
    AND NOT public.is_blocked_between(user_one_id, user_two_id)
  );

-- discovery_streaks: strictly owner only
DROP POLICY IF EXISTS discovery_streaks_select_own ON public.discovery_streaks;
CREATE POLICY discovery_streaks_select_own ON public.discovery_streaks
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- notifications: strictly owner SELECT and read-status UPDATE
DROP POLICY IF EXISTS notifications_select_own ON public.notifications;
CREATE POLICY notifications_select_own ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS notifications_update_own ON public.notifications;
CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ===========================================================================
-- 4. INTERNAL HELPER: CANONICAL MATCH UPSERT + CANDIDATE PROJECTION + RANKING
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.internal_upsert_mutual_match(
  p_user_a uuid,
  p_user_b uuid,
  p_source public.match_source_type,
  p_actor_id uuid,
  p_activity_type text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_u1 uuid := LEAST(p_user_a, p_user_b);
  v_u2 uuid := GREATEST(p_user_a, p_user_b);
  v_match_id uuid;
  v_existing_status public.match_status_type;
  v_name_a text;
  v_name_b text;
  v_notif_type public.vybe_notification_type;
  v_title text;
  v_desc_a text;
  v_desc_b text;
  v_href text;
BEGIN
  SELECT id, status INTO v_match_id, v_existing_status
  FROM public.matches
  WHERE user_one_id = v_u1 AND user_two_id = v_u2;

  IF v_match_id IS NULL THEN
    INSERT INTO public.matches (user_one_id, user_two_id, source, status)
    VALUES (v_u1, v_u2, p_source, 'active')
    RETURNING id INTO v_match_id;

    INSERT INTO public.match_activity (match_id, actor_id, event_type, metadata)
    VALUES (
      v_match_id,
      p_actor_id,
      p_activity_type,
      jsonb_build_object('source', p_source)
    );

    SELECT display_name INTO v_name_a FROM public.profiles WHERE id = p_user_a;
    SELECT display_name INTO v_name_b FROM public.profiles WHERE id = p_user_b;

    v_notif_type := CASE
      WHEN p_source = 'secret_crush' THEN 'secret_reveal'::public.vybe_notification_type
      WHEN p_source = 'blind_match' THEN 'blind_reveal'::public.vybe_notification_type
      ELSE 'mutual_match'::public.vybe_notification_type
    END;

    v_title := CASE
      WHEN p_source = 'secret_crush' THEN 'Secret Crush Revealed!'
      WHEN p_source = 'blind_match' THEN 'Blind Match Revealed!'
      ELSE 'It''s a VYBE!'
    END;

    v_href := CASE
      WHEN p_source = 'secret_crush' THEN '/secret-admirers'
      ELSE '/matches'
    END;

    v_desc_a := format('You and %s both sparked mutual interest.', COALESCE(v_name_b, 'someone new'));
    v_desc_b := format('You and %s both sparked mutual interest.', COALESCE(v_name_a, 'someone new'));

    INSERT INTO public.notifications (user_id, type, title, description, href, related_match_id, related_user_id)
    VALUES
      (p_user_a, v_notif_type, v_title, v_desc_a, v_href, v_match_id, p_user_b),
      (p_user_b, v_notif_type, v_title, v_desc_b, v_href, v_match_id, p_user_a);
  END IF;

  RETURN v_match_id;
END;
$$;

REVOKE ALL ON FUNCTION public.internal_upsert_mutual_match(uuid, uuid, public.match_source_type, uuid, text)
  FROM PUBLIC, anon, authenticated;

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
  v_gallery_json jsonb;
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

  -- Gather interests arrays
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

  -- Gather lifestyle/hobby attributes (personality JSON values)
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

  -- Normalized configurable deterministic ranking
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

  -- Strict Phase 2 privacy visibility checks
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

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', pm.id,
      'storagePath', pm.storage_path,
      'objectPosition', pm.object_position,
      'displayOrder', pm.display_order
    ) ORDER BY pm.display_order ASC
  ), '[]'::jsonb) INTO v_gallery_json
  FROM public.profile_media pm
  WHERE pm.user_id = p_candidate_id
    AND pm.media_type = 'gallery';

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
    'gallery', v_gallery_json,
    'compatibilityScore', v_total_score,
    'hasEnoughSignals', v_has_enough_signals,
    'signals', v_signals,
    'doubleDateReady', COALESCE(cdp.double_date_ready, false)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.internal_project_dating_candidate(uuid, uuid, boolean, jsonb)
  FROM PUBLIC, anon, authenticated;

-- ===========================================================================
-- 5. DATING PREFERENCES SYNC RPC
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.sync_dating_preferences(
  p_dating_enabled boolean,
  p_friendship_enabled boolean DEFAULT true,
  p_discovery_mode public.discovery_mode_type DEFAULT 'both',
  p_is_paused boolean DEFAULT false,
  p_minimum_age integer DEFAULT 18,
  p_maximum_age integer DEFAULT 26,
  p_relationship_intentions text[] DEFAULT ARRAY['Open to possibilities']::text[],
  p_preferred_colleges text[] DEFAULT ARRAY[]::text[],
  p_preferred_graduation_years text[] DEFAULT ARRAY[]::text[],
  p_preferred_languages text[] DEFAULT ARRAY[]::text[],
  p_preferred_interests text[] DEFAULT ARRAY[]::text[],
  p_prioritize_shared_interests boolean DEFAULT true,
  p_double_date_ready boolean DEFAULT false,
  p_confirm_18_plus boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_min integer := GREATEST(18, COALESCE(p_minimum_age, 18));
  v_max integer := GREATEST(GREATEST(18, COALESCE(p_minimum_age, 18)), COALESCE(p_maximum_age, 26));
  v_dating_active boolean;
  v_row public.dating_preferences;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_confirm_18_plus THEN
    UPDATE public.private_profiles
    SET age_confirmed_18_plus = true
    WHERE user_id = v_uid;

    UPDATE public.profiles
    SET adult_eligibility_confirmed_at = COALESCE(adult_eligibility_confirmed_at, now())
    WHERE id = v_uid;

    INSERT INTO public.user_consents (user_id, consent_type)
    VALUES (v_uid, 'adult_18_plus')
    ON CONFLICT DO NOTHING;
  END IF;

  IF p_dating_enabled AND NOT public.is_adult_18_plus(v_uid) THEN
    RAISE EXCEPTION '18+ adult eligibility declaration is required to enable dating discovery';
  END IF;

  v_dating_active := p_dating_enabled AND NOT p_is_paused AND p_discovery_mode IN ('dating', 'both');

  INSERT INTO public.dating_preferences (
    user_id,
    dating_enabled,
    friendship_enabled,
    discovery_mode,
    is_paused,
    minimum_age,
    maximum_age,
    relationship_intentions,
    preferred_colleges,
    preferred_graduation_years,
    preferred_languages,
    preferred_interests,
    prioritize_shared_interests,
    double_date_ready
  ) VALUES (
    v_uid,
    p_dating_enabled,
    p_friendship_enabled,
    p_discovery_mode,
    p_is_paused,
    v_min,
    v_max,
    COALESCE(p_relationship_intentions, ARRAY['Open to possibilities']::text[]),
    COALESCE(p_preferred_colleges, ARRAY[]::text[]),
    COALESCE(p_preferred_graduation_years, ARRAY[]::text[]),
    COALESCE(p_preferred_languages, ARRAY[]::text[]),
    COALESCE(p_preferred_interests, ARRAY[]::text[]),
    COALESCE(p_prioritize_shared_interests, true),
    COALESCE(p_double_date_ready, false)
  )
  ON CONFLICT (user_id) DO UPDATE SET
    dating_enabled = EXCLUDED.dating_enabled,
    friendship_enabled = EXCLUDED.friendship_enabled,
    discovery_mode = EXCLUDED.discovery_mode,
    is_paused = EXCLUDED.is_paused,
    minimum_age = EXCLUDED.minimum_age,
    maximum_age = EXCLUDED.maximum_age,
    relationship_intentions = EXCLUDED.relationship_intentions,
    preferred_colleges = EXCLUDED.preferred_colleges,
    preferred_graduation_years = EXCLUDED.preferred_graduation_years,
    preferred_languages = EXCLUDED.preferred_languages,
    preferred_interests = EXCLUDED.preferred_interests,
    prioritize_shared_interests = EXCLUDED.prioritize_shared_interests,
    double_date_ready = EXCLUDED.double_date_ready,
    updated_at = now()
  RETURNING * INTO v_row;

  UPDATE public.user_privacy_settings
  SET
    dating_discovery_visible = v_dating_active,
    friendship_discovery_visible = p_friendship_enabled OR p_discovery_mode IN ('friendship', 'both'),
    updated_at = now()
  WHERE user_id = v_uid;

  UPDATE public.private_profiles
  SET preferences = jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          COALESCE(preferences, '{}'::jsonb),
          '{ageRangeMin}', to_jsonb(v_min)
        ),
        '{ageRangeMax}', to_jsonb(v_max)
      ),
      '{datingDiscoveryEnabled}', to_jsonb(p_dating_enabled)
    ),
    '{relationshipIntentions}', to_jsonb(COALESCE(p_relationship_intentions, ARRAY['Open to possibilities']::text[]))
  )
  WHERE user_id = v_uid;

  RETURN to_jsonb(v_row);
END;
$$;

-- ===========================================================================
-- 6. SERVER-SIDE DISCOVERY ENGINE (RANKED + MUTUAL PREFERENCES + CURSOR)
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.get_dating_discovery_feed(
  p_limit integer DEFAULT 10,
  p_cursor_score numeric DEFAULT NULL,
  p_cursor_id uuid DEFAULT NULL,
  p_weights jsonb DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_adult boolean;
  v_dating_enabled boolean;
  v_paused boolean;
  v_mode public.discovery_mode_type;
  v_visible boolean;
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 10), 1), 25);
  v_items jsonb := '[]'::jsonb;
  v_count integer := 0;
  v_has_more boolean := false;
  v_next_score numeric := NULL;
  v_next_id uuid := NULL;
  v_row record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT
    pp.age_confirmed_18_plus,
    dp.dating_enabled,
    dp.is_paused,
    dp.discovery_mode,
    ups.dating_discovery_visible
  INTO v_adult, v_dating_enabled, v_paused, v_mode, v_visible
  FROM public.private_profiles pp
  JOIN public.dating_preferences dp ON dp.user_id = pp.user_id
  JOIN public.user_privacy_settings ups ON ups.user_id = pp.user_id
  WHERE pp.user_id = v_uid;

  IF NOT COALESCE(v_adult, false) THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'reason', 'age_18_plus_required',
      'items', '[]'::jsonb,
      'hasMore', false,
      'nextCursorScore', NULL,
      'nextCursorId', NULL
    );
  END IF;

  IF NOT COALESCE(v_dating_enabled, false) OR COALESCE(v_mode, 'friendship') = 'friendship' THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'reason', 'dating_disabled',
      'items', '[]'::jsonb,
      'hasMore', false,
      'nextCursorScore', NULL,
      'nextCursorId', NULL
    );
  END IF;

  IF COALESCE(v_paused, false) OR NOT COALESCE(v_visible, false) THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'reason', 'dating_paused',
      'items', '[]'::jsonb,
      'hasMore', false,
      'nextCursorScore', NULL,
      'nextCursorId', NULL
    );
  END IF;

  FOR v_row IN
    WITH scored AS (
      SELECT
        p.id AS candidate_id,
        public.internal_project_dating_candidate(v_uid, p.id, false, p_weights) AS card
      FROM public.profiles p
      WHERE p.id <> v_uid
        AND public.satisfies_mutual_dating_preferences(v_uid, p.id)
        AND NOT EXISTS (
          SELECT 1 FROM public.dating_swipes ds
          WHERE ds.actor_id = v_uid
            AND ds.target_id = p.id
            AND ds.is_undone = false
        )
        AND NOT EXISTS (
          SELECT 1 FROM public.matches m
          WHERE m.user_one_id = LEAST(v_uid, p.id)
            AND m.user_two_id = GREATEST(v_uid, p.id)
        )
    )
    SELECT
      candidate_id,
      card,
      (card ->> 'compatibilityScore')::numeric AS score
    FROM scored
    WHERE card IS NOT NULL
      AND (
        p_cursor_score IS NULL
        OR (card ->> 'compatibilityScore')::numeric < p_cursor_score
        OR (
          (card ->> 'compatibilityScore')::numeric = p_cursor_score
          AND candidate_id > p_cursor_id
        )
      )
    ORDER BY (card ->> 'compatibilityScore')::numeric DESC, candidate_id ASC
    LIMIT v_limit + 1
  LOOP
    v_count := v_count + 1;
    IF v_count <= v_limit THEN
      v_items := v_items || v_row.card;
      v_next_score := v_row.score;
      v_next_id := v_row.candidate_id;
    ELSE
      v_has_more := true;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'eligible', true,
    'reason', NULL,
    'items', v_items,
    'hasMore', v_has_more,
    'nextCursorScore', CASE WHEN v_has_more THEN v_next_score ELSE NULL END,
    'nextCursorId', CASE WHEN v_has_more THEN v_next_id ELSE NULL END
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_dating_profile_by_username(p_username text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_target_id uuid;
  v_is_matched boolean := false;
  v_match_id uuid := NULL;
  v_swipe public.dating_swipes;
  v_has_secret boolean := false;
  v_card jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id INTO v_target_id
  FROM public.profiles
  WHERE lower(username) = lower(trim(p_username))
  LIMIT 1;

  IF v_target_id IS NULL THEN
    RETURN NULL;
  END IF;

  IF v_target_id <> v_uid AND public.is_blocked_between(v_uid, v_target_id) THEN
    RETURN NULL;
  END IF;

  IF v_target_id <> v_uid AND NOT public.can_view_profile(v_target_id, v_uid) THEN
    RETURN NULL;
  END IF;

  SELECT id INTO v_match_id
  FROM public.matches
  WHERE user_one_id = LEAST(v_uid, v_target_id)
    AND user_two_id = GREATEST(v_uid, v_target_id)
    AND status = 'active';

  v_is_matched := v_match_id IS NOT NULL;

  SELECT * INTO v_swipe
  FROM public.dating_swipes
  WHERE actor_id = v_uid
    AND target_id = v_target_id
    AND is_undone = false;

  SELECT EXISTS (
    SELECT 1 FROM public.secret_likes
    WHERE sender_id = v_uid
      AND receiver_id = v_target_id
      AND status IN ('pending', 'revealed')
  ) INTO v_has_secret;

  v_card := public.internal_project_dating_candidate(v_uid, v_target_id, v_is_matched, NULL);

  RETURN jsonb_build_object(
    'profile', v_card,
    'isOwnProfile', v_target_id = v_uid,
    'isMatched', v_is_matched,
    'matchId', v_match_id,
    'mySwipeAction', CASE WHEN v_swipe.id IS NOT NULL THEN v_swipe.action_type::text ELSE NULL END,
    'hasSecretCrushSent', v_has_secret,
    'datingEligibleTarget', public.is_dating_eligible(v_target_id)
  );
END;
$$;

-- ===========================================================================
-- 7. TRANSACTIONAL SWIPE, UNDO & RACE-SAFE MUTUAL MATCHING ENGINE
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.record_dating_swipe(
  p_target_id uuid,
  p_action public.swipe_action_type
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_existing public.dating_swipes;
  v_swipe_id uuid;
  v_reciprocal_swipe public.swipe_action_type := NULL;
  v_reciprocal_secret uuid := NULL;
  v_match_id uuid := NULL;
  v_match_source public.match_source_type := 'swipe';
  v_matched_card jsonb := NULL;
  v_lock_key text;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF v_actor = p_target_id THEN
    RAISE EXCEPTION 'Cannot swipe on your own profile';
  END IF;

  IF public.is_blocked_between(v_actor, p_target_id) THEN
    RAISE EXCEPTION 'Interaction unavailable because of a block relationship';
  END IF;

  IF NOT public.is_dating_eligible(v_actor) THEN
    RAISE EXCEPTION 'Enable 18+ dating discovery before swiping';
  END IF;

  IF NOT public.satisfies_mutual_dating_preferences(v_actor, p_target_id) THEN
    RAISE EXCEPTION 'Candidate is not eligible under mutual dating preferences';
  END IF;

  v_lock_key := LEAST(v_actor::text, p_target_id::text) || ':' || GREATEST(v_actor::text, p_target_id::text);
  PERFORM pg_advisory_xact_lock(hashtext(v_lock_key));

  SELECT * INTO v_existing
  FROM public.dating_swipes
  WHERE actor_id = v_actor AND target_id = p_target_id;

  IF v_existing.id IS NOT NULL THEN
    IF v_existing.is_undone = false THEN
      RAISE EXCEPTION 'Duplicate swipe: action already recorded for this profile'
        USING ERRCODE = '23505';
    END IF;

    UPDATE public.dating_swipes
    SET
      action_type = p_action,
      is_undone = false,
      created_at = now(),
      updated_at = now()
    WHERE id = v_existing.id
    RETURNING id INTO v_swipe_id;
  ELSE
    INSERT INTO public.dating_swipes (actor_id, target_id, action_type)
    VALUES (v_actor, p_target_id, p_action)
    RETURNING id INTO v_swipe_id;
  END IF;

  IF p_action IN ('like', 'super_like') THEN
    SELECT action_type INTO v_reciprocal_swipe
    FROM public.dating_swipes
    WHERE actor_id = p_target_id
      AND target_id = v_actor
      AND is_undone = false
      AND action_type IN ('like', 'super_like');

    SELECT id INTO v_reciprocal_secret
    FROM public.secret_likes
    WHERE sender_id = p_target_id
      AND receiver_id = v_actor
      AND status = 'pending';

    IF v_reciprocal_swipe IS NOT NULL OR v_reciprocal_secret IS NOT NULL THEN
      v_match_source := CASE
        WHEN v_reciprocal_secret IS NOT NULL THEN 'secret_crush'::public.match_source_type
        WHEN p_action = 'super_like' OR v_reciprocal_swipe = 'super_like' THEN 'super_like'::public.match_source_type
        ELSE 'swipe'::public.match_source_type
      END;

      v_match_id := public.internal_upsert_mutual_match(
        v_actor,
        p_target_id,
        v_match_source,
        v_actor,
        CASE
          WHEN v_match_source = 'secret_crush' THEN 'secret_crush_revealed'
          WHEN v_match_source = 'super_like' THEN 'super_like_matched'
          ELSE 'matched'
        END
      );

      IF v_reciprocal_secret IS NOT NULL THEN
        UPDATE public.secret_likes
        SET status = 'revealed', revealed_match_id = v_match_id, revealed_at = now()
        WHERE id = v_reciprocal_secret;
      END IF;

      v_matched_card := public.internal_project_dating_candidate(v_actor, p_target_id, true, NULL);
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'swipeId', v_swipe_id,
    'targetId', p_target_id,
    'actionType', p_action::text,
    'matched', v_match_id IS NOT NULL,
    'matchId', v_match_id,
    'matchSource', CASE WHEN v_match_id IS NOT NULL THEN v_match_source::text ELSE NULL END,
    'matchedProfile', v_matched_card
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.undo_last_dating_swipe()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_last public.dating_swipes;
  v_has_match boolean := false;
  v_restored jsonb;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_last
  FROM public.dating_swipes
  WHERE actor_id = v_actor
    AND is_undone = false
    AND updated_at > now() - interval '24 hours'
  ORDER BY updated_at DESC
  LIMIT 1;

  IF v_last.id IS NULL THEN
    RETURN jsonb_build_object('undone', false, 'reason', 'no_recent_swipe');
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.matches
    WHERE user_one_id = LEAST(v_actor, v_last.target_id)
      AND user_two_id = GREATEST(v_actor, v_last.target_id)
  ) INTO v_has_match;

  IF v_has_match THEN
    RETURN jsonb_build_object('undone', false, 'reason', 'cannot_undo_matched_swipe');
  END IF;

  UPDATE public.dating_swipes
  SET is_undone = true, undo_count = undo_count + 1, updated_at = now()
  WHERE id = v_last.id;

  IF public.satisfies_mutual_dating_preferences(v_actor, v_last.target_id) THEN
    v_restored := public.internal_project_dating_candidate(v_actor, v_last.target_id, false, NULL);
  ELSE
    v_restored := NULL;
  END IF;

  RETURN jsonb_build_object(
    'undone', true,
    'targetId', v_last.target_id,
    'previousAction', v_last.action_type::text,
    'restoredProfile', v_restored
  );
END;
$$;

-- ===========================================================================
-- 8. MATCHES DASHBOARD, SENT LIKES & SOFT UNMATCH RPCS
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.get_my_matches()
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
  v_partner_id uuid;
  v_partner_card jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  FOR v_row IN
    SELECT *
    FROM public.matches m
    WHERE (m.user_one_id = v_uid OR m.user_two_id = v_uid)
      AND m.status = 'active'
      AND NOT public.is_blocked_between(m.user_one_id, m.user_two_id)
    ORDER BY m.matched_at DESC
  LOOP
    v_partner_id := CASE WHEN v_row.user_one_id = v_uid THEN v_row.user_two_id ELSE v_row.user_one_id END;
    v_partner_card := public.internal_project_dating_candidate(v_uid, v_partner_id, true, NULL);
    IF v_partner_card IS NOT NULL THEN
      v_items := v_items || jsonb_build_object(
        'matchId', v_row.id,
        'source', v_row.source::text,
        'status', v_row.status::text,
        'matchedAt', v_row.matched_at,
        'profile', v_partner_card
      );
    END IF;
  END LOOP;

  RETURN v_items;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_my_sent_swipes()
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
  v_card jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  FOR v_row IN
    SELECT ds.*, EXISTS (
      SELECT 1 FROM public.matches m
      WHERE m.user_one_id = LEAST(v_uid, ds.target_id)
        AND m.user_two_id = GREATEST(v_uid, ds.target_id)
        AND m.status = 'active'
    ) AS is_matched
    FROM public.dating_swipes ds
    WHERE ds.actor_id = v_uid
      AND ds.is_undone = false
      AND ds.action_type IN ('like', 'super_like')
      AND NOT public.is_blocked_between(v_uid, ds.target_id)
    ORDER BY ds.updated_at DESC
    LIMIT 60
  LOOP
    v_card := public.internal_project_dating_candidate(v_uid, v_row.target_id, v_row.is_matched, NULL);
    IF v_card IS NOT NULL THEN
      v_items := v_items || jsonb_build_object(
        'swipeId', v_row.id,
        'actionType', v_row.action_type::text,
        'createdAt', v_row.updated_at,
        'isMatched', v_row.is_matched,
        'profile', v_card
      );
    END IF;
  END LOOP;

  RETURN v_items;
END;
$$;

CREATE OR REPLACE FUNCTION public.unmatch_user(p_match_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_match public.matches;
  v_other_id uuid;
  v_my_name text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_match
  FROM public.matches
  WHERE id = p_match_id
    AND (user_one_id = v_uid OR user_two_id = v_uid);

  IF v_match.id IS NULL THEN
    RAISE EXCEPTION 'Match not found or access denied';
  END IF;

  IF v_match.status = 'unmatched' THEN
    RETURN jsonb_build_object('matchId', v_match.id, 'status', 'unmatched');
  END IF;

  UPDATE public.matches
  SET
    status = 'unmatched',
    unmatched_by = v_uid,
    unmatched_at = now()
  WHERE id = v_match.id;

  INSERT INTO public.match_activity (match_id, actor_id, event_type, metadata)
  VALUES (v_match.id, v_uid, 'unmatched', jsonb_build_object('unmatchedBy', v_uid));

  v_other_id := CASE WHEN v_match.user_one_id = v_uid THEN v_match.user_two_id ELSE v_match.user_one_id END;
  SELECT display_name INTO v_my_name FROM public.profiles WHERE id = v_uid;

  IF NOT public.is_blocked_between(v_uid, v_other_id) THEN
    INSERT INTO public.notifications (user_id, type, title, description, href, related_match_id)
    VALUES (
      v_other_id,
      'match_unmatched',
      'Match status updated',
      format('%s ended your match connection.', COALESCE(v_my_name, 'A VYBE member')),
      '/matches',
      v_match.id
    );
  END IF;

  RETURN jsonb_build_object('matchId', v_match.id, 'status', 'unmatched');
END;
$$;

-- ===========================================================================
-- 9. SECRET ADMIRER PRIVACY-PRESERVING RPCS
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.send_secret_like(p_target_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sender uuid := auth.uid();
  v_lock_key text;
  v_reciprocal_secret uuid := NULL;
  v_reciprocal_swipe uuid := NULL;
  v_match_id uuid := NULL;
  v_matched_card jsonb := NULL;
BEGIN
  IF v_sender IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF v_sender = p_target_id THEN
    RAISE EXCEPTION 'You cannot send a secret like to yourself';
  END IF;

  IF public.is_blocked_between(v_sender, p_target_id) THEN
    RAISE EXCEPTION 'Action unavailable due to block settings';
  END IF;

  IF NOT public.is_dating_eligible(v_sender) OR NOT public.is_dating_eligible(p_target_id) THEN
    RAISE EXCEPTION 'Both accounts must have 18+ dating discovery enabled';
  END IF;

  v_lock_key := 'secret:' || LEAST(v_sender::text, p_target_id::text) || ':' || GREATEST(v_sender::text, p_target_id::text);
  PERFORM pg_advisory_xact_lock(hashtext(v_lock_key));

  INSERT INTO public.secret_likes (sender_id, receiver_id, status)
  VALUES (v_sender, p_target_id, 'pending')
  ON CONFLICT (sender_id, receiver_id) DO UPDATE SET
    status = CASE
      WHEN public.secret_likes.status = 'withdrawn' THEN 'pending'
      ELSE public.secret_likes.status
    END,
    updated_at = now();

  -- Check reciprocal interest ONLY server-side
  SELECT id INTO v_reciprocal_secret
  FROM public.secret_likes
  WHERE sender_id = p_target_id
    AND receiver_id = v_sender
    AND status IN ('pending', 'revealed');

  SELECT id INTO v_reciprocal_swipe
  FROM public.dating_swipes
  WHERE actor_id = p_target_id
    AND target_id = v_sender
    AND is_undone = false
    AND action_type IN ('like', 'super_like');

  IF v_reciprocal_secret IS NOT NULL OR v_reciprocal_swipe IS NOT NULL THEN
    v_match_id := public.internal_upsert_mutual_match(
      v_sender,
      p_target_id,
      'secret_crush',
      v_sender,
      'secret_crush_revealed'
    );

    UPDATE public.secret_likes
    SET status = 'revealed', revealed_match_id = v_match_id, revealed_at = now()
    WHERE (sender_id = v_sender AND receiver_id = p_target_id)
       OR (sender_id = p_target_id AND receiver_id = v_sender);

    v_matched_card := public.internal_project_dating_candidate(v_sender, p_target_id, true, NULL);
  END IF;

  -- Notice: ONE-SIDED secret likes NEVER create any notification referencing sender!
  RETURN jsonb_build_object(
    'sent', true,
    'matched', v_match_id IS NOT NULL,
    'revealed', v_match_id IS NOT NULL,
    'matchId', v_match_id,
    'matchedProfile', v_matched_card
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.remove_secret_like(p_target_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sender uuid := auth.uid();
BEGIN
  IF v_sender IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.secret_likes
  SET status = 'withdrawn', updated_at = now()
  WHERE sender_id = v_sender
    AND receiver_id = p_target_id
    AND status = 'pending';

  RETURN jsonb_build_object('removed', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_secret_admirer_summary()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_pending_count integer := 0;
  v_admirer_cards jsonb := '[]'::jsonb;
  v_sent_crushes jsonb := '[]'::jsonb;
  v_revealed jsonb := '[]'::jsonb;
  v_i integer;
  v_row record;
  v_card jsonb;
  v_partner_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Strictly masked count only (excludes blocked accounts; leaks ZERO sender identifiers)
  SELECT count(*) INTO v_pending_count
  FROM public.secret_likes sl
  WHERE sl.receiver_id = v_uid
    AND sl.status = 'pending'
    AND NOT public.is_blocked_between(sl.sender_id, v_uid);

  FOR v_i IN 1..LEAST(v_pending_count, 20) LOOP
    v_admirer_cards := v_admirer_cards || jsonb_build_object(
      'maskedSlot', format('secret-slot-%s', v_i),
      'label', format('Campus Admirer #%s', v_i),
      'subtitle', 'Identity stays hidden until mutual interest'
    );
  END LOOP;

  -- Sent crushes by caller
  FOR v_row IN
    SELECT sl.*
    FROM public.secret_likes sl
    WHERE sl.sender_id = v_uid
      AND sl.status IN ('pending', 'revealed')
      AND NOT public.is_blocked_between(v_uid, sl.receiver_id)
    ORDER BY sl.created_at DESC
  LOOP
    v_card := public.internal_project_dating_candidate(v_uid, v_row.receiver_id, v_row.status = 'revealed', NULL);
    IF v_card IS NOT NULL THEN
      v_sent_crushes := v_sent_crushes || jsonb_build_object(
        'targetId', v_row.receiver_id,
        'status', v_row.status,
        'sentAt', v_row.created_at,
        'revealedAt', v_row.revealed_at,
        'matchId', v_row.revealed_match_id,
        'profile', v_card
      );
    END IF;
  END LOOP;

  -- Revealed mutual secret matches
  FOR v_row IN
    SELECT m.*
    FROM public.matches m
    WHERE (m.user_one_id = v_uid OR m.user_two_id = v_uid)
      AND m.status = 'active'
      AND m.source = 'secret_crush'
      AND NOT public.is_blocked_between(m.user_one_id, m.user_two_id)
    ORDER BY m.matched_at DESC
  LOOP
    v_partner_id := CASE WHEN v_row.user_one_id = v_uid THEN v_row.user_two_id ELSE v_row.user_one_id END;
    v_card := public.internal_project_dating_candidate(v_uid, v_partner_id, true, NULL);
    IF v_card IS NOT NULL THEN
      v_revealed := v_revealed || jsonb_build_object(
        'matchId', v_row.id,
        'matchedAt', v_row.matched_at,
        'profile', v_card
      );
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'pendingAdmirersCount', v_pending_count,
    'maskedAdmirers', v_admirer_cards,
    'sentCrushes', v_sent_crushes,
    'revealedMatches', v_revealed
  );
END;
$$;

-- ===========================================================================
-- 10. CRUSH LAB: DAILY CRUSH, FIRST MOVE COMPLIMENTS, BLIND MATCH, STREAK
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.get_daily_crush_batch(p_limit integer DEFAULT 4)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_feed jsonb;
BEGIN
  v_feed := public.get_dating_discovery_feed(LEAST(GREATEST(COALESCE(p_limit, 4), 1), 6), NULL, NULL, NULL);
  RETURN jsonb_build_object(
    'eligible', COALESCE((v_feed ->> 'eligible')::boolean, false),
    'reason', v_feed ->> 'reason',
    'rankingBasis', 'Ranked deterministically from your shared interests, intentions, hobbies, prompts, and optional campus overlap.',
    'items', COALESCE(v_feed -> 'items', '[]'::jsonb)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.send_first_move_compliment(
  p_receiver_id uuid,
  p_message text,
  p_context_source text DEFAULT 'crush_lab'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sender uuid := auth.uid();
  v_clean_msg text := trim(COALESCE(p_message, ''));
  v_daily_count integer := 0;
  v_sender_name text;
  v_compliment_id uuid;
BEGIN
  IF v_sender IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF v_sender = p_receiver_id THEN
    RAISE EXCEPTION 'Cannot send a compliment to yourself';
  END IF;

  IF char_length(v_clean_msg) < 2 OR char_length(v_clean_msg) > 220 THEN
    RAISE EXCEPTION 'Compliment message must be between 2 and 220 characters';
  END IF;

  IF public.is_blocked_between(v_sender, p_receiver_id) THEN
    RAISE EXCEPTION 'Action unavailable due to block settings';
  END IF;

  IF NOT public.is_dating_eligible(v_sender) OR NOT public.is_dating_eligible(p_receiver_id) THEN
    RAISE EXCEPTION 'Both users must be 18+ eligible with dating discovery active';
  END IF;

  SELECT count(*) INTO v_daily_count
  FROM public.compliments
  WHERE sender_id = v_sender
    AND created_at > now() - interval '24 hours';

  IF v_daily_count >= 5 THEN
    RAISE EXCEPTION 'Daily First Move limit reached (5 per 24 hours). Come back tomorrow!';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.compliments
    WHERE sender_id = v_sender
      AND receiver_id = p_receiver_id
      AND status = 'pending'
  ) THEN
    RAISE EXCEPTION 'You already have a pending First Move compliment with this person';
  END IF;

  INSERT INTO public.compliments (sender_id, receiver_id, message, context_source)
  VALUES (
    v_sender,
    p_receiver_id,
    v_clean_msg,
    CASE WHEN p_context_source IN ('discover', 'crush_lab', 'profile') THEN p_context_source ELSE 'crush_lab' END
  )
  RETURNING id INTO v_compliment_id;

  SELECT display_name INTO v_sender_name FROM public.profiles WHERE id = v_sender;

  INSERT INTO public.notifications (user_id, type, title, description, href, related_user_id)
  VALUES (
    p_receiver_id,
    'compliment_received',
    'New First Move Note',
    format('%s sent you a First Move compliment in Crush Lab.', COALESCE(v_sender_name, 'A student')),
    '/crush-lab',
    v_sender
  );

  RETURN jsonb_build_object(
    'complimentId', v_compliment_id,
    'remainingToday', GREATEST(0, 5 - (v_daily_count + 1))
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.respond_to_compliment(
  p_compliment_id uuid,
  p_decision text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_comp public.compliments;
  v_match_id uuid := NULL;
  v_matched_card jsonb := NULL;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_decision NOT IN ('accept', 'dismiss') THEN
    RAISE EXCEPTION 'Invalid compliment decision';
  END IF;

  SELECT * INTO v_comp
  FROM public.compliments
  WHERE id = p_compliment_id
    AND receiver_id = v_uid;

  IF v_comp.id IS NULL THEN
    RAISE EXCEPTION 'Compliment not found or access denied';
  END IF;

  IF v_comp.status <> 'pending' THEN
    RETURN jsonb_build_object('complimentId', v_comp.id, 'status', v_comp.status::text);
  END IF;

  IF public.is_blocked_between(v_comp.sender_id, v_comp.receiver_id) THEN
    UPDATE public.compliments SET status = 'dismissed', responded_at = now() WHERE id = v_comp.id;
    RETURN jsonb_build_object('complimentId', v_comp.id, 'status', 'dismissed');
  END IF;

  IF p_decision = 'accept' THEN
    UPDATE public.compliments SET status = 'accepted', responded_at = now() WHERE id = v_comp.id;
    v_match_id := public.internal_upsert_mutual_match(
      v_comp.sender_id,
      v_comp.receiver_id,
      'compliment',
      v_uid,
      'compliment_matched'
    );
    v_matched_card := public.internal_project_dating_candidate(v_uid, v_comp.sender_id, true, NULL);
    RETURN jsonb_build_object(
      'complimentId', v_comp.id,
      'status', 'accepted',
      'matched', true,
      'matchId', v_match_id,
      'matchedProfile', v_matched_card
    );
  ELSE
    UPDATE public.compliments SET status = 'dismissed', responded_at = now() WHERE id = v_comp.id;
    RETURN jsonb_build_object(
      'complimentId', v_comp.id,
      'status', 'dismissed',
      'matched', false
    );
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_compliments_inbox()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_received jsonb := '[]'::jsonb;
  v_sent jsonb := '[]'::jsonb;
  v_daily_used integer := 0;
  v_row record;
  v_card jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT count(*) INTO v_daily_used
  FROM public.compliments
  WHERE sender_id = v_uid
    AND created_at > now() - interval '24 hours';

  FOR v_row IN
    SELECT *
    FROM public.compliments c
    WHERE c.receiver_id = v_uid
      AND NOT public.is_blocked_between(c.sender_id, c.receiver_id)
    ORDER BY c.created_at DESC
    LIMIT 30
  LOOP
    v_card := public.internal_project_dating_candidate(v_uid, v_row.sender_id, v_row.status = 'accepted', NULL);
    IF v_card IS NOT NULL THEN
      v_received := v_received || jsonb_build_object(
        'id', v_row.id,
        'message', v_row.message,
        'status', v_row.status::text,
        'contextSource', v_row.context_source,
        'createdAt', v_row.created_at,
        'profile', v_card
      );
    END IF;
  END LOOP;

  FOR v_row IN
    SELECT *
    FROM public.compliments c
    WHERE c.sender_id = v_uid
      AND NOT public.is_blocked_between(c.sender_id, c.receiver_id)
    ORDER BY c.created_at DESC
    LIMIT 30
  LOOP
    v_card := public.internal_project_dating_candidate(v_uid, v_row.receiver_id, v_row.status = 'accepted', NULL);
    IF v_card IS NOT NULL THEN
      v_sent := v_sent || jsonb_build_object(
        'id', v_row.id,
        'message', v_row.message,
        'status', v_row.status::text,
        'contextSource', v_row.context_source,
        'createdAt', v_row.created_at,
        'profile', v_card
      );
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'remainingToday', GREATEST(0, 5 - v_daily_used),
    'dailyLimit', 5,
    'received', v_received,
    'sent', v_sent
  );
END;
$$;

-- Blind Match RPCs: ZERO identifying profile info exposed while revealed_at IS NULL
CREATE OR REPLACE FUNCTION public.get_blind_match_overview()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_sessions jsonb := '[]'::jsonb;
  v_row record;
  v_partner_id uuid;
  v_is_user_one boolean;
  v_my_answer text;
  v_partner_answer text;
  v_my_consent boolean;
  v_partner_consent boolean;
  v_shared_count integer;
  v_partner_card jsonb;
  v_has_eligible_candidate boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id <> v_uid
      AND public.satisfies_mutual_dating_preferences(v_uid, p.id)
      AND NOT EXISTS (
        SELECT 1 FROM public.blind_match_sessions b
        WHERE b.user_one_id = LEAST(v_uid, p.id)
          AND b.user_two_id = GREATEST(v_uid, p.id)
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.matches m
        WHERE m.user_one_id = LEAST(v_uid, p.id)
          AND m.user_two_id = GREATEST(v_uid, p.id)
      )
  ) INTO v_has_eligible_candidate;

  FOR v_row IN
    SELECT *
    FROM public.blind_match_sessions b
    WHERE (b.user_one_id = v_uid OR b.user_two_id = v_uid)
      AND b.status IN ('active', 'revealed')
      AND NOT public.is_blocked_between(b.user_one_id, b.user_two_id)
    ORDER BY b.updated_at DESC
    LIMIT 15
  LOOP
    v_is_user_one := (v_row.user_one_id = v_uid);
    v_partner_id := CASE WHEN v_is_user_one THEN v_row.user_two_id ELSE v_row.user_one_id END;
    v_my_answer := CASE WHEN v_is_user_one THEN v_row.user_one_answer ELSE v_row.user_two_answer END;
    v_partner_answer := CASE WHEN v_is_user_one THEN v_row.user_two_answer ELSE v_row.user_one_answer END;
    v_my_consent := CASE WHEN v_is_user_one THEN v_row.user_one_reveal_consent ELSE v_row.user_two_reveal_consent END;
    v_partner_consent := CASE WHEN v_is_user_one THEN v_row.user_two_reveal_consent ELSE v_row.user_one_reveal_consent END;

    SELECT count(*) INTO v_shared_count
    FROM public.profile_interests pi1
    JOIN public.profile_interests pi2 ON pi1.interest_id = pi2.interest_id
    WHERE pi1.profile_id = v_uid AND pi2.profile_id = v_partner_id;

    IF v_row.status = 'revealed' AND v_row.revealed_at IS NOT NULL THEN
      v_partner_card := public.internal_project_dating_candidate(v_uid, v_partner_id, true, NULL);
    ELSE
      v_partner_card := NULL;
    END IF;

    v_sessions := v_sessions || jsonb_build_object(
      'sessionId', v_row.id,
      'mysteryAlias', 'Mystery Campus Match #' || substr(replace(v_row.id::text, '-', ''), 1, 4),
      'promptQuestion', v_row.prompt_question,
      'myAnswer', v_my_answer,
      'partnerAnswer', v_partner_answer,
      'myConsent', v_my_consent,
      'partnerConsent', v_partner_consent,
      'sharedInterestsCount', v_shared_count,
      'status', v_row.status,
      'revealedAt', v_row.revealed_at,
      'matchId', v_row.match_id,
      'revealedProfile', v_partner_card
    );
  END LOOP;

  RETURN jsonb_build_object(
    'hasEligibleCandidate', v_has_eligible_candidate,
    'sessions', v_sessions
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.start_or_answer_blind_match(
  p_session_id uuid DEFAULT NULL,
  p_prompt_question text DEFAULT 'What kind of campus evening feels effortlessly memorable?',
  p_answer text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_answer text := trim(COALESCE(p_answer, ''));
  v_clean_prompt text := trim(COALESCE(p_prompt_question, 'What kind of campus evening feels effortlessly memorable?'));
  v_partner_id uuid;
  v_session public.blind_match_sessions;
  v_u1 uuid;
  v_u2 uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF char_length(v_clean_answer) < 2 OR char_length(v_clean_answer) > 320 THEN
    RAISE EXCEPTION 'Blind Match answer must be between 2 and 320 characters';
  END IF;

  IF NOT public.is_dating_eligible(v_uid) THEN
    RAISE EXCEPTION 'Enable 18+ dating discovery to join Blind Match';
  END IF;

  IF p_session_id IS NOT NULL THEN
    SELECT * INTO v_session
    FROM public.blind_match_sessions
    WHERE id = p_session_id
      AND (user_one_id = v_uid OR user_two_id = v_uid)
      AND status = 'active';

    IF v_session.id IS NULL THEN
      RAISE EXCEPTION 'Blind Match session not found';
    END IF;

    IF v_session.user_one_id = v_uid THEN
      UPDATE public.blind_match_sessions
      SET user_one_answer = v_clean_answer, updated_at = now()
      WHERE id = v_session.id;
    ELSE
      UPDATE public.blind_match_sessions
      SET user_two_answer = v_clean_answer, updated_at = now()
      WHERE id = v_session.id;
    END IF;

    RETURN jsonb_build_object('sessionId', v_session.id, 'updated', true);
  END IF;

  -- Pair caller server-side with highest-ranked eligible partner without exposing partner ID
  SELECT p.id INTO v_partner_id
  FROM public.profiles p
  WHERE p.id <> v_uid
    AND public.satisfies_mutual_dating_preferences(v_uid, p.id)
    AND NOT EXISTS (
      SELECT 1 FROM public.blind_match_sessions b
      WHERE b.user_one_id = LEAST(v_uid, p.id)
        AND b.user_two_id = GREATEST(v_uid, p.id)
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.matches m
      WHERE m.user_one_id = LEAST(v_uid, p.id)
        AND m.user_two_id = GREATEST(v_uid, p.id)
    )
  ORDER BY ((public.internal_project_dating_candidate(v_uid, p.id, false, NULL) ->> 'compatibilityScore')::numeric) DESC, p.id ASC
  LIMIT 1;

  IF v_partner_id IS NULL THEN
    RETURN jsonb_build_object('sessionId', NULL, 'reason', 'no_eligible_partner');
  END IF;

  v_u1 := LEAST(v_uid, v_partner_id);
  v_u2 := GREATEST(v_uid, v_partner_id);

  INSERT INTO public.blind_match_sessions (
    user_one_id,
    user_two_id,
    prompt_question,
    user_one_answer,
    user_two_answer
  ) VALUES (
    v_u1,
    v_u2,
    v_clean_prompt,
    CASE WHEN v_u1 = v_uid THEN v_clean_answer ELSE NULL END,
    CASE WHEN v_u2 = v_uid THEN v_clean_answer ELSE NULL END
  )
  RETURNING * INTO v_session;

  RETURN jsonb_build_object('sessionId', v_session.id, 'created', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.respond_blind_match_reveal(
  p_session_id uuid,
  p_consent boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_session public.blind_match_sessions;
  v_partner_id uuid;
  v_both_consented boolean := false;
  v_match_id uuid := NULL;
  v_revealed_profile jsonb := NULL;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_session
  FROM public.blind_match_sessions
  WHERE id = p_session_id
    AND (user_one_id = v_uid OR user_two_id = v_uid);

  IF v_session.id IS NULL THEN
    RAISE EXCEPTION 'Blind Match session not found';
  END IF;

  IF NOT p_consent THEN
    UPDATE public.blind_match_sessions
    SET status = 'passed', updated_at = now()
    WHERE id = v_session.id;
    RETURN jsonb_build_object('sessionId', v_session.id, 'status', 'passed', 'revealed', false);
  END IF;

  IF v_session.user_one_id = v_uid THEN
    UPDATE public.blind_match_sessions
    SET user_one_reveal_consent = true, updated_at = now()
    WHERE id = v_session.id
    RETURNING * INTO v_session;
  ELSE
    UPDATE public.blind_match_sessions
    SET user_two_reveal_consent = true, updated_at = now()
    WHERE id = v_session.id
    RETURNING * INTO v_session;
  END IF;

  v_both_consented := v_session.user_one_reveal_consent AND v_session.user_two_reveal_consent;
  v_partner_id := CASE WHEN v_session.user_one_id = v_uid THEN v_session.user_two_id ELSE v_session.user_one_id END;

  IF v_both_consented THEN
    v_match_id := public.internal_upsert_mutual_match(
      v_session.user_one_id,
      v_session.user_two_id,
      'blind_match',
      v_uid,
      'blind_match_revealed'
    );

    UPDATE public.blind_match_sessions
    SET status = 'revealed', revealed_at = COALESCE(revealed_at, now()), match_id = v_match_id
    WHERE id = v_session.id;

    v_revealed_profile := public.internal_project_dating_candidate(v_uid, v_partner_id, true, NULL);
  END IF;

  RETURN jsonb_build_object(
    'sessionId', v_session.id,
    'status', CASE WHEN v_both_consented THEN 'revealed' ELSE 'active' END,
    'revealed', v_both_consented,
    'matchId', v_match_id,
    'revealedProfile', v_revealed_profile
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.record_discovery_streak()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today date := CURRENT_DATE;
  v_row public.discovery_streaks;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  INSERT INTO public.discovery_streaks (user_id, current_streak, longest_streak, last_active_date, weekly_checkins)
  VALUES (v_uid, 1, 1, v_today, 1)
  ON CONFLICT (user_id) DO UPDATE SET
    current_streak = CASE
      WHEN public.discovery_streaks.last_active_date = v_today THEN public.discovery_streaks.current_streak
      WHEN public.discovery_streaks.last_active_date = (v_today - 1) THEN public.discovery_streaks.current_streak + 1
      ELSE 1
    END,
    longest_streak = GREATEST(
      public.discovery_streaks.longest_streak,
      CASE
        WHEN public.discovery_streaks.last_active_date = v_today THEN public.discovery_streaks.current_streak
        WHEN public.discovery_streaks.last_active_date = (v_today - 1) THEN public.discovery_streaks.current_streak + 1
        ELSE 1
      END
    ),
    weekly_checkins = CASE
      WHEN public.discovery_streaks.last_active_date = v_today THEN public.discovery_streaks.weekly_checkins
      ELSE public.discovery_streaks.weekly_checkins + 1
    END,
    last_active_date = v_today,
    updated_at = now()
  RETURNING * INTO v_row;

  RETURN to_jsonb(v_row);
END;
$$;

-- ===========================================================================
-- 11. FUNCTION EXECUTION PERMISSIONS
-- ===========================================================================
REVOKE ALL ON FUNCTION public.is_adult_18_plus(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_dating_eligible(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_matched_between(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.satisfies_mutual_dating_preferences(uuid, uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_adult_18_plus(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_dating_eligible(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_matched_between(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.satisfies_mutual_dating_preferences(uuid, uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION public.sync_dating_preferences(
  boolean, boolean, public.discovery_mode_type, boolean, integer, integer,
  text[], text[], text[], text[], text[], boolean, boolean, boolean
) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_dating_discovery_feed(integer, numeric, uuid, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_dating_profile_by_username(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_dating_swipe(uuid, public.swipe_action_type) TO authenticated;
GRANT EXECUTE ON FUNCTION public.undo_last_dating_swipe() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_matches() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_sent_swipes() TO authenticated;
GRANT EXECUTE ON FUNCTION public.unmatch_user(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.send_secret_like(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_secret_like(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_secret_admirer_summary() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_daily_crush_batch(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.send_first_move_compliment(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_to_compliment(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_compliments_inbox() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_blind_match_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_or_answer_blind_match(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_blind_match_reveal(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_discovery_streak() TO authenticated;
