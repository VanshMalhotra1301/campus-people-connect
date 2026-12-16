import type {
  PrivateProfile,
  PublicProfileView,
  StudentProfile,
  UserConsents,
  UserPreferences,
  UserPrivacySettings,
  VisibilityLevel,
} from "@/types";

function isVisibleToViewer(
  visibility: VisibilityLevel,
  isOwner: boolean,
  isConnection: boolean,
): boolean {
  if (isOwner) return true;
  if (visibility === "everyone") return true;
  if (visibility === "connections") return isConnection;
  return false;
}

/**
 * Projects a StudentProfile into a safe PublicProfileView by applying
 * UserPrivacySettings and stripping all private account fields
 * (email, password, DOB, private discovery settings).
 */
export function projectPublicProfile(
  profile: StudentProfile,
  privacy: UserPrivacySettings,
  options: {
    viewerUserId?: string | null;
    isConnection?: boolean;
    isBlocked?: boolean;
  } = {},
): PublicProfileView {
  const isOwner = Boolean(
    options.viewerUserId && options.viewerUserId === profile.userId,
  );
  const isConnection = Boolean(options.isConnection);

  if (
    !isOwner &&
    (options.isBlocked ||
      !isVisibleToViewer(privacy.profileVisibility, false, isConnection))
  ) {
    return {
      userId: profile.userId,
      username: profile.username,
      displayName: profile.displayName,
      avatarUrl: profile.avatarUrl,
      avatarObjectPosition: profile.avatarObjectPosition,
      initials: profile.initials,
      personality: {},
      prompts: [],
      languages: [],
      socialIntentions: [],
      gallery: [],
      isHiddenByPrivacy: true,
      datingVisible: false,
      friendshipVisible: false,
      followersCount: profile.followersCount,
      followingCount: profile.followingCount,
      postsCount: profile.postsCount,
    };
  }

  const showBio = isVisibleToViewer(privacy.bioVisibility, isOwner, isConnection);
  const showCollege = isVisibleToViewer(
    privacy.collegeVisibility,
    isOwner,
    isConnection,
  );
  const showInterests = isVisibleToViewer(
    privacy.interestsVisibility,
    isOwner,
    isConnection,
  );
  const showOnline = isOwner || privacy.showOnlineStatus;
  const showActivity = isOwner || privacy.showActivityStatus;

  const filteredIntentions = profile.socialIntentions.filter((intent) => {
    if (isOwner) return true;
    if (intent === "Dating") return privacy.datingDiscoveryVisible;
    if (intent === "Friendship") return privacy.friendshipDiscoveryVisible;
    if (intent === "Both") {
      return (
        privacy.datingDiscoveryVisible || privacy.friendshipDiscoveryVisible
      );
    }
    return true;
  });

  return {
    userId: profile.userId,
    username: profile.username,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl,
    avatarObjectPosition: profile.avatarObjectPosition,
    initials: profile.initials,
    bio: showBio ? profile.bio : undefined,
    age: profile.showAge && profile.age && profile.age >= 18 ? profile.age : undefined,
    gender: profile.gender,
    pronouns: profile.pronouns,
    college: showCollege ? profile.college : undefined,
    interests: showInterests ? profile.interests : undefined,
    personality: profile.personality,
    prompts: profile.prompts,
    favoriteMusic: profile.favoriteMusic,
    favoriteMovies: profile.favoriteMovies,
    favoriteFood: profile.favoriteFood,
    languages: profile.languages,
    socialIntentions: filteredIntentions,
    relationshipStatus: profile.relationshipStatus,
    mood: showActivity ? profile.mood : undefined,
    pinnedSong: profile.pinnedSong,
    profileTheme: profile.profileTheme ?? profile.socialLinks?.theme,
    socialLinks: profile.socialLinks,
    gallery: [],
    isOnline: showOnline ? profile.isOnline : undefined,
    lastActiveLabel: showActivity ? profile.lastActiveLabel : undefined,
    isHiddenByPrivacy: false,
    datingVisible: isOwner ? privacy.datingDiscoveryVisible : privacy.datingDiscoveryVisible,
    friendshipVisible: privacy.friendshipDiscoveryVisible,
    followersCount: profile.followersCount,
    followingCount: profile.followingCount,
    postsCount: profile.postsCount,
  };
}

/**
 * Enforces 18+ adult-only self-declaration before enabling dating discovery.
 */
export function canAccessDating(
  consents: UserConsents,
  preferences: UserPreferences,
): boolean {
  return Boolean(
    consents.ageConfirmed18Plus &&
      consents.datingOptIn &&
      preferences.datingDiscoveryEnabled &&
      preferences.ageRangeMin >= 18,
  );
}

/**
 * Generates a safe data-export payload for GDPR-style user portability prep.
 * Never exports password hashes or internal cryptographic salts.
 */
export function buildExportDataPayload(input: {
  profile: StudentProfile;
  privateProfile: PrivateProfile;
  exportedAt: string;
}) {
  return {
    format: "vybe-user-export-v1",
    exportedAt: input.exportedAt,
    account: {
      userId: input.privateProfile.userId,
      email: input.privateProfile.email,
      username: input.profile.username,
      ageConfirmed18Plus: input.privateProfile.ageConfirmed18Plus,
      accountStatus: input.privateProfile.accountStatus,
      consents: input.privateProfile.consents,
    },
    profile: input.profile,
    preferences: input.privateProfile.preferences,
    privacySettings: input.privateProfile.privacySettings,
    blockedUserIds: input.privateProfile.blockedUserIds,
  };
}
