"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ban, LogOut, Send } from "lucide-react";
import { VybeLogo } from "@/components/branding/vybe-logo";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SITE_CONFIG } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { getActiveBackendMode } from "@/lib/config/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useAuth } from "@/providers/auth-provider";

interface LatestRestrictionInfo {
  id: string;
  actionType: string;
  reason: string;
  expiresAt: string | null;
}

export default function SuspendedAccountPage() {
  const router = useRouter();
  const { session, logout } = useAuth();
  const { toast } = useToast();

  const [restriction, setRestriction] =
    React.useState<LatestRestrictionInfo | null>(null);
  const [appealText, setAppealText] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  React.useEffect(() => {
    if (!session?.userId || getActiveBackendMode() !== "supabase") return;
    let active = true;
    const supabase = createSupabaseBrowserClient();
    supabase
      .from("user_restrictions")
      .select("id, action_type, reason, expires_at")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (!active || !data) return;
        setRestriction({
          id: data.id,
          actionType: data.action_type,
          reason: data.reason,
          expiresAt: data.expires_at,
        });
      });
    return () => {
      active = false;
    };
  }, [session?.userId]);

  const handleSubmitAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restriction) {
      toast({
        title: "No active restriction record linked to appeal.",
      });
      return;
    }
    if (appealText.trim().length < 10) {
      toast({
        title: "Please share at least 10 characters explaining your appeal.",
      });
      return;
    }

    setSubmitting(true);
    try {
      if (getActiveBackendMode() === "supabase") {
        const supabase = createSupabaseBrowserClient();
        const { error } = await supabase.rpc("submit_moderation_appeal", {
          p_restriction_id: restriction.id,
          p_justification: appealText.trim(),
        });
        if (error) throw new Error(error.message);
      }
      setSubmitted(true);
      toast({
        title: "Moderation appeal submitted",
        description: "Our safety team will review your case in the Appeals Queue.",
        tone: "success",
      });
    } catch (err) {
      toast({
        title: "Could not submit appeal",
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    router.push(SITE_CONFIG.routes.login);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 py-12 text-center">
      <VybeLogo href="/" size="lg" className="mb-8" />
      <div className="w-full max-w-lg rounded-3xl border border-rose-500/30 bg-[var(--bg-elevated)] p-8 text-left shadow-[var(--shadow-lg)]">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
          <Ban className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-center font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Account Restricted or Suspended
        </h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-[var(--text-secondary)]">
          Access to interactive campus features is currently paused while an
          account suspension or restriction is active.
        </p>

        {restriction ? (
          <div className="mt-5 rounded-2xl border border-rose-500/20 bg-[var(--bg-surface)] p-4 text-xs">
            <p className="font-semibold uppercase tracking-wider text-rose-300">
              Decision: {restriction.actionType}
            </p>
            <p className="mt-1 text-[var(--text-primary)]">
              {restriction.reason}
            </p>
            {restriction.expiresAt ? (
              <p className="mt-1 text-[var(--text-muted)]">
                Scheduled lift:{" "}
                {new Date(restriction.expiresAt).toLocaleString()}
              </p>
            ) : null}
          </div>
        ) : null}

        {!submitted && restriction ? (
          <form onSubmit={handleSubmitAppeal} className="mt-6 space-y-3">
            <label
              htmlFor="suspended-appeal"
              className="block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Submit a Moderation Appeal
            </label>
            <Textarea
              id="suspended-appeal"
              rows={4}
              value={appealText}
              onChange={(e) => setAppealText(e.target.value)}
              placeholder="Provide context explaining why this moderation decision should be reviewed..."
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full"
              isLoading={submitting}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Submit Appeal for Review
            </Button>
          </form>
        ) : submitted ? (
          <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
            Your appeal has been logged for review by a Platform Admin or
            Moderator.
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/">Return Home</Link>
          </Button>
          <Button variant="secondary" size="sm" onClick={handleSignOut}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign Out
          </Button>
        </div>
      </div>
    </div>
  );
}
