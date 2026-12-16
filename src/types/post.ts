export type FeedTab = "for-you" | "following" | "confessions" | "events";

export type PostMood = "Campus Life" | "Coffee & Study" | "Late Night" | "Music" | "Event";

export interface PostAuthor {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string;
  initials: string;
  major: string;
  classYear: string;
}

export interface PostMedia {
  url: string;
  alt: string;
  aspectRatio?: "4/3" | "16/9" | "1/1";
}

export interface Post {
  id: string;
  author: PostAuthor;
  content: string;
  locationTag?: string;
  mood: PostMood;
  media?: PostMedia;
  tags: string[];
  likesCount: number;
  commentsCount: number;
  repostsCount: number;
  isLiked?: boolean;
  isBookmarked?: boolean;
  createdAtLabel: string;
  feedCategory: Exclude<FeedTab, "confessions">;
}
