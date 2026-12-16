import type {
  OptionalCollegeInfo,
  PersonalityTraits,
  PrivateProfile,
  ProfileMedia,
  ProfilePrompt,
  SocialIntention,
  StudentProfile,
  UserAccount,
  UserInterests,
  UserPreferences,
  UserPrivacySettings,
} from "./user";

export interface AuthSession {
  sessionId: string;
  userId: string;
  username: string;
  rememberSession: boolean;
  issuedAt: string;
  expiresAt: string;
  mode: "demo" | "supabase";
}

export type AuthErrorCode =
  | "INVALID_CREDENTIALS"
  | "DUPLICATE_EMAIL"
  | "DUPLICATE_USERNAME"
  | "VALIDATION_ERROR"
  | "UNDERAGE_RESTRICTED"
  | "ACCOUNT_DELETED"
  | "UNAUTHORIZED"
  | "NOT_FOUND";

export type AuthResult<T = { account: UserAccount; session: AuthSession; emailConfirmationPending?: boolean }> =
  | { ok: true; data: T }
  | { ok: false; code: AuthErrorCode; message: string };

export interface DemoAccountSummary {
  userId: string;
  username: string;
  displayName: string;
  email: string;
  avatarUrl: string;
  initials: string;
  collegeName?: string;
  onboardingCompleted: boolean;
}

export interface OnboardingDraftData {
  displayName: string;
  username: string;
  avatarUrl: string;
  avatarMediaId?: string;
  avatarStoragePath?: string;
  avatarObjectPosition?: string;
  bio: string;
  age?: number;
  showAge: boolean;
  gender?: string;
  pronouns?: string;
  college: OptionalCollegeInfo;
  interests: UserInterests;
  personality: PersonalityTraits;
  socialIntentions: SocialIntention[];
  prompts: ProfilePrompt[];
  preferences: UserPreferences;
  privacySettings: UserPrivacySettings;
}

export interface OnboardingDraft {
  userId: string;
  currentStep: number;
  completedSteps: number[];
  data: OnboardingDraftData;
  updatedAt: string;
}

export interface UserBundle {
  account: UserAccount;
  profile: StudentProfile;
  privateProfile: PrivateProfile;
}

export interface ProfileCompletionResult {
  percentage: number;
  completedSections: string[];
  missingSections: string[];
  suggestions: string[];
  sectionBreakdown: Array<{
    key: string;
    label: string;
    weight: number;
    earned: number;
    complete: boolean;
    href: string;
  }>;
}

export interface MediaUploadResult {
  media: ProfileMedia;
  optimized: boolean;
}
