import { PROFILE_COMPLETION_WEIGHTS } from "@/config/profile-options";
import { SITE_CONFIG } from "@/config/site";
import type {
  ProfileCompletionResult,
  StudentProfile,
  UserPreferences,
} from "@/types";

export interface CompletionWeightsConfig {
  avatar: number;
  bio: number;
  interests: number;
  personalInfo: number;
  prompts: number;
  gallery: number;
  socialPreferences: number;
}

export function calculateProfileCompletion(
  profile: StudentProfile,
  preferences?: UserPreferences,
  weights: CompletionWeightsConfig = PROFILE_COMPLETION_WEIGHTS,
): ProfileCompletionResult {
  const hasAvatar = Boolean(profile.avatarUrl && profile.avatarUrl.trim().length > 0);
  const hasBio = Boolean(profile.bio && profile.bio.trim().length >= 16);
  const hasInterests =
    profile.interests.categories.length + profile.interests.customHobbies.length >= 2;
  const hasPersonalInfo = Boolean(
    profile.age || profile.gender || profile.pronouns || profile.languages.length > 0,
  );
  const hasPrompts = profile.prompts.some((p) => p.answer.trim().length >= 4);
  const hasThemeOrMusic = Boolean(
    profile.profileTheme ||
      profile.socialLinks?.theme ||
      profile.pinnedSong ||
      profile.favoriteMusic ||
      profile.gallery.length >= 1,
  );
  const hasSocialPreferences = Boolean(
    profile.socialIntentions.length >= 1 &&
      (!preferences ||
        preferences.datingDiscoveryEnabled ||
        preferences.friendshipDiscoveryEnabled),
  );

  const sectionChecks = [
    {
      key: "avatar",
      label: "Avatar style",
      weight: weights.avatar,
      complete: hasAvatar,
      suggestion: "Choose a custom SVG avatar emblem and gradient aura.",
      href: SITE_CONFIG.routes.profileEdit,
    },
    {
      key: "bio",
      label: "Biography",
      weight: weights.bio,
      complete: hasBio,
      suggestion: "Write a short bio (16+ characters) introducing your vibe.",
      href: SITE_CONFIG.routes.profileEdit,
    },
    {
      key: "interests",
      label: "Interests & hobbies",
      weight: weights.interests,
      complete: hasInterests,
      suggestion: "Pick at least 2 interests or custom hobbies.",
      href: SITE_CONFIG.routes.profileEdit,
    },
    {
      key: "personalInfo",
      label: "Personal info",
      weight: weights.personalInfo,
      complete: hasPersonalInfo,
      suggestion: "Add your age (with privacy toggle), pronouns, or languages.",
      href: SITE_CONFIG.routes.profileEdit,
    },
    {
      key: "prompts",
      label: "Profile prompts",
      weight: weights.prompts,
      complete: hasPrompts,
      suggestion: "Answer at least one profile prompt to spark conversations.",
      href: SITE_CONFIG.routes.profileEdit,
    },
    {
      key: "gallery",
      label: "Profile theme & music",
      weight: weights.gallery,
      complete: hasThemeOrMusic,
      suggestion: "Pick a profile card theme or pinned track to show your vibe.",
      href: SITE_CONFIG.routes.profileEdit,
    },
    {
      key: "socialPreferences",
      label: "Social intentions",
      weight: weights.socialPreferences,
      complete: hasSocialPreferences,
      suggestion: "Choose your social intentions and discovery visibility.",
      href: SITE_CONFIG.routes.privacySettings,
    },
  ];

  const totalWeight = sectionChecks.reduce((acc, s) => acc + s.weight, 0);
  const earnedWeight = sectionChecks.reduce(
    (acc, s) => acc + (s.complete ? s.weight : 0),
    0,
  );
  const percentage =
    totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;

  return {
    percentage,
    completedSections: sectionChecks
      .filter((s) => s.complete)
      .map((s) => s.label),
    missingSections: sectionChecks
      .filter((s) => !s.complete)
      .map((s) => s.label),
    suggestions: sectionChecks
      .filter((s) => !s.complete)
      .map((s) => s.suggestion),
    sectionBreakdown: sectionChecks.map((s) => ({
      key: s.key,
      label: s.label,
      weight: s.weight,
      earned: s.complete ? s.weight : 0,
      complete: s.complete,
      href: s.href,
    })),
  };
}
