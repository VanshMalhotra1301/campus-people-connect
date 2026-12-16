import Link from "next/link";
import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import { VybeLogo } from "@/components/branding/vybe-logo";
import { Button } from "@/components/ui/button";
import { SITE_CONFIG } from "@/config/site";

export const metadata: Metadata = {
  title: "Access Restricted",
};

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 text-center">
      <VybeLogo href="/" size="lg" className="mb-8" />
      <div className="max-w-md rounded-3xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-8 shadow-[var(--shadow-lg)]">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Unauthorized Access
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          Your current session does not hold the required authorization to view
          this resource. Sign in with an authorized account or return to your
          campus feed.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button variant="primary" asChild>
            <Link href={SITE_CONFIG.routes.home}>Open Campus Home</Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link href={SITE_CONFIG.routes.login}>Sign In</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
