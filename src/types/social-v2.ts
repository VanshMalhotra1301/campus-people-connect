import type { ReactionKind, ReportReasonType, ReportTargetType } from "./social";

export type WhoCanFollowOption =
  | "auto"
  | "everyone"
  | "approval_required"
  | "nobody";

export type StoryPrivacyOption =
  | "everyone"
  | "followers"
  | "close_friends"
  | "hidden";

export type StoryKind = "thought" | "mood" | "question" | "quote" | "update";

export type StoryBgStyle =
  | "midnight-plum"
  | "velvet-rose"
  | "obsidian-violet"
  | "burgundy-glow"
  | "lavender-dusk"
  | "coral-sunset";

export type StoryFontStyle = "sans" | "display" | "mono" | "serif";
export type StoryTextAlign = "left" | "center";
export type StoryVisibility = "everyone" | "followers" | "close_friends";

export interface FollowRelationshipState {
  isFollowing: boolean;
  isFollowedBy: boolean;
  outgoingRequestStatus: "pending" | null;
  incomingRequestId: string | null;
  isCloseFriend: boolean;
  canViewFullSocialContent: boolean;
  isMatched: boolean;
}

export interface FollowConnectionUser {
  id: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
  bio: string | null;
  collegeName: string | null;
  isFollowing: boolean;
  isFollowedBy: boolean;
  isCloseFriend: boolean;
  followedAt: string;
}

export interface FollowRequestUser {
  requestId: string;
  userId: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
  collegeName?: string | null;
  createdAt: string;
}

export interface FollowSuggestionItem {
  id: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
  bio: string | null;
  collegeName: string | null;
  followersCount: number;
  isPrivate: boolean;
  followsYou: boolean;
  sharedInterestsCount: number;
  requestedByMe: boolean;
}

export interface CloseFriendUser {
  id: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
  collegeName: string | null;
  addedAt: string;
}

export interface TextStorySlide {
  id: string;
  userId: string;
  storyKind: StoryKind;
  textContent: string;
  emojiAccent: string | null;
  bgStyle: StoryBgStyle;
  fontStyle: StoryFontStyle;
  textAlign: StoryTextAlign;
  visibility: StoryVisibility;
  expiresAt: string;
  createdAt: string;
  isViewed: boolean;
  myReaction: string | null;
  viewsCount: number | null;
  reactionsCount: number | null;
  repliesCount: number | null;
}

export interface StoryAuthorGroup {
  userId: string;
  isOwn: boolean;
  username: string;
  displayName: string;
  avatarPath: string | null;
  hasUnseen: boolean;
  latestAt: string;
  stories: TextStorySlide[];
}

export interface StoryViewerEntry {
  viewerId: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
  viewedAt: string;
  reaction: string | null;
}

export interface StoryReplyEntry {
  id: string;
  senderId: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
  content: string;
  createdAt: string;
}

export interface StoryAnalyticsView {
  viewers: StoryViewerEntry[];
  replies: StoryReplyEntry[];
}

export type NotificationCategory = "social" | "dating" | "messaging" | "community";

export interface NotificationPreferenceSettings {
  likesEnabled: boolean;
  commentsEnabled: boolean;
  followersEnabled: boolean;
  matchesEnabled: boolean;
  messagesEnabled: boolean;
  storiesEnabled: boolean;
  communitiesEnabled: boolean;
  eventsEnabled: boolean;
}

export interface NotificationCentreItem {
  id: string;
  type: string;
  category: NotificationCategory;
  title: string;
  description: string;
  href: string;
  isRead: boolean;
  createdAt: string;
  relatedUser: {
    id: string;
    username: string;
    displayName: string;
    avatarPath: string | null;
  } | null;
}

export interface NotificationCentreOverview {
  unreadCount: number;
  items: NotificationCentreItem[];
  preferences: NotificationPreferenceSettings;
}

export type ExploreSearchCategory =
  | "all"
  | "people"
  | "posts"
  | "hashtags"
  | "confessions"
  | "circles"
  | "events"
  | "interests";

