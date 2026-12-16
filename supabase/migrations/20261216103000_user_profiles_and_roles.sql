-- Phase 3 Migration 1: User Profiles, Roles, Privacy, Interests, Prompts, Media & Consents
-- Additive, non-destructive schema initialization.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Domain Enums
-- ---------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('student', 'moderator');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.visibility_level AS ENUM ('everyone', 'connections', 'hidden');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.post_visibility AS ENUM ('public', 'connections', 'private');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.reaction_kind AS ENUM ('like', 'love', 'spark', 'laugh', 'hug');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.report_target_type AS ENUM (
    'post',
    'comment',
    'confession',
    'confession_comment',
    'profile'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.report_reason_type AS ENUM (
    'harassment',
    'bullying',
    'spam',
    'inappropriate',
    'privacy_violation',
    'threats',
    'other'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.moderation_status_type AS ENUM (
    'active',
    'flagged',
    'under_review',
    'removed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------------------------------------------------------------------------
-- 2. Shared Timestamp Trigger Function
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. Core User & Profile Tables
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE CHECK (
    username ~ '^[a-z0-9][a-z0-9._]{1,22}[a-z0-9]$'
  ),
  display_name text NOT NULL CHECK (char_length(trim(display_name)) >= 2),
  bio text NOT NULL DEFAULT '' CHECK (char_length(bio) <= 320),
  avatar_path text,
  avatar_object_position text NOT NULL DEFAULT '50% 35%',
  age integer CHECK (age IS NULL OR (age >= 18 AND age <= 99)),
  show_age boolean NOT NULL DEFAULT true,
  gender text,
  pronouns text,
  adult_eligibility_confirmed_at timestamptz,
  college_name text,
  university_name text,
  department text,
  degree text,
  graduation_year text,
  academic_year text,
  personality jsonb NOT NULL DEFAULT '{}'::jsonb,
  favorite_music text,
  favorite_movies text,
  favorite_food text,
  languages text[] NOT NULL DEFAULT ARRAY['English']::text[],
  social_intentions text[] NOT NULL DEFAULT ARRAY['Friendship', 'Meeting new people']::text[],
  relationship_status text,
  mood text,
  pinned_song text,
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  onboarding_completed boolean NOT NULL DEFAULT false,
  onboarding_step integer NOT NULL DEFAULT 1 CHECK (onboarding_step BETWEEN 1 AND 10),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_profiles_username_lower
  ON public.profiles (lower(username));

CREATE TABLE IF NOT EXISTS public.private_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  date_of_birth date,
  age_confirmed_18_plus boolean NOT NULL DEFAULT false,
  preferences jsonb NOT NULL DEFAULT '{
    "ageRangeMin": 18,
    "ageRangeMax": 26,
    "relationshipIntentions": ["Friendship", "Meeting new people"],
    "prioritizeSharedInterests": true,
    "preferredCollege": "",
    "datingDiscoveryEnabled": false,
    "friendshipDiscoveryEnabled": true
  }'::jsonb,
  account_status text NOT NULL DEFAULT 'active' CHECK (
    account_status IN ('active', 'deletion_requested')
  ),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_private_profiles_updated_at
  BEFORE UPDATE ON public.private_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.interests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  category text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.interests (name, category) VALUES
  ('Music', 'Culture'),
  ('Movies', 'Media'),
  ('Gaming', 'Entertainment'),
  ('Photography', 'Creative'),
  ('Sports', 'Active'),
  ('Fitness', 'Active'),
  ('Travel', 'Lifestyle'),
  ('Food', 'Lifestyle'),
  ('Books', 'Culture'),
  ('Coding', 'Tech'),
  ('Art', 'Creative'),
  ('Dance', 'Creative'),
  ('Fashion', 'Creative'),
  ('Technology', 'Tech'),
  ('Entrepreneurship', 'Career'),
  ('Anime', 'Media'),
  ('Web series', 'Media'),
  ('Other hobbies', 'Lifestyle')
ON CONFLICT (name) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.profile_interests (
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  interest_id uuid NOT NULL REFERENCES public.interests(id) ON DELETE CASCADE,
  is_custom boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, interest_id)
);

CREATE INDEX IF NOT EXISTS idx_profile_interests_profile
  ON public.profile_interests (profile_id);

CREATE TABLE IF NOT EXISTS public.profile_prompts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  prompt text NOT NULL CHECK (char_length(trim(prompt)) >= 3),
  answer text NOT NULL CHECK (char_length(trim(answer)) >= 1 AND char_length(answer) <= 300),
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profile_prompts_user
  ON public.profile_prompts (user_id, display_order);

CREATE TABLE IF NOT EXISTS public.profile_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  media_type text NOT NULL CHECK (media_type IN ('avatar', 'gallery')),
  mime_type text NOT NULL DEFAULT 'image/webp',
  size_bytes integer NOT NULL DEFAULT 0 CHECK (size_bytes >= 0),
  object_position text NOT NULL DEFAULT '50% 40%',
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profile_media_user
  ON public.profile_media (user_id, display_order);

CREATE TABLE IF NOT EXISTS public.user_privacy_settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  profile_visibility public.visibility_level NOT NULL DEFAULT 'everyone',
  bio_visibility public.visibility_level NOT NULL DEFAULT 'everyone',
  college_visibility public.visibility_level NOT NULL DEFAULT 'everyone',
  interests_visibility public.visibility_level NOT NULL DEFAULT 'everyone',
  dating_discovery_visible boolean NOT NULL DEFAULT false,
  friendship_discovery_visible boolean NOT NULL DEFAULT true,
  online_visibility boolean NOT NULL DEFAULT true,
  activity_visibility boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_user_privacy_updated_at
  BEFORE UPDATE ON public.user_privacy_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.user_role NOT NULL DEFAULT 'student',
  assigned_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_blocks (
  blocker_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT chk_no_self_block CHECK (blocker_id <> blocked_id)
);

CREATE INDEX IF NOT EXISTS idx_user_blocks_blocker ON public.user_blocks (blocker_id);
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked ON public.user_blocks (blocked_id);

CREATE TABLE IF NOT EXISTS public.user_consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  consent_type text NOT NULL,
  policy_version text NOT NULL DEFAULT '2026-12-v1',
  accepted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, consent_type, policy_version)
);

