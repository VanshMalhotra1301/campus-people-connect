import Link from "next/link";
import { Compass, Sparkles } from "lucide-react";
import { VybeLogo } from "@/components/branding/vybe-logo";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 text-center">
      <VybeLogo href="/" size="lg" className="mb-8" />
      <div className="max-w-md rounded-3xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-8 shadow-[var(--shadow-lg)]">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Lost on campus?
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          This corner of VYBE does not exist. Head back to the landing page or open your campus home.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button variant="primary" asChild>
            <Link href="/home">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Open Campus Home
            </Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link href="/">Return Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
