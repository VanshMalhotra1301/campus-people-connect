"use client";

import * as React from "react";
import { getDemoAuthEngine } from "@/lib/auth/demo-auth-engine";
import { getActiveBackendMode, type BackendMode } from "@/lib/config/env";
import { buildExportDataPayload } from "@/lib/security";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { supabaseAuthRepository } from "@/repositories/auth/supabase-auth.repository";
import { supabaseProfileRepository } from "@/repositories/profiles/supabase-profile.repository";
import { reportBlockService } from "@/services/moderation/report-block.service";
import type {
  AuthResult,
  AuthSession,
  DemoAccountSummary,
  OnboardingDraft,
  OnboardingDraftData,
  PrivateProfile,
  PublicProfileView,
  StudentProfile,
  UserAccount,
  UserBundle,
  UserPreferences,
  UserPrivacySettings,
} from "@/types";

interface AuthContextValue {
  backendMode: BackendMode;
  isReady: boolean;
  isAuthenticated: boolean;
  session: AuthSession | null;
  account: UserAccount | null;
  profile: StudentProfile | null;
  privateProfile: PrivateProfile | null;
  demoAccounts: DemoAccountSummary[];
  login: (input: {
    identifier: string;
    password: string;
    rememberSession: boolean;
  }) => Promise<AuthResult>;
  signup: (input: {
    fullName: string;
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
    ageConfirmed18Plus: boolean;
    termsAccepted: boolean;
  }) => Promise<AuthResult>;
  logout: () => Promise<void>;
  resetDemoPassword: (input: {
    identifier: string;
    newPassword: string;
    confirmNewPassword: string;
  }) => Promise<AuthResult<{ updatedEmail: string }>>;
  sendSupabasePasswordReset: (
    email: string,
  ) => Promise<{ ok: boolean; message: string }>;
  switchDemoAccount: (userId: string) => Promise<AuthResult>;
  isEmailAvailable: (email: string) => Promise<boolean>;
  isUsernameAvailable: (username: string) => Promise<boolean>;
  getOnboardingDraft: () => Promise<OnboardingDraft | null>;
  saveOnboardingDraft: (draft: OnboardingDraft) => Promise<void>;
  completeOnboarding: (data: OnboardingDraftData) => Promise<UserBundle>;
  updateOwnProfile: (patch: Partial<StudentProfile>) => Promise<UserBundle>;
  updatePrivacyAndPreferences: (input: {
    privacySettings?: UserPrivacySettings;
    preferences?: UserPreferences;
  }) => Promise<UserBundle>;
  toggleBlockUser: (blockedUserId: string) => Promise<void>;
  exportUserDataJson: () => string | null;
  deleteOwnAccount: () => Promise<void>;
  getPublicProfileByUsername: (
    username: string,
  ) => Promise<PublicProfileView | null>;
  listAllPublicProfiles: () => Promise<PublicProfileView[]>;
  refreshSession: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

async function hydrateMediaInBundle(bundle: UserBundle): Promise<UserBundle> {
  return {
    ...bundle,
    profile: {
      ...bundle.profile,
      gallery: [],
    },
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const backendMode = getActiveBackendMode();
  const [isReady, setIsReady] = React.useState(false);
  const [session, setSession] = React.useState<AuthSession | null>(null);
  const [bundle, setBundle] = React.useState<UserBundle | null>(null);
  const [demoAccounts, setDemoAccounts] = React.useState<DemoAccountSummary[]>(
    [],
  );
  const inFlightBundleRef = React.useRef<Promise<UserBundle | null> | null>(
    null,
  );

  const loadSupabaseBundle = React.useCallback(async (): Promise<UserBundle | null> => {
    if (inFlightBundleRef.current) {
      return inFlightBundleRef.current;
    }

    const task = (async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setSession(null);
          setBundle(null);
          return null;
        }

        const userBundle = await supabaseProfileRepository.getCurrentUserBundle(
          user.id,
          user.email ?? "",
        );

        if (!userBundle || userBundle.account.isDeleted) {
          setSession(null);
          setBundle(null);
          return null;
        }

        setSession({
          sessionId: `sb_${user.id.slice(0, 8)}`,
          userId: user.id,
          username: userBundle.profile.username,
          rememberSession: true,
          issuedAt: user.created_at,
          expiresAt: new Date(
            Date.now() + 7 * 24 * 60 * 60 * 1000,
          ).toISOString(),
          mode: "supabase",
        });
        setBundle(userBundle);
        return userBundle;
      } catch {
        setSession(null);
        setBundle(null);
        return null;
      } finally {
        setIsReady(true);
        inFlightBundleRef.current = null;
      }
    })();

    inFlightBundleRef.current = task;
    return task;
  }, []);

  const refreshSession = React.useCallback(async () => {
    if (backendMode === "supabase") {
      await loadSupabaseBundle();
      return;
    }

    const engine = getDemoAuthEngine();
    const [activeSession, accounts] = await Promise.all([
      engine.getActiveSession(),
      engine.listDemoAccounts(),
    ]);
    setDemoAccounts(accounts);

    if (!activeSession) {
      setSession(null);
      setBundle(null);
      setIsReady(true);
      return;
    }

    const found = await engine.getBundleByUserId(activeSession.userId);
    if (!found) {
      await engine.logout();
      setSession(null);
      setBundle(null);
      setIsReady(true);
      return;
    }

    const hydrated = await hydrateMediaInBundle(found);
    setSession(activeSession);
    setBundle(hydrated);
    setIsReady(true);
  }, [backendMode, loadSupabaseBundle]);

  React.useEffect(() => {
    let cancelled = false;

    if (backendMode === "supabase") {
      const supabase = createSupabaseBrowserClient();
      void loadSupabaseBundle();

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, nextSession) => {
        if (cancelled || event === "INITIAL_SESSION") return;
        if (!nextSession?.user) {
          setSession(null);
          setBundle(null);
          setIsReady(true);
          return;
        }
        void loadSupabaseBundle();
      });

      return () => {
        cancelled = true;
        subscription.unsubscribe();
      };
    }

    const engine = getDemoAuthEngine();
    Promise.all([engine.getActiveSession(), engine.listDemoAccounts()]).then(
      async ([activeSession, accounts]) => {
        if (cancelled) return;
        setDemoAccounts(accounts);

        if (!activeSession) {
          setSession(null);
          setBundle(null);
          setIsReady(true);
          return;
        }

        const found = await engine.getBundleByUserId(activeSession.userId);
        if (cancelled) return;
        if (!found) {
          await engine.logout();
          setSession(null);
          setBundle(null);
          setIsReady(true);
          return;
        }

        const hydrated = await hydrateMediaInBundle(found);
        if (cancelled) return;
        setSession(activeSession);
        setBundle(hydrated);
        setIsReady(true);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [backendMode, loadSupabaseBundle]);

  const login = React.useCallback(
    async (input: {
      identifier: string;
      password: string;
      rememberSession: boolean;
    }): Promise<AuthResult> => {
      if (backendMode === "supabase") {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            identifier: input.identifier,
            password: input.password,
          }),
        });

        const payload = (await res.json()) as {
          ok: boolean;
          userId?: string;
          email?: string;
          username?: string;
          fullName?: string;
          message?: string;
        };

        if (!res.ok || !payload.ok || !payload.userId) {
          return {
            ok: false,
            code: "INVALID_CREDENTIALS",
            message: payload.message ?? "Invalid login credentials.",
          };
        }

        const loaded = await loadSupabaseBundle();
        const resolvedUsername =
          loaded?.profile.username ||
          payload.username ||
          input.identifier.split("@")[0] ||
          "member";
        const resolvedFullName =
          loaded?.account.fullName || payload.fullName || "VYBE Member";
        const resolvedEmail =
          loaded?.account.email || payload.email || input.identifier;

        const nextSess: AuthSession = {
          sessionId: `sb_${payload.userId.slice(0, 8)}`,
          userId: payload.userId,
          username: resolvedUsername,
          rememberSession: true,
          issuedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          mode: "supabase",
        };
        if (loaded) {
          setSession(nextSess);
          setBundle(loaded);
          setIsReady(true);
        }

        const fallbackAccount: UserAccount = loaded?.account ?? {
          id: payload.userId,
          email: resolvedEmail,
          username: resolvedUsername,
          fullName: resolvedFullName,
          passwordHash: "supabase-auth-managed",
          passwordSalt: "",
          role: "student",
          consents: {
            ageConfirmed18Plus: true,
            termsAccepted: true,
            privacyPolicyAccepted: true,
            datingOptIn: false,
            acceptedAt: new Date().toISOString(),
          },
          onboardingCompleted: true,
          onboardingStep: 1,
          isDeleted: false,
          blockedUserIds: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        return {
          ok: true,
          data: { account: fallbackAccount, session: nextSess },
        };
      }

      const result = await getDemoAuthEngine().login(input);
      if (result.ok) {
        await refreshSession();
      }
      return result;
    },
    [backendMode, loadSupabaseBundle, refreshSession],
  );

  const signup = React.useCallback(
    async (input: {
      fullName: string;
      username: string;
      email: string;
      password: string;
      confirmPassword: string;
      ageConfirmed18Plus: boolean;
      termsAccepted: boolean;
    }): Promise<AuthResult> => {
      if (backendMode === "supabase") {
        const available = await supabaseAuthRepository.checkUsernameAvailable(
          input.username,
        );
        if (!available) {
          return {
            ok: false,
            code: "DUPLICATE_USERNAME",
            message: "That username is already taken. Choose another handle.",
          };
        }

        const { data, error } = await supabaseAuthRepository.signUpWithEmail({
          fullName: input.fullName,
          username: input.username,
          email: input.email,
          password: input.password,
          ageConfirmed18Plus: input.ageConfirmed18Plus,
          termsAccepted: input.termsAccepted,
        });

        if (error || !data.user) {
          const msg = error?.message ?? "Could not create your account.";
          const isDup = /already registered|already exists/i.test(msg);
          return {
            ok: false,
            code: isDup ? "DUPLICATE_EMAIL" : "VALIDATION_ERROR",
            message: isDup
              ? "An account with this email address already exists."
              : msg,
          };
        }

        if (!data.session) {
          // Email confirmation is still enabled in Supabase Dashboard
          const placeholderAccount: UserAccount = {
            id: data.user.id,
            email: data.user.email ?? input.email,
            username: input.username.trim().toLowerCase(),
            fullName: input.fullName.trim(),
            passwordHash: "supabase-auth-managed",
            passwordSalt: "",
            role: "student",
            consents: {
              ageConfirmed18Plus: input.ageConfirmed18Plus,
              termsAccepted: input.termsAccepted,
              privacyPolicyAccepted: input.termsAccepted,
              datingOptIn: false,
              acceptedAt: new Date().toISOString(),
            },
            onboardingCompleted: false,
            onboardingStep: 1,
            isDeleted: false,
            blockedUserIds: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          const placeholderSess: AuthSession = {
            sessionId: "pending_confirm",
            userId: data.user.id,
            username: placeholderAccount.username,
            rememberSession: true,
            issuedAt: new Date().toISOString(),
            expiresAt: new Date().toISOString(),
            mode: "supabase",
          };

          return {
            ok: true,
            data: {
              account: placeholderAccount,
              session: placeholderSess,
              emailConfirmationPending: true,
            },
          };
        }

        const loaded = await loadSupabaseBundle();

        const nextSess: AuthSession = {
          sessionId: `sb_${data.user.id.slice(0, 8)}`,
          userId: data.user.id,
          username: loaded?.profile.username ?? input.username.toLowerCase(),
          rememberSession: true,
          issuedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          mode: "supabase",
        };

        return {
          ok: true,
          data: {
            account: loaded?.account ?? {
              id: data.user.id,
              email: input.email,
              username: input.username.toLowerCase(),
              fullName: input.fullName,
              passwordHash: "supabase-auth-managed",
              passwordSalt: "",
              role: "student",
              consents: {
                ageConfirmed18Plus: input.ageConfirmed18Plus,
                termsAccepted: true,
                privacyPolicyAccepted: true,
                datingOptIn: false,
                acceptedAt: new Date().toISOString(),
              },
              onboardingCompleted: false,
              onboardingStep: 1,
              isDeleted: false,
              blockedUserIds: [],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            session: nextSess,
            emailConfirmationPending: false,
          },
        };
      }

      const result = await getDemoAuthEngine().register(input);
      if (result.ok) {
        await refreshSession();
      }
      return result;
    },
    [backendMode, loadSupabaseBundle, refreshSession],
  );

  const logout = React.useCallback(async () => {
    if (backendMode === "supabase") {
      await fetch("/api/auth/logout", { method: "POST" });
      await supabaseAuthRepository.signOut();
      setSession(null);
      setBundle(null);
      return;
    }

    await getDemoAuthEngine().logout();
    setSession(null);
    setBundle(null);
  }, [backendMode]);

  const resetDemoPassword = React.useCallback(
    async (input: {
      identifier: string;
      newPassword: string;
      confirmNewPassword: string;
    }) => getDemoAuthEngine().resetDemoPassword(input),
    [],
  );

  const sendSupabasePasswordReset = React.useCallback(async (email: string) => {
    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/reset-password`
        : "http://localhost:3000/auth/reset-password";
    const { error } = await supabaseAuthRepository.sendPasswordResetEmail(
      email,
      redirectTo,
    );
    if (error) {
      return { ok: false, message: error.message };
    }
    return {
      ok: true,
      message:
        "If an account exists for that email address, password recovery instructions have been sent.",
    };
  }, []);

  const switchDemoAccount = React.useCallback(
    async (userId: string): Promise<AuthResult> => {
      if (backendMode === "supabase") {
        return {
          ok: false,
          code: "UNAUTHORIZED",
          message: "Demo account switching is disabled in Supabase mode.",
        };
      }
      const result = await getDemoAuthEngine().switchDemoAccount(userId);
      if (result.ok) {
        await refreshSession();
      }
      return result;
    },
    [backendMode, refreshSession],
  );

  const isEmailAvailable = React.useCallback(
    async (email: string) => {
      if (backendMode === "supabase") {
        // Never enumerate emails publicly in production Supabase mode
        return true;
      }
      return getDemoAuthEngine().isEmailAvailable(email, session?.userId);
    },
    [backendMode, session?.userId],
  );

  const isUsernameAvailable = React.useCallback(
    async (username: string) => {
      if (backendMode === "supabase") {
        if (bundle?.profile.username.toLowerCase() === username.trim().toLowerCase()) {
          return true;
        }
        return supabaseAuthRepository.checkUsernameAvailable(username);
      }
      return getDemoAuthEngine().isUsernameAvailable(username, session?.userId);
    },
    [backendMode, bundle?.profile.username, session?.userId],
  );

  const getOnboardingDraft = React.useCallback(async () => {
    if (!session) return null;
    if (backendMode === "supabase") {
      if (!bundle) return null;
      return {
        userId: bundle.profile.userId,
        currentStep: bundle.account.onboardingStep || 1,
        completedSteps: [],
        data: {
          displayName: bundle.profile.displayName,
          username: bundle.profile.username,
          avatarUrl: bundle.profile.avatarUrl,
          avatarStoragePath: bundle.profile.avatarStoragePath,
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
        },
        updatedAt: bundle.account.updatedAt,
      };
    }
    return getDemoAuthEngine().getOnboardingDraft(session.userId);
  }, [backendMode, bundle, session]);

  const saveOnboardingDraft = React.useCallback(
    async (draft: OnboardingDraft) => {
      if (backendMode === "supabase") {
        // Onboarding completion commits atomically to Postgres
        return;
      }
      await getDemoAuthEngine().saveOnboardingDraft(draft);
    },
    [backendMode],
  );

  const completeOnboarding = React.useCallback(
    async (data: OnboardingDraftData) => {
      if (!session || !bundle) throw new Error("Not authenticated.");
      if (backendMode === "supabase") {
        await supabaseProfileRepository.completeOnboarding(
          session.userId,
          data,
          bundle.account.consents.ageConfirmed18Plus,
        );
        await refreshSession();
        const refreshed = await supabaseProfileRepository.getCurrentUserBundle(
          session.userId,
          bundle.account.email,
        );
        if (!refreshed) throw new Error("Could not load updated profile.");
        return refreshed;
      }
      const updated = await getDemoAuthEngine().completeOnboarding(
        session,
        session.userId,
        data,
      );
      await refreshSession();
      return updated;
    },
    [backendMode, bundle, session, refreshSession],
  );

  const updateOwnProfile = React.useCallback(
    async (patch: Partial<StudentProfile>) => {
      if (!session || !bundle) throw new Error("Not authenticated.");
      if (backendMode === "supabase") {
        await supabaseProfileRepository.updateOwnProfile(session.userId, patch);
        await refreshSession();
        const refreshed = await supabaseProfileRepository.getCurrentUserBundle(
          session.userId,
          bundle.account.email,
        );
        if (!refreshed) throw new Error("Could not load updated profile.");
        return refreshed;
      }
      const updated = await getDemoAuthEngine().updateOwnProfile(
        session,
        session.userId,
        patch,
      );
      await refreshSession();
      return updated;
    },
    [backendMode, bundle, session, refreshSession],
  );

  const updatePrivacyAndPreferences = React.useCallback(
    async (input: {
      privacySettings?: UserPrivacySettings;
      preferences?: UserPreferences;
    }) => {
      if (!session || !bundle) throw new Error("Not authenticated.");
      if (backendMode === "supabase") {
        await supabaseProfileRepository.updatePrivacyAndPreferences(
          session.userId,
          bundle.account.consents.ageConfirmed18Plus,
          input,
        );
        await refreshSession();
        const refreshed = await supabaseProfileRepository.getCurrentUserBundle(
          session.userId,
          bundle.account.email,
        );
        if (!refreshed) throw new Error("Could not load privacy settings.");
        return refreshed;
      }
      const updated = await getDemoAuthEngine().updatePrivacyAndPreferences(
        session,
        session.userId,
        input,
      );
      await refreshSession();
      return updated;
    },
    [backendMode, bundle, session, refreshSession],
  );

  const toggleBlockUser = React.useCallback(
    async (blockedUserId: string) => {
      if (!session || !bundle) throw new Error("Not authenticated.");
      if (backendMode === "supabase") {
        const currentlyBlocked =
          bundle.privateProfile.blockedUserIds.includes(blockedUserId);
        await reportBlockService.toggleBlock(
          session.userId,
          blockedUserId,
          currentlyBlocked,
        );
        await refreshSession();
        return;
      }
      await getDemoAuthEngine().toggleBlockUser(
        session,
        session.userId,
        blockedUserId,
      );
      await refreshSession();
    },
    [backendMode, bundle, session, refreshSession],
  );

  const exportUserDataJson = React.useCallback(() => {
    if (!bundle) return null;
    const payload = buildExportDataPayload({
      profile: bundle.profile,
      privateProfile: bundle.privateProfile,
      exportedAt: new Date().toISOString(),
    });
    return JSON.stringify(payload, null, 2);
  }, [bundle]);

  const deleteOwnAccount = React.useCallback(async () => {
    if (!session) throw new Error("Not authenticated.");
    if (backendMode === "supabase") {
      const supabase = createSupabaseBrowserClient();
      await supabase.rpc("submit_privacy_request", {
        p_request_type: "account_deletion",
        p_details: "Member submitted account deletion request from Account Settings.",
      });
      await supabase
        .from("private_profiles")
        .update({ account_status: "deletion_requested" })
        .eq("user_id", session.userId);
      await logout();
      return;
    }

    await getDemoAuthEngine().deleteAccount(session, session.userId);
    setSession(null);
    setBundle(null);
    const accounts = await getDemoAuthEngine().listDemoAccounts();
    setDemoAccounts(accounts);
  }, [backendMode, logout, session]);

  const getPublicProfileByUsername = React.useCallback(
    async (username: string) => {
      if (backendMode === "supabase") {
        return supabaseProfileRepository.getPublicProfileByUsername(
          username,
          session?.userId,
        );
      }
      const view = await getDemoAuthEngine().getPublicProfileByUsername(
        username,
        session?.userId,
      );
      if (!view) return null;
      return { ...view, gallery: [] };
    },
    [backendMode, session?.userId],
  );

  const listAllPublicProfiles = React.useCallback(async () => {
    if (backendMode === "supabase") {
      return supabaseProfileRepository.listVisibleProfiles(session?.userId);
    }
    return getDemoAuthEngine().getAllPublicProfiles(session?.userId);
  }, [backendMode, session?.userId]);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      backendMode,
      isReady,
      isAuthenticated: Boolean(session && bundle),
      session,
      account: bundle?.account ?? null,
      profile: bundle?.profile ?? null,
      privateProfile: bundle?.privateProfile ?? null,
      demoAccounts,
      login,
      signup,
      logout,
      resetDemoPassword,
      sendSupabasePasswordReset,
      switchDemoAccount,
      isEmailAvailable,
      isUsernameAvailable,
      getOnboardingDraft,
      saveOnboardingDraft,
      completeOnboarding,
      updateOwnProfile,
      updatePrivacyAndPreferences,
      toggleBlockUser,
      exportUserDataJson,
      deleteOwnAccount,
      getPublicProfileByUsername,
      listAllPublicProfiles,
      refreshSession,
    }),
    [
      backendMode,
      isReady,
      session,
      bundle,
      demoAccounts,
      login,
      signup,
      logout,
      resetDemoPassword,
      sendSupabasePasswordReset,
      switchDemoAccount,
      isEmailAvailable,
      isUsernameAvailable,
      getOnboardingDraft,
      saveOnboardingDraft,
      completeOnboarding,
      updateOwnProfile,
      updatePrivacyAndPreferences,
      toggleBlockUser,
      exportUserDataJson,
      deleteOwnAccount,
      getPublicProfileByUsername,
      listAllPublicProfiles,
      refreshSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
