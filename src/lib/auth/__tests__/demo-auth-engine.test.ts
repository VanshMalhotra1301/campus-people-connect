import { describe, expect, it } from "vitest";
import {
  DEFAULT_PRIVACY_SETTINGS,
  DEFAULT_USER_PREFERENCES,
} from "@/config/profile-options";
import { createMemoryStorage, DemoAuthEngine } from "@/lib/auth/demo-auth-engine";
import { DEMO_ACCOUNT_PASSWORD } from "@/mock-data/demo-users";

function createTestEngine() {
  const persistent = createMemoryStorage();
  const ephemeral = createMemoryStorage();
  return {
    engine: new DemoAuthEngine(persistent, ephemeral),
    persistent,
    ephemeral,
  };
}

describe("DemoAuthEngine — Phase 2 Auth, Onboarding & Profiles", () => {
  it("registers a new user with an ordinary email and zero email verification", async () => {
    const { engine } = createTestEngine();

    const result = await engine.register({
      fullName: "Taylor Morgan",
      username: "taylorm",
      email: "taylor.morgan@gmail.com",
      password: "Password123",
      confirmPassword: "Password123",
      ageConfirmed18Plus: true,
      termsAccepted: true,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.account.email).toBe("taylor.morgan@gmail.com");
    expect(result.data.account.username).toBe("taylorm");
    expect(result.data.account.onboardingCompleted).toBe(false);
    expect(result.data.account.passwordHash).not.toBe("Password123");
    expect(result.data.session.mode).toBe("demo");
  });

  it("rejects invalid passwords and missing 18+ confirmation", async () => {
    const { engine } = createTestEngine();

    const weakPass = await engine.register({
      fullName: "Taylor Morgan",
      username: "taylorm",
      email: "taylor@gmail.com",
      password: "weak",
      confirmPassword: "weak",
      ageConfirmed18Plus: true,
      termsAccepted: true,
    });
    expect(weakPass.ok).toBe(false);

    const underage = await engine.register({
      fullName: "Taylor Morgan",
      username: "taylorm2",
      email: "taylor2@gmail.com",
      password: "Password123",
      confirmPassword: "Password123",
      ageConfirmed18Plus: false,
      termsAccepted: true,
    });
    expect(underage.ok).toBe(false);
  });

  it("rejects duplicate usernames and duplicate emails", async () => {
    const { engine } = createTestEngine();

    const dupUsername = await engine.register({
      fullName: "Clone User",
      username: "nadiab",
      email: "unique.email@gmail.com",
      password: "Password123",
      confirmPassword: "Password123",
      ageConfirmed18Plus: true,
      termsAccepted: true,
    });
    expect(dupUsername.ok).toBe(false);
    if (!dupUsername.ok) {
      expect(dupUsername.code).toBe("DUPLICATE_USERNAME");
    }

    const dupEmail = await engine.register({
      fullName: "Clone Email",
      username: "uniqueuser99",
      email: "nadia.brooks@gmail.com",
      password: "Password123",
      confirmPassword: "Password123",
      ageConfirmed18Plus: true,
      termsAccepted: true,
    });
    expect(dupEmail.ok).toBe(false);
    if (!dupEmail.ok) {
      expect(dupEmail.code).toBe("DUPLICATE_EMAIL");
    }
  });

  it("logs in using either email or username and persists session", async () => {
    const { persistent, ephemeral, engine } = createTestEngine();

    const emailLogin = await engine.login({
      identifier: "nadia.brooks@gmail.com",
      password: DEMO_ACCOUNT_PASSWORD,
      rememberSession: true,
    });
    expect(emailLogin.ok).toBe(true);

    // Re-instantiate engine over same persistent storage (simulating refresh)
    const reloaded = new DemoAuthEngine(persistent, ephemeral);
    const active = await reloaded.getActiveSession();
    expect(active?.username).toBe("nadiab");

    await reloaded.logout();
    expect(await reloaded.getActiveSession()).toBeNull();

    const usernameLogin = await reloaded.login({
      identifier: "arialin",
      password: DEMO_ACCOUNT_PASSWORD,
      rememberSession: false,
    });
    expect(usernameLogin.ok).toBe(true);
    if (usernameLogin.ok) {
      expect(usernameLogin.data.account.username).toBe("arialin");
    }
  });

  it("persists onboarding progress and completes onboarding with optional college blank", async () => {
    const { persistent, ephemeral, engine } = createTestEngine();
    const reg = await engine.register({
      fullName: "Sam Lee",
      username: "samlee",
      email: "sam.lee@yahoo.com",
      password: "Password123",
      confirmPassword: "Password123",
      ageConfirmed18Plus: true,
      termsAccepted: true,
    });
    expect(reg.ok).toBe(true);
    if (!reg.ok) return;

    const existingDraft = await engine.getOnboardingDraft(reg.data.account.id);
    expect(existingDraft).not.toBeNull();
    if (!existingDraft) return;

    await engine.saveOnboardingDraft({
      ...existingDraft,
      currentStep: 4,
      completedSteps: [1, 2, 3],
      data: {
        ...existingDraft.data,
        bio: "Coffee, indie rock, and late night coding sessions.",
        college: {},
        interests: {
          categories: ["Coding", "Music"],
          customHobbies: ["Vinyl"],
        },
      },
    });

    const restarted = new DemoAuthEngine(persistent, ephemeral);
    const restoredDraft = await restarted.getOnboardingDraft(
      reg.data.account.id,
    );
    expect(restoredDraft?.currentStep).toBe(4);
    expect(restoredDraft?.data.bio).toContain("Coffee");

    const completed = await restarted.completeOnboarding(
      reg.data.session,
      reg.data.account.id,
      {
        ...restoredDraft!.data,
        socialIntentions: ["Dating", "Friendship"],
        preferences: {
          ...DEFAULT_USER_PREFERENCES,
          ageRangeMin: 18,
          ageRangeMax: 25,
          datingDiscoveryEnabled: true,
        },
        privacySettings: {
          ...DEFAULT_PRIVACY_SETTINGS,
          datingDiscoveryVisible: true,
        },
      },
    );

    expect(completed.account.onboardingCompleted).toBe(true);
    expect(completed.profile.college).toEqual({});
    expect(completed.privateProfile.preferences.datingDiscoveryEnabled).toBe(
      true,
    );
  });

  it("enforces ownership checks and blocks editing another user's profile", async () => {
    const { engine } = createTestEngine();
    const login = await engine.login({
      identifier: "nadiab",
      password: DEMO_ACCOUNT_PASSWORD,
      rememberSession: true,
    });
    expect(login.ok).toBe(true);
    if (!login.ok) return;

    await expect(
      engine.updateOwnProfile(login.data.session, "user-aria", {
        bio: "Unauthorized edit",
      }),
    ).rejects.toThrow(/ownership/i);

    const updated = await engine.updateOwnProfile(
      login.data.session,
      login.data.account.id,
      {
        bio: "Updated bio via profile editor test.",
        languages: ["English", "Japanese"],
      },
    );
    expect(updated.profile.bio).toBe("Updated bio via profile editor test.");
    expect(updated.profile.languages).toContain("Japanese");
  });

  it("seeds at least 20 fictional demo accounts and supports soft account deletion", async () => {
    const { engine } = createTestEngine();
    const list = await engine.listDemoAccounts();
    expect(list.length).toBeGreaterThanOrEqual(20);

    const reg = await engine.register({
      fullName: "Temp User",
      username: "tempuser22",
      email: "temp22@gmail.com",
      password: "Password123",
      confirmPassword: "Password123",
      ageConfirmed18Plus: true,
      termsAccepted: true,
    });
    expect(reg.ok).toBe(true);
    if (!reg.ok) return;

    await engine.deleteAccount(reg.data.session, reg.data.account.id);
    expect(await engine.getActiveSession()).toBeNull();
    expect(await engine.getPublicProfileByUsername("tempuser22")).toBeNull();
  });
});
