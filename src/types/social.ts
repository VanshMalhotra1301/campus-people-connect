export type ReactionKind = "like" | "love" | "spark" | "laugh" | "hug";

export type SocialFeedSortTab = "for-you" | "following" | "latest" | "trending";

export type PostVisibility = "public" | "connections" | "private";

export type ModerationStatusType = "active" | "under_review" | "removed" | "flagged";

export type ReportTargetType =
  | "post"
  | "comment"
  | "confession"
  | "confession_comment"
  | "profile"
  | "story"
  | "circle"
  | "circle_post"
  | "circle_comment"
  | "event";

export type ReportReasonType =
  | "harassment"
  | "bullying"
  | "spam"
  | "inappropriate"
  | "privacy_violation"
  | "threats"
  | "doxxing"
  | "fake_account"
  | "impersonation"
  | "non_consensual"
  | "other";

export type ConfessionBoardCategory =
  | "All Confessions"
  | "Crush Confessions"
  | "Campus Tea"
  | "Late Night Thoughts"
  | "Unpopular Opinions"
  | "Friendship Problems"
  | "Relationship Stories"
  | "Anonymous Advice";

export interface PollOptionView {
  id: string;
  label: string;
  position: number;
  voteCount: number;
  viewerVoted: boolean;
}

export interface PollView {
  id: string;
  question: string;
  postId?: string;
  confessionId?: string;
  totalVotes: number;
  options: PollOptionView[];
}

export interface SocialPostMediaItem {
  id: string;
  storagePath: string;
  signedUrl: string;
  mimeType: string;
  sizeBytes: number;
  position: number;
}

export interface SocialPostAuthor {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  initials: string;
  collegeName?: string;
  department?: string;
}

export interface SocialPostComment {
  id: string;
  postId: string;
  parentCommentId: string | null;
  content: string;
  createdAt: string;
  author: SocialPostAuthor;
}

export interface SocialPostView {
  id: string;
  author: SocialPostAuthor;
  content: string;
  mood: string;
  locationTag?: string;
  visibility: PostVisibility;
  createdAt: string;
  updatedAt: string;
  media: SocialPostMediaItem[];
  hashtags: string[];
  reactionCounts: Record<ReactionKind, number>;
  totalReactions: number;
  viewerReaction: ReactionKind | null;
  commentsCount: number;
  viewerBookmarked: boolean;
  poll: PollView | null;
}

export interface SocialFeedPage {
  items: SocialPostView[];
  nextCursor: string | null;
  hasMore: boolean;
  followingUnavailable?: boolean;
}

export interface AnonymousConfessionView {
  id: string;
  category: Exclude<ConfessionBoardCategory, "All Confessions">;
  content: string;
  mediaPath: string | null;
  signedMediaUrl: string | null;
  anonymousDisplayName: string;
  campusZone: string | null;
  createdAt: string;
  reactionsCount: number;
  commentsCount: number;
  viewerReaction: ReactionKind | null;
  viewerBookmarked: boolean;
  poll: PollView | null;
}

export interface AnonymousConfessionComment {
  id: string;
  confessionId: string;
  parentCommentId: string | null;
  content: string;
  anonymousDisplayName: string;
  createdAt: string;
}

export interface ConfessionFeedPage {
  items: AnonymousConfessionView[];
  nextCursor: string | null;
  hasMore: boolean;
}
