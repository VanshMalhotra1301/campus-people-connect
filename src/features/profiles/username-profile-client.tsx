"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Ban,
  Check,
  Copy,
  Edit3,
  Flag,
  Heart,
  MessageCircle,
  Send,
  Star,
  UserCheck,
  UserPlus,
  UserX,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { SITE_CONFIG } from "@/config/site";
import { ReportDialog } from "@/features/moderation/report-modal";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { messagingService } from "@/services/messaging/messaging.service";
import { socialService } from "@/services/social/social.service";
import type {
  FollowRelationshipState,
  PublicProfileView,
  SocialPostView,
} from "@/types";
import { ConnectionsDialog } from "./connections-dialog";
import { PublicProfileDisplay } from "./public-profile-display";

export function UsernameProfileClient({ username }: { username: string }) {
  const router = useRouter();
  const {
    backendMode,
    isReady,
    session,
    privateProfile,
    getPublicProfileByUsername,
    toggleBlockUser,
  } = useAuth();
  const { toast } = useToast();

  const [loaded, setLoaded] = React.useState<
    PublicProfileView | null | undefined
  >(undefined);
  const [relationship, setRelationship] =
    React.useState<FollowRelationshipState | null>(null);
  const [userPosts, setUserPosts] = React.useState<SocialPostView[]>([]);
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [followBusy, setFollowBusy] = React.useState(false);

  const [connectionsModalKind, setConnectionsModalKind] = React.useState<
    "followers" | "following" | null
  >(null);
  const [msgModalOpen, setMsgModalOpen] = React.useState(false);
  const [initialMessage, setInitialMessage] = React.useState("");
  const [sendingMsg, setSendingMsg] = React.useState(false);
  const [reportOpen, setReportOpen] = React.useState(false);

  const loadAll = React.useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  React.useEffect(() => {
    if (!isReady) return;
    let active = true;
    getPublicProfileByUsername(username)
      .then(async (view) => {
        if (!active) return;
        setLoaded(view);
        if (!view || backendMode !== "supabase" || !session) return;

        if (view.userId !== session.userId) {
          const rel = await socialService
            .getFollowRelationship(view.userId)
            .catch(() => null);
          if (!active) return;
          setRelationship(rel);
          if (rel?.canViewFullSocialContent) {
            const posts = await socialService
              .getPostsByUser(view.userId, session.userId, 15)
              .catch(() => []);
            if (active) setUserPosts(posts);
          } else {
            setUserPosts([]);
          }
        } else {
          const posts = await socialService
            .getPostsByUser(view.userId, session.userId, 15)
            .catch(() => []);
          if (active) setUserPosts(posts);
        }
      })
      .catch(() => {
        if (active) setLoaded(null);
      });
    return () => {
      active = false;
    };
  }, [backendMode, getPublicProfileByUsername, isReady, refreshTick, session, username]);

  if (loaded === undefined) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-48 w-full rounded-3xl" />
        <Skeleton className="h-32 w-full rounded-3xl" />
      </div>
    );
  }

  if (!loaded) {
    return (
      <EmptyState
        icon={UserX}
        title={`@${username} was not found`}
        description="This profile does not exist or the account has been removed."
        action={
          <Button variant="secondary" size="sm" asChild>
            <Link href={SITE_CONFIG.routes.explore}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Explore
            </Link>
          </Button>
        }
      />
    );
  }

  const isOwn = Boolean(session && session.userId === loaded.userId);
  const isBlocked = Boolean(
    privateProfile?.blockedUserIds.includes(loaded.userId),
  );
  const isPrivateRestricted = Boolean(
    !isOwn && relationship && !relationship.canViewFullSocialContent,
  );

  const handleFollowAction = async () => {
    if (followBusy) return;
    setFollowBusy(true);
    try {
      if (
        relationship?.isFollowing ||
        relationship?.outgoingRequestStatus === "pending"
      ) {
        await socialService.unfollowUser(loaded.userId);
        toast({
          title: relationship.isFollowing
            ? `Unfollowed @${loaded.username}`
            : "Cancelled follow request",
        });
      } else {
        const res = await socialService.followUser(loaded.userId);
        toast({
          title:
            res.action === "requested"
              ? `Follow request sent to @${loaded.username}`
              : `Now following @${loaded.username}`,
          tone: res.action === "followed" ? "romance" : "default",
        });
      }
      await loadAll();
    } catch (error) {
      toast({
        title: "Follow action failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    } finally {
      setFollowBusy(false);
    }
  };

  const handleRespondIncoming = async (decision: "accept" | "decline") => {
    if (!relationship?.incomingRequestId) return;
    try {
      await socialService.respondFollowRequest(
        relationship.incomingRequestId,
        decision,
      );
      toast({
        title:
          decision === "accept"
            ? `@${loaded.username} now follows you`
            : "Follow request declined",
        tone: decision === "accept" ? "romance" : "default",
      });
      await loadAll();
    } catch (error) {
      toast({
        title: "Action failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const handleToggleCloseFriend = async () => {
    try {
      const next = relationship?.isCloseFriend ? "remove" : "add";
      await socialService.manageCloseFriend(loaded.userId, next);
      toast({
        title:
          next === "add"
            ? `Added @${loaded.username} to Close Friends`
            : `Removed @${loaded.username} from Close Friends`,
        tone: "romance",
      });
      await loadAll();
    } catch (error) {
      toast({
        title: "Update failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const handleCopyProfileLink = async () => {
    const shareUrl = `${window.location.origin}${SITE_CONFIG.routes.profile}/${loaded.username}`;
    await navigator.clipboard.writeText(shareUrl);
    toast({
      title: "Profile link copied",
      description: `@${loaded.username}'s VYBE profile link is ready to share.`,
    });
  };

  const handleSendMessageRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!initialMessage.trim() || sendingMsg) return;
    setSendingMsg(true);
    try {
      const res = await messagingService.sendMessageRequest(
        loaded.userId,
        initialMessage.trim(),
      );
      setMsgModalOpen(false);
      setInitialMessage("");
      if (res.alreadyConnected && res.conversationId) {
        router.push(`${SITE_CONFIG.routes.messages}/${res.conversationId}`);
      } else {
        toast({
          title: "Message request sent",
          description: `Wait for @${loaded.username} to accept in Message Requests.`,
          tone: "romance",
        });
      }
    } catch (error) {
      toast({
        title: "Cannot send message request",
        description:
          error instanceof Error
            ? error.message
            : "User messaging settings may restrict requests.",
      });
    } finally {
      setSendingMsg(false);
    }
  };

  const handleBlockToggle = async () => {
    await toggleBlockUser(loaded.userId);
    await loadAll();
    toast({
      title: isBlocked
        ? `Unblocked @${loaded.username}`
        : `Blocked @${loaded.username}`,
      description: isBlocked
        ? "Profile access restored."
        : "They can no longer interact with your posts, follow graph, stories, or messages.",
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          href={SITE_CONFIG.routes.explore}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Explore
        </Link>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void handleCopyProfileLink()}
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          Share Profile
        </Button>
      </div>

      {/* Incoming follow request action banner */}
      {!isOwn && relationship?.incomingRequestId ? (
        <Card variant="romance" className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            @{loaded.username} sent you a follow request.
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => void handleRespondIncoming("accept")}
            >
              Accept
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleRespondIncoming("decline")}
            >
              Decline
            </Button>
          </div>
        </Card>
      ) : null}

      <PublicProfileDisplay
        profile={loaded}
        posts={userPosts}
        onPostsChange={setUserPosts}
        isPrivateContentRestricted={isPrivateRestricted}
        onOpenConnections={(kind) => setConnectionsModalKind(kind)}
        headerActions={
          isOwn ? (
            <Button variant="primary" size="sm" asChild>
              <Link href={SITE_CONFIG.routes.profileEdit}>
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Profile
              </Link>
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {!isBlocked && backendMode === "supabase" ? (
                <>
                  <Button
                    variant={
                      relationship?.isFollowing ||
                      relationship?.outgoingRequestStatus === "pending"
                        ? "secondary"
                        : "primary"
                    }
                    size="sm"
                    isLoading={followBusy}
                    onClick={() => void handleFollowAction()}
                  >
                    {relationship?.isFollowing ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Following
                      </>
                    ) : relationship?.outgoingRequestStatus === "pending" ? (
                      "Requested"
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        {relationship?.isFollowedBy ? "Follow Back" : "Follow"}
                      </>
                    )}
                  </Button>

                  <Button
                    variant={relationship?.isCloseFriend ? "romantic" : "secondary"}
                    size="sm"
                    title="Close Friends list (private)"
                    onClick={() => void handleToggleCloseFriend()}
                  >
                    <Star className="h-3.5 w-3.5" aria-hidden="true" />
                    {relationship?.isCloseFriend ? "Close Friend" : "Add Close"}
                  </Button>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setMsgModalOpen(true)}
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Message
                  </Button>

                  {loaded.datingVisible ? (
                    <Button variant="secondary" size="sm" asChild>
                      <Link
                        href={`${SITE_CONFIG.routes.discoverProfile}/${loaded.username}`}
                      >
                        <Heart
                          className="h-3.5 w-3.5 text-[var(--accent-rose)]"
                          aria-hidden="true"
                        />
                        Dating Card
                      </Link>
                    </Button>
                  ) : null}
                </>
              ) : null}

              <Button
                variant={isBlocked ? "secondary" : "destructive"}
                size="sm"
                onClick={() => void handleBlockToggle()}
              >
                {isBlocked ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Unblock
                  </>
                ) : (
                  <>
                    <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                    Block
                  </>
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setReportOpen(true)}
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                Report
              </Button>
            </div>
          )
        }
      />

      {connectionsModalKind ? (
        <ConnectionsDialog
          open={Boolean(connectionsModalKind)}
          onOpenChange={(open) => {
            if (!open) setConnectionsModalKind(null);
          }}
          targetUserId={loaded.userId}
          targetUsername={loaded.username}
          kind={connectionsModalKind}
          isOwnProfile={isOwn}
          onChanged={() => void loadAll()}
        />
      ) : null}

      <Dialog open={msgModalOpen} onOpenChange={setMsgModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Message @{loaded.username}</DialogTitle>
            <DialogDescription>
              Following stays separate from DMs. Send a text message request (or open existing chat).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSendMessageRequest} className="space-y-3">
            <Textarea
              value={initialMessage}
              onChange={(e) => setInitialMessage(e.target.value)}
              placeholder={`Say hello to ${loaded.displayName.split(" ")[0]}...`}
              maxLength={400}
              rows={3}
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setMsgModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                isLoading={sendingMsg}
                disabled={!initialMessage.trim()}
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Send Request
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        targetType="profile"
        targetId={loaded.userId}
      />
    </div>
  );
}
