"use client";

import * as React from "react";
import { GraduationCap, Plus, Sparkles, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  ACADEMIC_YEAR_OPTIONS,
  INTEREST_CATEGORIES,
  PERSONALITY_QUESTIONS,
} from "@/config/profile-options";
import { AvatarStyleSelector } from "@/features/profiles/avatar-style-selector";
import { cn } from "@/lib/utilities/cn";
import type { InterestCategory, OnboardingDraftData } from "@/types";

interface StepProps {
  userId: string;
  data: OnboardingDraftData;
  onChange: (patch: Partial<OnboardingDraftData>) => void;
  usernameError?: string | null;
}

export function StepBasicInfo({
  data,
  onChange,
  usernameError,
}: StepProps) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Start with the essentials
        </h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Choose your SVG avatar emblem, gradient aura, handle, and bio on VYBE.
        </p>
      </div>

      <AvatarStyleSelector
        currentAvatarToken={data.avatarUrl}
        displayName={data.displayName || "Profile"}
        onSelect={(token) =>
          onChange({
            avatarUrl: token,
            avatarStoragePath: token,
          })
        }
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="ob-display-name">Display Name</Label>
          <Input
            id="ob-display-name"
            value={data.displayName}
            onChange={(e) => onChange({ displayName: e.target.value })}
            placeholder="Your display name"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ob-username">Username</Label>
          <Input
            id="ob-username"
            value={data.username}
            hasError={Boolean(usernameError)}
            onChange={(e) =>
              onChange({ username: e.target.value.toLowerCase().trim() })
            }
            placeholder="yourhandle"
          />
          {usernameError ? (
            <p className="text-xs font-medium text-[var(--status-danger)]">
              {usernameError}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="ob-bio">Short Biography</Label>
          <span className="text-[11px] text-[var(--text-muted)]">
            {data.bio.length}/320
          </span>
        </div>
        <Textarea
          id="ob-bio"
          value={data.bio}
          maxLength={320}
          onChange={(e) => onChange({ bio: e.target.value })}
          placeholder="What do you obsess over, listen to, or love doing on weekends?"
        />
      </div>
    </div>
  );
}

export function StepPersonalInfo({ data, onChange }: StepProps) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Personal details, on your terms
        </h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Optional identity details — leave anything blank if you prefer.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="ob-age">Age (18+)</Label>
          <Input
            id="ob-age"
            type="number"
            min={18}
            max={99}
            value={data.age ?? ""}
            onChange={(e) => {
              const val = e.target.value;
              onChange({ age: val ? Number(val) : undefined });
            }}
            placeholder="e.g. 20"
          />
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Show age on public profile
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Hide anytime in privacy settings
            </p>
          </div>
          <Switch
            checked={data.showAge}
            onCheckedChange={(checked) => onChange({ showAge: checked })}
            aria-label="Toggle public age visibility"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="ob-gender">Gender (Optional)</Label>
          <Input
            id="ob-gender"
            value={data.gender ?? ""}
            onChange={(e) => onChange({ gender: e.target.value })}
            placeholder="Woman, Man, Non-binary..."
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ob-pronouns">Pronouns (Optional)</Label>
          <Input
            id="ob-pronouns"
            value={data.pronouns ?? ""}
            onChange={(e) => onChange({ pronouns: e.target.value })}
            placeholder="she/her, he/him, they/them..."
          />
        </div>
      </div>
    </div>
  );
}

