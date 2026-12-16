-- Phase 3 Migration 4: Strict Row Level Security & Private Storage Buckets

-- ===========================================================================
-- 1. ENABLE RLS ON EVERY PUBLIC APPLICATION TABLE
-- ===========================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_privacy_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_consents ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hashtags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_hashtags ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.confessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.confession_authorship ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.confession_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.confession_comment_authorship ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.confession_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.confession_bookmarks ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_moderation_status ENABLE ROW LEVEL SECURITY;

-- ===========================================================================
-- 2. USER & PROFILE POLICIES
-- ===========================================================================
CREATE POLICY profiles_select_permitted ON public.profiles
  FOR SELECT TO authenticated
  USING (public.can_view_profile(id, auth.uid()));

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Private profile: strictly owner only
CREATE POLICY private_profiles_select_own ON public.private_profiles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY private_profiles_update_own ON public.private_profiles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Interests catalog readable by authenticated users
CREATE POLICY interests_select_all ON public.interests
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY profile_interests_select_permitted ON public.profile_interests
  FOR SELECT TO authenticated
  USING (public.can_view_profile(profile_id, auth.uid()));

CREATE POLICY profile_interests_manage_own ON public.profile_interests
  FOR ALL TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY profile_prompts_select_permitted ON public.profile_prompts
  FOR SELECT TO authenticated
  USING (public.can_view_profile(user_id, auth.uid()));

CREATE POLICY profile_prompts_manage_own ON public.profile_prompts
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY profile_media_select_permitted ON public.profile_media
  FOR SELECT TO authenticated
  USING (public.can_view_profile(user_id, auth.uid()));

CREATE POLICY profile_media_manage_own ON public.profile_media
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Privacy settings: owner reads/updates, plus permitted view check via helper
CREATE POLICY user_privacy_select_own ON public.user_privacy_settings
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY user_privacy_update_own ON public.user_privacy_settings
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- User roles: owner can only read their own role; no client inserts/updates/deletes allowed
CREATE POLICY user_roles_select_own ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Blocks: owner manages own blocks
CREATE POLICY user_blocks_select_own ON public.user_blocks
  FOR SELECT TO authenticated
  USING (blocker_id = auth.uid());

CREATE POLICY user_blocks_insert_own ON public.user_blocks
  FOR INSERT TO authenticated
  WITH CHECK (blocker_id = auth.uid() AND blocked_id <> auth.uid());

CREATE POLICY user_blocks_delete_own ON public.user_blocks
  FOR DELETE TO authenticated
  USING (blocker_id = auth.uid());

-- Consents: owner reads/inserts own consent records
CREATE POLICY user_consents_select_own ON public.user_consents
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY user_consents_insert_own ON public.user_consents
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- ===========================================================================
-- 3. SOCIAL FEED POLICIES
-- ===========================================================================
CREATE POLICY posts_select_permitted ON public.posts
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND moderation_status <> 'removed'
    AND NOT public.is_blocked_between(user_id, auth.uid())
    AND (
      user_id = auth.uid()
      OR (visibility = 'public' AND public.can_view_profile(user_id, auth.uid()))
    )
  );

CREATE POLICY posts_insert_own ON public.posts
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY posts_update_own ON public.posts
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY posts_delete_own ON public.posts
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY post_media_select_permitted ON public.post_media
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND p.deleted_at IS NULL
        AND p.moderation_status <> 'removed'
        AND NOT public.is_blocked_between(p.user_id, auth.uid())
        AND (p.user_id = auth.uid() OR p.visibility = 'public')
    )
  );

CREATE POLICY post_media_insert_own ON public.post_media
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id AND p.user_id = auth.uid()
    )
  );

CREATE POLICY post_media_delete_own ON public.post_media
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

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
        AND NOT public.is_blocked_between(p.user_id, auth.uid())
        AND (p.user_id = auth.uid() OR p.visibility = 'public')
    )
  );

CREATE POLICY post_comments_insert_permitted ON public.post_comments
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND p.deleted_at IS NULL
        AND NOT public.is_blocked_between(p.user_id, auth.uid())
        AND (p.user_id = auth.uid() OR p.visibility = 'public')
    )
  );

CREATE POLICY post_comments_update_own ON public.post_comments
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY post_comments_delete_own ON public.post_comments
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY post_reactions_select_permitted ON public.post_reactions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND p.deleted_at IS NULL
        AND NOT public.is_blocked_between(p.user_id, auth.uid())
    )
  );

CREATE POLICY post_reactions_insert_own ON public.post_reactions
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND p.deleted_at IS NULL
        AND NOT public.is_blocked_between(p.user_id, auth.uid())
    )
  );

CREATE POLICY post_reactions_update_own ON public.post_reactions
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY post_reactions_delete_own ON public.post_reactions
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY post_bookmarks_manage_own ON public.post_bookmarks
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY hashtags_select_all ON public.hashtags
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY hashtags_insert_auth ON public.hashtags
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY post_hashtags_select_all ON public.post_hashtags
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY post_hashtags_insert_own_post ON public.post_hashtags
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id AND p.user_id = auth.uid()
    )
  );

