-- Phase 4 Migration 1: Dating Engine, Matching, Secret Admirers, Crush Lab & Notification Schema
-- Strictly additive, non-destructive migration preserving all Phase 1-3 tables and data.

-- ---------------------------------------------------------------------------
-- 1. Phase 4 Domain Enums
-- ---------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.discovery_mode_type AS ENUM ('dating', 'friendship', 'both');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.swipe_action_type AS ENUM ('like', 'pass', 'super_like');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.match_status_type AS ENUM ('active', 'unmatched');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.match_source_type AS ENUM (
    'swipe',
    'super_like',
    'secret_crush',
    'blind_match',
    'compliment'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.compliment_status_type AS ENUM ('pending', 'accepted', 'dismissed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.vybe_notification_type AS ENUM (
    'mutual_match',
    'compliment_received',
    'secret_reveal',
    'match_unmatched',
    'blind_reveal',
    'like',
    'confession',
    'event',
    'community'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------------------------------------------------------------------------
-- 2. Dating Preferences (Opt-in 18+ Discovery Configuration)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dating_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  dating_enabled boolean NOT NULL DEFAULT false,
  friendship_enabled boolean NOT NULL DEFAULT true,
  discovery_mode public.discovery_mode_type NOT NULL DEFAULT 'friendship',
  is_paused boolean NOT NULL DEFAULT false,
  minimum_age integer NOT NULL DEFAULT 18 CHECK (minimum_age >= 18 AND minimum_age <= 99),
  maximum_age integer NOT NULL DEFAULT 26 CHECK (maximum_age >= minimum_age AND maximum_age <= 99),
  relationship_intentions text[] NOT NULL DEFAULT ARRAY['Open to possibilities']::text[],
  preferred_colleges text[] NOT NULL DEFAULT ARRAY[]::text[],
  preferred_graduation_years text[] NOT NULL DEFAULT ARRAY[]::text[],
  preferred_languages text[] NOT NULL DEFAULT ARRAY[]::text[],
  preferred_interests text[] NOT NULL DEFAULT ARRAY[]::text[],
  prioritize_shared_interests boolean NOT NULL DEFAULT true,
  double_date_ready boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_dating_preferences_updated_at ON public.dating_preferences;
CREATE TRIGGER trg_dating_preferences_updated_at
  BEFORE UPDATE ON public.dating_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_dating_preferences_active
  ON public.dating_preferences (dating_enabled, is_paused, minimum_age, maximum_age)
  WHERE dating_enabled = true AND is_paused = false;

-- Backfill existing profiles safely from private_profiles & user_privacy_settings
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
  prioritize_shared_interests
)
SELECT
  p.id,
  COALESCE(pp.age_confirmed_18_plus, false)
    AND COALESCE((pp.preferences ->> 'datingDiscoveryEnabled')::boolean, false)
    AND COALESCE(ups.dating_discovery_visible, false),
  COALESCE((pp.preferences ->> 'friendshipDiscoveryEnabled')::boolean, true),
  CASE
    WHEN (
      COALESCE(pp.age_confirmed_18_plus, false)
      AND COALESCE((pp.preferences ->> 'datingDiscoveryEnabled')::boolean, false)
      AND COALESCE(ups.dating_discovery_visible, false)
      AND COALESCE((pp.preferences ->> 'friendshipDiscoveryEnabled')::boolean, true)
    ) THEN 'both'::public.discovery_mode_type
    WHEN (
      COALESCE(pp.age_confirmed_18_plus, false)
      AND COALESCE((pp.preferences ->> 'datingDiscoveryEnabled')::boolean, false)
      AND COALESCE(ups.dating_discovery_visible, false)
    ) THEN 'dating'::public.discovery_mode_type
    ELSE 'friendship'::public.discovery_mode_type
  END,
  false,
  GREATEST(18, COALESCE((pp.preferences ->> 'ageRangeMin')::integer, 18)),
  GREATEST(
    GREATEST(18, COALESCE((pp.preferences ->> 'ageRangeMin')::integer, 18)),
    COALESCE((pp.preferences ->> 'ageRangeMax')::integer, 26)
  ),
  CASE
    WHEN jsonb_typeof(pp.preferences -> 'relationshipIntentions') = 'array'
      AND jsonb_array_length(pp.preferences -> 'relationshipIntentions') > 0
    THEN ARRAY(
      SELECT jsonb_array_elements_text(pp.preferences -> 'relationshipIntentions')
    )
    ELSE ARRAY['Open to possibilities']::text[]
  END,
  CASE
    WHEN NULLIF(trim(COALESCE(pp.preferences ->> 'preferredCollege', '')), '') IS NOT NULL
    THEN ARRAY[trim(pp.preferences ->> 'preferredCollege')]::text[]
    ELSE ARRAY[]::text[]
  END,
  COALESCE((pp.preferences ->> 'prioritizeSharedInterests')::boolean, true)
FROM public.profiles p
LEFT JOIN public.private_profiles pp ON pp.user_id = p.id
LEFT JOIN public.user_privacy_settings ups ON ups.user_id = p.id
ON CONFLICT (user_id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 3. Directional Swipes (Unique actor -> target with explicit undo tracking)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dating_swipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action_type public.swipe_action_type NOT NULL,
  is_undone boolean NOT NULL DEFAULT false,
  undo_count integer NOT NULL DEFAULT 0 CHECK (undo_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_no_self_swipe CHECK (actor_id <> target_id),
  CONSTRAINT uq_dating_swipes_actor_target UNIQUE (actor_id, target_id)
);

DROP TRIGGER IF EXISTS trg_dating_swipes_updated_at ON public.dating_swipes;
CREATE TRIGGER trg_dating_swipes_updated_at
  BEFORE UPDATE ON public.dating_swipes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_dating_swipes_actor_recent
  ON public.dating_swipes (actor_id, is_undone, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_dating_swipes_target_active_likes
  ON public.dating_swipes (target_id, actor_id, action_type)
  WHERE is_undone = false AND action_type IN ('like', 'super_like');

-- ---------------------------------------------------------------------------
-- 4. Mutual Matches (Canonical Pair Ordering Prevents Duplicates)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_one_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_two_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  source public.match_source_type NOT NULL DEFAULT 'swipe',
  status public.match_status_type NOT NULL DEFAULT 'active',
  matched_at timestamptz NOT NULL DEFAULT now(),
  unmatched_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  unmatched_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_matches_canonical_order CHECK (user_one_id < user_two_id),
  CONSTRAINT uq_matches_pair UNIQUE (user_one_id, user_two_id)
);

DROP TRIGGER IF EXISTS trg_matches_updated_at ON public.matches;
CREATE TRIGGER trg_matches_updated_at
  BEFORE UPDATE ON public.matches
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_matches_user_one
  ON public.matches (user_one_id, status, matched_at DESC);

CREATE INDEX IF NOT EXISTS idx_matches_user_two
  ON public.matches (user_two_id, status, matched_at DESC);

-- ---------------------------------------------------------------------------
-- 5. Match Activity Audit Log
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.match_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (
    event_type IN (
      'matched',
      'super_like_matched',
      'secret_crush_revealed',
      'blind_match_revealed',
      'compliment_matched',
      'unmatched',
      'blocked_unmatched'
    )
  ),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_match_activity_match_created
  ON public.match_activity (match_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- 6. Secret Likes (Private Sender Identity Until Mutual Reveal)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.secret_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'revealed', 'withdrawn')),
  revealed_match_id uuid REFERENCES public.matches(id) ON DELETE SET NULL,
  revealed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_no_self_secret_like CHECK (sender_id <> receiver_id),
  CONSTRAINT uq_secret_likes_pair UNIQUE (sender_id, receiver_id)
);

