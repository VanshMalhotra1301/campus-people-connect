import { describe, expect, it } from "vitest";
import {
  DEFAULT_PRIVACY_SETTINGS,
  DEFAULT_USER_PREFERENCES,
} from "@/config/profile-options";
import {
  buildExportDataPayload,
  canAccessDating,
  evaluatePasswordStrength,
  hashPassword,
  projectPublicProfile,
  sanitizeProfilePatch,
  verifyPassword,
} from "@/lib/security";
import { SEEDED_STUDENT_PROFILES } from "@/mock-data/demo-users";

describe("Security, Privacy Projection & Password Hashing", () => {
  it("hashes and verifies passwords without storing plaintext", async () => {
    const { hash, salt } = await hashPassword("VybeSecret99");
    expect(hash).not.toBe("VybeSecret99");
    expect(hash.length).toBeGreaterThan(10);
    expect(await verifyPassword("VybeSecret99", hash, salt)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash, salt)).toBe(false);
  });

  it("evaluates password strength levels accurately", () => {
    expect(evaluatePasswordStrength("abc").score).toBe(1);
    expect(evaluatePasswordStrength("Abcdef12").score).toBe(3);
    expect(evaluatePasswordStrength("Abcdef12!").score).toBe(4);
  });

  it("strips forbidden role and account fields in sanitizeProfilePatch", () => {
    const patched = sanitizeProfilePatch({
      displayName: "New Name",
      role: "moderator",
      userId: "hijack",
      email: "evil@example.com",
      passwordHash: "override",
    });

    expect(patched.displayName).toBe("New Name");
    expect("role" in patched).toBe(false);
    expect("userId" in patched).toBe(false);
    expect("email" in patched).toBe(false);
    expect("passwordHash" in patched).toBe(false);
  });

  it("respects privacy visibility controls and never exposes private fields", () => {
    const sample = SEEDED_STUDENT_PROFILES[0]!;
    const projected = projectPublicProfile(
      sample,
      {
        ...DEFAULT_PRIVACY_SETTINGS,
        bioVisibility: "hidden",
        collegeVisibility: "connections",
        interestsVisibility: "hidden",
        showOnlineStatus: false,
        showActivityStatus: false,
        datingDiscoveryVisible: false,
      },
      { viewerUserId: "someone-else", isConnection: false },
    );

    expect(projected.bio).toBeUndefined();
    expect(projected.college).toBeUndefined();
    expect(projected.interests).toBeUndefined();
    expect(projected.isOnline).toBeUndefined();
    expect(projected.mood).toBeUndefined();
    expect(projected.socialIntentions).not.toContain("Dating");
    expect("email" in projected).toBe(false);

    // Owner always sees their own fields
    const ownerView = projectPublicProfile(
      sample,
      {
        ...DEFAULT_PRIVACY_SETTINGS,
        profileVisibility: "hidden",
      },
      { viewerUserId: sample.userId },
    );
    expect(ownerView.isHiddenByPrivacy).toBe(false);
    expect(ownerView.bio).toBe(sample.bio);
  });

  it("enforces 18+ self-declaration for dating access and strips secrets from data export", () => {
    const baseConsent = {
      ageConfirmed18Plus: false,
      termsAccepted: true,
      privacyPolicyAccepted: true,
      datingOptIn: true,
      acceptedAt: new Date().toISOString(),
    };
    const prefs = {
      ...DEFAULT_USER_PREFERENCES,
      datingDiscoveryEnabled: true,
    };

    expect(canAccessDating(baseConsent, prefs)).toBe(false);
    expect(
      canAccessDating({ ...baseConsent, ageConfirmed18Plus: true }, prefs),
    ).toBe(true);

    const sample = SEEDED_STUDENT_PROFILES[0]!;
    const exported = buildExportDataPayload({
      profile: sample,
      privateProfile: {
        userId: sample.userId,
        email: "nadia.brooks@gmail.com",
        ageConfirmed18Plus: true,
        preferences: prefs,
        privacySettings: DEFAULT_PRIVACY_SETTINGS,
        consents: { ...baseConsent, ageConfirmed18Plus: true },
        blockedUserIds: [],
        accountStatus: "active",
      },
      exportedAt: "2026-10-10T00:00:00.000Z",
    });

    expect(exported.account.email).toBe("nadia.brooks@gmail.com");
    expect(JSON.stringify(exported)).not.toContain("passwordHash");
  });
});
