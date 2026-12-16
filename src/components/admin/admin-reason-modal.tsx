"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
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

interface AdminReasonModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  confirmVariant?: "primary" | "destructive" | "romantic";
  minLength?: number;
  placeholder?: string;
  children?: React.ReactNode;
  onConfirm: (reason: string) => Promise<void>;
}

export function AdminReasonModal({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm Action",
  confirmVariant = "destructive",
  minLength = 3,
  placeholder = "Enter mandatory audit rationale...",
  children,
  onConfirm,
}: AdminReasonModalProps) {
  const [reason, setReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < minLength || submitting) return;
    setSubmitting(true);
    try {
      await onConfirm(reason.trim());
      setReason("");
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-violet-500/30 bg-[#11121c] text-slate-100 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-slate-100">
            <AlertTriangle className="h-4 w-4 text-violet-400" aria-hidden="true" />
            {title}
          </DialogTitle>
          <DialogDescription className="text-slate-400">
            {description}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {children}

          <div className="space-y-1.5">
            <Label htmlFor="admin-action-reason" className="text-xs text-slate-300">
              Mandatory Reason (Logged in Audit Trail)
            </Label>
            <Textarea
              id="admin-action-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={placeholder}
              rows={3}
              className="border-white/15 bg-[#090a10] text-slate-100 placeholder:text-slate-500"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant={confirmVariant}
              isLoading={submitting}
              disabled={reason.trim().length < minLength}
            >
              {confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
