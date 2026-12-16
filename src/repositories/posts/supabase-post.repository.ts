import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getInitials } from "@/lib/utilities/formatters";
import type {
  PollView,
  PostVisibility,
  ReactionKind,
  SocialFeedPage,
  SocialFeedSortTab,
  SocialPostView,
} from "@/types";

export async function fetchPollsMap(
  postIds: string[],
  confessionIds: string[],
): Promise<Map<string, PollView>> {
  const result = new Map<string, PollView>();
  if (postIds.length === 0 && confessionIds.length === 0) return result;

  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("get_polls_for_targets", {
    p_post_ids: postIds,
    p_confession_ids: confessionIds,
  });

  if (error || !data) return result;

  for (const row of data) {
    const key = row.post_id ?? row.confession_id ?? row.poll_id;
    let poll = result.get(key);
    if (!poll) {
      poll = {
        id: row.poll_id,
        question: row.question,
        postId: row.post_id ?? undefined,
        confessionId: row.confession_id ?? undefined,
        totalVotes: 0,
        options: [],
      };
      result.set(key, poll);
    }

    const votes = Number(row.vote_count ?? 0);
    poll.totalVotes += votes;
    poll.options.push({
      id: row.option_id,
      label: row.label,
      position: row.opt_position,
      voteCount: votes,
      viewerVoted: Boolean(row.viewer_voted),
    });
  }

  return result;
}

function emptyReactionsMap(): Record<ReactionKind, number> {
  return { like: 0, love: 0, spark: 0, laugh: 0, hug: 0 };
}

