-- Phase 3 Migration 3: Anonymous Confessions, Polling System & Safety Reports

-- ---------------------------------------------------------------------------
-- 1. Anonymous Confessions (Public tables store ZERO author user IDs)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.confessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (
    category IN (
      'Crush Confessions',
      'Campus Tea',
      'Late Night Thoughts',
      'Unpopular Opinions',
      'Friendship Problems',
      'Relationship Stories',
      'Anonymous Advice',
      'General'
    )
  ),
  content text NOT NULL CHECK (char_length(trim(content)) >= 4 AND char_length(content) <= 1000),
  media_path text,
  anonymous_display_name text NOT NULL,
  campus_zone text,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'archived', 'removed')),
  moderation_status public.moderation_status_type NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_confessions_updated_at
  BEFORE UPDATE ON public.confessions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_confessions_feed_cursor
  ON public.confessions (created_at DESC, id DESC)
  WHERE status = 'published';

CREATE INDEX IF NOT EXISTS idx_confessions_category
  ON public.confessions (category, created_at DESC)
  WHERE status = 'published';

-- Strictly restricted authorship mapping table (moderator-only SELECT)
CREATE TABLE IF NOT EXISTS public.confession_authorship (
  confession_id uuid PRIMARY KEY REFERENCES public.confessions(id) ON DELETE CASCADE,
  author_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.confession_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  confession_id uuid NOT NULL REFERENCES public.confessions(id) ON DELETE CASCADE,
  parent_comment_id uuid REFERENCES public.confession_comments(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(trim(content)) >= 1 AND char_length(content) <= 500),
  anonymous_display_name text NOT NULL,
  moderation_status public.moderation_status_type NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_confession_comments_lookup
  ON public.confession_comments (confession_id, created_at ASC);

-- Strictly restricted comment authorship table (moderator-only SELECT)
CREATE TABLE IF NOT EXISTS public.confession_comment_authorship (
  comment_id uuid PRIMARY KEY REFERENCES public.confession_comments(id) ON DELETE CASCADE,
  author_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.confession_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  confession_id uuid NOT NULL REFERENCES public.confessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reaction_type public.reaction_kind NOT NULL DEFAULT 'like',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_confession_reaction_per_user UNIQUE (confession_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_confession_reactions_conf
  ON public.confession_reactions (confession_id, reaction_type);

CREATE TABLE IF NOT EXISTS public.confession_bookmarks (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  confession_id uuid NOT NULL REFERENCES public.confessions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, confession_id)
);

-- ---------------------------------------------------------------------------
-- 2. Polling System (Attached to either Posts or Confessions)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid UNIQUE REFERENCES public.posts(id) ON DELETE CASCADE,
  confession_id uuid UNIQUE REFERENCES public.confessions(id) ON DELETE CASCADE,
  question text NOT NULL CHECK (char_length(trim(question)) >= 3 AND char_length(question) <= 200),
  allow_multiple boolean NOT NULL DEFAULT false,
  closes_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_poll_single_parent CHECK (
    ((post_id IS NOT NULL)::int + (confession_id IS NOT NULL)::int) = 1
  )
);

CREATE TABLE IF NOT EXISTS public.poll_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (char_length(trim(label)) >= 1 AND char_length(label) <= 120),
  position integer NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_poll_options_poll
  ON public.poll_options (poll_id, position);

CREATE TABLE IF NOT EXISTS public.poll_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  option_id uuid NOT NULL REFERENCES public.poll_options(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_poll_vote_single UNIQUE (poll_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_poll_votes_option
  ON public.poll_votes (poll_id, option_id);

-- ---------------------------------------------------------------------------
-- 3. Safety Reports & Moderation Status
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_type public.report_target_type NOT NULL,
  target_id uuid NOT NULL,
  reason public.report_reason_type NOT NULL,
  details text CHECK (details IS NULL OR char_length(details) <= 500),
  moderation_status public.moderation_status_type NOT NULL DEFAULT 'under_review',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reports_target
  ON public.reports (target_type, target_id);

CREATE TABLE IF NOT EXISTS public.content_moderation_status (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type public.report_target_type NOT NULL,
  target_id uuid NOT NULL,
  status public.moderation_status_type NOT NULL DEFAULT 'active',
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  notes text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_moderation_target UNIQUE (target_type, target_id)
);

-- ---------------------------------------------------------------------------
-- 4. Trusted Anonymous Confession & Poll RPC Functions
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.generate_anonymous_alias(seed_input text DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
VOLATILE
AS $$
DECLARE
  nouns text[] := ARRAY['Rose', 'Moon', 'Star', 'Velvet', 'Plum', 'Dusk', 'Comet', 'Petal', 'Iris', 'Echo'];
  chosen text;
  num integer;
BEGIN
  IF seed_input IS NULL THEN
    chosen := nouns[1 + floor(random() * array_length(nouns, 1))::int];
    num := 100 + floor(random() * 899)::int;
  ELSE
    chosen := nouns[1 + (abs(hashtext(seed_input)) % array_length(nouns, 1))];
    num := 100 + (abs(hashtext(seed_input || '_num')) % 899);
  END IF;
  RETURN format('Anonymous %s #%s', chosen, num);
END;
$$;

CREATE OR REPLACE FUNCTION public.create_anonymous_confession(
  p_category text,
  p_content text,
  p_media_path text DEFAULT NULL,
  p_campus_zone text DEFAULT NULL,
  p_poll_question text DEFAULT NULL,
  p_poll_options text[] DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  category text,
  content text,
  media_path text,
  anonymous_display_name text,
  campus_zone text,
  status text,
  moderation_status public.moderation_status_type,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_conf_id uuid;
  v_alias text;
  v_poll_id uuid;
  v_opt text;
  v_idx integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to publish an anonymous confession.';
  END IF;

  v_alias := public.generate_anonymous_alias(NULL);

  INSERT INTO public.confessions (
    category,
    content,
    media_path,
    anonymous_display_name,
    campus_zone
  )
  VALUES (
    p_category,
    trim(p_content),
    NULLIF(trim(COALESCE(p_media_path, '')), ''),
    v_alias,
    NULLIF(trim(COALESCE(p_campus_zone, '')), '')
  )
  RETURNING confessions.id INTO v_conf_id;

  INSERT INTO public.confession_authorship (confession_id, author_user_id)
  VALUES (v_conf_id, v_uid);

  IF p_poll_question IS NOT NULL AND char_length(trim(p_poll_question)) >= 3
     AND p_poll_options IS NOT NULL AND array_length(p_poll_options, 1) >= 2 THEN
    INSERT INTO public.polls (confession_id, question, allow_multiple)
    VALUES (v_conf_id, trim(p_poll_question), false)
    RETURNING polls.id INTO v_poll_id;

    FOREACH v_opt IN ARRAY p_poll_options LOOP
      IF char_length(trim(v_opt)) >= 1 THEN
        INSERT INTO public.poll_options (poll_id, label, position)
        VALUES (v_poll_id, trim(v_opt), v_idx);
        v_idx := v_idx + 1;
      END IF;
    END LOOP;
  END IF;

  RETURN QUERY
  SELECT
    c.id,
    c.category,
    c.content,
    c.media_path,
    c.anonymous_display_name,
    c.campus_zone,
    c.status,
    c.moderation_status,
    c.created_at
  FROM public.confessions c
  WHERE c.id = v_conf_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_anonymous_confession_comment(
  p_confession_id uuid,
  p_content text,
  p_parent_comment_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  confession_id uuid,
  parent_comment_id uuid,
  content text,
  anonymous_display_name text,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_comment_id uuid;
  v_alias text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to comment anonymously.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.confessions c
    WHERE c.id = p_confession_id
      AND c.status = 'published'
      AND c.moderation_status <> 'removed'
  ) THEN
    RAISE EXCEPTION 'Confession not found or unavailable.';
  END IF;

  v_alias := public.generate_anonymous_alias(p_confession_id::text || ':' || v_uid::text);

  INSERT INTO public.confession_comments (
    confession_id,
    parent_comment_id,
    content,
    anonymous_display_name
  )
  VALUES (
    p_confession_id,
    p_parent_comment_id,
    trim(p_content),
    v_alias
  )
  RETURNING confession_comments.id INTO v_comment_id;

  INSERT INTO public.confession_comment_authorship (comment_id, author_user_id)
  VALUES (v_comment_id, v_uid);

  RETURN QUERY
  SELECT
    cc.id,
    cc.confession_id,
    cc.parent_comment_id,
    cc.content,
    cc.anonymous_display_name,
    cc.created_at
  FROM public.confession_comments cc
  WHERE cc.id = v_comment_id;
END;
$$;

-- Safe aggregate confession feed query (never leaks authorship or individual reactor identities)
CREATE OR REPLACE FUNCTION public.get_confession_feed(
  p_category text DEFAULT NULL,
  p_sort text DEFAULT 'latest',
  p_limit integer DEFAULT 15,
  p_cursor_created_at timestamptz DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  category text,
  content text,
  media_path text,
  anonymous_display_name text,
  campus_zone text,
  created_at timestamptz,
  reactions_count bigint,
  comments_count bigint,
  viewer_reaction public.reaction_kind,
  viewer_bookmarked boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.id,
    c.category,
    c.content,
    c.media_path,
    c.anonymous_display_name,
    c.campus_zone,
    c.created_at,
    (SELECT count(*) FROM public.confession_reactions cr WHERE cr.confession_id = c.id) AS reactions_count,
    (SELECT count(*) FROM public.confession_comments cc WHERE cc.confession_id = c.id AND cc.moderation_status <> 'removed') AS comments_count,
    (SELECT cr2.reaction_type FROM public.confession_reactions cr2 WHERE cr2.confession_id = c.id AND cr2.user_id = auth.uid() LIMIT 1) AS viewer_reaction,
    EXISTS (SELECT 1 FROM public.confession_bookmarks cb WHERE cb.confession_id = c.id AND cb.user_id = auth.uid()) AS viewer_bookmarked
  FROM public.confessions c
  WHERE c.status = 'published'
    AND c.moderation_status <> 'removed'
    AND (p_category IS NULL OR p_category = 'All Confessions' OR c.category = p_category)
    AND (p_cursor_created_at IS NULL OR c.created_at < p_cursor_created_at)
  ORDER BY
    CASE WHEN p_sort = 'trending' THEN (
      (SELECT count(*) FROM public.confession_reactions cr3 WHERE cr3.confession_id = c.id) +
      (SELECT count(*) FROM public.confession_comments cc2 WHERE cc2.confession_id = c.id) * 2
    ) ELSE 0 END DESC,
    c.created_at DESC
  LIMIT GREATEST(1, LEAST(p_limit, 50));
$$;

-- Safe single-vote / toggle poll vote RPC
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
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to vote on polls.';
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

GRANT EXECUTE ON FUNCTION public.create_anonymous_confession(text, text, text, text, text, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_anonymous_confession_comment(uuid, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_confession_feed(text, text, integer, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cast_poll_vote(uuid, uuid) TO authenticated;

-- Safe aggregate poll loader for posts and confessions (no voter user_ids exposed)
CREATE OR REPLACE FUNCTION public.get_polls_for_targets(
  p_post_ids uuid[] DEFAULT ARRAY[]::uuid[],
  p_confession_ids uuid[] DEFAULT ARRAY[]::uuid[]
)
RETURNS TABLE (
  poll_id uuid,
  post_id uuid,
  confession_id uuid,
  question text,
  option_id uuid,
  label text,
  opt_position integer,
  vote_count bigint,
  viewer_voted boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    pl.id AS poll_id,
    pl.post_id,
    pl.confession_id,
    pl.question,
    po.id AS option_id,
    po.label,
    po.position AS opt_position,
    (SELECT count(*) FROM public.poll_votes pv WHERE pv.option_id = po.id) AS vote_count,
    EXISTS (
      SELECT 1 FROM public.poll_votes pv2
      WHERE pv2.option_id = po.id AND pv2.user_id = auth.uid()
    ) AS viewer_voted
  FROM public.polls pl
  JOIN public.poll_options po ON po.poll_id = pl.id
  WHERE auth.uid() IS NOT NULL
    AND (
      (pl.post_id IS NOT NULL AND pl.post_id = ANY(p_post_ids))
      OR (pl.confession_id IS NOT NULL AND pl.confession_id = ANY(p_confession_ids))
    )
  ORDER BY pl.created_at DESC, po.position ASC;
$$;

-- RLS-respecting trending posts selector (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.get_trending_post_ids(
  p_limit integer DEFAULT 15,
  p_days integer DEFAULT 14
)
RETURNS TABLE (
  post_id uuid,
  engagement_score bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    p.id AS post_id,
    (
      (SELECT count(*) FROM public.post_reactions pr WHERE pr.post_id = p.id) +
      (SELECT count(*) FROM public.post_comments pc WHERE pc.post_id = p.id AND pc.deleted_at IS NULL) * 2
    ) AS engagement_score
  FROM public.posts p
  WHERE p.deleted_at IS NULL
    AND p.moderation_status <> 'removed'
    AND p.created_at >= now() - make_interval(days => GREATEST(1, p_days))
  ORDER BY engagement_score DESC, p.created_at DESC
  LIMIT GREATEST(1, LEAST(p_limit, 50));
$$;

GRANT EXECUTE ON FUNCTION public.get_polls_for_targets(uuid[], uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_trending_post_ids(integer, integer) TO authenticated;
