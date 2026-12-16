import {
  DEFAULT_PRIVACY_SETTINGS,
  DEFAULT_USER_PREFERENCES,
} from "@/config/profile-options";
import {
  assertAccountOwnership,
  canAccessDating,
  hashPassword,
  projectPublicProfile,
  sanitizeProfilePatch,
  verifyPassword,
} from "@/lib/security";
import { getInitials } from "@/lib/utilities/formatters";
import {
  forgotPasswordSchema,
  loginSchema,
  signupSchema,
  usernameSchema,
} from "@/lib/validation/auth";
import { createSeededUserBundles } from "@/mock-data/demo-users";
import type {
  AuthResult,
  AuthSession,
  DemoAccountSummary,
  OnboardingDraft,
  OnboardingDraftData,
  PublicProfileView,
  StudentProfile,
  UserAccount,
  UserBundle,
  UserPreferences,
  UserPrivacySettings,
} from "@/types";

export interface StorageBackend {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function createMemoryStorage(): StorageBackend {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

const USERS_KEY = "vybe_demo_users_v2";
const SESSION_KEY = "vybe_demo_session_v2";
const ONBOARDING_PREFIX = "vybe_demo_onboarding_v2_";

const DEFAULT_AVATARS = [
  "/images/portrait-aria.jpg",
  "/images/portrait-leo.jpg",
  "/images/portrait-maya.jpg",
  "/images/portrait-zayd.jpg",
];

function createEmptyOnboardingData(bundle: UserBundle): OnboardingDraftData {
  return {
    displayName: bundle.profile.displayName,
    username: bundle.profile.username,
    avatarUrl: bundle.profile.avatarUrl,
    avatarMediaId: bundle.profile.avatarMediaId,
    avatarObjectPosition: bundle.profile.avatarObjectPosition,
    bio: bundle.profile.bio,
    age: bundle.profile.age,
    showAge: bundle.profile.showAge,
    gender: bundle.profile.gender,
    pronouns: bundle.profile.pronouns,
    college: bundle.profile.college ?? {},
    interests: bundle.profile.interests,
    personality: bundle.profile.personality,
    socialIntentions: bundle.profile.socialIntentions,
    prompts: bundle.profile.prompts,
    preferences: bundle.privateProfile.preferences,
    privacySettings: bundle.privateProfile.privacySettings,
  };
}

/**
 * Modular Demo Authentication & Profile Engine.
 *
 * Stores salted SHA-256 password hashes (never raw passwords) in browser
 * storage. Clearly separated from production Supabase Auth; intended exclusively
 * for Phase 2 demo mode.
 */
export class DemoAuthEngine {
  private persistentStorage: StorageBackend;
  private ephemeralStorage: StorageBackend;
  private seededBundlesCache: UserBundle[] | null = null;

  constructor(
    persistentStorage?: StorageBackend,
    ephemeralStorage?: StorageBackend,
  ) {
    if (persistentStorage) {
      this.persistentStorage = persistentStorage;
      this.ephemeralStorage = ephemeralStorage ?? persistentStorage;
    } else if (typeof window !== "undefined") {
      this.persistentStorage = window.localStorage;
      this.ephemeralStorage = window.sessionStorage;
    } else {
      const mem = createMemoryStorage();
      this.persistentStorage = mem;
      this.ephemeralStorage = mem;
    }
  }

  private async ensureSeededBundles(): Promise<UserBundle[]> {
    const raw = this.persistentStorage.getItem(USERS_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as UserBundle[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // Fall through to reseed if corrupted
      }
    }

    if (!this.seededBundlesCache) {
      this.seededBundlesCache = await createSeededUserBundles();
    }
    this.persistentStorage.setItem(
      USERS_KEY,
      JSON.stringify(this.seededBundlesCache),
    );
    return this.seededBundlesCache;
  }

  private saveBundles(bundles: UserBundle[]): void {
    this.persistentStorage.setItem(USERS_KEY, JSON.stringify(bundles));
  }

