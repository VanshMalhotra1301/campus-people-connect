"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Calendar, Heart, MessageCircle, Sparkles, User } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SITE_CONFIG } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { messagingService } from "@/services/messaging/messaging.service";
import type { DatingCandidateCard, MatchSource } from "@/types";

interface MatchCelebrationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  matchedProfile: DatingCandidateCard | null;
  matchId?: string | null;
  matchSource?: MatchSource | null;
  matchedAt?: string;
}

const SOURCE_LABELS: Record<MatchSource, string> = {
  swipe: "Mutual Swipe Match",
  super_like: "Super Like Spark",
  secret_crush: "Mutual Secret Crush Revealed",
  blind_match: "Blind Match Revealed",
  compliment: "First Move Accepted",
};

export function MatchCelebrationModal({
  open,
  onOpenChange,
  matchedProfile,
  matchId,
  matchSource = "swipe",
  matchedAt,
}: MatchCelebrationModalProps) {
  const router = useRouter();
  const { profile: myProfile } = useAuth();
  const { toast } = useToast();
  const [openingChat, setOpeningChat] = React.useState(false);

  if (!matchedProfile) return null;

  const formattedDate = matchedAt
    ? new Date(matchedAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Today";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden border-[var(--border-romantic)] bg-gradient-to-b from-[var(--bg-burgundy-tint)] via-[var(--bg-elevated)] to-[var(--bg-surface)] p-0 sm:max-w-md">
        <div className="relative px-6 pb-6 pt-8 text-center">
          {/* Ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-[var(--accent-rose)]/25 blur-3xl"
          />

          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
            className="relative mx-auto inline-flex items-center gap-1.5 rounded-full border border-[var(--border-romantic)] bg-[var(--bg-surface)]/90 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-rose)]"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{SOURCE_LABELS[matchSource ?? "swipe"]}</span>
          </motion.div>

          <DialogHeader className="mt-4 items-center text-center">
            <motion.div
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.35 }}
            >
              <DialogTitle className="vybe-gradient-text text-3xl font-extrabold tracking-tight sm:text-4xl">
                IT&apos;S A VYBE!
              </DialogTitle>
            </motion.div>
            <DialogDescription className="mt-2 max-w-xs text-sm leading-relaxed text-[var(--text-secondary)]">
              You both liked each other. Something interesting might start
              here.
            </DialogDescription>
          </DialogHeader>

          {/* Dual Avatar Showcase */}
          <div className="relative my-6 flex items-center justify-center">
            <motion.div
              initial={{ x: -24, opacity: 0, rotate: -6 }}
              animate={{ x: 0, opacity: 1, rotate: -4 }}
              transition={{ type: "spring", stiffness: 220, damping: 20 }}
              className="rounded-full p-1 ring-2 ring-[var(--accent-rose)]/60 vybe-glow-rose"
            >
              <Avatar
                src={myProfile?.avatarUrl}
                alt={myProfile?.displayName ?? "You"}
                initials={myProfile?.initials ?? "ME"}
                size="xl"
              />
            </motion.div>

            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.15, type: "spring", stiffness: 320 }}
              className="z-10 -mx-3 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-romantic)] bg-gradient-to-br from-[var(--accent-rose)] to-[var(--accent-violet)] text-white shadow-lg"
            >
              <Heart className="h-5 w-5 fill-current" aria-hidden="true" />
            </motion.div>

            <motion.div
              initial={{ x: 24, opacity: 0, rotate: 6 }}
              animate={{ x: 0, opacity: 1, rotate: 4 }}
              transition={{ type: "spring", stiffness: 220, damping: 20 }}
              className="rounded-full p-1 ring-2 ring-[var(--accent-violet)]/60"
            >
              <Avatar
                src={matchedProfile.avatarUrl}
                alt={matchedProfile.displayName}
                initials={matchedProfile.initials}
                size="xl"
              />
            </motion.div>
          </div>

          <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 p-3.5 text-left">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-[var(--text-primary)]">
                {matchedProfile.displayName}
                {matchedProfile.age ? `, ${matchedProfile.age}` : ""}
              </p>
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <Calendar className="h-3 w-3" aria-hidden="true" />
                {formattedDate}
              </span>
            </div>
            {matchedProfile.sharedInterests.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {matchedProfile.sharedInterests.slice(0, 4).map((interest) => (
                  <Badge key={interest} variant="romantic">
                    {interest}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">
                Explore each other&apos;s full profile and prompts to spark a
                conversation.
              </p>
            )}
          </div>

          <div className="mt-5 space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="secondary" asChild>
                <Link
                  href={`${SITE_CONFIG.routes.discoverProfile}/${matchedProfile.username}`}
                  onClick={() => onOpenChange(false)}
                >
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span>View Profile</span>
                </Link>
              </Button>
              <Button variant="primary" onClick={() => onOpenChange(false)}>
                <span>Continue Discovering</span>
              </Button>
            </div>
            <Button
              variant="outline"
              className="w-full"
              disabled={openingChat}
              onClick={async () => {
                if (!matchId) {
                  onOpenChange(false);
                  router.push(SITE_CONFIG.routes.matches);
                  return;
                }
                setOpeningChat(true);
                try {
                  const conversationId =
                    await messagingService.openMatchConversation(matchId);
                  onOpenChange(false);
                  router.push(`${SITE_CONFIG.routes.messages}/${conversationId}`);
                } catch (err) {
                  toast({
                    title: "Could not open chat",
                    description:
                      err instanceof Error
                        ? err.message
                        : "Please open from Matches.",
                    tone: "default",
                  });
                } finally {
                  setOpeningChat(false);
                }
              }}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>
                {openingChat ? "Opening chat..." : "Start a Conversation"}
              </span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