export function StepCollegeInfo({ data, onChange }: StepProps) {
  const college = data.college;
  const updateCollege = (patch: Partial<OnboardingDraftData["college"]>) =>
    onChange({ college: { ...college, ...patch } });

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2">
          <Badge variant="violet">100% Optional</Badge>
        </div>
        <h2 className="mt-2 font-display text-xl font-bold text-[var(--text-primary)]">
          College &amp; academic info
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          Optionally share where or what you study. VYBE never requires college
          email verification or institutional approval.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="ob-university">University / Institution</Label>
          <Input
            id="ob-university"
            value={college.universityName ?? ""}
            onChange={(e) => updateCollege({ universityName: e.target.value })}
            placeholder="Optional (e.g., Northbridge State)"
            startIcon={<GraduationCap className="h-4 w-4" aria-hidden="true" />}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ob-college-name">College / School</Label>
          <Input
            id="ob-college-name"
            value={college.collegeName ?? ""}
            onChange={(e) => updateCollege({ collegeName: e.target.value })}
            placeholder="e.g., School of Design"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ob-degree">Degree</Label>
          <Input
            id="ob-degree"
            value={college.degree ?? ""}
            onChange={(e) => updateCollege({ degree: e.target.value })}
            placeholder="e.g., B.S., B.A., M.S."
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ob-department">Department / Major</Label>
          <Input
            id="ob-department"
            value={college.department ?? ""}
            onChange={(e) => updateCollege({ department: e.target.value })}
            placeholder="e.g., Computer Science"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ob-grad-year">Graduation Year</Label>
          <Input
            id="ob-grad-year"
            value={college.graduationYear ?? ""}
            onChange={(e) => updateCollege({ graduationYear: e.target.value })}
            placeholder="e.g., 2027"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Academic Year</Label>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {ACADEMIC_YEAR_OPTIONS.map((year) => {
              const active = college.academicYear === year;
              return (
                <button
                  key={year}
                  type="button"
                  onClick={() =>
                    updateCollege({ academicYear: active ? "" : year })
                  }
                  className={cn(
                    "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]",
                  )}
                >
                  {year}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StepInterests({ data, onChange }: StepProps) {
  const [customHobby, setCustomHobby] = React.useState("");

  const toggleCategory = (cat: InterestCategory) => {
    const exists = data.interests.categories.includes(cat);
    const next = exists
      ? data.interests.categories.filter((c) => c !== cat)
      : [...data.interests.categories, cat];
    onChange({ interests: { ...data.interests, categories: next } });
  };

  const addHobby = () => {
    const trimmed = customHobby.trim();
    if (!trimmed) return;
    if (!data.interests.customHobbies.includes(trimmed)) {
      onChange({
        interests: {
          ...data.interests,
          customHobbies: [...data.interests.customHobbies, trimmed],
        },
      });
    }
    setCustomHobby("");
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Pick your interests &amp; hobbies
        </h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Select as many categories as you like to help people spark better
          conversations.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {INTEREST_CATEGORIES.map((category) => {
          const selected = data.interests.categories.includes(category);
          return (
            <button
              key={category}
              type="button"
              onClick={() => toggleCategory(category)}
              aria-pressed={selected}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition-all",
                selected
                  ? "border-[var(--border-romantic)] vybe-brand-gradient text-white shadow-[var(--glow-rose)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]",
              )}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>{category}</span>
            </button>
          );
        })}
      </div>

      <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
        <Label htmlFor="ob-custom-hobby">Add specific hobbies (optional)</Label>
        <div className="flex gap-2">
          <Input
            id="ob-custom-hobby"
            value={customHobby}
            onChange={(e) => setCustomHobby(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addHobby();
              }
            }}
            placeholder="e.g., Film Photography, Espresso, Bouldering"
          />
          <Button type="button" variant="secondary" size="md" onClick={addHobby}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add
          </Button>
        </div>

        {data.interests.customHobbies.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {data.interests.customHobbies.map((hobby) => (
              <span
                key={hobby}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] px-3 py-1 text-xs font-medium text-[var(--text-primary)]"
              >
                {hobby}
                <button
                  type="button"
                  aria-label={`Remove ${hobby}`}
                  onClick={() =>
                    onChange({
                      interests: {
                        ...data.interests,
                        customHobbies: data.interests.customHobbies.filter(
                          (h) => h !== hobby,
                        ),
                      },
                    })
                  }
                  className="cursor-pointer rounded-full p-0.5 hover:text-[var(--accent-rose)]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function StepPersonality({ data, onChange }: StepProps) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Quick personality vibes
        </h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Totally optional — tap the ones that sound most like you.
        </p>
      </div>

      <div className="space-y-3">
        {PERSONALITY_QUESTIONS.map((q) => {
          const current = data.personality[q.key];
          return (
            <div
              key={q.key}
              className="flex flex-col justify-between gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 p-3.5 sm:flex-row sm:items-center"
            >
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                {q.label}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {q.choices.map((choice) => {
                  const selected = current === choice;
                  return (
                    <button
                      key={choice}
                      type="button"
                      onClick={() =>
                        onChange({
                          personality: {
                            ...data.personality,
                            [q.key]: selected ? undefined : choice,
                          },
                        })
                      }
                      className={cn(
                        "cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-medium transition-all",
                        selected
                          ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)] shadow-[var(--shadow-sm)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                      )}
                    >
                      {choice}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
