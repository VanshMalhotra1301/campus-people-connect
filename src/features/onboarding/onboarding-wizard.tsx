"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, CheckCircle2, SkipForward, Sparkles } from "lucide-react";
import { VybeLogo } from "@/components/branding/vybe-logo";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DEFAULT_PRIVACY_SETTINGS,
  DEFAULT_USER_PREFERENCES,
} from "@/config/profile-options";
import { SITE_CONFIG } from "@/config/site";
import { calculateProfileCompletion } from "@/features/profiles/profile-completion";
import { useToast } from "@/hooks/use-toast";
import { usernameSchema } from "@/lib/validation/auth";
import { useAuth } from "@/providers/auth-provider";
import type { OnboardingDraftData } from "@/types";
import {
  StepBasicInfo,
  StepCollegeInfo,
  StepInterests,
  StepPersonalInfo,
  StepPersonality,
} from "./onboarding-steps-basic";
import {
  StepDiscoveryPrefs,
  StepFinish,
  StepPrivacySettings,
  StepProfilePrompts,
  StepSocialIntentions,
} from "./onboarding-steps-prefs";

const STEP_LABELS = [
  "Basic Info",
  "Personal",
  "College",
  "Interests",
  "Personality",
  "Intentions",
  "Prompts",
  "Discovery",
  "Privacy",
  "Finish",
] as const;