  private createSessionRecord(
    account: UserAccount,
    rememberSession: boolean,
  ): AuthSession {
    const now = Date.now();
    const ttlMs = rememberSession
      ? 14 * 24 * 60 * 60 * 1000
      : 8 * 60 * 60 * 1000;
    const session: AuthSession = {
      sessionId: `sess_${now}_${Math.random().toString(36).slice(2, 8)}`,
      userId: account.id,
      username: account.username,
      rememberSession,
      issuedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + ttlMs).toISOString(),
      mode: "demo",
    };

    if (rememberSession) {
      this.persistentStorage.setItem(SESSION_KEY, JSON.stringify(session));
      this.ephemeralStorage.removeItem(SESSION_KEY);
    } else {
      this.ephemeralStorage.setItem(SESSION_KEY, JSON.stringify(session));
      this.persistentStorage.removeItem(SESSION_KEY);
    }

    return session;
  }

  async getActiveSession(): Promise<AuthSession | null> {
    const raw =
      this.ephemeralStorage.getItem(SESSION_KEY) ??
      this.persistentStorage.getItem(SESSION_KEY);
    if (!raw) return null;

    try {
      const session = JSON.parse(raw) as AuthSession;
      if (new Date(session.expiresAt).getTime() <= Date.now()) {
        await this.logout();
        return null;
      }
      const bundle = await this.getBundleByUserId(session.userId);
      if (!bundle || bundle.account.isDeleted) {
        await this.logout();
        return null;
      }
      return session;
    } catch {
      return null;
    }
  }

  async logout(): Promise<void> {
    this.persistentStorage.removeItem(SESSION_KEY);
    this.ephemeralStorage.removeItem(SESSION_KEY);
  }

  async isEmailAvailable(email: string, excludeUserId?: string): Promise<boolean> {
    const normalized = email.trim().toLowerCase();
    const bundles = await this.ensureSeededBundles();
    return !bundles.some(
      (b) =>
        !b.account.isDeleted &&
        b.account.id !== excludeUserId &&
        b.account.email.toLowerCase() === normalized,
    );
  }

  async isUsernameAvailable(
    username: string,
    excludeUserId?: string,
  ): Promise<boolean> {
    const normalized = username.trim().toLowerCase();
    const bundles = await this.ensureSeededBundles();
    return !bundles.some(
      (b) =>
        !b.account.isDeleted &&
        b.account.id !== excludeUserId &&
        b.account.username.toLowerCase() === normalized,
    );
  }

  async register(input: {
    fullName: string;
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
    ageConfirmed18Plus: boolean;
    termsAccepted: boolean;
  }): Promise<AuthResult> {
    const parsed = signupSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message:
          parsed.error.issues[0]?.message ?? "Please review your registration details.",
      };
    }

    const { fullName, username, email, password, ageConfirmed18Plus } =
      parsed.data;

    if (!(await this.isEmailAvailable(email))) {
      return {
        ok: false,
        code: "DUPLICATE_EMAIL",
        message: "An account with this email address already exists.",
      };
    }

    if (!(await this.isUsernameAvailable(username))) {
      return {
        ok: false,
        code: "DUPLICATE_USERNAME",
        message: "That username is already taken. Try another handle.",
      };
    }

