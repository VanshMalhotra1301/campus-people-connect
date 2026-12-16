"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  ACADEMIC_YEAR_OPTIONS,
  CURATED_PROFILE_PROMPTS,
  INTEREST_CATEGORIES,
  PERSONALITY_QUESTIONS,
  RELATIONSHIP_STATUS_OPTIONS,
  SOCIAL_INTENTIONS,
} from "@/config/profile-options";
import { PROFILE_THEMES } from "@/config/avatars";
import { SITE_CONFIG } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { projectPublicProfile } from "@/lib/security";
import { cn } from "@/lib/utilities/cn";
import {
  profileEditorSchema,
  type ProfileEditorFormInput,
} from "@/lib/validation/profile";
import { useAuth } from "@/providers/auth-provider";
import type {
  InterestCategory,
  PersonalityTraits,
  ProfilePrompt,
  SocialIntention,
  VisibilityLevel,
} from "@/types";
import { AvatarStyleSelector } from "./avatar-style-selector";
import { ProfileCompletionCard } from "./profile-completion-card";
import { PublicProfileDisplay } from "./public-profile-display";

export function ProfileEditorView() {
  const { profile, privateProfile, account } = useAuth();

  if (!profile || !privateProfile) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full rounded-3xl" />
        <Skeleton className="h-96 w-full rounded-3xl" />
      </div>
    );
  }

  return (
    <ProfileEditorInner
      key={`${profile.userId}-${profile.username}`}
      profile={profile}
      privateProfile={privateProfile}
      ageConfirmed18Plus={Boolean(account?.consents.ageConfirmed18Plus)}
    />
  );
}

