import type {
  AuthResult,
  AuthSession,
  CampusCommunity,
  CampusEvent,
  CampusHighlight,
  Confession,
  ConversationPreview,
  DemoAccountSummary,
  MatchCandidate,
  NotificationItem,
  OnboardingDraft,
  Post,
  PrivateProfile,
  PublicProfileView,
  StoryItem,
  StudentProfile,
  TodaysQuestion,
  TrendingTopic,
  UserBundle,
  UserPreferences,
  UserPrivacySettings,
  UserProfile,
} from "@/types";

export interface IPostRepository {
  getFeedPosts(): Promise<Post[]>;
  getStories(): Promise<StoryItem[]>;
}

export interface IProfileRepository {
  getCurrentProfile(): Promise<UserProfile>;
  getSuggestedProfiles(): Promise<UserProfile[]>;
  getMatchCandidates(): Promise<MatchCandidate[]>;
}

export interface IConfessionRepository {
  getConfessions(): Promise<Confession[]>;
  getTrendingConfessions(): Promise<Confession[]>;
}

export interface ICampusPulseRepository {
  getTrendingTopics(): Promise<TrendingTopic[]>;
  getTodaysQuestion(): Promise<TodaysQuestion>;
  getUpcomingEvents(): Promise<CampusEvent[]>;
  getCampusHighlights(): Promise<CampusHighlight[]>;
  getCommunities(): Promise<CampusCommunity[]>;
  getNotifications(): Promise<NotificationItem[]>;
  getConversations(): Promise<ConversationPreview[]>;
}

export interface IAuthRepository {
  register(input: {
    fullName: string;
    username: string;
    email: string;
    password: string;
    ageConfirmed18Plus: boolean;
    termsAccepted: boolean;
  }): Promise<AuthResult>;
  login(input: {
    identifier: string;
    password: string;
    rememberSession: boolean;
  }): Promise<AuthResult>;
  logout(): Promise<void>;
  getSession(): Promise<AuthSession | null>;
  isEmailAvailable(email: string, excludeUserId?: string): Promise<boolean>;
  isUsernameAvailable(username: string, excludeUserId?: string): Promise<boolean>;
  listDemoAccounts(): Promise<DemoAccountSummary[]>;
  switchDemoAccount(userId: string): Promise<AuthResult>;
}

export interface IStudentProfileRepository {
  getBundleByUserId(userId: string): Promise<UserBundle | null>;
  getPublicProfileByUsername(
    username: string,
    viewerUserId?: string | null,
  ): Promise<PublicProfileView | null>;
  updateOwnProfile(
    session: AuthSession | null,
    targetUserId: string,
    patch: Partial<StudentProfile>,
  ): Promise<StudentProfile>;
  updatePrivacySettings(
    session: AuthSession | null,
    targetUserId: string,
    settings: UserPrivacySettings,
  ): Promise<PrivateProfile>;
  updatePreferences(
    session: AuthSession | null,
    targetUserId: string,
    preferences: UserPreferences,
  ): Promise<PrivateProfile>;
  saveOnboardingDraft(draft: OnboardingDraft): Promise<void>;
  getOnboardingDraft(userId: string): Promise<OnboardingDraft | null>;
}
