"use client";

import * as React from "react";
import { Flag } from "lucide-react";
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
import { cn } from "@/lib/utilities/cn";
import { messagingService } from "@/services/messaging/messaging.service";
import type { ChatMessageItem, ReportReasonType } from "@/types";

const REPORT_REASONS: Array<{ value: ReportReasonType; label: string }> = [
  { value: "harassment", label: "Harassment" },
  { value: "bullying", label: "Bullying" },
  { value: "spam", label: "Spam" },
  { value: "inappropriate", label: "Inappropriate content" },
  { value: "privacy_violation", label: "Privacy violation / Doxxing" },
  { value: "threats", label: "Threats or harm" },
  { value: "other", label: "Other" },
];

export function MessageReportDialog({
  message,
  onOpenChange,
}: {
  message: ChatMessageItem | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { toast } = useToast();
  const [reason, setReason] = React.useState<ReportReasonType>("harassment");
  const [description, setDescription] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  if (!message) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await messagingService.reportMessage(message.id, reason, description);
      toast({
        title: "Message reported",
        description: "Saved confidentially for safety review.",
        tone: "romance",
      });
      setDescription("");
      onOpenChange(false);
    } catch (err) {
      toast({
        title: "Report could not be sent",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={Boolean(message)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-[var(--accent-rose)]" aria-hidden="true" />
            <span>Report Message</span>
          </DialogTitle>
          <DialogDescription>
            Reports are private and help keep VYBE conversations respectful.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {REPORT_REASONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setReason(opt.value)}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium",
                  reason === opt.value
                    ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Optional context for moderators..."
          />

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Reporting..." : "Submit Report"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
