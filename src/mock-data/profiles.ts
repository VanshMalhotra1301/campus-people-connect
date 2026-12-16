import type { StudentProfile, UserProfile } from "@/types";
import { SEEDED_STUDENT_PROFILES } from "./demo-users";

function toLegacyUserProfile(profile: StudentProfile, idx: number): UserProfile {
  const gradients = [
    "from-rose-500 to-violet-600",
    "from-pink-500 to-rose-400",
    "from-violet-500 to-fuchsia-500",
    "from-rose-400 to-amber-400",
    "from-indigo-500 to-rose-500",
  ];

  const intent = profile.socialIntentions.includes("Dating") ||
    profile.socialIntentions.includes("Both")
    ? "Dating & Romance"
    : profile.socialIntentions.includes("Friendship")
      ? "Campus Friends"
      : "Open to Vibes";

  return {
    id: profile.userId,
    name: profile.displayName,
    handle: profile.username,
    age: profile.age ?? 20,
    major: profile.college?.department ?? "Creative Community",
    classYear: profile.college?.academicYear ?? "Student",
    bio: profile.bio,
    avatarUrl: profile.avatarUrl,
    initials: profile.initials,
    accentGradient: gradients[idx % gradients.length] ?? gradients[0]!,
    collegeName: profile.college?.universityName,
    intent,
    interests: [
      ...profile.interests.categories.slice(0, 3),
      ...profile.interests.customHobbies.slice(0, 2),
    ],
    prompts: profile.prompts,
    mutualCount: profile.mutualCount,
    vibeScore: profile.vibeScore,
    isOnline: profile.isOnline,
  };
}

export const CURRENT_USER_PROFILE: UserProfile = toLegacyUserProfile(
  SEEDED_STUDENT_PROFILES[0]!,
  0,
);

export const SUGGESTED_PROFILES: UserProfile[] = SEEDED_STUDENT_PROFILES.slice(
  1,
  9,
).map((profile, idx) => toLegacyUserProfile(profile, idx + 1));
