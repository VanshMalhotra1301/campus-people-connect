import { describe, expect, it } from "vitest";
import { DEFAULT_USER_PREFERENCES } from "@/config/profile-options";
import { calculateProfileCompletion } from "@/features/profiles/profile-completion";
import { SEEDED_STUDENT_PROFILES } from "@/mock-data/demo-users";

describe("Profile Completion Engine", () => {
  it("calculates 100% for a fully populated profile", () => {
    const completeProfile = SEEDED_STUDENT_PROFILES[0]!;
    const result = calculateProfileCompletion(completeProfile, {
      ...DEFAULT_USER_PREFERENCES,
      datingDiscoveryEnabled: true,
    });

    expect(result.percentage).toBe(100);
    expect(result.missingSections).toHaveLength(0);
    expect(result.completedSections).toHaveLength(7);
  });

  it("identifies missing sections and suggestions for sparse profiles", () => {
    const sparse = {
      ...SEEDED_STUDENT_PROFILES[0]!,
      avatarUrl: "",
      bio: "",
      interests: { categories: [], customHobbies: [] },
      age: undefined,
      gender: undefined,
      pronouns: undefined,
      languages: [],
      prompts: [],
      gallery: [],
      profileTheme: undefined,
      pinnedSong: undefined,
      favoriteMusic: undefined,
      socialLinks: {},
      socialIntentions: [],
    };

    const result = calculateProfileCompletion(sparse);
    expect(result.percentage).toBe(0);
    expect(result.missingSections).toHaveLength(7);
    expect(result.suggestions.length).toBe(7);
  });
});
