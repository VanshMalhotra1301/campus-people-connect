import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getInitials } from "@/lib/utilities/formatters";
import type { SocialPostComment } from "@/types";

export class SupabaseCommentRepository {
  async getCommentsForPost(postId: string): Promise<SocialPostComment[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("post_comments")
      .select(
        `
        id,
        post_id,
        parent_comment_id,
        content,
        created_at,
        user_id,
        author:profiles!post_comments_user_id_fkey (
          id,
          username,
          display_name,
          avatar_path
        )
      `,
      )
      .eq("post_id", postId)
      .is("deleted_at", null)
      .order("created_at", { ascending: true });

    if (error || !data) {
      if (error) throw new Error(error.message);
      return [];
    }

    return Promise.all(
      data.map(async (row) => {
        const authorRaw = row.author as unknown as {
          id: string;
          username: string;
          display_name: string;
          avatar_path: string | null;
        } | null;

        const displayName = authorRaw?.display_name ?? "VYBE Member";
        const avatarUrl = authorRaw?.avatar_path ?? "";

        return {
          id: row.id,
          postId: row.post_id,
          parentCommentId: row.parent_comment_id,
          content: row.content,
          createdAt: row.created_at,
          author: {
            id: authorRaw?.id ?? row.user_id,
            username: authorRaw?.username ?? "student",
            displayName,
            avatarUrl,
            initials: getInitials(displayName),
          },
        };
      }),
    );
  }

  async createComment(input: {
    postId: string;
    userId: string;
    content: string;
    parentCommentId?: string | null;
  }): Promise<SocialPostComment> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("post_comments")
      .insert({
        post_id: input.postId,
        user_id: input.userId,
        content: input.content.trim(),
        parent_comment_id: input.parentCommentId ?? null,
      })
      .select(
        `
        id,
        post_id,
        parent_comment_id,
        content,
        created_at,
        user_id,
        author:profiles!post_comments_user_id_fkey (
          id,
          username,
          display_name,
          avatar_path
        )
      `,
      )
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Could not post comment.");
    }

    const authorRaw = data.author as unknown as {
      id: string;
      username: string;
      display_name: string;
      avatar_path: string | null;
    } | null;
    const displayName = authorRaw?.display_name ?? "You";
    const avatarUrl = authorRaw?.avatar_path ?? "";

    return {
      id: data.id,
      postId: data.post_id,
      parentCommentId: data.parent_comment_id,
      content: data.content,
      createdAt: data.created_at,
      author: {
        id: authorRaw?.id ?? data.user_id,
        username: authorRaw?.username ?? "student",
        displayName,
        avatarUrl,
        initials: getInitials(displayName),
      },
    };
  }

  async updateOwnComment(commentId: string, userId: string, content: string) {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from("post_comments")
      .update({ content: content.trim() })
      .eq("id", commentId)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
  }

  async deleteOwnComment(commentId: string, userId: string) {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from("post_comments")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", commentId)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
  }
}

export const supabaseCommentRepository = new SupabaseCommentRepository();