DROP TRIGGER IF EXISTS trg_secret_likes_updated_at ON public.secret_likes;
CREATE TRIGGER trg_secret_likes_updated_at
  BEFORE UPDATE ON public.secret_likes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_secret_likes_sender
  ON public.secret_likes (sender_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_secret_likes_receiver_pending
  ON public.secret_likes (receiver_id, status)
  WHERE status = 'pending';

-- ---------------------------------------------------------------------------
-- 7. First Move Compliments (Rate-Limited Icebreakers)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.compliments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message text NOT NULL CHECK (char_length(trim(message)) >= 2 AND char_length(message) <= 220),
  status public.compliment_status_type NOT NULL DEFAULT 'pending',
  context_source text NOT NULL DEFAULT 'crush_lab' CHECK (
    context_source IN ('discover', 'crush_lab', 'profile')
  ),
  responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_no_self_compliment CHECK (sender_id <> receiver_id)
);

CREATE INDEX IF NOT EXISTS idx_compliments_receiver_status
  ON public.compliments (receiver_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_compliments_sender_recent
  ON public.compliments (sender_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- 8. Crush Lab: Blind Match Sessions (Photos Hidden Until Mutual Consent)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blind_match_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_one_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_two_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  prompt_question text NOT NULL,
  user_one_answer text CHECK (user_one_answer IS NULL OR char_length(user_one_answer) <= 320),
  user_two_answer text CHECK (user_two_answer IS NULL OR char_length(user_two_answer) <= 320),
  user_one_reveal_consent boolean NOT NULL DEFAULT false,
  user_two_reveal_consent boolean NOT NULL DEFAULT false,
  revealed_at timestamptz,
  match_id uuid REFERENCES public.matches(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revealed', 'passed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_blind_canonical_order CHECK (user_one_id < user_two_id),
  CONSTRAINT uq_blind_session_pair UNIQUE (user_one_id, user_two_id)
);

DROP TRIGGER IF EXISTS trg_blind_match_sessions_updated_at ON public.blind_match_sessions;
CREATE TRIGGER trg_blind_match_sessions_updated_at
  BEFORE UPDATE ON public.blind_match_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_blind_sessions_user_one
  ON public.blind_match_sessions (user_one_id, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_blind_sessions_user_two
  ON public.blind_match_sessions (user_two_id, status, updated_at DESC);

-- ---------------------------------------------------------------------------
-- 9. Crush Lab: Lightweight Discovery Streaks
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.discovery_streaks (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  current_streak integer NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak integer NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  last_active_date date,
  weekly_checkins integer NOT NULL DEFAULT 0 CHECK (weekly_checkins >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_discovery_streaks_updated_at ON public.discovery_streaks;
CREATE TRIGGER trg_discovery_streaks_updated_at
  BEFORE UPDATE ON public.discovery_streaks
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.discovery_streaks (user_id)
SELECT id FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 10. Notification-Ready Events Table (Privacy-Safe Payloads Only)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type public.vybe_notification_type NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  href text NOT NULL DEFAULT '/matches',
  related_match_id uuid REFERENCES public.matches(id) ON DELETE CASCADE,
  related_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications (user_id, is_read, created_at DESC);

-- ---------------------------------------------------------------------------
-- 11. Automatic Defaults for Future Profile Creation + Block Cleanup Trigger
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_profile_dating_defaults()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.dating_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.discovery_streaks (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_dating_defaults ON public.profiles;
CREATE TRIGGER trg_profiles_dating_defaults
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_profile_dating_defaults();

CREATE OR REPLACE FUNCTION public.handle_user_block_dating_cleanup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_u1 uuid := LEAST(NEW.blocker_id, NEW.blocked_id);
  v_u2 uuid := GREATEST(NEW.blocker_id, NEW.blocked_id);
  v_match_id uuid;
BEGIN
  -- Close active match cleanly while retaining audit log
  UPDATE public.matches
  SET
    status = 'unmatched',
    unmatched_by = NEW.blocker_id,
    unmatched_at = now()
  WHERE user_one_id = v_u1
    AND user_two_id = v_u2
    AND status = 'active'
  RETURNING id INTO v_match_id;

  IF v_match_id IS NOT NULL THEN
    INSERT INTO public.match_activity (match_id, actor_id, event_type, metadata)
    VALUES (
      v_match_id,
      NEW.blocker_id,
      'blocked_unmatched',
      jsonb_build_object('reason', 'user_blocked')
    );
  END IF;

  -- Dismiss pending compliments in both directions
  UPDATE public.compliments
  SET status = 'dismissed', responded_at = now()
  WHERE status = 'pending'
    AND (
      (sender_id = NEW.blocker_id AND receiver_id = NEW.blocked_id)
      OR (sender_id = NEW.blocked_id AND receiver_id = NEW.blocker_id)
    );

  -- Mark pending secret crushes involving the blocked pair as withdrawn
  UPDATE public.secret_likes
  SET status = 'withdrawn'
  WHERE status = 'pending'
    AND (
      (sender_id = NEW.blocker_id AND receiver_id = NEW.blocked_id)
      OR (sender_id = NEW.blocked_id AND receiver_id = NEW.blocker_id)
    );

  -- Close active blind match session between the pair
  UPDATE public.blind_match_sessions
  SET status = 'passed'
  WHERE user_one_id = v_u1
    AND user_two_id = v_u2
    AND status IN ('active', 'revealed');

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_blocks_dating_cleanup ON public.user_blocks;
CREATE TRIGGER trg_user_blocks_dating_cleanup
  AFTER INSERT ON public.user_blocks
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_user_block_dating_cleanup();
