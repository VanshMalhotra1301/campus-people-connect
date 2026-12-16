export interface StoryItem {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  avatarUrl: string;
  initials: string;
  accentGradient: string;
  caption: string;
  campusSpot: string;
  postedAtLabel: string;
  hasUnseen: boolean;
  isOwnStory?: boolean;
}
