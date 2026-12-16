import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { ReactionKind } from "@/types";

export class SupabaseReactionRepository {
  async togglePostReaction(
    postId: string,
    userId: string,
    reactionType: ReactionKind,
    currentViewerReaction: ReactionKind | null,
  ): Promise<ReactionKind | null> {
    const supabase = createSupabaseBrowserClient();

    if (currentViewerReaction === reactionType) {
      const { error } = await supabase
        .from("post_reactions")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", userId);
      if (error) throw new Error(error.message);
      return null;
    }

    const { error } = await supabase.from("post_reactions").upsert(
      {
        post_id: postId,
        user_id: userId,
        reaction_type: reactionType,
      },
      { onConflict: "post_id,user_id" },
    );

    if (error) throw new Error(error.message);
    return reactionType;
  }
}

export const supabaseReactionRepository = new SupabaseReactionRepository();