-- ===========================================================================
-- 4. ANONYMOUS CONFESSION POLICIES (Strict Authorship Protection)
-- ===========================================================================
CREATE POLICY confessions_select_published ON public.confessions
  FOR SELECT TO authenticated
  USING (status = 'published' AND moderation_status <> 'removed');

-- Direct inserts disabled for students; creation flows through create_anonymous_confession() RPC
CREATE POLICY confession_authorship_moderator_only ON public.confession_authorship
  FOR SELECT TO authenticated
  USING (public.is_moderator(auth.uid()));

CREATE POLICY confession_comments_select_active ON public.confession_comments
  FOR SELECT TO authenticated
  USING (
    moderation_status <> 'removed'
    AND EXISTS (
      SELECT 1 FROM public.confessions c
      WHERE c.id = confession_id
        AND c.status = 'published'
        AND c.moderation_status <> 'removed'
    )
  );

CREATE POLICY confession_comment_authorship_moderator_only ON public.confession_comment_authorship
  FOR SELECT TO authenticated
  USING (public.is_moderator(auth.uid()));

-- Students can only read/write their own reaction row; aggregate totals come via get_confession_feed()
CREATE POLICY confession_reactions_own_only ON public.confession_reactions
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY confession_bookmarks_own_only ON public.confession_bookmarks
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ===========================================================================
-- 5. POLL POLICIES
-- ===========================================================================
CREATE POLICY polls_select_permitted ON public.polls
  FOR SELECT TO authenticated
  USING (
    (
      post_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.posts p
        WHERE p.id = post_id
          AND p.deleted_at IS NULL
          AND NOT public.is_blocked_between(p.user_id, auth.uid())
      )
    )
    OR
    (
      confession_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.confessions c
        WHERE c.id = confession_id AND c.status = 'published'
      )
    )
  );

CREATE POLICY polls_insert_own_post ON public.polls
  FOR INSERT TO authenticated
  WITH CHECK (
    post_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id AND p.user_id = auth.uid()
    )
  );

CREATE POLICY poll_options_select_all ON public.poll_options
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY poll_options_insert_own_post ON public.poll_options
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.polls pl
      JOIN public.posts p ON p.id = pl.post_id
      WHERE pl.id = poll_id AND p.user_id = auth.uid()
    )
  );

-- Individual votes readable by voter only (or count via RPC)
CREATE POLICY poll_votes_manage_own ON public.poll_votes
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ===========================================================================
-- 6. REPORTS & MODERATION POLICIES
-- ===========================================================================
CREATE POLICY reports_insert_own ON public.reports
  FOR INSERT TO authenticated
  WITH CHECK (reporter_user_id = auth.uid());

-- Reports are NOT readable by ordinary students
CREATE POLICY reports_select_moderator_only ON public.reports
  FOR SELECT TO authenticated
  USING (public.is_moderator(auth.uid()));

CREATE POLICY moderation_status_moderator_only ON public.content_moderation_status
  FOR ALL TO authenticated
  USING (public.is_moderator(auth.uid()))
  WITH CHECK (public.is_moderator(auth.uid()));

-- ===========================================================================
-- 7. PRIVATE STORAGE BUCKETS & STORAGE OBJECT POLICIES
-- ===========================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', false, 2097152, ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif']),
  ('post-media', 'post-media', false, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif']),
  ('confession-media', 'confession-media', false, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Helper function for storage policies
CREATE OR REPLACE FUNCTION public.can_read_storage_object(bucket text, obj_name text, viewer_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN viewer_uid IS NULL THEN false
    -- Owner always reads own folder
    WHEN split_part(obj_name, '/', 1) = viewer_uid::text THEN true
    WHEN bucket = 'avatars' THEN EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id::text = split_part(obj_name, '/', 1)
        AND public.can_view_profile(p.id, viewer_uid)
    )
    WHEN bucket = 'post-media' THEN EXISTS (
      SELECT 1
      FROM public.post_media pm
      JOIN public.posts p ON p.id = pm.post_id
      WHERE pm.storage_path = obj_name
        AND p.deleted_at IS NULL
        AND p.moderation_status <> 'removed'
        AND NOT public.is_blocked_between(p.user_id, viewer_uid)
        AND (p.user_id = viewer_uid OR p.visibility = 'public')
    )
    WHEN bucket = 'confession-media' THEN EXISTS (
      SELECT 1
      FROM public.confessions c
      WHERE c.media_path = obj_name
        AND c.status = 'published'
        AND c.moderation_status <> 'removed'
    )
    ELSE false
  END;
$$;

-- Storage RLS policies on storage.objects
CREATE POLICY vybe_storage_select_authorized ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id IN ('avatars', 'post-media', 'confession-media')
    AND public.can_read_storage_object(bucket_id, name, auth.uid())
  );

CREATE POLICY vybe_storage_insert_own_folder ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('avatars', 'post-media', 'confession-media')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY vybe_storage_update_own_folder ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('avatars', 'post-media', 'confession-media')
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id IN ('avatars', 'post-media', 'confession-media')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY vybe_storage_delete_own_folder ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('avatars', 'post-media', 'confession-media')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
