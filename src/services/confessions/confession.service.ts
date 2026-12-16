import { supabaseConfessionRepository } from "@/repositories/confessions/supabase-confession.repository";
import type { ConfessionBoardCategory, ReactionKind } from "@/types";

export const confessionService = {
  getFeed(params: {
    category: ConfessionBoardCategory;
    sort: "latest" | "trending";
    limit?: number;
    cursorCreatedAt?: string | null;
  }) {
    return supabaseConfessionRepository.getConfessionFeed(params);
  },

  createConfession(input: {
    category: Exclude<ConfessionBoardCategory, "All Confessions">;
    content: string;
    mediaPath?: string | null;
    campusZone?: string | null;
    pollQuestion?: string | null;
    pollOptions?: string[] | null;
  }) {
    return supabaseConfessionRepository.createConfession(input);
  },

  getComments(confessionId: string) {
    return supabaseConfessionRepository.getComments(confessionId);
  },

  createComment(input: {
    confessionId: string;
    content: string;
    parentCommentId?: string | null;
  }) {
    return supabaseConfessionRepository.createComment(input);
  },

  toggleReaction(
    confessionId: string,
    userId: string,
    reactionType: ReactionKind,
    currentReaction: ReactionKind | null,
  ) {
    return supabaseConfessionRepository.toggleReaction(
      confessionId,
      userId,
      reactionType,
      currentReaction,
    );
  },

  toggleBookmark(
    confessionId: string,
    userId: string,
    currentlyBookmarked: boolean,
  ) {
    return supabaseConfessionRepository.toggleBookmark(
      confessionId,
      userId,
      currentlyBookmarked,
    );
  },
};
