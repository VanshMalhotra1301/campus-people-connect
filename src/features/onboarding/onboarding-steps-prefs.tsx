"use client";

import * as React from "react";
import { motion } from "motion/react";
import { Check, Heart, Plus, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  CURATED_PROFILE_PROMPTS,
  SOCIAL_INTENTIONS,
} from "@/config/profile-options";
import { cn } from "@/lib/utilities/cn";
import type {
  OnboardingDraftData,
  SocialIntention,
  VisibilityLevel,
} from "@/types";

interface StepProps {
  data: OnboardingDraftData;
  onChange: (patch: Partial<OnboardingDraftData>) => void;
  ageConfirmed18Plus?: boolean;
}

export function StepSocialIntentions({
  data,
  onChange,
  ageConfirmed18Plus = true,
}: StepProps) {
  const toggleIntention = (value: SocialIntention) => {
    const exists = data.socialIntentions.includes(value);
    const next = exists
      ? data.socialIntentions.filter((i) => i !== value)
      : [...data.socialIntentions, value];

    const hasDating =
      next.includes("Dating") || next.includes("Both");

    onChange({
      socialIntentions: next,
      preferences: {
        ...data.preferences,
        relationshipIntentions: next,
        datingDiscoveryEnabled: hasDating && ageConfirmed18Plus,
      },
      privacySettings: {
        ...data.privacySettings,
        datingDiscoveryVisible: hasDating && ageConfirmed18Plus,
      },
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          What brings you to VYBE?
        </h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Dating discovery is strictly opt-in for 18+ users. Select one or more
          intentions.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {SOCIAL_INTENTIONS.map((item) => {
          const selected = data.socialIntentions.includes(item.value);
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => toggleIntention(item.value)}
              className={cn(
                "flex cursor-pointer flex-col items-start justify-between rounded-2xl border p-4 text-left transition-all",
                selected
                  ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/80 shadow-[var(--glow-rose)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 hover:border-[var(--border-default)]",
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {item.value}
                </span>
                {item.requiresAdultDatingOptIn ? (
                  <Badge variant="romantic">18+ Opt-in</Badge>
                ) : null}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {item.description}
              </p>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/55 p-4">
        <div className="pr-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <Heart className="h-3.5 w-3.5 text-[var(--accent-rose)]" aria-hidden="true" />
            Opt in to 18+ Dating Discovery
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
            Only adults (18+) who opt in can appear in or browse dating cards.
          </p>
        </div>
        <Switch
          disabled={!ageConfirmed18Plus}
          checked={data.preferences.datingDiscoveryEnabled}
          onCheckedChange={(checked) =>
            onChange({
              preferences: {
                ...data.preferences,
                datingDiscoveryEnabled: checked && ageConfirmed18Plus,
              },
              privacySettings: {
                ...data.privacySettings,
                datingDiscoveryVisible: checked && ageConfirmed18Plus,
              },
            })
          }
          aria-label="Opt in to 18+ dating discovery"
        />
      </div>
    </div>
  );
}

export function StepProfilePrompts({ data, onChange }: StepProps) {
  const [selectedPrompt, setSelectedPrompt] = React.useState(
    CURATED_PROFILE_PROMPTS[0]!,
  );
  const [answerDraft, setAnswerDraft] = React.useState("");

  const addPrompt = () => {
    const trimmed = answerDraft.trim();
    if (!trimmed) return;
    const withoutDuplicate = data.prompts.filter(
      (p) => p.question !== selectedPrompt,
    );
    onChange({
      prompts: [
        ...withoutDuplicate,
        {
          id: `prompt-${Date.now()}`,
          question: selectedPrompt,
          answer: trimmed,
        },
      ],
    });
    setAnswerDraft("");
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Answer profile prompts
        </h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Prompts make first messages effortless. Answer as many as you want.
        </p>
      </div>

      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 p-4">
        <div className="space-y-1.5">
          <Label htmlFor="ob-prompt-select">Choose a prompt</Label>
          <select
            id="ob-prompt-select"
            value={selectedPrompt}
            onChange={(e) => setSelectedPrompt(e.target.value)}
            className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-rose)]"
          >
            {CURATED_PROFILE_PROMPTS.map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="ob-prompt-answer">Your answer</Label>
          <Textarea
            id="ob-prompt-answer"
            value={answerDraft}
            onChange={(e) => setAnswerDraft(e.target.value)}
            placeholder="Write something authentic or playful..."
            className="min-h-[84px]"
          />
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={answerDraft.trim().length < 2}
          onClick={addPrompt}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Save Prompt Answer
        </Button>
      </div>

      {data.prompts.length > 0 ? (
        <div className="space-y-2.5">
          {data.prompts.map((prompt) => (
            <div
              key={prompt.id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/55 p-3.5"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-rose)]">
                  {prompt.question}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">
                  {prompt.answer}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Remove prompt ${prompt.question}`}
                onClick={() =>
                  onChange({
                    prompts: data.prompts.filter((p) => p.id !== prompt.id),
                  })
                }
                className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--status-danger)]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function StepDiscoveryPrefs({
  data,
  onChange,
  ageConfirmed18Plus = true,
}: StepProps) {
  const prefs = data.preferences;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Discovery preferences
        </h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Set who you want to discover. Minimum age is strictly 18+.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="ob-min-age">Min Age (18+)</Label>
          <Input
            id="ob-min-age"
            type="number"
            min={18}
            max={99}
            value={prefs.ageRangeMin}
            onChange={(e) => {
              const nextMin = Math.max(18, Number(e.target.value) || 18);
              onChange({
                preferences: {
                  ...prefs,
                  ageRangeMin: nextMin,
                  ageRangeMax: Math.max(nextMin, prefs.ageRangeMax),
                },
              });
            }}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ob-max-age">Max Age</Label>
          <Input
            id="ob-max-age"
            type="number"
            min={18}
            max={99}
            value={prefs.ageRangeMax}
            onChange={(e) => {
              const nextMax = Math.max(
                prefs.ageRangeMin,
                Number(e.target.value) || prefs.ageRangeMin,
              );
              onChange({
                preferences: {
                  ...prefs,
                  ageRangeMax: nextMax,
                },
              });
            }}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="ob-pref-college">
          Preferred College / Area (Optional)
        </Label>
        <Input
          id="ob-pref-college"
          value={prefs.preferredCollege ?? ""}
          onChange={(e) =>
            onChange({
              preferences: { ...prefs, preferredCollege: e.target.value },
            })
          }
          placeholder="Optional — leave blank for open discovery"
        />
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Dating discovery (18+ adult-only)
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Opt-in discovery for romantic connections
            </p>
          </div>
          <Switch
            disabled={!ageConfirmed18Plus}
            checked={prefs.datingDiscoveryEnabled}
            onCheckedChange={(checked) =>
              onChange({
                preferences: {
                  ...prefs,
                  datingDiscoveryEnabled: checked && ageConfirmed18Plus,
                },
              })
            }
            aria-label="Enable dating discovery"
          />
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Friendship &amp; community discovery
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Connect with friends, study partners, and hobby crews
            </p>
          </div>
          <Switch
            checked={prefs.friendshipDiscoveryEnabled}
            onCheckedChange={(checked) =>
              onChange({
                preferences: { ...prefs, friendshipDiscoveryEnabled: checked },
              })
            }
            aria-label="Enable friendship discovery"
          />
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Prioritize shared interests
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Surface people with overlapping hobbies and music taste
            </p>
          </div>
          <Switch
            checked={prefs.prioritizeSharedInterests}
            onCheckedChange={(checked) =>
              onChange({
                preferences: { ...prefs, prioritizeSharedInterests: checked },
              })
            }
            aria-label="Prioritize shared interests"
          />
        </div>
      </div>
    </div>
  );
}

const VISIBILITY_OPTIONS: Array<{ value: VisibilityLevel; label: string }> = [
  { value: "everyone", label: "Everyone" },
  { value: "connections", label: "Connections" },
  { value: "hidden", label: "Hidden" },
];

export function StepPrivacySettings({
  data,
  onChange,
  ageConfirmed18Plus = true,
}: StepProps) {
  const privacy = data.privacySettings;
  const updatePrivacy = (patch: Partial<OnboardingDraftData["privacySettings"]>) =>
    onChange({ privacySettings: { ...privacy, ...patch } });

  const visibilityFields: Array<{
    key: "profileVisibility" | "bioVisibility" | "collegeVisibility" | "interestsVisibility";
    label: string;
  }> = [
    { key: "profileVisibility", label: "Profile visibility" },
    { key: "bioVisibility", label: "Biography visibility" },
    { key: "collegeVisibility", label: "College info visibility" },
    { key: "interestsVisibility", label: "Interests visibility" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Control your privacy
        </h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Email, password, and private discovery filters are never displayed on
          public profiles.
        </p>
      </div>

      <div className="space-y-2.5">
        {visibilityFields.map((field) => (
          <div
            key={field.key}
            className="flex flex-col justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 p-3.5 sm:flex-row sm:items-center"
          >
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              {field.label}
            </span>
            <div className="flex gap-1.5">
              {VISIBILITY_OPTIONS.map((opt) => {
                const active = privacy[field.key] === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updatePrivacy({ [field.key]: opt.value })}
                    className={cn(
                      "cursor-pointer rounded-xl border px-2.5 py-1 text-[11px] font-medium transition-colors",
                      active
                        ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]",
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3">
          <span className="text-xs font-medium text-[var(--text-primary)]">
            Dating discovery visible
          </span>
          <Switch
            disabled={!ageConfirmed18Plus}
            checked={privacy.datingDiscoveryVisible}
            onCheckedChange={(checked) =>
              updatePrivacy({ datingDiscoveryVisible: checked && ageConfirmed18Plus })
            }
            aria-label="Dating discovery visible"
          />
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3">
          <span className="text-xs font-medium text-[var(--text-primary)]">
            Friendship discovery visible
          </span>
          <Switch
            checked={privacy.friendshipDiscoveryVisible}
            onCheckedChange={(checked) =>
              updatePrivacy({ friendshipDiscoveryVisible: checked })
            }
            aria-label="Friendship discovery visible"
          />
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3">
          <span className="text-xs font-medium text-[var(--text-primary)]">
            Show online status
          </span>
          <Switch
            checked={privacy.showOnlineStatus}
            onCheckedChange={(checked) =>
              updatePrivacy({ showOnlineStatus: checked })
            }
            aria-label="Show online status"
          />
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3">
          <span className="text-xs font-medium text-[var(--text-primary)]">
            Show activity mood
          </span>
          <Switch
            checked={privacy.showActivityStatus}
            onCheckedChange={(checked) =>
              updatePrivacy({ showActivityStatus: checked })
            }
            aria-label="Show activity status"
          />
        </div>
      </div>
    </div>
  );
}

export function StepFinish({
  displayName,
  completionPercent,
}: {
  displayName: string;
  completionPercent: number;
}) {
  return (
    <div className="py-4 text-center">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl vybe-brand-gradient text-white shadow-[var(--glow-rose)]"
      >
        <Check className="h-10 w-10" aria-hidden="true" />
      </motion.div>

      <Badge variant="brand">
        <Sparkles className="h-3 w-3" aria-hidden="true" />
        Profile Ready
      </Badge>
      <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
        Welcome to VYBE, {displayName || "Friend"}!
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
        Your profile is <strong className="text-[var(--accent-rose)]">{completionPercent}%</strong> complete. You can add gallery photos, update prompts, or adjust privacy controls anytime.
      </p>

      <div className="mx-auto mt-6 flex max-w-sm items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-secondary)]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent-rose)]" aria-hidden="true" />
        <span>Your private email and discovery preferences stay hidden from public profiles.</span>
      </div>
    </div>
  );
}
