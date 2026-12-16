"use client";

import * as React from "react";
import {
  Disc3,
  ExternalLink,
  Film,
  Globe,
  GraduationCap,
  Heart,
  Lock,
  Music,
  Sparkles,
  Users,
  Utensils,
} from "lucide-react";
import { VybeAvatarArtwork } from "@/components/branding/vybe-avatar";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getProfileThemeConfig } from "@/config/avatars";
import { PERSONALITY_QUESTIONS } from "@/config/profile-options";
import { SocialPostCard } from "@/features/feed/social-post-card";
import type { PublicProfileView, SocialPostView } from "@/types";

interface PublicProfileDisplayProps {
  profile: PublicProfileView;
  headerActions?: React.ReactNode;
  posts?: SocialPostView[];
  isPrivateContentRestricted?: boolean;
  onOpenConnections?: (kind: "followers" | "following") => void;
  onPostsChange?: (posts: SocialPostView[]) => void;
}

export function PublicProfileDisplay({
  profile,
  headerActions,
  posts = [],
  isPrivateContentRestricted = false,
  onOpenConnections,
  onPostsChange,
}: PublicProfileDisplayProps) {
  const themeConfig = getProfileThemeConfig(
    profile.profileTheme ?? profile.socialLinks?.theme,
  );

  if (profile.isHiddenByPrivacy) {
    return (
      <EmptyState
        icon={Lock}
        badgeLabel="Privacy Protected"
        title={`@${profile.username}'s profile is private`}
        description="This user has limited profile visibility or blocked interactions."
      />
    );
  }

  const hasCollege = Boolean(
    profile.college &&
      (profile.college.universityName ||
        profile.college.collegeName ||
        profile.college.department ||
        profile.college.degree),
  );

  const personalityEntries = PERSONALITY_QUESTIONS.map((q) => ({
    label: q.label,
    value: profile.personality[q.key],
  })).filter((entry) => Boolean(entry.value));

  return (
    <div className="space-y-5">
      {/* Identity Hero Card */}
      <Card
        variant="romance"
        className="overflow-hidden p-6"
        style={{ backgroundImage: themeConfig.bannerGradient }}
      >
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-3xl vybe-story-ring p-[2.5px] shadow-[var(--glow-rose)]">
              <div className="h-full w-full overflow-hidden rounded-[22px] bg-[var(--bg-elevated)] text-2xl">
                <VybeAvatarArtwork
                  token={profile.avatarUrl}
                  initials={profile.initials}
                  seed={profile.username}
                />
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                  {profile.displayName}
                  {profile.age ? `, ${profile.age}` : ""}
                </h1>
                {profile.pronouns ? (
                  <Badge variant="violet">{profile.pronouns}</Badge>
                ) : null}
                {profile.isOnline ? (
                  <Badge variant="success">Online</Badge>
                ) : null}
              </div>

              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                @{profile.username}
                {profile.gender ? ` • ${profile.gender}` : ""}
                {profile.lastActiveLabel && !profile.isOnline
                  ? ` • ${profile.lastActiveLabel}`
                  : ""}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {profile.mood ? (
                  <Badge variant="coral">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {profile.mood}
                  </Badge>
                ) : null}
                {profile.relationshipStatus &&
                profile.relationshipStatus !== "Prefer not to say" ? (
                  <Badge variant="default">{profile.relationshipStatus}</Badge>
                ) : null}
              </div>
            </div>
          </div>

          {headerActions ? (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {headerActions}
            </div>
          ) : null}
        </div>

        {profile.bio ? (
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-[var(--text-primary)]">
            {profile.bio}
          </p>
        ) : null}

        {/* Social Stats Strip (Followers / Following / Posts) */}
        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
          <button
            type="button"
            disabled={!onOpenConnections || isPrivateContentRestricted}
            onClick={() => onOpenConnections?.("followers")}
            className="cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 py-1.5 disabled:cursor-default"
          >
            <strong className="font-display text-sm text-[var(--text-primary)]">
              {profile.followersCount ?? 0}
            </strong>{" "}
            <span className="text-[var(--text-secondary)]">Followers</span>
          </button>
          <button
            type="button"
            disabled={!onOpenConnections || isPrivateContentRestricted}
            onClick={() => onOpenConnections?.("following")}
            className="cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 py-1.5 disabled:cursor-default"
          >
            <strong className="font-display text-sm text-[var(--text-primary)]">
              {profile.followingCount ?? 0}
            </strong>{" "}
            <span className="text-[var(--text-secondary)]">Following</span>
          </button>
          <span className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 py-1.5">
            <strong className="font-display text-sm text-[var(--text-primary)]">
              {profile.postsCount ?? posts.length}
            </strong>{" "}
            <span className="text-[var(--text-secondary)]">Posts</span>
          </span>
        </div>

        {/* Social Intentions */}
        {profile.socialIntentions.length > 0 ? (
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Here for
            </span>
            {profile.socialIntentions.map((intent) => (
              <Badge
                key={intent}
                variant={
                  intent === "Dating" || intent === "Both"
                    ? "romantic"
                    : "default"
                }
              >
                {intent === "Dating" || intent === "Both" ? (
                  <Heart className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Users className="h-3 w-3" aria-hidden="true" />
                )}
                {intent}
              </Badge>
            ))}
          </div>
        ) : null}
      </Card>

      {isPrivateContentRestricted ? (
        <EmptyState
          icon={Lock}
          badgeLabel="Private Account"
          title="This profile is private"
          description={`Follow @${profile.username} and wait for approval to see their campus posts, stories, and full profile details.`}
        />
      ) : (
        <Tabs defaultValue="posts" className="space-y-4">
          <TabsList>
            <TabsTrigger value="posts">Posts ({posts.length})</TabsTrigger>
            <TabsTrigger value="about">About &amp; Prompts</TabsTrigger>
            <TabsTrigger value="interests">Interests &amp; Culture</TabsTrigger>
          </TabsList>

          <TabsContent value="posts" className="space-y-4">
            {posts.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title="No public posts yet"
                description={`@${profile.username} hasn't published visible text posts yet.`}
              />
            ) : (
              posts.map((post) => (
                <SocialPostCard
                  key={post.id}
                  post={post}
                  onPostUpdated={(updated) => {
                    onPostsChange?.(
                      posts.map((p) => (p.id === updated.id ? updated : p)),
                    );
                  }}
                  onPostDeleted={(postId) => {
                    onPostsChange?.(posts.filter((p) => p.id !== postId));
                  }}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="about" className="space-y-5">
            {/* Pinned Track */}
            {profile.pinnedSong ? (
              <div className="grid gap-4 lg:grid-cols-12">
                <Card
                  variant="romance"
                  className="flex flex-col justify-between p-5 lg:col-span-12"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-rose)]">
                      <Disc3
                        className="h-4 w-4 animate-spin"
                        style={{ animationDuration: "8s" }}
                        aria-hidden="true"
                      />
                      <span>Pinned Track</span>
                    </div>
                    <p className="mt-3 font-display text-base font-semibold text-[var(--text-primary)]">
                      {profile.pinnedSong}
                    </p>
                  </div>
                  {profile.favoriteMusic ? (
                    <p className="mt-4 text-xs text-[var(--text-secondary)]">
                      On rotation: {profile.favoriteMusic}
                    </p>
                  ) : null}
                </Card>
              </div>
            ) : null}

            {/* Prompts Grid */}
            {profile.prompts.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {profile.prompts.map((prompt) => (
                  <Card key={prompt.id} variant="romance" className="p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-rose)]">
                      {prompt.question}
                    </p>
                    <p className="mt-2 font-serif text-lg italic leading-relaxed text-[var(--text-primary)]">
                      &ldquo;{prompt.answer}&rdquo;
                    </p>
                  </Card>
                ))}
              </div>
            ) : null}

            {/* Optional Academic & Personality */}
            <div className="grid gap-4 md:grid-cols-2">
              {hasCollege && profile.college ? (
                <Card className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-[var(--text-primary)]">
                      <GraduationCap
                        className="h-4 w-4 text-[var(--accent-rose)]"
                        aria-hidden="true"
                      />
                      Academics (Self-Reported)
                    </h2>
                  </div>
                  <dl className="mt-3 space-y-1.5 text-xs">
                    {profile.college.universityName ? (
                      <div className="flex justify-between gap-2">
                        <dt className="text-[var(--text-muted)]">University</dt>
                        <dd className="font-medium text-[var(--text-primary)]">
                          {profile.college.universityName}
                        </dd>
                      </div>
                    ) : null}
                    {profile.college.collegeName ? (
                      <div className="flex justify-between gap-2">
                        <dt className="text-[var(--text-muted)]">College</dt>
                        <dd className="font-medium text-[var(--text-primary)]">
                          {profile.college.collegeName}
                        </dd>
                      </div>
                    ) : null}
                    {profile.college.department || profile.college.degree ? (
                      <div className="flex justify-between gap-2">
                        <dt className="text-[var(--text-muted)]">Study</dt>
                        <dd className="font-medium text-[var(--text-primary)]">
                          {[profile.college.degree, profile.college.department]
                            .filter(Boolean)
                            .join(" • ")}
                        </dd>
                      </div>
                    ) : null}
                    {profile.college.academicYear ||
                    profile.college.graduationYear ? (
                      <div className="flex justify-between gap-2">
                        <dt className="text-[var(--text-muted)]">Class</dt>
                        <dd className="font-medium text-[var(--text-primary)]">
                          {[
                            profile.college.academicYear,
                            profile.college.graduationYear
                              ? `Class of ${profile.college.graduationYear}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" • ")}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                </Card>
              ) : null}

              {personalityEntries.length > 0 ? (
                <Card className="p-5">
                  <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    Personality Vibes
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {personalityEntries.map((entry) => (
                      <span
                        key={entry.label}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs"
                      >
                        <span className="text-[var(--text-muted)]">
                          {entry.label}:
                        </span>
                        <span className="font-semibold text-[var(--text-primary)]">
                          {entry.value}
                        </span>
                      </span>
                    ))}
                  </div>
                </Card>
              ) : null}
            </div>
          </TabsContent>

          <TabsContent value="interests" className="grid gap-4 md:grid-cols-2">
            {profile.interests &&
            (profile.interests.categories.length > 0 ||
              profile.interests.customHobbies.length > 0) ? (
              <Card className="p-5">
                <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  Interests &amp; Hobbies
                </h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {profile.interests.categories.map((cat) => (
                    <Badge key={cat} variant="romantic">
                      {cat}
                    </Badge>
                  ))}
                  {profile.interests.customHobbies.map((hobby) => (
                    <Badge key={hobby} variant="default">
                      {hobby}
                    </Badge>
                  ))}
                </div>
              </Card>
            ) : null}

            {profile.favoriteMusic ||
            profile.favoriteMovies ||
            profile.favoriteFood ||
            profile.languages.length > 0 ||
            profile.socialLinks ? (
              <Card className="p-5">
                <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  Culture &amp; Languages
                </h2>
                <div className="mt-3 space-y-2.5 text-xs">
                  {profile.favoriteMusic ? (
                    <p className="flex items-start gap-2 text-[var(--text-secondary)]">
                      <Music
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-rose)]"
                        aria-hidden="true"
                      />
                      <span>
                        <strong className="text-[var(--text-primary)]">
                          Music:
                        </strong>{" "}
                        {profile.favoriteMusic}
                      </span>
                    </p>
                  ) : null}
                  {profile.favoriteMovies ? (
                    <p className="flex items-start gap-2 text-[var(--text-secondary)]">
                      <Film
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-violet)]"
                        aria-hidden="true"
                      />
                      <span>
                        <strong className="text-[var(--text-primary)]">
                          Movies:
                        </strong>{" "}
                        {profile.favoriteMovies}
                      </span>
                    </p>
                  ) : null}
                  {profile.favoriteFood ? (
                    <p className="flex items-start gap-2 text-[var(--text-secondary)]">
                      <Utensils
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-coral)]"
                        aria-hidden="true"
                      />
                      <span>
                        <strong className="text-[var(--text-primary)]">
                          Food:
                        </strong>{" "}
                        {profile.favoriteFood}
                      </span>
                    </p>
                  ) : null}
                  {profile.languages.length > 0 ? (
                    <p className="flex items-start gap-2 text-[var(--text-secondary)]">
                      <Globe
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                        aria-hidden="true"
                      />
                      <span>
                        <strong className="text-[var(--text-primary)]">
                          Languages:
                        </strong>{" "}
                        {profile.languages.join(", ")}
                      </span>
                    </p>
                  ) : null}
                  {profile.socialLinks?.instagram ||
                  profile.socialLinks?.spotify ||
                  profile.socialLinks?.githubOrPortfolio ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {profile.socialLinks.instagram ? (
                        <Badge variant="default">
                          <ExternalLink
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                          IG: {profile.socialLinks.instagram}
                        </Badge>
                      ) : null}
                      {profile.socialLinks.spotify ? (
                        <Badge variant="default">
                          <Music className="h-3 w-3" aria-hidden="true" />
                          Spotify linked
                        </Badge>
                      ) : null}
                      {profile.socialLinks.githubOrPortfolio ? (
                        <Badge variant="default">
                          <Globe className="h-3 w-3" aria-hidden="true" />
                          Portfolio linked
                        </Badge>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </Card>
            ) : null}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
