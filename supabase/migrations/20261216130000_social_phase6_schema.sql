-- Phase 6 Migration 1: Core Social Graph, Text Stories, Close Friends, Notifications Preferences, Circles & Campus Events
-- Strictly additive, non-destructive migration preserving all Phase 1-5 tables and data.
-- Text-first policy: zero media uploads or new storage buckets. Zero gaming/gamification tables.

-- ---------------------------------------------------------------------------
-- 1. Extend Existing Domain Enums (Committed before triggers use new literals)
-- ---------------------------------------------------------------------------
ALTER TYPE public.vybe_notification_type ADD VALUE IF NOT EXISTS 'new_follower';
ALTER TYPE public.vybe_notification_type ADD VALUE IF NOT EXISTS 'follow_request';
ALTER TYPE public.vybe_notification_type ADD VALUE IF NOT EXISTS 'follow_accepted';
ALTER TYPE public.vybe_notification_type ADD VALUE IF NOT EXISTS 'post_comment';
ALTER TYPE public.vybe_notification_type ADD VALUE IF NOT EXISTS 'comment_reply';
ALTER TYPE public.vybe_notification_type ADD VALUE IF NOT EXISTS 'post_mention';
ALTER TYPE public.vybe_notification_type ADD VALUE IF NOT EXISTS 'story_reaction';
ALTER TYPE public.vybe_notification_type ADD VALUE IF NOT EXISTS 'story_reply';
ALTER TYPE public.vybe_notification_type ADD VALUE IF NOT EXISTS 'new_message';
ALTER TYPE public.vybe_notification_type ADD VALUE IF NOT EXISTS 'message_request';
ALTER TYPE public.vybe_notification_type ADD VALUE IF NOT EXISTS 'message_request_accepted';
ALTER TYPE public.vybe_notification_type ADD VALUE IF NOT EXISTS 'circle_invite';

ALTER TYPE public.report_target_type ADD VALUE IF NOT EXISTS 'story';
ALTER TYPE public.report_target_type ADD VALUE IF NOT EXISTS 'circle';
ALTER TYPE public.report_target_type ADD VALUE IF NOT EXISTS 'circle_post';
ALTER TYPE public.report_target_type ADD VALUE IF NOT EXISTS 'circle_comment';
ALTER TYPE public.report_target_type ADD VALUE IF NOT EXISTS 'event';

-- ---------------------------------------------------------------------------
-- 2. Extend Existing Tables Safely (Counters, Privacy Controls, Notification Grouping)
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS followers_count integer NOT NULL DEFAULT 0 CHECK (followers_count >= 0),
  ADD COLUMN IF NOT EXISTS following_count integer NOT NULL DEFAULT 0 CHECK (following_count >= 0),
  ADD COLUMN IF NOT EXISTS posts_count integer NOT NULL DEFAULT 0 CHECK (posts_count >= 0);