export class SupabasePostRepository {
  async getFeed(params: {
    viewerUserId: string;
    tab: SocialFeedSortTab;
    limit?: number;
    cursorCreatedAt?: string | null;
    searchQuery?: string;
  }): Promise<SocialFeedPage> {
    const { viewerUserId, tab, limit = 10, cursorCreatedAt, searchQuery } = params;

    const supabase = createSupabaseBrowserClient();

    let orderedIds: string[] | null = null;
    let rankedHasMore = false;
    let followingUserIds: string[] | null = null;

    if (tab === "following") {
      const { data: followRows } = await supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", viewerUserId);

      const targets = [
        viewerUserId,
        ...(followRows ?? []).map((r) => r.following_id),
      ];
      followingUserIds = Array.from(new Set(targets));
    } else if (tab === "trending") {
      const { data: trendRows } = await supabase.rpc("get_trending_post_ids", {
        p_limit: limit,
        p_days: 14,
      });
      orderedIds = (trendRows ?? []).map((r) => r.post_id);
      if (orderedIds.length === 0) {
        return { items: [], nextCursor: null, hasMore: false };
      }
    } else if (tab === "for-you" && !cursorCreatedAt) {
      const { data: feedPayload } = await supabase.rpc("get_social_feed", {
        p_tab: "for-you",
        p_limit: limit,
        p_cursor: undefined,
        p_search: searchQuery?.trim() ?? "",
      });
      const rankedItems =
        feedPayload &&
        typeof feedPayload === "object" &&
        !Array.isArray(feedPayload) &&
        Array.isArray((feedPayload as { items?: Array<{ id?: string }> }).items)
          ? (feedPayload as { items: Array<{ id?: string }>; hasMore?: boolean })
              .items
          : [];
      const payloadHasMore =
        feedPayload &&
        typeof feedPayload === "object" &&
        !Array.isArray(feedPayload) &&
        Boolean((feedPayload as { hasMore?: boolean }).hasMore);
      const rankedIds = rankedItems
        .map((item) => item.id)
        .filter((id): id is string => typeof id === "string");
      if (rankedIds.length > 0) {
        orderedIds = rankedIds.slice(0, limit);
        rankedHasMore = payloadHasMore || rankedIds.length > limit;
      }
    }

    let query = supabase
      .from("posts")
      .select(
        `
        id,
        user_id,
        content,
        mood,
        location_tag,
        visibility,
        created_at,
        updated_at,
        author:profiles!posts_user_id_fkey (
          id,
          username,
          display_name,
          avatar_path,
          university_name,
          department
        ),
        reactions:post_reactions (
          user_id,
          reaction_type
        ),
        bookmarks:post_bookmarks (
          user_id
        ),
        comments:post_comments (
          id,
          deleted_at
        ),
        hashtags:post_hashtags (
          hashtag:hashtags (
            name
          )
        )
      `,
      )
      .is("deleted_at", null);

    if (followingUserIds) {
      query = query.in("user_id", followingUserIds);
    }

    if (orderedIds) {
      query = query.in("id", orderedIds);
    } else {
      query = query
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(limit + 1);

      if (cursorCreatedAt) {
        query = query.lt("created_at", cursorCreatedAt);
      }
    }

    const trimmedQuery = searchQuery?.trim();
    if (trimmedQuery) {
      query = query.ilike("content", `%${trimmedQuery}%`);
    }

    const { data: rows, error } = await query;
    if (error || !rows) {
      if (error) throw new Error(error.message);
      return { items: [], nextCursor: null, hasMore: false };
    }

    const hasMore = (!orderedIds && rows.length > limit) || rankedHasMore;
    const sliced = !orderedIds && rows.length > limit ? rows.slice(0, limit) : rows;

    if (orderedIds) {
      const rank = new Map(orderedIds.map((id, idx) => [id, idx]));
      sliced.sort(
        (a, b) => (rank.get(a.id) ?? 999) - (rank.get(b.id) ?? 999),
      );
    }

    const postIds = sliced.map((r) => r.id);
    const pollsMap = await fetchPollsMap(postIds, []);

    const items: SocialPostView[] = await Promise.all(
      sliced.map(async (row) => {
        const authorRaw = row.author as unknown as {
          id: string;
          username: string;
          display_name: string;
          avatar_path: string | null;
          university_name: string | null;
          department: string | null;
        } | null;

        const avatarUrl = authorRaw?.avatar_path ?? "";

        const reactionRows =
          (row.reactions as unknown as Array<{
            user_id: string;
            reaction_type: ReactionKind;
          }>) ?? [];

        const reactionCounts = emptyReactionsMap();
        let viewerReaction: ReactionKind | null = null;
        for (const rx of reactionRows) {
          reactionCounts[rx.reaction_type] =
            (reactionCounts[rx.reaction_type] ?? 0) + 1;
          if (rx.user_id === viewerUserId) {
            viewerReaction = rx.reaction_type;
          }
        }

        const bookmarkRows =
          (row.bookmarks as unknown as Array<{ user_id: string }>) ?? [];
        const viewerBookmarked = bookmarkRows.some(
          (b) => b.user_id === viewerUserId,
        );

        const commentRows = (
          (row.comments as unknown as Array<{
            id: string;
            deleted_at: string | null;
          }>) ?? []
        ).filter((c) => !c.deleted_at);

        const hashtagRows =
          (row.hashtags as unknown as Array<{
            hashtag: { name: string } | null;
          }>) ?? [];
        const hashtags = hashtagRows
          .map((h) => h.hashtag?.name)
          .filter((name): name is string => Boolean(name));

        const displayName = authorRaw?.display_name ?? "VYBE Member";

        return {
          id: row.id,
          author: {
            id: authorRaw?.id ?? row.user_id,
            username: authorRaw?.username ?? "student",
            displayName,
            avatarUrl,
            initials: getInitials(displayName),
            collegeName: authorRaw?.university_name ?? undefined,
            department: authorRaw?.department ?? undefined,
          },
          content: row.content,
          mood: row.mood,
          locationTag: row.location_tag ?? undefined,
          visibility: row.visibility as PostVisibility,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          media: [],
          hashtags,
          reactionCounts,
          totalReactions: reactionRows.length,
          viewerReaction,
          commentsCount: commentRows.length,
          viewerBookmarked,
          poll: pollsMap.get(row.id) ?? null,
        };
      }),
    );

    const last = items[items.length - 1];
    return {
      items,
      nextCursor: hasMore && last ? last.createdAt : null,
      hasMore,
    };
  }

