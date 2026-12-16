export type ClassYear = "Freshman" | "Sophomore" | "Junior" | "Senior" | "Grad";

export type UserRole = "student" | "moderator";

export type VisibilityLevel = "everyone" | "connections" | "hidden";

export type ConnectionIntent =
  | "Dating & Romance"
  | "Campus Friends"
  | "Study & Coffee"
  | "Open to Vibes";

export type SocialIntention =
  | "Dating"
  | "Friendship"
  | "Both"
  | "Meeting new people"
  | "Social networking"
  | "Campus community participation";

export type InterestCategory =
  | "Music"
  | "Movies"
  | "Gaming"
  | "Photography"
  | "Sports"
  | "Fitness"
  | "Travel"
  | "Food"
  | "Books"
  | "Coding"
  | "Art"
  | "Dance"
  | "Fashion"
  | "Technology"
  | "Entrepreneurship"
  | "Anime"
  | "Web series"
  | "Other hobbies";

export interface PersonalityTraits {
  socialEnergy?: "Introvert" | "Extrovert" | "Ambivert";
  beverage?: "Coffee" | "Tea";
  scenery?: "Mountains" | "Beaches";
  chronotype?: "Night owl" | "Early bird";
  pace?: "Chill" | "Adventure";
  screenPick?: "Movies" | "Web series";
  communication?: "Texting" | "Calling";
}

export interface OptionalCollegeInfo {
  collegeName?: string;
  universityName?: string;
  degree?: string;
  department?: string;
  graduationYear?: string;
  academicYear?: ClassYear | string;
}

export interface ProfilePrompt {
  id: string;
  question: string;
  answer: string;
}

export type ProfilePrompts = ProfilePrompt[];

export interface ProfileMedia {
  id: string;
  userId: string;
  kind: "avatar" | "gallery";
  url: string;
  storagePath?: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  objectPosition?: string;
  storageAdapter: "demo-indexeddb" | "seed" | "supabase-storage";
  createdAt: string;
}

export interface UserInterests {
  categories: InterestCategory[];
  customHobbies: string[];
}

export interface UserConsents {
  ageConfirmed18Plus: boolean;
  termsAccepted: boolean;
  privacyPolicyAccepted: boolean;
  datingOptIn: boolean;
  acceptedAt: string;
}

export interface UserPreferences {
  ageRangeMin: number;
  ageRangeMax: number;
  relationshipIntentions: SocialIntention[];
  prioritizeSharedInterests: boolean;
  preferredCollege?: string;
  datingDiscoveryEnabled: boolean;
  friendshipDiscoveryEnabled: boolean;
}

export interface UserPrivacySettings {
  profileVisibility: VisibilityLevel;
  bioVisibility: VisibilityLevel;
  collegeVisibility: VisibilityLevel;
  interestsVisibility: VisibilityLevel;
  datingDiscoveryVisible: boolean;
  friendshipDiscoveryVisible: boolean;
  showOnlineStatus: boolean;
  showActivityStatus: boolean;
  whoCanFollow?: "auto" | "everyone" | "approval_required" | "nobody";
  whoCanSeeStories?: "everyone" | "followers" | "close_friends" | "hidden";
}

export interface SocialLinks {
  instagram?: string;
  spotify?: string;
  githubOrPortfolio?: string;
  theme?: string;
}

export interface User {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  createdAt: string;
}

export interface UserAccount {
  id: string;
  email: string;
  username: string;
  fullName: string;
  passwordHash: string;
  passwordSalt: string;
  role: UserRole;
  consents: UserConsents;
  onboardingCompleted: boolean;
  onboardingStep: number;
  isDeleted: boolean;
  blockedUserIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StudentProfile {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  avatarMediaId?: string;
  avatarStoragePath?: string;
  avatarObjectPosition?: string;
  initials: string;
  bio: string;
  age?: number;
  showAge: boolean;
  gender?: string;
  pronouns?: string;
  college?: OptionalCollegeInfo;
  interests: UserInterests;
  personality: PersonalityTraits;
  prompts: ProfilePrompt[];
  favoriteMusic?: string;
  favoriteMovies?: string;
  favoriteFood?: string;
  languages: string[];
  socialIntentions: SocialIntention[];
  relationshipStatus?: string;
  mood?: string;
  pinnedSong?: string;
  profileTheme?: string;
  socialLinks?: SocialLinks;
  gallery: ProfileMedia[];
  isOnline?: boolean;
  lastActiveLabel?: string;
  mutualCount: number;
  vibeScore?: number;
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
}

export interface PrivateProfile {
  userId: string;
  email: string;
  ageConfirmed18Plus: boolean;
  preferences: UserPreferences;
  privacySettings: UserPrivacySettings;
  consents: UserConsents;
  blockedUserIds: string[];
  accountStatus: "active" | "suspended" | "banned" | "deletion-requested";
}

export interface PublicProfileView {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  avatarObjectPosition?: string;
  initials: string;
  bio?: string;
  age?: number;
  gender?: string;
  pronouns?: string;
  college?: OptionalCollegeInfo;
  interests?: UserInterests;
  personality: PersonalityTraits;
  prompts: ProfilePrompt[];
  favoriteMusic?: string;
  favoriteMovies?: string;
  favoriteFood?: string;
  languages: string[];
  socialIntentions: SocialIntention[];
  relationshipStatus?: string;
  mood?: string;
  pinnedSong?: string;
  profileTheme?: string;
  socialLinks?: SocialLinks;
  gallery: ProfileMedia[];
  isOnline?: boolean;
  lastActiveLabel?: string;
  isHiddenByPrivacy: boolean;
  datingVisible: boolean;
  friendshipVisible: boolean;
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
}

/**
 * Legacy-compatible card projection used across Phase 1 discovery/feed previews.
 */
export interface UserProfile {
  id: string;
  name: string;
  handle: string;
  age: number;
  major: string;
  classYear: ClassYear | string;
  bio: string;
  avatarUrl: string;
  initials: string;
  accentGradient: string;
  collegeName?: string;
  intent: ConnectionIntent;
  interests: string[];
  prompts: ProfilePrompt[];
  mutualCount: number;
  vibeScore?: number;
  isOnline?: boolean;
}