    const bundles = await this.ensureSeededBundles();
    const userId = `user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();
    const { hash, salt } = await hashPassword(password);
    const fallbackAvatar =
      DEFAULT_AVATARS[bundles.length % DEFAULT_AVATARS.length] ??
      "/images/portrait-aria.jpg";

    const newBundle: UserBundle = {
      account: {
        id: userId,
        email,
        username,
        fullName,
        passwordHash: hash,
        passwordSalt: salt,
        role: "student",
        consents: {
          ageConfirmed18Plus,
          termsAccepted: true,
          privacyPolicyAccepted: true,
          datingOptIn: false,
          acceptedAt: nowIso,
        },
        onboardingCompleted: false,
        onboardingStep: 1,
        isDeleted: false,
        blockedUserIds: [],
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      profile: {
        userId,
        username,
        displayName: fullName,
        avatarUrl: fallbackAvatar,
        avatarObjectPosition: "50% 35%",
        initials: getInitials(fullName),
        bio: "",
        showAge: true,
        college: {},
        interests: {
          categories: [],
          customHobbies: [],
        },
        personality: {},
        prompts: [],
        languages: ["English"],
        socialIntentions: ["Friendship", "Meeting new people"],
        gallery: [],
        isOnline: true,
        lastActiveLabel: "Active now",
        mutualCount: 0,
        vibeScore: 88,
      },
      privateProfile: {
        userId,
        email,
        ageConfirmed18Plus,
        preferences: { ...DEFAULT_USER_PREFERENCES },
        privacySettings: { ...DEFAULT_PRIVACY_SETTINGS },
        consents: {
          ageConfirmed18Plus,
          termsAccepted: true,
          privacyPolicyAccepted: true,
          datingOptIn: false,
          acceptedAt: nowIso,
        },
        blockedUserIds: [],
        accountStatus: "active",
      },
    };

    this.saveBundles([newBundle, ...bundles]);
    const session = this.createSessionRecord(newBundle.account, true);

    await this.saveOnboardingDraft({
      userId,
      currentStep: 1,
      completedSteps: [],
      data: createEmptyOnboardingData(newBundle),
      updatedAt: nowIso,
    });

    return {
      ok: true,
      data: {
        account: newBundle.account,
        session,
      },
    };
  }

  async login(input: {
    identifier: string;
    password: string;
    rememberSession: boolean;
  }): Promise<AuthResult> {
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Enter your login details.",
      };
    }

    const identifier = parsed.data.identifier.trim().toLowerCase();
    const bundles = await this.ensureSeededBundles();
    const found = bundles.find(
      (b) =>
        b.account.email.toLowerCase() === identifier ||
        b.account.username.toLowerCase() === identifier,
    );

    if (!found) {
      return {
        ok: false,
        code: "INVALID_CREDENTIALS",
        message: "No account matches that email or username.",
      };
    }

    if (found.account.isDeleted) {
      return {
        ok: false,
        code: "ACCOUNT_DELETED",
        message: "This demo account has been deleted.",
      };
    }

    const valid = await verifyPassword(
      parsed.data.password,
      found.account.passwordHash,
      found.account.passwordSalt,
    );

    if (!valid) {
      return {
        ok: false,
        code: "INVALID_CREDENTIALS",
        message: "Incorrect password. Please try again.",
      };
    }

    const session = this.createSessionRecord(
      found.account,
      parsed.data.rememberSession,
    );

    return {
      ok: true,
      data: {
        account: found.account,
        session,
      },
    };
  }

  async resetDemoPassword(input: {
    identifier: string;
    newPassword: string;
    confirmNewPassword: string;
  }): Promise<AuthResult<{ updatedEmail: string }>> {
    const parsed = forgotPasswordSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid password reset input.",
      };
    }

    const identifier = parsed.data.identifier.trim().toLowerCase();
    const bundles = await this.ensureSeededBundles();
    const targetIdx = bundles.findIndex(
      (b) =>
        !b.account.isDeleted &&
        (b.account.email.toLowerCase() === identifier ||
          b.account.username.toLowerCase() === identifier),
    );

    if (targetIdx === -1) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: "No active account was found with that email or username.",
      };
    }

    const { hash, salt } = await hashPassword(parsed.data.newPassword);
    const target = bundles[targetIdx]!;
    const updated: UserBundle = {
      ...target,
      account: {
        ...target.account,
        passwordHash: hash,
        passwordSalt: salt,
        updatedAt: new Date().toISOString(),
      },
    };

    const next = [...bundles];
    next[targetIdx] = updated;
    this.saveBundles(next);

    return {
      ok: true,
      data: { updatedEmail: updated.account.email },
    };
  }

  async listDemoAccounts(): Promise<DemoAccountSummary[]> {
    const bundles = await this.ensureSeededBundles();
    return bundles
      .filter((b) => !b.account.isDeleted)
      .map((b) => ({
        userId: b.account.id,
        username: b.profile.username,
        displayName: b.profile.displayName,
        email: b.account.email,
        avatarUrl: b.profile.avatarUrl,
        initials: b.profile.initials,
        collegeName: b.profile.college?.universityName,
        onboardingCompleted: b.account.onboardingCompleted,
      }));
  }

  async switchDemoAccount(userId: string): Promise<AuthResult> {
    const bundles = await this.ensureSeededBundles();
    const target = bundles.find(
      (b) => b.account.id === userId && !b.account.isDeleted,
    );

    if (!target) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: "Demo account not found.",
      };
    }

    const session = this.createSessionRecord(target.account, true);
    return {
      ok: true,
      data: {
        account: target.account,
        session,
      },
    };
  }

  async getBundleByUserId(userId: string): Promise<UserBundle | null> {
    const bundles = await this.ensureSeededBundles();
    const bundle = bundles.find(
      (b) => b.account.id === userId && !b.account.isDeleted,
    );
    return bundle ?? null;
  }

  async getAllPublicProfiles(
    viewerUserId?: string | null,
  ): Promise<PublicProfileView[]> {
    const bundles = await this.ensureSeededBundles();
    const viewer = viewerUserId
      ? bundles.find((b) => b.account.id === viewerUserId)
      : undefined;

    return bundles
      .filter((b) => !b.account.isDeleted)
      .map((b) =>
        projectPublicProfile(b.profile, b.privateProfile.privacySettings, {
          viewerUserId,
          isBlocked: Boolean(
            viewer?.privateProfile.blockedUserIds.includes(b.account.id) ||
              b.privateProfile.blockedUserIds.includes(viewerUserId ?? ""),
          ),
        }),
      );
  }

  async getPublicProfileByUsername(
    username: string,
    viewerUserId?: string | null,
  ): Promise<PublicProfileView | null> {
    const normalized = username.trim().toLowerCase();
    const bundles = await this.ensureSeededBundles();
    const target = bundles.find(
      (b) =>
        !b.account.isDeleted && b.profile.username.toLowerCase() === normalized,
    );
    if (!target) return null;

    const viewer = viewerUserId
      ? bundles.find((b) => b.account.id === viewerUserId)
      : undefined;

    return projectPublicProfile(
      target.profile,
      target.privateProfile.privacySettings,
      {
        viewerUserId,
        isBlocked: Boolean(
          viewer?.privateProfile.blockedUserIds.includes(target.account.id) ||
            target.privateProfile.blockedUserIds.includes(viewerUserId ?? ""),
        ),
      },
    );
  }

  async saveOnboardingDraft(draft: OnboardingDraft): Promise<void> {
    this.persistentStorage.setItem(
      `${ONBOARDING_PREFIX}${draft.userId}`,
      JSON.stringify(draft),
    );
  }

  async getOnboardingDraft(userId: string): Promise<OnboardingDraft | null> {
    const raw = this.persistentStorage.getItem(`${ONBOARDING_PREFIX}${userId}`);
    if (raw) {
      try {
        return JSON.parse(raw) as OnboardingDraft;
      } catch {
        // Fallback to building from bundle
      }
    }
    const bundle = await this.getBundleByUserId(userId);
    if (!bundle) return null;
    return {
      userId,
      currentStep: bundle.account.onboardingStep || 1,
      completedSteps: [],
      data: createEmptyOnboardingData(bundle),
      updatedAt: bundle.account.updatedAt,
    };
  }

  async completeOnboarding(
    session: AuthSession | null,
    targetUserId: string,
    data: OnboardingDraftData,
  ): Promise<UserBundle> {
    assertAccountOwnership(session, targetUserId);
    const bundles = await this.ensureSeededBundles();
    const idx = bundles.findIndex((b) => b.account.id === targetUserId);
    if (idx === -1) throw new Error("Account not found.");

    const existing = bundles[idx]!;
    const cleanUsername = usernameSchema.parse(data.username);

    if (
      cleanUsername !== existing.profile.username &&
      !(await this.isUsernameAvailable(cleanUsername, targetUserId))
    ) {
      throw new Error("That username is already taken.");
    }

    const wantsDating =
      data.socialIntentions.includes("Dating") ||
      data.socialIntentions.includes("Both") ||
      data.preferences.datingDiscoveryEnabled;

    const ageConfirmed = existing.account.consents.ageConfirmed18Plus;
    const datingAllowed = ageConfirmed && wantsDating;
    const nowIso = new Date().toISOString();

    const updatedBundle: UserBundle = {
      account: {
        ...existing.account,
        username: cleanUsername,
        fullName: data.displayName.trim() || existing.account.fullName,
        consents: {
          ...existing.account.consents,
          datingOptIn: datingAllowed,
        },
        onboardingCompleted: true,
        onboardingStep: 10,
        updatedAt: nowIso,
      },
      profile: {
        ...existing.profile,
        username: cleanUsername,
        displayName: data.displayName.trim() || existing.profile.displayName,
        initials: getInitials(data.displayName || existing.profile.displayName),
        avatarUrl: data.avatarUrl || existing.profile.avatarUrl,
        avatarMediaId: data.avatarMediaId ?? existing.profile.avatarMediaId,
        avatarObjectPosition:
          data.avatarObjectPosition ?? existing.profile.avatarObjectPosition,
        bio: data.bio.trim(),
        age: data.age && data.age >= 18 ? data.age : existing.profile.age,
        showAge: data.showAge,
        gender: data.gender?.trim() || undefined,
        pronouns: data.pronouns?.trim() || undefined,
        college: data.college,
        interests: data.interests,
        personality: data.personality,
        prompts: data.prompts.filter((p) => p.answer.trim().length > 0),
        socialIntentions:
          data.socialIntentions.length > 0
            ? data.socialIntentions
            : existing.profile.socialIntentions,
      },
      privateProfile: {
        ...existing.privateProfile,
        consents: {
          ...existing.privateProfile.consents,
          datingOptIn: datingAllowed,
        },
        preferences: {
          ...data.preferences,
          ageRangeMin: Math.max(18, data.preferences.ageRangeMin),
          ageRangeMax: Math.max(
            Math.max(18, data.preferences.ageRangeMin),
            data.preferences.ageRangeMax,
          ),
          datingDiscoveryEnabled: canAccessDating(
            { ...existing.account.consents, datingOptIn: datingAllowed },
            { ...data.preferences, datingDiscoveryEnabled: datingAllowed },
          ),
        },
        privacySettings: {
          ...data.privacySettings,
          datingDiscoveryVisible:
            datingAllowed && data.privacySettings.datingDiscoveryVisible,
        },
      },
    };

    const next = [...bundles];
    next[idx] = updatedBundle;
    this.saveBundles(next);
    this.persistentStorage.removeItem(`${ONBOARDING_PREFIX}${targetUserId}`);

    return updatedBundle;
  }

  async updateOwnProfile(
    session: AuthSession | null,
    targetUserId: string,
    patch: Partial<StudentProfile>,
  ): Promise<UserBundle> {
    assertAccountOwnership(session, targetUserId);
    const bundles = await this.ensureSeededBundles();
    const idx = bundles.findIndex((b) => b.account.id === targetUserId);
    if (idx === -1) throw new Error("Account not found.");

    const existing = bundles[idx]!;
    const safePatch = sanitizeProfilePatch(patch as Record<string, unknown>);

    let nextUsername = existing.profile.username;
    if (safePatch.username) {
      nextUsername = usernameSchema.parse(safePatch.username);
      if (
        nextUsername !== existing.profile.username &&
        !(await this.isUsernameAvailable(nextUsername, targetUserId))
      ) {
        throw new Error("That username is already in use.");
      }
    }

    const nextDisplayName =
      safePatch.displayName?.trim() || existing.profile.displayName;
    const nowIso = new Date().toISOString();

    const updatedBundle: UserBundle = {
      ...existing,
      account: {
        ...existing.account,
        username: nextUsername,
        fullName: nextDisplayName,
        updatedAt: nowIso,
      },
      profile: {
        ...existing.profile,
        ...safePatch,
        username: nextUsername,
        displayName: nextDisplayName,
        initials: getInitials(nextDisplayName),
      },
    };

    const next = [...bundles];
    next[idx] = updatedBundle;
    this.saveBundles(next);

    if (session.username !== nextUsername) {
      this.createSessionRecord(updatedBundle.account, session.rememberSession);
    }

    return updatedBundle;
  }

  async updatePrivacyAndPreferences(
    session: AuthSession | null,
    targetUserId: string,
    input: {
      privacySettings?: UserPrivacySettings;
      preferences?: UserPreferences;
    },
  ): Promise<UserBundle> {
    assertAccountOwnership(session, targetUserId);
    const bundles = await this.ensureSeededBundles();
    const idx = bundles.findIndex((b) => b.account.id === targetUserId);
    if (idx === -1) throw new Error("Account not found.");

    const existing = bundles[idx]!;
    const ageOk = existing.account.consents.ageConfirmed18Plus;

    const nextPreferences = input.preferences
      ? {
          ...input.preferences,
          ageRangeMin: Math.max(18, input.preferences.ageRangeMin),
          ageRangeMax: Math.max(
            Math.max(18, input.preferences.ageRangeMin),
            input.preferences.ageRangeMax,
          ),
          datingDiscoveryEnabled:
            ageOk && input.preferences.datingDiscoveryEnabled,
        }
      : existing.privateProfile.preferences;

    const nextPrivacy = input.privacySettings
      ? {
          ...input.privacySettings,
          datingDiscoveryVisible:
            ageOk && input.privacySettings.datingDiscoveryVisible,
        }
      : existing.privateProfile.privacySettings;

    const updatedBundle: UserBundle = {
      ...existing,
      account: {
        ...existing.account,
        consents: {
          ...existing.account.consents,
          datingOptIn:
            ageOk &&
            (nextPreferences.datingDiscoveryEnabled ||
              nextPrivacy.datingDiscoveryVisible),
        },
        updatedAt: new Date().toISOString(),
      },
      privateProfile: {
        ...existing.privateProfile,
        preferences: nextPreferences,
        privacySettings: nextPrivacy,
      },
    };

    const next = [...bundles];
    next[idx] = updatedBundle;
    this.saveBundles(next);
    return updatedBundle;
  }

  async toggleBlockUser(
    session: AuthSession | null,
    targetUserId: string,
    blockedUserId: string,
  ): Promise<UserBundle> {
    assertAccountOwnership(session, targetUserId);
    if (targetUserId === blockedUserId) {
      throw new Error("You cannot block yourself.");
    }

    const bundles = await this.ensureSeededBundles();
    const idx = bundles.findIndex((b) => b.account.id === targetUserId);
    if (idx === -1) throw new Error("Account not found.");

    const existing = bundles[idx]!;
    const currentBlocked = existing.privateProfile.blockedUserIds;
    const isBlocked = currentBlocked.includes(blockedUserId);
    const nextBlocked = isBlocked
      ? currentBlocked.filter((id) => id !== blockedUserId)
      : [...currentBlocked, blockedUserId];

    const updatedBundle: UserBundle = {
      ...existing,
      account: {
        ...existing.account,
        blockedUserIds: nextBlocked,
        updatedAt: new Date().toISOString(),
      },
      privateProfile: {
        ...existing.privateProfile,
        blockedUserIds: nextBlocked,
      },
    };

    const next = [...bundles];
    next[idx] = updatedBundle;
    this.saveBundles(next);
    return updatedBundle;
  }

  async deleteAccount(
    session: AuthSession | null,
    targetUserId: string,
  ): Promise<void> {
    assertAccountOwnership(session, targetUserId);
    const bundles = await this.ensureSeededBundles();
    const idx = bundles.findIndex((b) => b.account.id === targetUserId);
    if (idx === -1) throw new Error("Account not found.");

    const existing = bundles[idx]!;
    const updatedBundle: UserBundle = {
      ...existing,
      account: {
        ...existing.account,
        isDeleted: true,
        updatedAt: new Date().toISOString(),
      },
      privateProfile: {
        ...existing.privateProfile,
        accountStatus: "deletion-requested",
      },
    };

    const next = [...bundles];
    next[idx] = updatedBundle;
    this.saveBundles(next);
    this.persistentStorage.removeItem(`${ONBOARDING_PREFIX}${targetUserId}`);
    await this.logout();
  }
}

let browserEngineSingleton: DemoAuthEngine | null = null;

export function getDemoAuthEngine(): DemoAuthEngine {
  if (typeof window === "undefined") {
    return new DemoAuthEngine();
  }
  if (!browserEngineSingleton) {
    browserEngineSingleton = new DemoAuthEngine();
  }
  return browserEngineSingleton;
}
