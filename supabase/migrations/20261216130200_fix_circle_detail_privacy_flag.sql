-- Phase 6 Migration 3: Ensure get_circle_detail handles NULL membership status safely for private circles
-- Non-members querying a private circle always evaluate v_is_member as false (never SQL NULL).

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
  v_is_member boolean := false;
  v_is_mod boolean := false;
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
  IF NOT FOUND OR public.is_blocked_between(v_circle.created_by, v_uid) THEN
    RAISE EXCEPTION 'Circle not found.';
  END IF;

  SELECT status, role INTO v_my_status, v_my_role
  FROM public.circle_members
  WHERE circle_id = p_circle_id AND user_id = v_uid;

  v_is_member := COALESCE(v_my_status = 'active', false);
  v_is_mod := COALESCE(public.is_circle_moderator(p_circle_id, v_uid), false);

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
        'createdBy', v_circle.created_by,
        'myStatus', v_my_status,
        'myRole', v_my_role,
        'isModerator', false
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

REVOKE ALL ON FUNCTION public.get_circle_detail(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_circle_detail(uuid) TO authenticated;