function ProfileEditorInner({
  profile,
  privateProfile,
  ageConfirmed18Plus,
}: {
  profile: NonNullable<ReturnType<typeof useAuth>["profile"]>;
  privateProfile: NonNullable<ReturnType<typeof useAuth>["privateProfile"]>;
  ageConfirmed18Plus: boolean;
}) {
  const {
    isUsernameAvailable,
    updateOwnProfile,
    updatePrivacyAndPreferences,
  } = useAuth();
  const { toast } = useToast();

  const [avatarUrl, setAvatarUrl] = React.useState(() => profile.avatarUrl);
  const [profileTheme, setProfileTheme] = React.useState(
    () => profile.profileTheme ?? profile.socialLinks?.theme ?? "midnight-romance",
  );
  const [categories, setCategories] = React.useState<InterestCategory[]>(
    () => profile.interests.categories,
  );
  const [customHobbies, setCustomHobbies] = React.useState<string[]>(
    () => profile.interests.customHobbies,
  );
  const [hobbyInput, setHobbyInput] = React.useState("");
  const [languages, setLanguages] = React.useState<string[]>(
    () => profile.languages,
  );
  const [languageInput, setLanguageInput] = React.useState("");
  const [personality, setPersonality] = React.useState<PersonalityTraits>(
    () => profile.personality,
  );
  const [socialIntentions, setSocialIntentions] = React.useState<
    SocialIntention[]
  >(() => profile.socialIntentions);
  const [prompts, setPrompts] = React.useState<ProfilePrompt[]>(
    () => profile.prompts,
  );
  const [promptQuestion, setPromptQuestion] = React.useState(
    CURATED_PROFILE_PROMPTS[0]!,
  );
  const [promptAnswer, setPromptAnswer] = React.useState("");
  const [profileVisibility, setProfileVisibility] =
    React.useState<VisibilityLevel>(
      () => privateProfile.privacySettings.profileVisibility,
    );
  const [extraDirty, setExtraDirty] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = React.useState(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProfileEditorFormInput>({
    resolver: zodResolver(profileEditorSchema),
    defaultValues: {
      displayName: profile.displayName,
      username: profile.username,
      bio: profile.bio,
      age: profile.age,
      showAge: profile.showAge,
      gender: profile.gender ?? "",
      pronouns: profile.pronouns ?? "",
      college: {
        collegeName: profile.college?.collegeName ?? "",
        universityName: profile.college?.universityName ?? "",
        degree: profile.college?.degree ?? "",
        department: profile.college?.department ?? "",
        graduationYear: profile.college?.graduationYear ?? "",
        academicYear: profile.college?.academicYear ?? "",
      },
      favoriteMusic: profile.favoriteMusic ?? "",
      favoriteMovies: profile.favoriteMovies ?? "",
      favoriteFood: profile.favoriteFood ?? "",
      pinnedSong: profile.pinnedSong ?? "",
      relationshipStatus: profile.relationshipStatus ?? "Prefer not to say",
      mood: profile.mood ?? "",
      instagram: profile.socialLinks?.instagram ?? "",
      spotify: profile.socialLinks?.spotify ?? "",
      githubOrPortfolio: profile.socialLinks?.githubOrPortfolio ?? "",
    },
  });

  const hasUnsavedChanges = isDirty || extraDirty;

  React.useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!hasUnsavedChanges) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const formValues = useWatch({ control });

  const addHobby = () => {
    const trimmed = hobbyInput.trim();
    if (!trimmed) return;
    if (!customHobbies.includes(trimmed)) {
      setCustomHobbies((prev) => [...prev, trimmed]);
      setExtraDirty(true);
    }
    setHobbyInput("");
  };

  const addLanguage = () => {
    const trimmed = languageInput.trim();
    if (!trimmed) return;
    if (!languages.includes(trimmed)) {
      setLanguages((prev) => [...prev, trimmed]);
      setExtraDirty(true);
    }
    setLanguageInput("");
  };

  const addPrompt = () => {
    const trimmed = promptAnswer.trim();
    if (trimmed.length < 2) return;
    setPrompts((prev) => [
      ...prev.filter((p) => p.question !== promptQuestion),
      { id: `prompt-${Date.now()}`, question: promptQuestion, answer: trimmed },
    ]);
    setPromptAnswer("");
    setExtraDirty(true);
  };

  const buildDraftProfileSnapshot = () => ({
    ...profile,
    displayName: formValues.displayName?.trim() || profile.displayName,
    username: formValues.username?.trim().toLowerCase() || profile.username,
    bio: formValues.bio ?? profile.bio,
    age: formValues.age,
    showAge: Boolean(formValues.showAge),
    gender: formValues.gender?.trim() || undefined,
    pronouns: formValues.pronouns?.trim() || undefined,
    avatarUrl: avatarUrl || profile.avatarUrl,
    profileTheme,
    gallery: [],
    college: formValues.college ?? {},
    interests: { categories, customHobbies },
    personality,
    prompts,
    favoriteMusic: formValues.favoriteMusic?.trim() || undefined,
    favoriteMovies: formValues.favoriteMovies?.trim() || undefined,
    favoriteFood: formValues.favoriteFood?.trim() || undefined,
    pinnedSong: formValues.pinnedSong?.trim() || undefined,
    relationshipStatus: formValues.relationshipStatus,
    mood: formValues.mood?.trim() || undefined,
    languages,
    socialIntentions,
    socialLinks: {
      instagram: formValues.instagram?.trim() || undefined,
      spotify: formValues.spotify?.trim() || undefined,
      githubOrPortfolio: formValues.githubOrPortfolio?.trim() || undefined,
      theme: profileTheme,
    },
  });

  const onSubmit = async (values: ProfileEditorFormInput) => {
    setSaveError(null);
    try {
      const normalizedUsername = values.username.trim().toLowerCase();
      if (normalizedUsername !== profile.username) {
        const available = await isUsernameAvailable(normalizedUsername);
        if (!available) {
          setError("username", { message: "That username is already taken." });
          return;
        }
      }

      await updateOwnProfile({
        displayName: values.displayName,
        username: normalizedUsername,
        bio: values.bio,
        age: values.age,
        showAge: values.showAge,
        gender: values.gender?.trim() || undefined,
        pronouns: values.pronouns?.trim() || undefined,
        avatarUrl,
        avatarStoragePath: avatarUrl,
        profileTheme,
        gallery: [],
        college: values.college,
        interests: { categories, customHobbies },
        personality,
        prompts,
        favoriteMusic: values.favoriteMusic?.trim() || undefined,
        favoriteMovies: values.favoriteMovies?.trim() || undefined,
        favoriteFood: values.favoriteFood?.trim() || undefined,
        pinnedSong: values.pinnedSong?.trim() || undefined,
        relationshipStatus: values.relationshipStatus,
        mood: values.mood?.trim() || undefined,
        languages,
        socialIntentions,
        socialLinks: {
          instagram: values.instagram?.trim() || undefined,
          spotify: values.spotify?.trim() || undefined,
          githubOrPortfolio: values.githubOrPortfolio?.trim() || undefined,
          theme: profileTheme,
        },
      });

      const ageOk = ageConfirmed18Plus;
      const wantsDating =
        socialIntentions.includes("Dating") || socialIntentions.includes("Both");

      await updatePrivacyAndPreferences({
        privacySettings: {
          ...privateProfile.privacySettings,
          profileVisibility,
          datingDiscoveryVisible:
            ageOk &&
            (privateProfile.privacySettings.datingDiscoveryVisible || wantsDating),
        },
      });

      setExtraDirty(false);
      toast({
        title: "Profile updated",
        description: "Your text-first profile and SVG avatar changes are saved.",
        tone: "success",
      });
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Could not save profile changes.",
      );
    }
  };

  const previewProjection = projectPublicProfile(
    buildDraftProfileSnapshot(),
    { ...privateProfile.privacySettings, profileVisibility },
    { viewerUserId: null },
  );

  return (
    <div className="space-y-5">
      <PageHeader
        badge="Profile Editor"
        title="Customize your public identity"
        description="Edit photos, bio, optional academics, interests, prompts, and profile visibility. Role and permissions are protected and cannot be edited here."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href={SITE_CONFIG.routes.profile}>
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                My Profile
              </Link>
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setPreviewOpen(true)}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Preview Profile
            </Button>
          </div>
        }
      />

      {hasUnsavedChanges ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-[var(--text-primary)]"
        >
          <span className="flex items-center gap-2 font-medium">
            <AlertTriangle
              className="h-4 w-4 text-amber-400"
              aria-hidden="true"
            />
            You have unsaved profile changes.
          </span>
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
            onClick={() => void handleSubmit(onSubmit)()}
          >
            Save Now
          </Button>
        </div>
      ) : null}

      {saveError ? (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 px-4 py-3 text-xs text-[var(--status-danger)]"
        >
          {saveError}
        </div>
      ) : null}

      <ProfileCompletionCard
        profile={buildDraftProfileSnapshot()}
        preferences={privateProfile.preferences}
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Identity & Avatar */}
        <Card className="space-y-5 p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Identity &amp; SVG Avatar
          </h2>

          <AvatarStyleSelector
            currentAvatarToken={avatarUrl}
            displayName={formValues.displayName || profile.displayName}
            onSelect={(token) => {
              setAvatarUrl(token);
              setExtraDirty(true);
            }}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ed-display-name">Display Name</Label>
              <Input
                id="ed-display-name"
                hasError={Boolean(errors.displayName)}
                {...register("displayName")}
              />
              {errors.displayName ? (
                <p className="text-xs text-[var(--status-danger)]">
                  {errors.displayName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ed-username">Username</Label>
              <Input
                id="ed-username"
                hasError={Boolean(errors.username)}
                {...register("username")}
              />
              {errors.username ? (
                <p className="text-xs text-[var(--status-danger)]">
                  {errors.username.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ed-bio">Biography</Label>
            <Textarea
              id="ed-bio"
              hasError={Boolean(errors.bio)}
              {...register("bio")}
            />
            {errors.bio ? (
              <p className="text-xs text-[var(--status-danger)]">
                {errors.bio.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="ed-age">Age (18+)</Label>
              <Input
                id="ed-age"
                type="number"
                min={18}
                max={99}
                hasError={Boolean(errors.age)}
                {...register("age", {
                  setValueAs: (v) => (v === "" ? undefined : Number(v)),
                })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-gender">Gender (Optional)</Label>
              <Input id="ed-gender" {...register("gender")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-pronouns">Pronouns (Optional)</Label>
              <Input id="ed-pronouns" {...register("pronouns")} />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
            <span className="text-xs font-medium text-[var(--text-primary)]">
              Show age on public profile
            </span>
            <Switch
              checked={Boolean(formValues.showAge)}
              onCheckedChange={(checked) =>
                setValue("showAge", checked, { shouldDirty: true })
              }
              aria-label="Show age publicly"
            />
          </div>
        </Card>

        {/* Profile Card Theme */}
        <Card className="space-y-3 p-5 sm:p-6">
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Profile Card Theme
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Customize the gradient backdrop behind your profile header instead of photo galleries.
            </p>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {PROFILE_THEMES.map((themeOpt) => {
              const selected = profileTheme === themeOpt.id;
              return (
                <button
                  key={themeOpt.id}
                  type="button"
                  onClick={() => {
                    setProfileTheme(themeOpt.id);
                    setExtraDirty(true);
                  }}
                  className={cn(
                    "cursor-pointer rounded-2xl border p-3 text-left transition-all",
                    selected
                      ? "border-[var(--border-romantic)] ring-2 ring-[var(--accent-rose)]/40"
                      : "border-[var(--border-subtle)] hover:border-[var(--border-romantic)]",
                  )}
                  style={{ backgroundImage: themeOpt.bannerGradient }}
                >
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    {themeOpt.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    {themeOpt.description}
                  </p>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Optional College Information */}
        <Card className="space-y-4 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              College &amp; Academics (Optional)
            </h2>
            <Badge variant="violet">Self-reported</Badge>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ed-uni">University</Label>
              <Input id="ed-uni" {...register("college.universityName")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-college">College / School</Label>
              <Input id="ed-college" {...register("college.collegeName")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-degree">Degree</Label>
              <Input id="ed-degree" {...register("college.degree")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-dept">Department / Major</Label>
              <Input id="ed-dept" {...register("college.department")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-grad">Graduation Year</Label>
              <Input id="ed-grad" {...register("college.graduationYear")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-year">Academic Year</Label>
              <select
                id="ed-year"
                value={formValues.college?.academicYear ?? ""}
                onChange={(e) =>
                  setValue("college.academicYear", e.target.value, {
                    shouldDirty: true,
                  })
                }
                className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="">Prefer not to say</option>
                {ACADEMIC_YEAR_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>

        {/* Interests & Languages */}
        <Card className="space-y-4 p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Interests, Hobbies &amp; Languages
          </h2>
          <div className="flex flex-wrap gap-2">
            {INTEREST_CATEGORIES.map((cat) => {
              const selected = categories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategories((prev) =>
                      selected
                        ? prev.filter((c) => c !== cat)
                        : [...prev, cat],
                    );
                    setExtraDirty(true);
                  }}
                  className={cn(
                    "cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
                    selected
                      ? "border-[var(--border-romantic)] vybe-brand-gradient text-white"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]",
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ed-hobby">Custom Hobbies</Label>
              <div className="flex gap-2">
                <Input
                  id="ed-hobby"
                  value={hobbyInput}
                  onChange={(e) => setHobbyInput(e.target.value)}
                  placeholder="Add hobby..."
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={addHobby}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {customHobbies.map((hobby) => (
                  <Badge key={hobby} variant="romantic" className="gap-1">
                    {hobby}
                    <button
                      type="button"
                      aria-label={`Remove ${hobby}`}
                      onClick={() => {
                        setCustomHobbies((prev) =>
                          prev.filter((h) => h !== hobby),
                        );
                        setExtraDirty(true);
                      }}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ed-lang">Languages Spoken</Label>
              <div className="flex gap-2">
                <Input
                  id="ed-lang"
                  value={languageInput}
                  onChange={(e) => setLanguageInput(e.target.value)}
                  placeholder="Add language..."
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={addLanguage}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {languages.map((lang) => (
                  <Badge key={lang} variant="violet" className="gap-1">
                    {lang}
                    <button
                      type="button"
                      aria-label={`Remove ${lang}`}
                      onClick={() => {
                        setLanguages((prev) => prev.filter((l) => l !== lang));
                        setExtraDirty(true);
                      }}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Personality & Favorites */}
        <Card className="space-y-4 p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Personality, Favorites &amp; Social Presence
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {PERSONALITY_QUESTIONS.map((q) => (
              <div
                key={q.key}
                className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5"
              >
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {q.label}
                </span>
                <div className="flex flex-wrap gap-1">
                  {q.choices.map((choice) => {
                    const active = personality[q.key] === choice;
                    return (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => {
                          setPersonality((prev) => ({
                            ...prev,
                            [q.key]: active ? undefined : choice,
                          }));
                          setExtraDirty(true);
                        }}
                        className={cn(
                          "cursor-pointer rounded-lg px-2 py-1 text-[11px] font-medium",
                          active
                            ? "bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                            : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                        )}
                      >
                        {choice}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ed-music">Favorite Music</Label>
              <Input id="ed-music" {...register("favoriteMusic")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-movies">Favorite Movies</Label>
              <Input id="ed-movies" {...register("favoriteMovies")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-food">Favorite Food</Label>
              <Input id="ed-food" {...register("favoriteFood")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-song">Pinned Song</Label>
              <Input id="ed-song" {...register("pinnedSong")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-mood">Current Mood</Label>
              <Input id="ed-mood" {...register("mood")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-rel">Relationship Status (Optional)</Label>
              <select
                id="ed-rel"
                value={formValues.relationshipStatus ?? "Prefer not to say"}
                onChange={(e) =>
                  setValue("relationshipStatus", e.target.value, {
                    shouldDirty: true,
                  })
                }
                className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              >
                {RELATIONSHIP_STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-ig">Instagram Handle (Optional)</Label>
              <Input id="ed-ig" placeholder="@handle" {...register("instagram")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-port">Portfolio / GitHub (Optional)</Label>
              <Input
                id="ed-port"
                placeholder="https://..."
                {...register("githubOrPortfolio")}
              />
            </div>
          </div>
        </Card>

        {/* Prompts & Social Intentions & Visibility */}
        <Card className="space-y-5 p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Profile Prompts, Intentions &amp; Visibility
          </h2>

          <div className="space-y-2">
            <Label>Social Intentions</Label>
            <div className="flex flex-wrap gap-2">
              {SOCIAL_INTENTIONS.map((item) => {
                const selected = socialIntentions.includes(item.value);
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setSocialIntentions((prev) =>
                        selected
                          ? prev.filter((i) => i !== item.value)
                          : [...prev, item.value],
                      );
                      setExtraDirty(true);
                    }}
                    className={cn(
                      "cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium",
                      selected
                        ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]",
                    )}
                  >
                    {item.value}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-4">
            <Label htmlFor="ed-prompt-q">Add or Update Prompt</Label>
            <select
              id="ed-prompt-q"
              value={promptQuestion}
              onChange={(e) => setPromptQuestion(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)]"
            >
              {CURATED_PROFILE_PROMPTS.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>
            <Textarea
              value={promptAnswer}
              onChange={(e) => setPromptAnswer(e.target.value)}
              placeholder="Write your prompt answer..."
              className="min-h-[76px]"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={promptAnswer.trim().length < 2}
              onClick={addPrompt}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Add Prompt
            </Button>

            {prompts.length > 0 ? (
              <div className="space-y-2 pt-2">
                {prompts.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
                  >
                    <div>
                      <p className="text-[11px] font-semibold text-[var(--accent-rose)]">
                        {p.question}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-primary)]">
                        {p.answer}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete prompt ${p.question}`}
                      onClick={() => {
                        setPrompts((prev) =>
                          prev.filter((item) => item.id !== p.id),
                        );
                        setExtraDirty(true);
                      }}
                      className="cursor-pointer text-[var(--text-muted)] hover:text-[var(--status-danger)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Quick Profile Visibility
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Fine-tune all 8 visibility controls in{" "}
                <Link
                  href={SITE_CONFIG.routes.privacySettings}
                  className="text-[var(--accent-rose)] underline"
                >
                  Privacy Settings
                </Link>
                .
              </p>
            </div>
            <div className="flex gap-1.5">
              {(["everyone", "connections", "hidden"] as VisibilityLevel[]).map(
                (level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => {
                      setProfileVisibility(level);
                      setExtraDirty(true);
                    }}
                    className={cn(
                      "cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-medium capitalize",
                      profileVisibility === level
                        ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]",
                    )}
                  >
                    {level}
                  </button>
                ),
              )}
            </div>
          </div>
        </Card>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() => setPreviewOpen(true)}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            Preview Public Profile
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Save Profile Changes
          </Button>
        </div>
      </form>

      {/* Live Preview Modal */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-3xl vybe-scroll">
          <DialogHeader>
            <DialogTitle>Public Profile Preview</DialogTitle>
            <DialogDescription>
              This is how other members view your profile under your current
              privacy rules.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-3">
            <PublicProfileDisplay profile={previewProjection} />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