ALTER TABLE public.user_privacy_settings
  ADD COLUMN IF NOT EXISTS who_can_follow text NOT NULL DEFAULT 'auto'
    CHECK (who_can_follow IN ('auto', 'everyone', 'approval_required', 'nobody')),
  ADD COLUMN IF NOT EXISTS who_can_see_stories text NOT NULL DEFAULT 'everyone'
    CHECK (who_can_see_stories IN ('everyone', 'followers', 'close_friends', 'hidden'));

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'social'
    CHECK (category IN ('social', 'dating', 'messaging', 'community')),
  ADD COLUMN IF NOT EXISTS group_key text,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_notifications_user_category_active
  ON public.notifications (user_id, category, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_group_dedup
  ON public.notifications (user_id, group_key, created_at DESC)
  WHERE deleted_at IS NULL AND group_key IS NOT NULL AND is_read = false;

-- Search performance indexes on profiles
CREATE INDEX IF NOT EXISTS idx_profiles_username_lower
  ON public.profiles (lower(username));

CREATE INDEX IF NOT EXISTS idx_profiles_display_name_lower
  ON public.profiles (lower(display_name));

-- ---------------------------------------------------------------------------
-- 3. Following System (Strict Separation from Dating Matches)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.follows (
  follower_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CONSTRAINT chk_no_self_follow CHECK (follower_id <> following_id)
);

CREATE INDEX IF NOT EXISTS idx_follows_following
  ON public.follows (following_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_follows_follower
  ON public.follows (follower_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.follow_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  CONSTRAINT chk_no_self_follow_request CHECK (requester_id <> target_id),
  CONSTRAINT uq_follow_request_pair UNIQUE (requester_id, target_id)
);

CREATE INDEX IF NOT EXISTS idx_follow_requests_target_pending
  ON public.follow_requests (target_id, status, created_at DESC)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_follow_requests_requester
  ON public.follow_requests (requester_id, status, created_at DESC);

-- ---------------------------------------------------------------------------
-- 4. Close Friends (Strictly Private List Owned by User)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.close_friends (
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  friend_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, friend_id),
  CONSTRAINT chk_no_self_close_friend CHECK (owner_id <> friend_id)
);

CREATE INDEX IF NOT EXISTS idx_close_friends_owner
  ON public.close_friends (owner_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_close_friends_friend
  ON public.close_friends (friend_id);

-- ---------------------------------------------------------------------------
-- 5. Text-Only Stories (24h Expiry by Default, Zero Media Storage)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  story_kind text NOT NULL DEFAULT 'thought'
    CHECK (story_kind IN ('thought', 'mood', 'question', 'quote', 'update')),
  text_content text NOT NULL
    CHECK (char_length(trim(text_content)) >= 1 AND char_length(text_content) <= 380),
  emoji_accent text CHECK (emoji_accent IS NULL OR char_length(emoji_accent) <= 16),
  bg_style text NOT NULL DEFAULT 'midnight-plum'
    CHECK (bg_style IN (
      'midnight-plum',
      'velvet-rose',
      'obsidian-violet',
      'burgundy-glow',
      'lavender-dusk',
      'coral-sunset'
    )),
  font_style text NOT NULL DEFAULT 'sans'
    CHECK (font_style IN ('sans', 'display', 'mono', 'serif')),
  text_align text NOT NULL DEFAULT 'center'
    CHECK (text_align IN ('left', 'center')),
  visibility text NOT NULL DEFAULT 'everyone'
    CHECK (visibility IN ('everyone', 'followers', 'close_friends')),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT chk_story_expiry_future CHECK (expires_at > created_at)
);

CREATE INDEX IF NOT EXISTS idx_stories_active_feed
  ON public.stories (expires_at DESC, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_stories_user_active
  ON public.stories (user_id, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS public.story_hidden_users (
  story_owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  hidden_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (story_owner_id, hidden_user_id),
  CONSTRAINT chk_no_self_hide_story CHECK (story_owner_id <> hidden_user_id)
);

CREATE INDEX IF NOT EXISTS idx_story_hidden_owner
  ON public.story_hidden_users (story_owner_id);

CREATE TABLE IF NOT EXISTS public.story_views (
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (story_id, viewer_id)
);

CREATE INDEX IF NOT EXISTS idx_story_views_story
  ON public.story_views (story_id, viewed_at DESC);

CREATE TABLE IF NOT EXISTS public.story_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reaction text NOT NULL CHECK (char_length(trim(reaction)) >= 1 AND char_length(reaction) <= 16),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_story_reaction_user UNIQUE (story_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_story_reactions_story
  ON public.story_reactions (story_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.story_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(trim(content)) >= 1 AND char_length(content) <= 360),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_story_replies_story
  ON public.story_replies (story_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- 6. User Notification Preferences
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_notification_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  likes_enabled boolean NOT NULL DEFAULT true,
  comments_enabled boolean NOT NULL DEFAULT true,
  followers_enabled boolean NOT NULL DEFAULT true,
  matches_enabled boolean NOT NULL DEFAULT true,
  messages_enabled boolean NOT NULL DEFAULT true,
  stories_enabled boolean NOT NULL DEFAULT true,
  communities_enabled boolean NOT NULL DEFAULT true,
  events_enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_user_notification_preferences_updated_at ON public.user_notification_preferences;
CREATE TRIGGER trg_user_notification_preferences_updated_at
  BEFORE UPDATE ON public.user_notification_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 7. Campus Circles (Text-Only Interest Communities — Zero Gamification)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.circles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]{3,50}$'),
  name text NOT NULL CHECK (char_length(trim(name)) >= 3 AND char_length(name) <= 64),
  category text NOT NULL CHECK (category IN (
    'Music',
    'Movies',
    'Gaming',
    'Photography',
    'Fitness',
    'Food',
    'Travel',
    'Books',
    'Technology',
    'Coding',
    'Fashion',
    'College Life',
    'Relationships',
    'General Discussions'
  )),
  description text NOT NULL CHECK (char_length(trim(description)) >= 10 AND char_length(description) <= 420),
  rules text CHECK (rules IS NULL OR char_length(rules) <= 1000),
  theme_style text NOT NULL DEFAULT 'midnight-plum'
    CHECK (theme_style IN (
      'midnight-plum',
      'velvet-rose',
      'obsidian-violet',
      'burgundy-glow',
      'lavender-dusk',
      'coral-sunset'
    )),
  visibility text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  members_count integer NOT NULL DEFAULT 1 CHECK (members_count >= 0),
  posts_count integer NOT NULL DEFAULT 0 CHECK (posts_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_circles_updated_at ON public.circles;
CREATE TRIGGER trg_circles_updated_at
  BEFORE UPDATE ON public.circles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_circles_category_visibility
  ON public.circles (category, visibility, members_count DESC);

CREATE INDEX IF NOT EXISTS idx_circles_name_lower
  ON public.circles (lower(name));

CREATE TABLE IF NOT EXISTS public.circle_members (
  circle_id uuid NOT NULL REFERENCES public.circles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'moderator', 'admin')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'removed')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (circle_id, user_id)
);

DROP TRIGGER IF EXISTS trg_circle_members_updated_at ON public.circle_members;
CREATE TRIGGER trg_circle_members_updated_at
  BEFORE UPDATE ON public.circle_members
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_circle_members_user_status
  ON public.circle_members (user_id, status);

CREATE INDEX IF NOT EXISTS idx_circle_members_circle_status
  ON public.circle_members (circle_id, status, role);

CREATE TABLE IF NOT EXISTS public.circle_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_id uuid NOT NULL REFERENCES public.circles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(trim(content)) >= 2 AND char_length(content) <= 1200),
  moderation_status public.moderation_status_type NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

DROP TRIGGER IF EXISTS trg_circle_posts_updated_at ON public.circle_posts;
CREATE TRIGGER trg_circle_posts_updated_at
  BEFORE UPDATE ON public.circle_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_circle_posts_circle_created
  ON public.circle_posts (circle_id, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS public.circle_post_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_post_id uuid NOT NULL REFERENCES public.circle_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reaction_type public.reaction_kind NOT NULL DEFAULT 'like',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_circle_post_reaction_user UNIQUE (circle_post_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_circle_post_reactions_post
  ON public.circle_post_reactions (circle_post_id, reaction_type);

CREATE TABLE IF NOT EXISTS public.circle_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_post_id uuid NOT NULL REFERENCES public.circle_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_comment_id uuid REFERENCES public.circle_comments(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(trim(content)) >= 1 AND char_length(content) <= 600),
  moderation_status public.moderation_status_type NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_circle_comments_post_created
  ON public.circle_comments (circle_post_id, created_at ASC)
  WHERE deleted_at IS NULL;

-- Extend polls safely so circles can attach text polls cleanly
ALTER TABLE public.polls
  ADD COLUMN IF NOT EXISTS circle_post_id uuid UNIQUE REFERENCES public.circle_posts(id) ON DELETE CASCADE;

ALTER TABLE public.polls
  DROP CONSTRAINT IF EXISTS chk_poll_single_parent;

ALTER TABLE public.polls
  ADD CONSTRAINT chk_poll_single_parent CHECK (
    ((post_id IS NOT NULL)::int + (confession_id IS NOT NULL)::int + (circle_post_id IS NOT NULL)::int) = 1
  );

-- ---------------------------------------------------------------------------
-- 8. Basic Campus Events (Public Venues Only, Optional Participation)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 4 AND char_length(title) <= 100),
  description text NOT NULL CHECK (char_length(trim(description)) >= 10 AND char_length(description) <= 900),
  category text NOT NULL CHECK (category IN (
    'Social Mixer',
    'Music & Arts',
    'Coffee & Study',
    'Sports & Fitness',
    'Tech & Builder',
    'Food & Hangout',
    'Film & Culture',
    'Community Meetup'
  )),
  event_date date NOT NULL,
  start_time text NOT NULL CHECK (char_length(trim(start_time)) >= 3 AND char_length(start_time) <= 24),
  end_time text CHECK (end_time IS NULL OR char_length(end_time) <= 24),
  general_venue text NOT NULL CHECK (char_length(trim(general_venue)) >= 2 AND char_length(general_venue) <= 100),
  visibility text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'followers', 'circle')),
  circle_id uuid REFERENCES public.circles(id) ON DELETE SET NULL,
  participant_limit integer CHECK (participant_limit IS NULL OR (participant_limit >= 2 AND participant_limit <= 500)),
  rsvp_count integer NOT NULL DEFAULT 0 CHECK (rsvp_count >= 0),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'cancelled', 'completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_events_updated_at ON public.events;
CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_events_status_date
  ON public.events (status, event_date ASC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_events_organizer
  ON public.events (organizer_id, event_date DESC);

CREATE TABLE IF NOT EXISTS public.event_rsvps (
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'going' CHECK (status IN ('going', 'interested', 'withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (event_id, user_id)
);

DROP TRIGGER IF EXISTS trg_event_rsvps_updated_at ON public.event_rsvps;
CREATE TRIGGER trg_event_rsvps_updated_at
  BEFORE UPDATE ON public.event_rsvps
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_event_rsvps_user
  ON public.event_rsvps (user_id, status);

-- ---------------------------------------------------------------------------
-- 9. Lightweight Counter Maintenance Triggers & Defaults Backfill
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.maintain_follow_counters()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.profiles SET following_count = following_count + 1 WHERE id = NEW.follower_id;
    UPDATE public.profiles SET followers_count = followers_count + 1 WHERE id = NEW.following_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.profiles SET following_count = GREATEST(0, following_count - 1) WHERE id = OLD.follower_id;
    UPDATE public.profiles SET followers_count = GREATEST(0, followers_count - 1) WHERE id = OLD.following_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_follows_counters ON public.follows;
CREATE TRIGGER trg_follows_counters
  AFTER INSERT OR DELETE ON public.follows
  FOR EACH ROW
  EXECUTE FUNCTION public.maintain_follow_counters();

CREATE OR REPLACE FUNCTION public.maintain_post_counters()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.deleted_at IS NULL AND NEW.moderation_status <> 'removed' THEN
    UPDATE public.profiles SET posts_count = posts_count + 1 WHERE id = NEW.user_id;
  ELSIF TG_OP = 'DELETE' AND OLD.deleted_at IS NULL AND OLD.moderation_status <> 'removed' THEN
    UPDATE public.profiles SET posts_count = GREATEST(0, posts_count - 1) WHERE id = OLD.user_id;
  ELSIF TG_OP = 'UPDATE' THEN
    IF (OLD.deleted_at IS NULL AND OLD.moderation_status <> 'removed')
       AND NOT (NEW.deleted_at IS NULL AND NEW.moderation_status <> 'removed') THEN
      UPDATE public.profiles SET posts_count = GREATEST(0, posts_count - 1) WHERE id = NEW.user_id;
    ELSIF NOT (OLD.deleted_at IS NULL AND OLD.moderation_status <> 'removed')
       AND (NEW.deleted_at IS NULL AND NEW.moderation_status <> 'removed') THEN
      UPDATE public.profiles SET posts_count = posts_count + 1 WHERE id = NEW.user_id;
    END IF;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_posts_counters ON public.posts;
CREATE TRIGGER trg_posts_counters
  AFTER INSERT OR UPDATE OR DELETE ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.maintain_post_counters();

CREATE OR REPLACE FUNCTION public.maintain_circle_member_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_circle_id uuid := COALESCE(NEW.circle_id, OLD.circle_id);
BEGIN
  UPDATE public.circles
  SET members_count = (
    SELECT COUNT(*)::int FROM public.circle_members
    WHERE circle_id = v_circle_id AND status = 'active'
  )
  WHERE id = v_circle_id;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_circle_members_counts ON public.circle_members;
CREATE TRIGGER trg_circle_members_counts
  AFTER INSERT OR UPDATE OR DELETE ON public.circle_members
  FOR EACH ROW
  EXECUTE FUNCTION public.maintain_circle_member_counts();

CREATE OR REPLACE FUNCTION public.maintain_circle_post_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_circle_id uuid := COALESCE(NEW.circle_id, OLD.circle_id);
BEGIN
  UPDATE public.circles
  SET posts_count = (
    SELECT COUNT(*)::int FROM public.circle_posts
    WHERE circle_id = v_circle_id AND deleted_at IS NULL AND moderation_status <> 'removed'
  )
  WHERE id = v_circle_id;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_circle_posts_counts ON public.circle_posts;
CREATE TRIGGER trg_circle_posts_counts
  AFTER INSERT OR UPDATE OR DELETE ON public.circle_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.maintain_circle_post_counts();

CREATE OR REPLACE FUNCTION public.maintain_event_rsvp_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event_id uuid := COALESCE(NEW.event_id, OLD.event_id);
BEGIN
  UPDATE public.events
  SET rsvp_count = (
    SELECT COUNT(*)::int FROM public.event_rsvps
    WHERE event_id = v_event_id AND status = 'going'
  )
  WHERE id = v_event_id;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_event_rsvps_counts ON public.event_rsvps;
CREATE TRIGGER trg_event_rsvps_counts
  AFTER INSERT OR UPDATE OR DELETE ON public.event_rsvps
  FOR EACH ROW
  EXECUTE FUNCTION public.maintain_event_rsvp_counts();

-- Profile defaults trigger for new signups
CREATE OR REPLACE FUNCTION public.handle_new_profile_phase6_defaults()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_notification_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_phase6_defaults ON public.profiles;
CREATE TRIGGER trg_profiles_phase6_defaults
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_profile_phase6_defaults();

-- Backfill notification preferences and accurate post counts for existing profiles
INSERT INTO public.user_notification_preferences (user_id)
SELECT id FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;

UPDATE public.profiles p
SET posts_count = (
  SELECT COUNT(*)::int FROM public.posts po
  WHERE po.user_id = p.id AND po.deleted_at IS NULL AND po.moderation_status <> 'removed'
);