export function OnboardingWizard() {
  const router = useRouter();
  const {
    session,
    account,
    profile,
    getOnboardingDraft,
    saveOnboardingDraft,
    completeOnboarding,
    isUsernameAvailable,
  } = useAuth();
  const { toast } = useToast();

  const [step, setStep] = React.useState(1);
  const [completedSteps, setCompletedSteps] = React.useState<number[]>([]);
  const [draft, setDraft] = React.useState<OnboardingDraftData | null>(null);
  const [usernameError, setUsernameError] = React.useState<string | null>(null);
  const [isFinishing, setIsFinishing] = React.useState(false);

  React.useEffect(() => {
    if (!session || !profile) return;
    let active = true;
    void getOnboardingDraft().then((loaded) => {
      if (!active) return;
      if (loaded) {
        setStep(Math.min(10, Math.max(1, loaded.currentStep || 1)));
        setCompletedSteps(loaded.completedSteps);
        setDraft(loaded.data);
      } else {
        setDraft({
          displayName: profile.displayName,
          username: profile.username,
          avatarUrl: profile.avatarUrl,
          avatarMediaId: profile.avatarMediaId,
          avatarObjectPosition: profile.avatarObjectPosition,
          bio: profile.bio,
          age: profile.age,
          showAge: profile.showAge,
          gender: profile.gender,
          pronouns: profile.pronouns,
          college: profile.college ?? {},
          interests: profile.interests,
          personality: profile.personality,
          socialIntentions: profile.socialIntentions,
          prompts: profile.prompts,
          preferences: DEFAULT_USER_PREFERENCES,
          privacySettings: DEFAULT_PRIVACY_SETTINGS,
        });
      }
    });
    return () => {
      active = false;
    };
  }, [session, profile, getOnboardingDraft]);

  const persistDraft = React.useCallback(
    (nextStep: number, nextCompleted: number[], nextData: OnboardingDraftData) => {
      if (!session) return;
      void saveOnboardingDraft({
        userId: session.userId,
        currentStep: nextStep,
        completedSteps: nextCompleted,
        data: nextData,
        updatedAt: new Date().toISOString(),
      });
    },
    [session, saveOnboardingDraft],
  );

  const patchDraft = (patch: Partial<OnboardingDraftData>) => {
    if (!draft) return;
    const nextData = { ...draft, ...patch };
    setDraft(nextData);
    setUsernameError(null);
    persistDraft(step, completedSteps, nextData);
  };

  const handleNext = async () => {
    if (!draft) return;

    if (step === 1) {
      const parsed = usernameSchema.safeParse(draft.username);
      if (!parsed.success) {
        setUsernameError(parsed.error.issues[0]?.message ?? "Invalid username.");
        return;
      }
      if (parsed.data !== profile?.username) {
        const available = await isUsernameAvailable(parsed.data);
        if (!available) {
          setUsernameError("This username is already taken.");
          return;
        }
      }
    }

    const nextCompleted = Array.from(new Set([...completedSteps, step]));
    const nextStep = Math.min(10, step + 1);
    setCompletedSteps(nextCompleted);
    setStep(nextStep);
    persistDraft(nextStep, nextCompleted, draft);
  };

  const handleSkip = () => {
    if (!draft) return;
    const nextStep = Math.min(10, step + 1);
    setStep(nextStep);
    persistDraft(nextStep, completedSteps, draft);
  };

  const handleBack = () => {
    if (!draft || step <= 1) return;
    const prevStep = step - 1;
    setStep(prevStep);
    persistDraft(prevStep, completedSteps, draft);
  };

  const handleFinish = async () => {
    if (!draft) return;
    setIsFinishing(true);
    try {
      await completeOnboarding(draft);
      toast({
        title: "Profile saved!",
        description: "Welcome to VYBE — taking you to your home dashboard.",
        tone: "romance",
      });
      router.push(SITE_CONFIG.routes.home);
    } catch (err) {
      toast({
        title: "Could not complete onboarding",
        description:
          err instanceof Error ? err.message : "Please review step details.",
      });
      setIsFinishing(false);
    }
  };

  if (!draft || !session || !profile) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-12">
        <Skeleton className="h-12 w-48" />
        <Skeleton className="h-96 w-full rounded-3xl" />
      </div>
    );
  }

  const completionPreview = calculateProfileCompletion(
    {
      ...profile,
      displayName: draft.displayName,
      username: draft.username,
      avatarUrl: draft.avatarUrl,
      bio: draft.bio,
      age: draft.age,
      gender: draft.gender,
      pronouns: draft.pronouns,
      college: draft.college,
      interests: draft.interests,
      personality: draft.personality,
      prompts: draft.prompts,
      socialIntentions: draft.socialIntentions,
    },
    draft.preferences,
  );

  const isOptionalStep = step >= 2 && step <= 9;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pb-14">
      <header className="border-b border-[var(--border-subtle)] vybe-glass">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <VybeLogo href="/" size="sm" />
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-[var(--text-muted)] sm:inline">
              Progress saved automatically
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-8 sm:px-6">
        {/* Progress Header */}
        <div className="mb-6 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--accent-rose)]">
              Step {step} of 10 • {STEP_LABELS[step - 1]}
            </span>
            <span className="text-[var(--text-muted)]">
              {Math.round((step / 10) * 100)}% through wizard
            </span>
          </div>
          <div className="grid grid-cols-10 gap-1.5">
            {STEP_LABELS.map((label, idx) => {
              const stepNum = idx + 1;
              const isCurrent = step === stepNum;
              const isPast = step > stepNum || completedSteps.includes(stepNum);
              return (
                <button
                  key={label}
                  type="button"
                  title={label}
                  onClick={() => {
                    if (stepNum <= step || completedSteps.includes(stepNum - 1)) {
                      setStep(stepNum);
                    }
                  }}
                  className="group flex flex-col items-center gap-1 focus-visible:outline-none"
                >
                  <span
                    className={`h-2 w-full rounded-full transition-all ${
                      isCurrent
                        ? "vybe-brand-gradient shadow-[var(--glow-rose)]"
                        : isPast
                          ? "bg-[var(--accent-rose)]/55"
                          : "bg-[var(--bg-surface)]"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Step Content Card */}
        <Card variant="elevated" className="overflow-hidden p-6 sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.18 }}
            >
              {step === 1 ? (
                <StepBasicInfo
                  userId={session.userId}
                  data={draft}
                  onChange={patchDraft}
                  usernameError={usernameError}
                />
              ) : null}
              {step === 2 ? (
                <StepPersonalInfo
                  userId={session.userId}
                  data={draft}
                  onChange={patchDraft}
                />
              ) : null}
              {step === 3 ? (
                <StepCollegeInfo
                  userId={session.userId}
                  data={draft}
                  onChange={patchDraft}
                />
              ) : null}
              {step === 4 ? (
                <StepInterests
                  userId={session.userId}
                  data={draft}
                  onChange={patchDraft}
                />
              ) : null}
              {step === 5 ? (
                <StepPersonality
                  userId={session.userId}
                  data={draft}
                  onChange={patchDraft}
                />
              ) : null}
              {step === 6 ? (
                <StepSocialIntentions
                  data={draft}
                  onChange={patchDraft}
                  ageConfirmed18Plus={account?.consents.ageConfirmed18Plus ?? true}
                />
              ) : null}
              {step === 7 ? (
                <StepProfilePrompts data={draft} onChange={patchDraft} />
              ) : null}
              {step === 8 ? (
                <StepDiscoveryPrefs
                  data={draft}
                  onChange={patchDraft}
                  ageConfirmed18Plus={account?.consents.ageConfirmed18Plus ?? true}
                />
              ) : null}
              {step === 9 ? (
                <StepPrivacySettings
                  data={draft}
                  onChange={patchDraft}
                  ageConfirmed18Plus={account?.consents.ageConfirmed18Plus ?? true}
                />
              ) : null}
              {step === 10 ? (
                <StepFinish
                  displayName={draft.displayName}
                  completionPercent={completionPreview.percentage}
                />
              ) : null}
            </motion.div>
          </AnimatePresence>

          {/* Footer Navigation */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
            <Button
              type="button"
              variant="ghost"
              size="md"
              disabled={step === 1 || isFinishing}
              onClick={handleBack}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Button>

            <div className="flex items-center gap-2.5">
              {isOptionalStep ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={handleSkip}
                >
                  <SkipForward className="h-4 w-4" aria-hidden="true" />
                  Skip step
                </Button>
              ) : null}

              {step < 10 ? (
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => void handleNext()}
                >
                  Continue
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  isLoading={isFinishing}
                  onClick={() => void handleFinish()}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Enter VYBE Home
                </Button>
              )}
            </div>
          </div>
        </Card>

        {step < 10 ? (
          <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[var(--text-muted)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-rose)]" aria-hidden="true" />
            <span>
              Profile completion so far:{" "}
              <strong className="text-[var(--text-primary)]">
                {completionPreview.percentage}%
              </strong>
            </span>
          </div>
        ) : null}
      </main>
    </div>
  );
}