CREATE INDEX IF NOT EXISTS idx_user_consents_user ON public.user_consents (user_id);

-- ---------------------------------------------------------------------------
-- 4. Security Helper Functions & Signup Profile Initialization Trigger
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_moderator(uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = uid
      AND ur.role = 'moderator'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_blocked_between(a uuid, b uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_blocks ub
    WHERE (ub.blocker_id = a AND ub.blocked_id = b)
       OR (ub.blocker_id = b AND ub.blocked_id = a)
  );
$$;

CREATE OR REPLACE FUNCTION public.can_view_profile(target_user_id uuid, viewer_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN viewer_user_id IS NULL THEN false
    WHEN target_user_id = viewer_user_id THEN true
    WHEN public.is_blocked_between(target_user_id, viewer_user_id) THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.user_privacy_settings ups
      WHERE ups.user_id = target_user_id
        AND ups.profile_visibility <> 'hidden'
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.is_username_available(candidate_username text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE lower(p.username) = lower(trim(candidate_username))
  );
$$;

-- Server-only username -> email lookup (never callable by anon or authenticated clients directly)
CREATE OR REPLACE FUNCTION public.resolve_login_email(p_username text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT u.email
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id
  WHERE lower(p.username) = lower(trim(p_username))
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.resolve_login_email(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_login_email(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_username_available(text) TO anon, authenticated;

-- Trigger that guarantees 1 auth user -> 1 profile + private settings + student role
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_raw_username text;
  v_clean_username text;
  v_display_name text;
  v_adult_ok boolean;
  v_terms_ok boolean;
BEGIN
  v_display_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(split_part(COALESCE(NEW.email, 'student'), '@', 1), ''),
    'VYBE Member'
  );
  IF char_length(v_display_name) < 2 THEN
    v_display_name := 'VYBE Member';
  END IF;

  v_raw_username := lower(
    regexp_replace(
      COALESCE(
        NULLIF(trim(NEW.raw_user_meta_data ->> 'username'), ''),
        split_part(COALESCE(NEW.email, 'user'), '@', 1)
      ),
      '[^a-z0-9._]',
      '',
      'g'
    )
  );
  v_raw_username := regexp_replace(v_raw_username, '^[^a-z0-9]+|[^a-z0-9]+$', '', 'g');
  IF char_length(v_raw_username) < 3 THEN
    v_raw_username := 'vybe_' || substr(replace(NEW.id::text, '-', ''), 1, 6);
  END IF;
  v_raw_username := left(v_raw_username, 24);

  IF EXISTS (SELECT 1 FROM public.profiles WHERE lower(username) = v_raw_username) THEN
    v_clean_username := left(v_raw_username, 17) || '_' || substr(replace(NEW.id::text, '-', ''), 1, 6);
  ELSE
    v_clean_username := v_raw_username;
  END IF;

  v_adult_ok := COALESCE((NEW.raw_user_meta_data ->> 'age_confirmed_18_plus')::boolean, false);
  v_terms_ok := COALESCE((NEW.raw_user_meta_data ->> 'terms_accepted')::boolean, false);

  INSERT INTO public.profiles (
    id,
    username,
    display_name,
    adult_eligibility_confirmed_at
  ) VALUES (
    NEW.id,
    v_clean_username,
    v_display_name,
    CASE WHEN v_adult_ok THEN now() ELSE NULL END
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.private_profiles (
    user_id,
    age_confirmed_18_plus
  ) VALUES (
    NEW.id,
    v_adult_ok
  )
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_privacy_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student')
  ON CONFLICT (user_id) DO NOTHING;

  IF v_adult_ok THEN
    INSERT INTO public.user_consents (user_id, consent_type)
    VALUES (NEW.id, 'adult_18_plus')
    ON CONFLICT DO NOTHING;
  END IF;

  IF v_terms_ok THEN
    INSERT INTO public.user_consents (user_id, consent_type)
    VALUES (NEW.id, 'terms_of_service'), (NEW.id, 'privacy_policy')
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();
