"use client";

import * as React from "react";
import {
  AlertCircle,
  BarChart3,
  Flame,
  MapPin,
  Plus,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { useAuth } from "@/providers/auth-provider";
import { confessionService } from "@/services/confessions/confession.service";
import type {
  AnonymousConfessionView,
  ConfessionBoardCategory,
} from "@/types";

const POSTABLE_CATEGORIES: Array<
  Exclude<ConfessionBoardCategory, "All Confessions">
> = [
  "Crush Confessions",
  "Campus Tea",
  "Late Night Thoughts",
  "Unpopular Opinions",
  "Friendship Problems",
  "Relationship Stories",
  "Anonymous Advice",
];

interface CreateConfessionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (confession: AnonymousConfessionView) => void;
}

export function CreateConfessionModal({
  open,
  onOpenChange,
  onCreated,
}: CreateConfessionModalProps) {
  const { session } = useAuth();
  const { toast } = useToast();

  const [category, setCategory] = React.useState<
    Exclude<ConfessionBoardCategory, "All Confessions">
  >("Crush Confessions");
  const [content, setContent] = React.useState("");
  const [campusZone, setCampusZone] = React.useState("");
  const [showPoll, setShowPoll] = React.useState(false);
  const [pollQuestion, setPollQuestion] = React.useState("");
  const [pollOptions, setPollOptions] = React.useState(["", ""]);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const resetForm = () => {
    setContent("");
    setCampusZone("");
    setShowPoll(false);
    setPollQuestion("");
    setPollOptions(["", ""]);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    if (content.trim().length < 4) {
      setError("Write at least 4 characters for your confession.");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const cleanPollOpts = pollOptions.map((o) => o.trim()).filter(Boolean);
      const created = await confessionService.createConfession({
        category,
        content,
        mediaPath: null,
        campusZone,
        pollQuestion:
          showPoll && pollQuestion.trim().length >= 3
            ? pollQuestion.trim()
            : null,
        pollOptions:
          showPoll && cleanPollOpts.length >= 2 ? cleanPollOpts : null,
      });

      onCreated(created);
      resetForm();
      onOpenChange(false);
      toast({
        title: `Posted as ${created.anonymousDisplayName}`,
        description: "Your real identity is hidden from all student views.",
        tone: "romance",
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not publish confession.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-[var(--border-romantic)] vybe-card-romance sm:max-w-lg vybe-scroll">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flame
              className="h-4 w-4 text-[var(--accent-rose)]"
              aria-hidden="true"
            />
            Drop an Anonymous Confession
          </DialogTitle>
          <DialogDescription>
            A random pseudonym (such as Anonymous Rose #142) will be generated
            automatically for you.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 flex items-start gap-2.5 rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-elevated)]/80 p-3 text-[11px] leading-relaxed text-[var(--text-secondary)]">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-coral)]"
            aria-hidden="true"
          />
          <span>
            <strong className="text-[var(--text-primary)]">
              Community Safety Rules:
            </strong>{" "}
            Doxxing, private personal info, threats, targeted harassment,
            non-consensual intimate content, or naming identifiable individuals
            in accusations are strictly prohibited. Authorship is hidden from
            students, while protected safety logs remain available to authorized
            moderation investigations.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-3 space-y-4">
          <div className="space-y-2">
            <Label>Category</Label>
            <div className="flex flex-wrap gap-1.5">
              {POSTABLE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    category === cat
                      ? "border-[var(--border-romantic)] vybe-brand-gradient text-white"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]",
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between">
              <Label htmlFor="conf-body">Confession</Label>
              <span className="text-[11px] text-[var(--text-muted)]">
                {content.length}/1000
              </span>
            </div>
            <Textarea
              id="conf-body"
              maxLength={1000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Say what's on your mind..."
              className="min-h-[120px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="conf-zone">Spot or Vibe Tag (Optional)</Label>
            <Input
              id="conf-zone"
              value={campusZone}
              onChange={(e) => setCampusZone(e.target.value)}
              placeholder="e.g., Library 4F or Night Walk"
              startIcon={<MapPin className="h-4 w-4" aria-hidden="true" />}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {["🤫", "💜", "🥀", "✨", "🫶", "👀"].map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() =>
                    setContent((prev) => `${prev}${emoji}`.slice(0, 1000))
                  }
                  className="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-sm hover:border-[var(--border-romantic)]"
                >
                  {emoji}
                </button>
              ))}
            </div>

            <Button
              type="button"
              variant={showPoll ? "romantic" : "ghost"}
              size="sm"
              onClick={() => setShowPoll((p) => !p)}
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              {showPoll ? "Remove Poll" : "Attach Poll"}
            </Button>
          </div>

          {showPoll ? (
            <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              <Label htmlFor="conf-poll-q">Anonymous Poll Question</Label>
              <Input
                id="conf-poll-q"
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                placeholder="Should I send the text?"
              />
              {pollOptions.map((opt, idx) => (
                <Input
                  key={idx}
                  value={opt}
                  onChange={(e) =>
                    setPollOptions((prev) =>
                      prev.map((o, i) => (i === idx ? e.target.value : o)),
                    )
                  }
                  placeholder={`Option ${idx + 1}`}
                />
              ))}
              {pollOptions.length < 4 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPollOptions((prev) => [...prev, ""])}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Option
                </Button>
              ) : null}
            </div>
          ) : null}

          {error ? (
            <p
              role="alert"
              className="flex items-center gap-1.5 rounded-xl border border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 px-3 py-2 text-xs text-[var(--status-danger)]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={submitting}>
              Publish Anonymously
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
