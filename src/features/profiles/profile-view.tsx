"use client";

import * as React from "react";
import Link from "next/link";
import { Copy, Edit3, Eye, EyeOff, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE_CONFIG } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { projectPublicProfile } from "@/lib/security";
import { useAuth } from "@/providers/auth-provider";
import { socialService } from "@/services/social/social.service";
import type { SocialPostView } from "@/types";
import { ConnectionsDialog } from "./connections-dialog";
import { ProfileCompletionCard } from "./profile-completion-card";
import { PublicProfileDisplay } from "./public-profile-display";

export function ProfileView() {
  const { backendMode, profile, privateProfile } = useAuth();
  const { toast } = useToast();
  const [previewPublic, setPreviewPublic] = React.useState(false);
  const [posts, setPosts] = React.useState<SocialPostView[]>([]);
  const [connectionsModalKind, setConnectionsModalKind] = React.useState<
    "followers" | "following" | null
  >(null);

  const profileUserId = profile?.userId;

  React.useEffect(() => {
    if (backendMode !== "supabase" || !profileUserId) return;
    let active = true;
    socialService
      .getPostsByUser(profileUserId, profileUserId, 15)
      .then((list) => {
        if (active) setPosts(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [backendMode, profileUserId]);

  if (!profile || !privateProfile) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-48 w-full rounded-3xl" />
        <Skeleton className="h-36 w-full rounded-3xl" />
      </div>
    );
  }

  const displayedProfile = projectPublicProfile(
    profile,
    privateProfile.privacySettings,
    {
      viewerUserId: previewPublic ? null : profile.userId,
    },
  );

  const handleCopyProfileLink = async () => {
    const shareUrl = `${window.location.origin}${SITE_CONFIG.routes.profile}/${profile.username}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({
        title: "Profile link copied",
        description: `Share @${profile.username} across VYBE.`,
      });
    } catch {
      toast({
        title: "Copy blocked by browser",
        description: shareUrl,
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-xs">
        <span className="text-[var(--text-secondary)]">
          {previewPublic
            ? "Viewing how non-followers see your profile under your privacy settings."
            : "Viewing your profile as the owner."}
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void handleCopyProfileLink()}
            className="inline-flex cursor-pointer items-center gap-1 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy Link
          </button>
          <button
            type="button"
            onClick={() => setPreviewPublic((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[var(--accent-rose)] hover:underline"
          >
            {previewPublic ? (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                Exit Public Preview
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Preview Public View
              </>
            )}
          </button>
        </div>
      </div>

      <PublicProfileDisplay
        profile={displayedProfile}
        posts={posts}
        onPostsChange={setPosts}
        onOpenConnections={
          backendMode === "supabase"
            ? (kind) => setConnectionsModalKind(kind)
            : undefined
        }
        headerActions={
          <>
            <Button variant="primary" size="sm" asChild>
              <Link href={SITE_CONFIG.routes.profileEdit}>
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Profile
              </Link>
            </Button>
            <Button variant="secondary" size="sm" asChild>
              <Link href={SITE_CONFIG.routes.privacySettings}>
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Privacy
              </Link>
            </Button>
          </>
        }
      />

      {!previewPublic ? (
        <ProfileCompletionCard
          profile={profile}
          preferences={privateProfile.preferences}
        />
      ) : null}

      {connectionsModalKind ? (
        <ConnectionsDialog
          open={Boolean(connectionsModalKind)}
          onOpenChange={(open) => {
            if (!open) setConnectionsModalKind(null);
          }}
          targetUserId={profile.userId}
          targetUsername={profile.username}
          kind={connectionsModalKind}
          isOwnProfile
        />
      ) : null}
    </div>
  );
}
