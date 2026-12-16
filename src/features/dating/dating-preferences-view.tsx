"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Compass,
  PauseCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { INTEREST_CATEGORIES } from "@/config/profile-options";
import { SITE_CONFIG } from "@/config/site";
import { DatingSubnav } from "@/features/dating/dating-subnav";
import { useToast } from "@/hooks/use-toast";
import {
  DATING_INTENTION_OPTIONS,
  datingPreferencesSchema,
} from "@/lib/validation/dating";
import { useAuth } from "@/providers/auth-provider";
import { datingService } from "@/services/dating/dating.service";
import type { DatingPreferencesConfig, DiscoveryMode } from "@/types";

const COMMON_LANGUAGES = [
  "English",
  "Hindi",
  "Spanish",
  "French",
  "German",
  "Japanese",
  "Korean",
  "Mandarin",
];

const GRADUATION_YEARS = ["2025", "2026", "2027", "2028", "2029", "2030"];

export function DatingPreferencesView() {
  const { account, refreshSession } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [prefs, setPrefs] = React.useState<DatingPreferencesConfig | null>(null);
  const [datingEnabled, setDatingEnabled] = React.useState(false);
  const [friendshipEnabled, setFriendshipEnabled] = React.useState(true);
  const [discoveryMode, setDiscoveryMode] =
    React.useState<DiscoveryMode>("both");
  const [isPaused, setIsPaused] = React.useState(false);
  const [minimumAge, setMinimumAge] = React.useState(18);
  const [maximumAge, setMaximumAge] = React.useState(26);
  const [relationshipIntentions, setRelationshipIntentions] = React.useState<
    string[]
  >(["Open to possibilities"]);
  const [collegeInput, setCollegeInput] = React.useState("");
  const [preferredGradYears, setPreferredGradYears] = React.useState<string[]>(
    [],
  );
  const [preferredLanguages, setPreferredLanguages] = React.useState<string[]>(
    [],
  );
  const [preferredInterests, setPreferredInterests] = React.useState<string[]>(
    [],
  );
  const [prioritizeShared, setPrioritizeShared] = React.useState(true);
  const [doubleDateReady, setDoubleDateReady] = React.useState(false);
  const [confirm18Plus, setConfirm18Plus] = React.useState(false);

  const applyConfigToForm = React.useCallback((cfg: DatingPreferencesConfig) => {
    setPrefs(cfg);
    setDatingEnabled(cfg.datingEnabled);
    setFriendshipEnabled(cfg.friendshipEnabled);
    setDiscoveryMode(cfg.discoveryMode);
    setIsPaused(cfg.isPaused);
    setMinimumAge(cfg.minimumAge);
    setMaximumAge(cfg.maximumAge);
    setRelationshipIntentions(cfg.relationshipIntentions);
    setCollegeInput(cfg.preferredColleges.join(", "));
    setPreferredGradYears(cfg.preferredGraduationYears);
    setPreferredLanguages(cfg.preferredLanguages);
    setPreferredInterests(cfg.preferredInterests);
    setPrioritizeShared(cfg.prioritizeSharedInterests);
    setDoubleDateReady(cfg.doubleDateReady);
    setConfirm18Plus(cfg.ageConfirmed18Plus);
  }, []);

  React.useEffect(() => {
    if (!account?.id) return;
    let active = true;
    datingService
      .getPreferences(account.id)
      .then((cfg) => {
        if (active) {
          applyConfigToForm(cfg);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setLoading(false);
          toast({
            title: "Could not load preferences",
            description:
              err instanceof Error ? err.message : "Try refreshing the page.",
            tone: "default",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [account?.id, applyConfigToForm, toast]);

  const toggleArrayItem = (
    list: string[],
    value: string,
    setter: (next: string[]) => void,
    ensureAtLeastOne = false,
  ) => {
    if (list.includes(value)) {
      if (ensureAtLeastOne && list.length === 1) return;
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  };

  const handleModeChange = (nextMode: DiscoveryMode) => {
    setDiscoveryMode(nextMode);
    if (nextMode === "dating") {
      setDatingEnabled(true);
      setFriendshipEnabled(false);
    } else if (nextMode === "friendship") {
      setDatingEnabled(false);
      setFriendshipEnabled(true);
    } else {
      setDatingEnabled(true);
      setFriendshipEnabled(true);
    }
  };

  const handleResetFilters = () => {
    setMinimumAge(18);
    setMaximumAge(26);
    setRelationshipIntentions(["Open to possibilities"]);
    setCollegeInput("");
    setPreferredGradYears([]);
    setPreferredLanguages([]);
    setPreferredInterests([]);
    setPrioritizeShared(true);
    setIsPaused(false);
    toast({
      title: "Filters reset",
      description: "Save preferences to apply default discovery settings.",
      tone: "default",
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account?.id) return;

    if (datingEnabled && !confirm18Plus) {
      toast({
        title: "18+ confirmation required",
        description:
          "Please confirm your 18+ adult eligibility before enabling dating discovery.",
        tone: "default",
      });
      return;
    }

    const parsedColleges = collegeInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const validated = datingPreferencesSchema.safeParse({
      datingEnabled,
      friendshipEnabled,
      discoveryMode,
      isPaused,
      minimumAge,
      maximumAge,
      relationshipIntentions,
      preferredColleges: parsedColleges,
      preferredGraduationYears: preferredGradYears,
      preferredLanguages,
      preferredInterests,
      prioritizeSharedInterests: prioritizeShared,
      doubleDateReady,
      confirm18Plus,
    });

    if (!validated.success) {
      toast({
        title: "Check preference settings",
        description:
          validated.error.issues[0]?.message ??
          "Invalid dating preference values.",
        tone: "default",
      });
      return;
    }

    setSaving(true);
    try {
      const updated = await datingService.savePreferences({
        userId: account.id,
        ...validated.data,
      });
      applyConfigToForm(updated);
      await refreshSession();
      toast({
        title: "Dating preferences saved",
        description: updated.datingEnabled && !updated.isPaused
          ? "Your Discover feed is now tuned to your preferences."
          : updated.isPaused
            ? "Dating discovery is paused while your profile & matches stay safe."
            : "Social & friendship mode settings updated.",
        tone: "romance",
      });
    } catch (err) {
      toast({
        title: "Save failed",
        description:
          err instanceof Error ? err.message : "Could not save preferences.",
        tone: "default",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <DatingSubnav
        title="Dating & Discovery Preferences"
        subtitle="Dating on VYBE is strictly opt-in for 18+ students. Tune age bounds, intentions, mode, or pause anytime without deleting your account."
      />

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-3xl" />
          <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
      ) : (
        <form onSubmit={handleSave} className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-5">
            {/* Discovery Mode + Adult Eligibility */}
            <Card className="space-y-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    Discovery Mode &amp; Pause Control
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Keep friendship discovery independent from dating whenever
                    you want.
                  </p>
                </div>
                <Badge
                  variant={
                    datingEnabled && !isPaused
                      ? "romantic"
                      : isPaused
                        ? "violet"
                        : "default"
                  }
                >
                  {isPaused
                    ? "Paused"
                    : datingEnabled
                      ? "Dating Active"
                      : "Friendship Only"}
                </Badge>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                {(
                  [
                    {
                      mode: "dating" as const,
                      title: "Dating",
                      desc: "Show me romantic matches only",
                    },
                    {
                      mode: "friendship" as const,
                      title: "Friendship",
                      desc: "Keep my profile social-only",
                    },
                    {
                      mode: "both" as const,
                      title: "Both",
                      desc: "Open to dating & campus friends",
                    },
                  ] as const
                ).map((item) => {
                  const selected = discoveryMode === item.mode;
                  return (
                    <button
                      key={item.mode}
                      type="button"
                      onClick={() => handleModeChange(item.mode)}
                      className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-all ${
                        selected
                          ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/75 shadow-sm"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-romantic)]"
                      }`}
                    >
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                        {item.desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={confirm18Plus}
                    onChange={(e) => setConfirm18Plus(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[var(--accent-rose)]"
                  />
                  <div>
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      18+ Adult Eligibility Declaration
                    </span>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      I confirm I am at least 18 years old. Under-18 accounts are
                      never permitted in dating discovery.
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 border-t border-[var(--border-subtle)] pt-3">
                  <input
                    type="checkbox"
                    checked={isPaused}
                    onChange={(e) => setIsPaused(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[var(--accent-rose)]"
                  />
                  <div>
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      <PauseCircle className="h-3.5 w-3.5 text-[var(--accent-lavender)]" />
                      Pause Dating Discovery
                    </span>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      Temporarily step back from Discover cards while keeping your
                      existing matches and account intact.
                    </p>
                  </div>
                </label>
              </div>
            </Card>

            {/* Age & Relationship Intentions */}
            <Card className="space-y-4 p-5">
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  Age Range &amp; Relationship Intentions
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Server-side discovery only pairs profiles when both sides meet
                  these adult age &amp; intention criteria.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="min-age"
                    className="text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Minimum Age (18+)
                  </label>
                  <Input
                    id="min-age"
                    type="number"
                    min={18}
                    max={99}
                    value={minimumAge}
                    onChange={(e) =>
                      setMinimumAge(Math.max(18, Number(e.target.value) || 18))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="max-age"
                    className="text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Maximum Age
                  </label>
                  <Input
                    id="max-age"
                    type="number"
                    min={18}
                    max={99}
                    value={maximumAge}
                    onChange={(e) =>
                      setMaximumAge(Math.max(18, Number(e.target.value) || 26))
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Relationship Intentions
                </p>
                <div className="flex flex-wrap gap-2">
                  {DATING_INTENTION_OPTIONS.map((option) => {
                    const active = relationshipIntentions.includes(option);
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() =>
                          toggleArrayItem(
                            relationshipIntentions,
                            option,
                            setRelationshipIntentions,
                            true,
                          )
                        }
                        className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? "border-[var(--border-romantic)] bg-[var(--accent-rose)]/20 text-[var(--accent-rose)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Card>

            {/* Campus, Cohort, Languages, Interests */}
            <Card className="space-y-4 p-5">
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  Optional Campus &amp; Vibe Filters
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Leave blank to stay open across campuses and cohorts.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="preferred-colleges"
                  className="text-xs font-semibold text-[var(--text-primary)]"
                >
                  Preferred College / University (comma-separated, optional)
                </label>
                <Input
                  id="preferred-colleges"
                  value={collegeInput}
                  onChange={(e) => setCollegeInput(e.target.value)}
                  placeholder="e.g. NYU, Columbia, North Campus"
                />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Graduation Years (optional)
                </p>
                <div className="flex flex-wrap gap-2">
                  {GRADUATION_YEARS.map((yr) => {
                    const active = preferredGradYears.includes(yr);
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() =>
                          toggleArrayItem(
                            preferredGradYears,
                            yr,
                            setPreferredGradYears,
                          )
                        }
                        className={`cursor-pointer rounded-xl border px-3 py-1 text-xs font-medium ${
                          active
                            ? "border-[var(--border-romantic)] bg-[var(--accent-violet)]/20 text-[var(--accent-lavender)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                        }`}
                      >
                        Class of {yr}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Languages Spoken (optional)
                </p>
                <div className="flex flex-wrap gap-2">
                  {COMMON_LANGUAGES.map((lang) => {
                    const active = preferredLanguages.includes(lang);
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() =>
                          toggleArrayItem(
                            preferredLanguages,
                            lang,
                            setPreferredLanguages,
                          )
                        }
                        className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium ${
                          active
                            ? "border-[var(--border-romantic)] bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {lang}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Shared Interests to Boost
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {INTEREST_CATEGORIES.map((interest) => {
                    const active = preferredInterests.includes(interest);
                    return (
                      <button
                        key={interest}
                        type="button"
                        onClick={() =>
                          toggleArrayItem(
                            preferredInterests,
                            interest,
                            setPreferredInterests,
                          )
                        }
                        className={`cursor-pointer rounded-full border px-3 py-1 text-xs ${
                          active
                            ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {interest}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
                <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={prioritizeShared}
                    onChange={(e) => setPrioritizeShared(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent-rose)]"
                  />
                  <span>Prioritize shared interests &amp; prompts in ranking</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={doubleDateReady}
                    onChange={(e) => setDoubleDateReady(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent-rose)]"
                  />
                  <span className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[var(--accent-lavender)]" />
                    Double Date Ready (prepare profile for upcoming pair
                    discovery)
                  </span>
                </label>
              </div>
            </Card>
          </div>

          {/* Sticky Preview & Actions Column */}
          <div className="space-y-4">
            <Card className="sticky top-20 space-y-4 border-[var(--border-romantic)] p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                <ShieldCheck
                  className="h-4 w-4 text-[var(--accent-rose)]"
                  aria-hidden="true"
                />
                <span>Discovery Summary</span>
              </div>

              <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Mode</span>
                  <span className="font-semibold capitalize text-[var(--text-primary)]">
                    {discoveryMode}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">18+ Verified</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {confirm18Plus ? "Confirmed" : "Not confirmed"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Status</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {isPaused
                      ? "Paused"
                      : datingEnabled && discoveryMode !== "friendship"
                        ? "Visible in Discover"
                        : "Hidden from Dating"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Age Window</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {minimumAge} – {maximumAge} yrs
                  </span>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">Intentions</span>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {relationshipIntentions.map((intent) => (
                      <Badge key={intent} variant="violet">
                        {intent}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={saving}>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{saving ? "Saving..." : "Save Preferences"}</span>
              </Button>

              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={handleResetFilters}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset Filters</span>
              </Button>

              {prefs?.datingEnabled && !prefs?.isPaused ? (
                <Button variant="ghost" className="w-full" asChild>
                  <Link href={SITE_CONFIG.routes.discover}>
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    <span>Open Discover Deck</span>
                  </Link>
                </Button>
              ) : null}

              <p className="flex items-start gap-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
                <Sparkles
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-rose)]"
                  aria-hidden="true"
                />
                <span>
                  Sensitive personal characteristics are never inferred or used
                  for hidden ranking weights.
                </span>
              </p>
            </Card>
          </div>
        </form>
      )}
    </div>
  );
}
