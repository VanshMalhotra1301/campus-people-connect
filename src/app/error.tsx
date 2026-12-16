"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 text-center">
      <div className="max-w-md rounded-3xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-8 shadow-[var(--shadow-lg)]">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--status-danger)]/15 text-[var(--status-danger)]">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
          We hit a small snag
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Something unexpected interrupted this page. Try refreshing or return home.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="primary" size="md" onClick={reset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
          <Button variant="secondary" size="md" asChild>
            <Link href="/">Back to VYBE</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
