"use client";

import * as React from "react";
import { Lock, ShieldCheck, Sparkles, WandSparkles, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { messagingService } from "@/services/messaging/messaging.service";
import type {
  DatingCandidateCard,
  WingmateMode,
  WingmateSuggestionItem,
} from "@/types";

const WINGMATE_MODES: Array<{
  mode: WingmateMode;
  label: string;
  desc: string;
}> = [
  { mode: "starter", label: "Start Chat", desc: "Warm openers" },
  { mode: "funny", label: "Funny", desc: "Playful banter" },
  { mode: "flirty", label: "Flirty", desc: "Romantic spark" },
  { mode: "thoughtful", label: "Thoughtful", desc: "Meaningful questions" },
  { mode: "topics", label: "Topics", desc: "Shared interests" },
  { mode: "continue", label: "Continue", desc: "Keep flowing" },
];

interface WingmatePanelProps {
  peerProfile: DatingCandidateCard | null;
  recentTexts: string[];
  onInsertSuggestion: (text: string) => void;
  onClose: () => void;
}

export function WingmatePanel({
  peerProfile,
  recentTexts,
  onInsertSuggestion,
  onClose,
}: WingmatePanelProps) {
  const { toast } = useToast();
  const [mode, setMode] = React.useState<WingmateMode>("starter");
  const [consentToContext, setConsentToContext] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [suggestions, setSuggestions] = React.useState<WingmateSuggestionItem[]>(
    [],
  );

  const handleGenerate = async (targetMode: WingmateMode) => {
    setMode(targetMode);
    setLoading(true);
    try {
      const res = await messagingService.fetchWingmateSuggestions({
        mode: targetMode,
        peerName: peerProfile?.displayName,
        sharedInterests: peerProfile?.sharedInterests,
        sharedPrompt: peerProfile?.prompts[0]
          ? {
              question: peerProfile.prompts[0].question,
              answer: peerProfile.prompts[0].answer,
            }
          : null,
        consentToContext,
        selectedSnippets: consentToContext ? recentTexts.slice(-3) : undefined,
      });
      setSuggestions(res.suggestions);
    } catch (err) {
      toast({
        title: "Wingmate unavailable",
        description:
          err instanceof Error ? err.message : "Could not load suggestions.",
        tone: "default",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="space-y-3.5 border-[var(--border-romantic)] bg-gradient-to-br from-[var(--bg-burgundy-tint)]/75 via-[var(--bg-surface)] to-[var(--bg-elevated)] p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
              <WandSparkles
                className="h-4 w-4 text-[var(--accent-rose)]"
                aria-hidden="true"
              />
              VYBE WINGMATE
            </span>
            <Badge variant="violet">Demo AI • Suggestions Only</Badge>
          </div>
          <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
            Pick an angle below to draft a reply. Wingmate inserts drafts into
            your box and never sends messages automatically.
          </p>
        </div>

        <button
          type="button"
          aria-label="Close Wingmate"
          onClick={onClose}
          className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Explicit Context Consent Control */}
      <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 p-3 text-[11px]">
        <input
          type="checkbox"
          checked={consentToContext}
          onChange={(e) => setConsentToContext(e.target.checked)}
          className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent-rose)]"
        />
        <div className="space-y-0.5">
          <span className="flex items-center gap-1 font-semibold text-[var(--text-primary)]">
            {consentToContext ? (
              <ShieldCheck
                className="h-3.5 w-3.5 text-[var(--accent-rose)]"
                aria-hidden="true"
              />
            ) : (
              <Lock
                className="h-3.5 w-3.5 text-[var(--text-muted)]"
                aria-hidden="true"
              />
            )}
            Use up to 3 recent message snippets for reply context
          </span>
          <span className="block text-[var(--text-muted)]">
            Off by default. Full chat history is never transmitted automatically.
          </span>
        </div>
      </label>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {WINGMATE_MODES.map((item) => (
          <Button
            key={item.mode}
            type="button"
            variant={mode === item.mode && suggestions.length > 0 ? "romantic" : "secondary"}
            size="sm"
            disabled={loading}
            onClick={() => void handleGenerate(item.mode)}
            className="h-auto flex-col items-start gap-0.5 py-2 text-left"
          >
            <span className="text-xs font-semibold">{item.label}</span>
            <span className="text-[10px] opacity-75">{item.desc}</span>
          </Button>
        ))}
      </div>

      {loading ? (
        <p className="text-xs text-[var(--text-muted)]">
          Crafting draft suggestions...
        </p>
      ) : suggestions.length > 0 ? (
        <div className="space-y-2">
          {suggestions.map((sug) => (
            <button
              key={sug.id}
              type="button"
              onClick={() => {
                onInsertSuggestion(sug.text);
                toast({
                  title: "Draft inserted",
                  description: "Review and personalize before sending.",
                  tone: "romance",
                });
              }}
              className={cn(
                "w-full cursor-pointer rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-left transition-all hover:border-[var(--border-romantic)] hover:bg-[var(--bg-burgundy-tint)]/35",
              )}
            >
              <div className="mb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-rose)]">
                <span>{sug.toneLabel}</span>
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Use draft
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                {sug.text}
              </p>
            </button>
          ))}
        </div>
      ) : null}
    </Card>
  );
}
