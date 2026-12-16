import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { fetchPollsMap } from "@/repositories/posts/supabase-post.repository";
import type {
  AnonymousConfessionComment,
  AnonymousConfessionView,
  ConfessionBoardCategory,
  ConfessionFeedPage,
  ReactionKind,
} from "@/types";

export class SupabaseConfessionRepository {
  async getConfessionFeed(params: {
    category: ConfessionBoardCategory;
    sort: "latest" | "trending";
    limit?: number;
    cursorCreatedAt?: string | null;
  }): Promise<ConfessionFeedPage> {
    const { category, sort, limit = 12, cursorCreatedAt } = params;
    const supabase = createSupabaseBrowserClient();

    const { data, error } = await supabase.rpc("get_confession_feed", {
      p_category: category,
      p_sort: sort,
      p_limit: limit + 1,
      p_cursor_created_at: cursorCreatedAt ?? undefined,
    });

    if (error) {
      throw new Error(error.message);
    }

    const rows = data ?? [];
    const hasMore = rows.length > limit;
    const sliced = hasMore ? rows.slice(0, limit) : rows;
    const pollsMap = await fetchPollsMap(
      [],
      sliced.map((r) => r.id),
    );

    const items: AnonymousConfessionView[] = sliced.map((row) => ({
      id: row.id,
      category: row.category as AnonymousConfessionView["category"],
      content: row.content,
      mediaPath: null,
      signedMediaUrl: null,
      anonymousDisplayName: row.anonymous_display_name,
      campusZone: row.campus_zone,
      createdAt: row.created_at,
      reactionsCount: Number(row.reactions_count ?? 0),
      commentsCount: Number(row.comments_count ?? 0),
      viewerReaction: (row.viewer_reaction as ReactionKind | null) ?? null,
      viewerBookmarked: Boolean(row.viewer_bookmarked),
      poll: pollsMap.get(row.id) ?? null,
    }));

    const last = items[items.length - 1];
    return {
      items,
      nextCursor: hasMore && last ? last.createdAt : null,
      hasMore,
    };
  }

  async createConfession(input: {
    category: Exclude<ConfessionBoardCategory, "All Confessions">;
    content: string;
    mediaPath?: string | null;
    campusZone?: string | null;
    pollQuestion?: string | null;
    pollOptions?: string[] | null;
  }): Promise<AnonymousConfessionView> {
    const supabase = createSupabaseBrowserClient();

    const { data, error } = await supabase.rpc("create_anonymous_confession", {
      p_category: input.category,
      p_content: input.content.trim(),
      p_media_path: input.mediaPath ?? undefined,
      p_campus_zone: input.campusZone?.trim() || undefined,
      p_poll_question: input.pollQuestion?.trim() || undefined,
      p_poll_options:
        input.pollOptions && input.pollOptions.length >= 2
          ? input.pollOptions
          : undefined,
    });

    if (error || !data || data.length === 0) {
      throw new Error(error?.message ?? "Failed to publish confession.");
    }

    const row = data[0]!;
    const signedMediaUrl = null;

    const pollsMap = await fetchPollsMap([], [row.id]);

    return {
      id: row.id,
      category: row.category as AnonymousConfessionView["category"],
      content: row.content,
      mediaPath: row.media_path,
      signedMediaUrl,
      anonymousDisplayName: row.anonymous_display_name,
      campusZone: row.campus_zone,
      createdAt: row.created_at,
      reactionsCount: 0,
      commentsCount: 0,
      viewerReaction: null,
      viewerBookmarked: false,
      poll: pollsMap.get(row.id) ?? null,
    };
  }

  async getComments(confessionId: string): Promise<AnonymousConfessionComment[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("confession_comments")
      .select("id, confession_id, parent_comment_id, content, anonymous_display_name, created_at")
      .eq("confession_id", confessionId)
      .order("created_at", { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.id,
      confessionId: row.confession_id,
      parentCommentId: row.parent_comment_id,
      content: row.content,
      anonymousDisplayName: row.anonymous_display_name,
      createdAt: row.created_at,
    }));
  }

  async createComment(input: {
    confessionId: string;
    content: string;
    parentCommentId?: string | null;
  }): Promise<AnonymousConfessionComment> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc(
      "create_anonymous_confession_comment",
      {
        p_confession_id: input.confessionId,
        p_content: input.content.trim(),
        p_parent_comment_id: input.parentCommentId ?? undefined,
      },
    );

    if (error || !data || data.length === 0) {
      throw new Error(error?.message ?? "Could not publish anonymous reply.");
    }

    const row = data[0]!;
    return {
      id: row.id,
      confessionId: row.confession_id,
      parentCommentId: row.parent_comment_id,
      content: row.content,
      anonymousDisplayName: row.anonymous_display_name,
      createdAt: row.created_at,
    };
  }

  async toggleReaction(
    confessionId: string,
    userId: string,
    reactionType: ReactionKind,
    currentReaction: ReactionKind | null,
  ): Promise<ReactionKind | null> {
    const supabase = createSupabaseBrowserClient();
    if (currentReaction === reactionType) {
      const { error } = await supabase
        .from("confession_reactions")
        .delete()
        .eq("confession_id", confessionId)
        .eq("user_id", userId);
      if (error) throw new Error(error.message);
      return null;
    }

    const { error } = await supabase.from("confession_reactions").upsert(
      {
        confession_id: confessionId,
        user_id: userId,
        reaction_type: reactionType,
      },
      { onConflict: "confession_id,user_id" },
    );
    if (error) throw new Error(error.message);
    return reactionType;
  }

  async toggleBookmark(
    confessionId: string,
    userId: string,
    currentlyBookmarked: boolean,
  ) {
    const supabase = createSupabaseBrowserClient();
    if (currentlyBookmarked) {
      const { error } = await supabase
        .from("confession_bookmarks")
        .delete()
        .eq("confession_id", confessionId)
        .eq("user_id", userId);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase
        .from("confession_bookmarks")
        .insert({ confession_id: confessionId, user_id: userId });
      if (error) throw new Error(error.message);
    }
  }
}

export const supabaseConfessionRepository = new SupabaseConfessionRepository();