  async createPost(input: {
    userId: string;
    content: string;
    mood: string;
    locationTag?: string;
    visibility: PostVisibility;
    hashtags: string[];
    uploadedMedia: Array<{
      storagePath: string;
      mimeType: string;
      sizeBytes: number;
    }>;
    poll?: {
      question: string;
      options: string[];
    };
  }): Promise<string> {
    const supabase = createSupabaseBrowserClient();

    const { data: postRow, error: postError } = await supabase
      .from("posts")
      .insert({
        user_id: input.userId,
        content: input.content.trim(),
        mood: input.mood,
        location_tag: input.locationTag?.trim() || null,
        visibility: input.visibility,
      })
      .select("id")
      .single();

    if (postError || !postRow) {
      throw new Error(postError?.message ?? "Failed to publish post.");
    }

    const postId = postRow.id;

    try {

      const cleanTags = Array.from(
        new Set(
          input.hashtags
            .map((t) =>
              t
                .replace(/^#/, "")
                .toLowerCase()
                .replace(/[^a-z0-9_]/g, "")
                .slice(0, 40),
            )
            .filter(Boolean),
        ),
      );

      if (cleanTags.length > 0) {
        const { data: tagRows, error: tagError } = await supabase
          .from("hashtags")
          .upsert(
            cleanTags.map((name) => ({ name })),
            { onConflict: "name" },
          )
          .select("id");
        if (tagError) throw new Error(tagError.message);

        if (tagRows && tagRows.length > 0) {
          const { error: joinError } = await supabase
            .from("post_hashtags")
            .insert(
              tagRows.map((tagRow) => ({
                post_id: postId,
                hashtag_id: tagRow.id,
              })),
            );
          if (joinError) throw new Error(joinError.message);
        }
      }

      if (
        input.poll &&
        input.poll.question.trim().length >= 3 &&
        input.poll.options.length >= 2
      ) {
        const { data: pollRow, error: pollError } = await supabase
          .from("polls")
          .insert({
            post_id: postId,
            question: input.poll.question.trim(),
            allow_multiple: false,
          })
          .select("id")
          .single();

        if (pollError || !pollRow) {
          throw new Error(pollError?.message ?? "Failed to create poll.");
        }

        const { error: optError } = await supabase.from("poll_options").insert(
          input.poll.options.map((label, pos) => ({
            poll_id: pollRow.id,
            label: label.trim(),
            position: pos,
          })),
        );
        if (optError) throw new Error(optError.message);
      }

      return postId;
    } catch (err) {
      await supabase.from("posts").delete().eq("id", postId);
      throw err;
    }
  }

  async updateOwnPost(
    postId: string,
    userId: string,
    input: { content: string; visibility?: PostVisibility },
  ) {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from("posts")
      .update({
        content: input.content.trim(),
        ...(input.visibility ? { visibility: input.visibility } : {}),
      })
      .eq("id", postId)
      .eq("user_id", userId);

    if (error) throw new Error(error.message);
  }

  async deleteOwnPost(
    postId: string,
    userId: string,
  ) {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from("posts")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", postId)
      .eq("user_id", userId);

    if (error) throw new Error(error.message);
  }

  async toggleBookmark(
    postId: string,
    userId: string,
    currentlyBookmarked: boolean,
  ) {
    const supabase = createSupabaseBrowserClient();
    if (currentlyBookmarked) {
      const { error } = await supabase
        .from("post_bookmarks")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", userId);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase
        .from("post_bookmarks")
        .insert({ post_id: postId, user_id: userId });
      if (error) throw new Error(error.message);
    }
  }
}

export const supabasePostRepository = new SupabasePostRepository();
