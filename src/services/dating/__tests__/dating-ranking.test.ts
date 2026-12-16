import { describe, expect, it } from "vitest";
import {
  blindMatchAnswerSchema,
  datingPreferencesSchema,
  firstMoveComplimentSchema,
} from "@/lib/validation/dating";
import {
  areMutualAgePreferencesCompatible,
  computeDeterministicCompatibility,
  formatCompatibilityHeadline,
  maskSecretAdmirersList,
} from "@/services/dating/ranking";

describe("Dating Ranking & Validation", () => {
  it("computes deterministic weighted compatibility and human-readable signals", () => {
    const result = computeDeterministicCompatibility({
      viewerInterests: ["Music", "Photography", "Travel", "Coding"],
      candidateInterests: ["Music", "Photography", "Books"],
      viewerIntentions: ["Serious relationship"],
      candidateIntentions: ["Serious relationship", "Friendship first"],
      viewerHobbies: ["Coffee", "Night owl"],
      candidateHobbies: ["Coffee", "Night owl"],
      viewerPromptCount: 3,
      candidatePromptCount: 2,
      sameCampusOrCohort: true,
      campusLabel: "MIT",
    });

    expect(result.sharedInterests).toEqual(["Music", "Photography"]);
    expect(result.hasEnoughSignals).toBe(true);
    expect(result.score).toBe(70);
    expect(result.signals.some((s) => s.label.includes("2 shared interests"))).toBe(true);
    expect(result.signals.some((s) => s.label === "Similar relationship intentions")).toBe(true);
  });

  it("shows 'Still discovering your vibe' when profile data is sparse", () => {
    const sparse = computeDeterministicCompatibility({
      viewerInterests: ["Music"],
      candidateInterests: ["Gaming"],
      viewerIntentions: ["Dating"],
      candidateIntentions: ["Open to possibilities"],
      viewerHobbies: [],
      candidateHobbies: [],
      viewerPromptCount: 0,
      candidatePromptCount: 0,
      sameCampusOrCohort: false,
    });

    expect(sparse.hasEnoughSignals).toBe(false);
    expect(
      formatCompatibilityHeadline({
        hasEnoughSignals: sparse.hasEnoughSignals,
        signals: sparse.signals,
        sharedInterests: sparse.sharedInterests,
      }),
    ).toBe("Still discovering your vibe");
  });

  it("enforces mutual 18+ age preference bounds strictly", () => {
    expect(
      areMutualAgePreferencesCompatible(21, 19, 25, 22, 20, 24),
    ).toBe(true);
    expect(
      areMutualAgePreferencesCompatible(21, 17, 25, 22, 20, 24),
    ).toBe(false);
    expect(
      areMutualAgePreferencesCompatible(26, 20, 27, 22, 20, 24),
    ).toBe(false);
    expect(
      areMutualAgePreferencesCompatible(21, 18, 25, 17, 18, 25),
    ).toBe(false);
  });

  it("validates dating preference forms and compliment limits", () => {
    const under18Pref = datingPreferencesSchema.safeParse({
      datingEnabled: true,
      friendshipEnabled: true,
      discoveryMode: "dating",
      isPaused: false,
      minimumAge: 17,
      maximumAge: 24,
      relationshipIntentions: ["Serious relationship"],
      preferredColleges: [],
      preferredGraduationYears: [],
      preferredLanguages: [],
      preferredInterests: [],
      prioritizeSharedInterests: true,
      doubleDateReady: false,
    });
    expect(under18Pref.success).toBe(false);

    const invertedRange = datingPreferencesSchema.safeParse({
      datingEnabled: true,
      friendshipEnabled: true,
      discoveryMode: "dating",
      isPaused: false,
      minimumAge: 25,
      maximumAge: 21,
      relationshipIntentions: ["Serious relationship"],
      preferredColleges: [],
      preferredGraduationYears: [],
      preferredLanguages: [],
      preferredInterests: [],
      prioritizeSharedInterests: true,
      doubleDateReady: false,
    });
    expect(invertedRange.success).toBe(false);

    const validNote = firstMoveComplimentSchema.safeParse({
      receiverId: "11111111-1111-4111-8111-111111111111",
      message: "Loved your photography prompt answer!",
      contextSource: "crush_lab",
    });
    expect(validNote.success).toBe(true);

    const shortBlind = blindMatchAnswerSchema.safeParse({
      promptQuestion: "Favorite campus spot?",
      answer: "A",
    });
    expect(shortBlind.success).toBe(false);
  });

  it("generates zero-leak masked secret admirer placeholders", () => {
    const masked = maskSecretAdmirersList(3);
    expect(masked).toHaveLength(3);
    expect(masked[0]).toEqual({
      maskedSlot: "secret-slot-1",
      label: "Campus Admirer #1",
      subtitle: "Identity stays hidden until mutual interest",
    });
  });
});