export interface ExploreSearchResult {
  people: Array<{
    id: string;
    username: string;
    displayName: string;
    avatarPath: string | null;
    bio: string | null;
    collegeName: string | null;
    followersCount: number;
    isPrivate: boolean;
    isFollowing: boolean;
  }>;
  posts: Array<{
    id: string;
    content: string;
    mood: string;
    createdAt: string;
    authorUsername: string;
    authorDisplayName: string;
    authorAvatarPath: string | null;
    reactionsCount: number;
    commentsCount: number;
  }>;
  hashtags: Array<{ name: string; postCount: number }>;
  confessions: Array<{
    id: string;
    category: string;
    content: string;
    anonymousDisplayName: string;
    createdAt: string;
    reactionsCount: number;
    commentsCount: number;
  }>;
  circles: Array<{
    id: string;
    slug: string;
    name: string;
    category: string;
    description: string;
    themeStyle: StoryBgStyle;
    visibility: "public" | "private";
    membersCount: number;
    postsCount: number;
    isMember: boolean;
  }>;
  events: Array<{
    id: string;
    title: string;
    category: string;
    eventDate: string;
    startTime: string;
    generalVenue: string;
    rsvpCount: number;
    status: string;
  }>;
  interests: Array<{
    id: string;
    name: string;
    category: string;
    memberCount: number;
  }>;
}

export type PersonalActivityKind =
  | "all"
  | "post"
  | "comment"
  | "reaction"
  | "follower"
  | "match"
  | "circle"
  | "story";

export interface PersonalActivityItem {
  id: string;
  kind: Exclude<PersonalActivityKind, "all">;
  title: string;
  summary: string;
  href: string;
  createdAt: string;
}

export type CircleCategory =
  | "Music"
  | "Movies"
  | "Gaming"
  | "Photography"
  | "Fitness"
  | "Food"
  | "Travel"
  | "Books"
  | "Technology"
  | "Coding"
  | "Fashion"
  | "College Life"
  | "Relationships"
  | "General Discussions";

export interface CircleSummary {
  id: string;
  slug: string;
  name: string;
  category: CircleCategory;
  description: string;
  rules: string | null;
  themeStyle: StoryBgStyle;
  visibility: "public" | "private";
  membersCount: number;
  postsCount: number;
  createdBy: string;
  createdAt: string;
  myStatus: "active" | "pending" | "removed" | null;
  myRole: "member" | "moderator" | "admin" | null;
  isModerator?: boolean;
}

export interface CirclePostComment {
  id: string;
  userId: string;
  parentCommentId: string | null;
  content: string;
  createdAt: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarPath: string | null;
}

export interface CirclePostItem {
  id: string;
  userId: string;
  content: string;
  createdAt: string;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatarPath: string | null;
  };
  reactionsCount: number;
  viewerReaction: ReactionKind | null;
  poll: {
    id: string;
    question: string;
    options: Array<{
      id: string;
      label: string;
      voteCount: number;
      viewerVoted: boolean;
    }>;
  } | null;
  comments: CirclePostComment[];
}

export interface CircleDetailView {
  restricted: boolean;
  circle: CircleSummary;
  members: Array<{
    userId: string;
    username: string;
    displayName: string;
    avatarPath: string | null;
    role: "member" | "moderator" | "admin";
    joinedAt: string;
  }>;
  pendingMembers: Array<{
    userId: string;
    username: string;
    displayName: string;
    avatarPath: string | null;
    requestedAt: string;
  }>;
  posts: CirclePostItem[];
}

export type CampusEventCategory =
  | "Social Mixer"
  | "Music & Arts"
  | "Coffee & Study"
  | "Sports & Fitness"
  | "Tech & Builder"
  | "Food & Hangout"
  | "Film & Culture"
  | "Community Meetup";

export interface CampusEventRecord {
  id: string;
  organizerId: string;
  organizerUsername: string;
  organizerDisplayName: string;
  organizerAvatarPath: string | null;
  title: string;
  description: string;
  category: CampusEventCategory;
  eventDate: string;
  startTime: string;
  endTime: string | null;
  generalVenue: string;
  visibility: "public" | "followers" | "circle";
  circleId: string | null;
  participantLimit: number | null;
  rsvpCount: number;
  status: "scheduled" | "cancelled" | "completed";
  myRsvp: "going" | "interested" | "withdrawn" | null;
  isOrganizer: boolean;
  createdAt: string;
}

export interface CampusEventAttendee {
  userId: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
  status: "going" | "interested";
}

export interface SubmittedReportSummary {
  id: string;
  targetType: ReportTargetType;
  reason: ReportReasonType;
  status: string;
  createdAt: string;
}
