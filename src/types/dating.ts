import type { CompatibilitySignal } from "./match";
import type { OptionalCollegeInfo, PersonalityTraits, ProfilePrompt } from "./user";

export type DiscoveryMode = "dating" | "friendship" | "both";
export type SwipeActionType = "like" | "pass" | "super_like";
export type MatchStatus = "active" | "unmatched";
export type MatchSource =
  | "swipe"
  | "super_like"
  | "secret_crush"
  | "blind_match"
  | "compliment";
export type ComplimentStatus = "pending" | "accepted" | "dismissed";

export const DATING_INTENTION_OPTIONS = [
  "Serious relationship",
  "Casual dating",
  "Friendship first",
  "Open to possibilities",
  "Not sure yet",
] as const;

export type DatingIntentionOption = (typeof DATING_INTENTION_OPTIONS)[number];

export interface CompatibilityWeights {
  interests: number;
  intentions: number;
  hobbies: number;
  prompts: number;
  academic: number;
}

export interface DatingPreferencesConfig {
  userId: string;
  datingEnabled: boolean;
  friendshipEnabled: boolean;
  discoveryMode: DiscoveryMode;
  isPaused: boolean;
  minimumAge: number;
  maximumAge: number;
  relationshipIntentions: string[];
  preferredColleges: string[];
  preferredGraduationYears: string[];
  preferredLanguages: string[];
  preferredInterests: string[];
  prioritizeSharedInterests: boolean;
  doubleDateReady: boolean;
  ageConfirmed18Plus: boolean;
  datingDiscoveryVisible: boolean;
  updatedAt: string;
}

export interface DatingGalleryPhoto {
  id: string;
  url: string;
  storagePath: string;
  objectPosition: string;
  displayOrder: number;
}

export interface DatingCandidateCard {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  avatarPath?: string | null;
  avatarObjectPosition?: string;
  initials: string;
  age: number | null;
  showAge: boolean;
  gender?: string | null;
  pronouns?: string | null;
  bio: string;
  college: OptionalCollegeInfo | null;
  interests: string[];
  sharedInterests: string[];
  personality: PersonalityTraits;
  favoriteMusic?: string | null;
  favoriteMovies?: string | null;
  favoriteFood?: string | null;
  languages: string[];
  relationshipIntentions: string[];
  pinnedSong?: string | null;
  prompts: ProfilePrompt[];
  gallery: DatingGalleryPhoto[];
  compatibilityScore: number;
  hasEnoughSignals: boolean;
  signals: CompatibilitySignal[];
  doubleDateReady: boolean;
}

export interface DiscoveryFeedResult {
  eligible: boolean;
  reason: "age_18_plus_required" | "dating_disabled" | "dating_paused" | string | null;
  items: DatingCandidateCard[];
  hasMore: boolean;
  nextCursorScore: number | null;
  nextCursorId: string | null;
}

export interface DatingProfileDetailResult {
  profile: DatingCandidateCard;
  isOwnProfile: boolean;
  isMatched: boolean;
  matchId: string | null;
  mySwipeAction: SwipeActionType | null;
  hasSecretCrushSent: boolean;
  datingEligibleTarget: boolean;
}

export interface SwipeActionResult {
  swipeId: string;
  targetId: string;
  actionType: SwipeActionType;
  matched: boolean;
  matchId: string | null;
  matchSource: MatchSource | null;
  matchedProfile: DatingCandidateCard | null;
}

export interface UndoSwipeResult {
  undone: boolean;
  reason?: string;
  targetId?: string;
  previousAction?: SwipeActionType;
  restoredProfile?: DatingCandidateCard | null;
}

export interface ActiveMatchItem {
  matchId: string;
  source: MatchSource;
  status: MatchStatus;
  matchedAt: string;
  profile: DatingCandidateCard;
}

export interface SentSwipeItem {
  swipeId: string;
  actionType: "like" | "super_like";
  createdAt: string;
  isMatched: boolean;
  profile: DatingCandidateCard;
}

export interface MaskedAdmirerSlot {
  maskedSlot: string;
  label: string;
  subtitle: string;
}

export interface SentSecretCrushItem {
  targetId: string;
  status: "pending" | "revealed" | "withdrawn";
  sentAt: string;
  revealedAt: string | null;
  matchId: string | null;
  profile: DatingCandidateCard;
}

export interface RevealedSecretMatchItem {
  matchId: string;
  matchedAt: string;
  profile: DatingCandidateCard;
}

export interface SecretAdmirerSummary {
  pendingAdmirersCount: number;
  maskedAdmirers: MaskedAdmirerSlot[];
  sentCrushes: SentSecretCrushItem[];
  revealedMatches: RevealedSecretMatchItem[];
}

export interface ComplimentItem {
  id: string;
  message: string;
  status: ComplimentStatus;
  contextSource: "discover" | "crush_lab" | "profile";
  createdAt: string;
  profile: DatingCandidateCard;
}

export interface ComplimentsInbox {
  remainingToday: number;
  dailyLimit: number;
  received: ComplimentItem[];
  sent: ComplimentItem[];
}

export interface BlindMatchSessionView {
  sessionId: string;
  mysteryAlias: string;
  promptQuestion: string;
  myAnswer: string | null;
  partnerAnswer: string | null;
  myConsent: boolean;
  partnerConsent: boolean;
  sharedInterestsCount: number;
  status: "active" | "revealed" | "passed";
  revealedAt: string | null;
  matchId: string | null;
  revealedProfile: DatingCandidateCard | null;
}

export interface BlindMatchOverview {
  hasEligibleCandidate: boolean;
  sessions: BlindMatchSessionView[];
}

export interface DiscoveryStreakInfo {
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  weeklyCheckins: number;
}

export interface DailyCrushBatch {
  eligible: boolean;
  reason: string | null;
  rankingBasis: string;
  items: DatingCandidateCard[];
}

export interface VybeNotificationRecord {
  id: string;
  type:
    | "mutual_match"
    | "compliment_received"
    | "secret_reveal"
    | "match_unmatched"
    | "blind_reveal"
    | "like"
    | "confession"
    | "event"
    | "community"
    | "new_follower"
    | "follow_request"
    | "follow_accepted"
    | "post_comment"
    | "comment_reply"
    | "post_mention"
    | "story_reaction"
    | "story_reply"
    | "new_message"
    | "message_request"
    | "message_request_accepted"
    | "circle_invite"
    | "announcement"
    | "moderation_notice"
    | "appeal_update";
  title: string;
  description: string;
  href: string;
  relatedMatchId: string | null;
  relatedUserId: string | null;
  isRead: boolean;
  createdAt: string;
}
