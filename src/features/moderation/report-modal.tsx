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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { getActiveBackendMode } from "@/lib/config/env";
import { cn } from "@/lib/utilities/cn";
import { useAuth } from "@/providers/auth-provider";
import { reportBlockService } from "@/services/moderation/report-block.service";
import type { ReportReasonType, ReportTargetType } from "@/types";

const REPORT_REASONS: Array<{ value: ReportReasonType; label: string }> = [
  { value: "harassment", label: "Harassment" },
  { value: "bullying", label: "Bullying" },
  { value: "spam", label: "Spam" },
  { value: "inappropriate", label: "Inappropriate content" },
  { value: "privacy_violation", label: "Privacy violation / Doxxing" },
  { value: "threats", label: "Threats or harm" },
  { value: "other", label: "Other" },
];

interface ReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel?: string;
}

export function ReportDialog({
  open,
  onOpenChange,
  targetType,
  targetId,
  targetLabel,
}: ReportDialogProps) {
  const { session } = useAuth();
  const { toast } = useToast();
  const [reason, setReason] = React.useState<ReportReasonType>("harassment");
  const [details, setDetails] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;

    setSubmitting(true);
    try {
      if (getActiveBackendMode() === "supabase") {
        await reportBlockService.submitReport({
          reporterUserId: session.userId,
          targetType,
          targetId,
          reason,
          details,
        });
      }
      toast({
        title: "Report submitted",
        description:
          "Thank you. Reports are private and reviewed only for safety moderation.",
        tone: "success",
      });
      setDetails("");
      onOpenChange(false);
    } catch (err) {
      toast({
        title: "Could not submit report",
        description:
          err instanceof Error ? err.message : "Please try again shortly.",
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
            <Flag className="h-4 w-4 text-[var(--accent-rose)]" aria-hidden="true" />
            Report {targetLabel ?? targetType}
          </DialogTitle>
          <DialogDescription>
            Reports are confidential and help protect the community from
            harassment, doxxing, and abuse.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-3 space-y-4">
          <div className="space-y-2">
            <Label>Reason</Label>
            <div className="flex flex-wrap gap-1.5">
              {REPORT_REASONS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setReason(item.value)}
                  className={cn(
                    "cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    reason === item.value
                      ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="report-details">Additional details (Optional)</Label>
            <Textarea
              id="report-details"
              maxLength={500}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Provide context to help moderators review..."
              className="min-h-[88px]"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="destructive" isLoading={submitting}>
              Submit Report
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
