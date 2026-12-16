"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Flag,
  Inbox,
  Send,
  ShieldBan,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SITE_CONFIG } from "@/config/site";
import { ReportDialog } from "@/features/moderation/report-modal";
import { useToast } from "@/hooks/use-toast";
import { sendMessageRequestSchema } from "@/lib/validation/messaging";
import { useAuth } from "@/providers/auth-provider";
import { messagingService } from "@/services/messaging/messaging.service";
import type {
  MessageRequestItem,
  MessageRequestsOverview,
  PublicProfileView,
} from "@/types";

export function MessageRequestsView() {
  const router = useRouter();
  const { account, listAllPublicProfiles, toggleBlockUser } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [overview, setOverview] = React.useState<MessageRequestsOverview>({
    incoming: [],
    sent: [],
    accepted: [],
    declined: [],
  });
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [reportTarget, setReportTarget] =
    React.useState<MessageRequestItem | null>(null);

  const [newOpen, setNewOpen] = React.useState(false);
  const [peers, setPeers] = React.useState<PublicProfileView[]>([]);
  const [selectedReceiverId, setSelectedReceiverId] = React.useState("");
  const [initialMessage, setInitialMessage] = React.useState("");
  const [sendingNew, setSendingNew] = React.useState(false);

  const reloadOverview = React.useCallback(async () => {
    try {
      const next = await messagingService.getMessageRequestsOverview();
      setOverview(next);
    } catch (err) {
      toast({
        title: "Could not load requests",
        description:
          err instanceof Error ? err.message : "Try refreshing the page.",
        tone: "default",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    let active = true;
    messagingService
      .getMessageRequestsOverview()
      .then((res) => {
        if (!active) return;
        setOverview(res);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    if (!account?.id) return;
    return messagingService.subscribeToUserInbox(account.id, () => {
      void reloadOverview();
    });
  }, [account?.id, reloadOverview]);

  const handleOpenComposer = async () => {
    setNewOpen(true);
    try {
      const list = await listAllPublicProfiles();
      const filtered = list.filter(
        (p) => p.userId !== account?.id && !p.isHiddenByPrivacy,
      );
      setPeers(filtered);
      if (filtered[0]) setSelectedReceiverId(filtered[0].userId);
    } catch {
      setPeers([]);
    }
  };

  const handleSendNewRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = sendMessageRequestSchema.safeParse({
      receiverId: selectedReceiverId,
      initialMessage,
    });
    if (!parsed.success) {
      toast({
        title: "Check your message request",
        description:
          parsed.error.issues[0]?.message ?? "Select a student and write a note.",
        tone: "default",
      });
      return;
    }
    setSendingNew(true);
    try {
      const res = await messagingService.sendMessageRequest(
        parsed.data.receiverId,
        parsed.data.initialMessage,
      );
      setInitialMessage("");
      setNewOpen(false);
      if (res.alreadyConnected && res.conversationId) {
        router.push(`${SITE_CONFIG.routes.messages}/${res.conversationId}`);
        return;
      }
      toast({
        title: "Message request sent",
        description: "Only accepted requests become private conversations.",
        tone: "romance",
      });
      await reloadOverview();
    } catch (err) {
      toast({
        title: "Could not send request",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setSendingNew(false);
    }
  };

  const handleDecision = async (
    item: MessageRequestItem,
    decision: "accept" | "decline" | "cancel",
  ) => {
    setBusyId(item.requestId);
    try {
      const res = await messagingService.respondToRequest(
        item.requestId,
        decision,
      );
      if (decision === "accept" && res.conversationId) {
        toast({
          title: `Accepted @${item.peer.username}`,
          description: "Private conversation created.",
          tone: "romance",
        });
        router.push(`${SITE_CONFIG.routes.messages}/${res.conversationId}`);
        return;
      }
      toast({
        title:
          decision === "cancel"
            ? "Request cancelled"
            : "Message request declined",
        tone: "default",
      });
      await reloadOverview();
    } catch (err) {
      toast({
        title: "Action failed",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleBlock = async (item: MessageRequestItem) => {
    setBusyId(item.requestId);
    try {
      await toggleBlockUser(item.peer.userId);
      toast({
        title: `Blocked @${item.peer.username}`,
        description: "Blocked from messaging requests and future chats.",
        tone: "default",
      });
      await reloadOverview();
    } catch (err) {
      toast({
        title: "Could not block sender",
        description: err instanceof Error ? err.message : "Try again.",
        tone: "default",
      });
    } finally {
      setBusyId(null);
    }
  };

  const renderRequestCards = (
    list: MessageRequestItem[],
    emptyTitle: string,
    emptyDesc: string,
  ) => {
    if (list.length === 0) {
      return (
        <EmptyState
          icon={Inbox}
          title={emptyTitle}
          description={emptyDesc}
        />
      );
    }

    return (
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((item) => (
          <Card key={item.requestId} className="space-y-3 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar
                  src={item.peer.avatarPath}
                  alt={item.peer.displayName}
                  initials={item.peer.initials}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                    {item.peer.displayName}
                  </p>
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    @{item.peer.username}
                    {item.peer.collegeName ? ` • ${item.peer.collegeName}` : ""}
                  </p>
                </div>
              </div>
              <Badge
                variant={
                  item.status === "accepted"
                    ? "romantic"
                    : item.status === "pending"
                      ? "violet"
                      : "default"
                }
              >
                {item.status}
              </Badge>
            </div>

            <p className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              &ldquo;{item.initialMessage}&rdquo;
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
              <Button variant="ghost" size="sm" asChild>
                <Link href={`/profile/${item.peer.username}`}>
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Profile</span>
                </Link>
              </Button>

              <div className="flex flex-wrap gap-1.5">
                {item.status === "pending" && item.isIncoming ? (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busyId === item.requestId}
                      onClick={() => setReportTarget(item)}
                      aria-label="Report sender"
                    >
                      <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busyId === item.requestId}
                      onClick={() => void handleBlock(item)}
                      aria-label="Block sender"
                    >
                      <ShieldBan className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busyId === item.requestId}
                      onClick={() => void handleDecision(item, "decline")}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Decline</span>
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={busyId === item.requestId}
                      onClick={() => void handleDecision(item, "accept")}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Accept</span>
                    </Button>
                  </>
                ) : null}

                {item.status === "pending" && !item.isIncoming ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busyId === item.requestId}
                    onClick={() => void handleDecision(item, "cancel")}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Cancel Request</span>
                  </Button>
                ) : null}

                {item.status === "accepted" && item.conversationId ? (
                  <Button variant="primary" size="sm" asChild>
                    <Link
                      href={`${SITE_CONFIG.routes.messages}/${item.conversationId}`}
                    >
                      Open Chat
                    </Link>
                  </Button>
                ) : null}
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Consent-First Messaging"
        title="Message Requests"
        description="Unmatched users must send a single intro request. Private chats only unlock once the recipient accepts."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href={SITE_CONFIG.routes.messages}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Chats</span>
              </Link>
            </Button>
            <Button variant="primary" size="sm" onClick={() => void handleOpenComposer()}>
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>New Request</span>
            </Button>
          </div>
        }
      />

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40 w-full rounded-3xl" />
          <Skeleton className="h-40 w-full rounded-3xl" />
        </div>
      ) : (
        <Tabs defaultValue="incoming" className="space-y-4">
          <TabsList className="flex-wrap">
            <TabsTrigger value="incoming">
              Incoming ({overview.incoming.length})
            </TabsTrigger>
            <TabsTrigger value="sent">
              Sent ({overview.sent.length})
            </TabsTrigger>
            <TabsTrigger value="accepted">
              Accepted ({overview.accepted.length})
            </TabsTrigger>
            <TabsTrigger value="declined">
              Declined ({overview.declined.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="incoming">
            {renderRequestCards(
              overview.incoming,
              "No incoming message requests",
              "Requests from peers outside your matches appear here for your approval.",
            )}
          </TabsContent>
          <TabsContent value="sent">
            {renderRequestCards(
              overview.sent,
              "No pending sent requests",
              "Send an introduction request to a visible campus profile.",
            )}
          </TabsContent>
          <TabsContent value="accepted">
            {renderRequestCards(
              overview.accepted,
              "No accepted requests yet",
              "Accepted requests convert immediately into real-time conversations.",
            )}
          </TabsContent>
          <TabsContent value="declined">
            {renderRequestCards(
              overview.declined,
              "No declined requests",
              "Declined requests are kept separate cleanly.",
            )}
          </TabsContent>
        </Tabs>
      )}

      {/* New Message Request Composer Modal */}
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles
                className="h-4 w-4 text-[var(--accent-rose)]"
                aria-hidden="true"
              />
              Send a Message Request
            </DialogTitle>
            <DialogDescription>
              Respects recipient privacy toggles and prevents duplicate pending
              requests.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSendNewRequest} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="req-peer"
                className="text-xs font-semibold text-[var(--text-primary)]"
              >
                Student
              </label>
              <select
                id="req-peer"
                value={selectedReceiverId}
                onChange={(e) => setSelectedReceiverId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              >
                {peers.length === 0 ? (
                  <option value="">No eligible profiles found</option>
                ) : (
                  peers.map((p) => (
                    <option key={p.userId} value={p.userId}>
                      {p.displayName} (@{p.username})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="req-note"
                className="text-xs font-semibold text-[var(--text-primary)]"
              >
                Introductory Note
              </label>
              <Textarea
                id="req-note"
                value={initialMessage}
                onChange={(e) => setInitialMessage(e.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="Say hi thoughtfully..."
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setNewOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={sendingNew || !selectedReceiverId}
              >
                {sendingNew ? "Sending..." : "Send Request"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {reportTarget ? (
        <ReportDialog
          open={Boolean(reportTarget)}
          onOpenChange={(open: boolean) => {
            if (!open) setReportTarget(null);
          }}
          targetType="profile"
          targetId={reportTarget.peer.userId}
          targetLabel={`@${reportTarget.peer.username}`}
        />
      ) : null}
    </div>
  );
}
