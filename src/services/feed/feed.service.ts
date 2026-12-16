import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { supabaseCommentRepository } from "@/repositories/comments/supabase-comment.repository";
import { supabasePostRepository } from "@/repositories/posts/supabase-post.repository";
import { supabaseReactionRepository } from "@/repositories/reactions/supabase-reaction.repository";
import type {
  PollOptionView,
  PostVisibility,
  ReactionKind,
  SocialFeedSortTab,
} from "@/types";

export const socialFeedService = {
  getFeed(params: {
    viewerUserId: string;
    tab: SocialFeedSortTab;
    limit?: number;
    cursorCreatedAt?: string | null;
    searchQuery?: string;
  }) {
    return supabasePostRepository.getFeed(params);
  },

  createPost(input: {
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
  }) {
    return supabasePostRepository.createPost(input);
  },

  updateOwnPost(
    postId: string,
    userId: string,
    input: { content: string; visibility?: PostVisibility },
  ) {
    return supabasePostRepository.updateOwnPost(postId, userId, input);
  },

  deleteOwnPost(postId: string, userId: string) {
    return supabasePostRepository.deleteOwnPost(postId, userId);
  },

  toggleBookmark(postId: string, userId: string, currentlyBookmarked: boolean) {
    return supabasePostRepository.toggleBookmark(
      postId,
      userId,
      currentlyBookmarked,
    );
  },

  toggleReaction(
    postId: string,
    userId: string,
    reactionType: ReactionKind,
    currentViewerReaction: ReactionKind | null,
  ) {
    return supabaseReactionRepository.togglePostReaction(
      postId,
      userId,
      reactionType,
      currentViewerReaction,
    );
  },

  getComments(postId: string) {
    return supabaseCommentRepository.getCommentsForPost(postId);
  },

  createComment(input: {
    postId: string;
    userId: string;
    content: string;
    parentCommentId?: string | null;
  }) {
    return supabaseCommentRepository.createComment(input);
  },

  updateOwnComment(commentId: string, userId: string, content: string) {
    return supabaseCommentRepository.updateOwnComment(
      commentId,
      userId,
      content,
    );
  },

  deleteOwnComment(commentId: string, userId: string) {
    return supabaseCommentRepository.deleteOwnComment(commentId, userId);
  },

  async castPollVote(
    pollId: string,
    optionId: string,
  ): Promise<PollOptionView[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("cast_poll_vote", {
      p_poll_id: pollId,
      p_option_id: optionId,
    });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row, idx) => ({
      id: row.option_id,
      label: row.label,
      position: idx,
      voteCount: Number(row.vote_count ?? 0),
      viewerVoted: Boolean(row.viewer_voted),
    }));
  },
};
