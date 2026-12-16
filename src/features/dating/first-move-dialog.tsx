"use client";

import * as React from "react";
import { Send, Sparkles } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { firstMoveComplimentSchema } from "@/lib/validation/dating";
import { datingService } from "@/services/dating/dating.service";
import type { DatingCandidateCard } from "@/types";

interface FirstMoveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: DatingCandidateCard | null;
  contextSource?: "discover" | "crush_lab" | "profile";
  onSuccess?: (remainingToday: number) => void;
}

export function FirstMoveDialog({
  open,
  onOpenChange,
  candidate,
  contextSource = "discover",
  onSuccess,
}: FirstMoveDialogProps) {
  const { toast } = useToast();
  const [message, setMessage] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  if (!candidate) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = firstMoveComplimentSchema.safeParse({
      receiverId: candidate.userId,
      message,
      contextSource,
    });
    if (!parsed.success) {
      toast({
        title: "Check your note",
        description: parsed.error.issues[0]?.message ?? "Enter a valid note.",
        tone: "default",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await datingService.sendFirstMoveCompliment(parsed.data);
      toast({
        title: "First Move note delivered",
        description: `Sent to ${candidate.displayName}. ${res.remainingToday} First Moves remaining today.`,
        tone: "romance",
      });
      setMessage("");
      onSuccess?.(res.remainingToday);
      onOpenChange(false);
    } catch (err) {
      toast({
        title: "Could not send First Move",
        description:
          err instanceof Error ? err.message : "Please try again later.",
        tone: "default",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles
              className="h-4 w-4 text-[var(--accent-rose)]"
              aria-hidden="true"
            />
            <span>Make the First Move</span>
          </DialogTitle>
          <DialogDescription>
            Send a thoughtful, rate-limited icebreaker with your interest.
            Recipients can accept to match or dismiss quietly.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <Avatar
              src={candidate.avatarUrl}
              alt={candidate.displayName}
              initials={candidate.initials}
              size="md"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                {candidate.displayName}
              </p>
              <p className="truncate text-xs text-[var(--text-muted)]">
                @{candidate.username}
                {candidate.sharedInterests.length > 0
                  ? ` • ${candidate.sharedInterests.slice(0, 2).join(", ")}`
                  : ""}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              maxLength={220}
              placeholder="Write something genuine about one of their prompts or shared interests..."
              aria-label="First Move compliment message"
            />
            <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
              <span>Max 5 First Move notes per 24 hours</span>
              <span>{message.length}/220</span>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !message.trim()}>
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? "Sending..." : "Send First Move"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
