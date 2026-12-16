import Link from "next/link";
import { Heart, ShieldCheck } from "lucide-react";
import { VybeLogo } from "@/components/branding/vybe-logo";
import { SITE_CONFIG } from "@/config/site";

export function MarketingFooter() {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <VybeLogo href="/" size="md" />
            <p className="max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
              {SITE_CONFIG.tagline} A campus-exclusive social and romantic
              discovery space designed for genuine student life.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs text-[var(--text-muted)]">
              <ShieldCheck
                className="h-3.5 w-3.5 text-[var(--accent-rose)]"
                aria-hidden="true"
              />
              <span>{SITE_CONFIG.phaseLabel} • Static Sample Preview</span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Explore Preview
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-secondary)]">
              <li>
                <Link
                  href={SITE_CONFIG.routes.home}
                  prefetch={false}
                  className="transition-colors hover:text-[var(--text-primary)]"
                >
                  Campus Home Feed
                </Link>
              </li>
              <li>
                <Link
                  href={SITE_CONFIG.routes.discover}
                  prefetch={false}
                  className="transition-colors hover:text-[var(--text-primary)]"
                >
                  Discover People
                </Link>
              </li>
              <li>
                <Link
                  href={SITE_CONFIG.routes.confessions}
                  prefetch={false}
                  className="transition-colors hover:text-[var(--text-primary)]"
                >
                  Anonymous Confessions
                </Link>
              </li>
              <li>
                <Link
                  href={SITE_CONFIG.routes.matches}
                  prefetch={false}
                  className="transition-colors hover:text-[var(--text-primary)]"
                >
                  Matches & Sparks
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-secondary)]">
              <li>
                <Link
                  href={SITE_CONFIG.routes.signup}
                  className="transition-colors hover:text-[var(--text-primary)]"
                >
                  Join VYBE
                </Link>
              </li>
              <li>
                <Link
                  href={SITE_CONFIG.routes.login}
                  className="transition-colors hover:text-[var(--text-primary)]"
                >
                  Student Login
                </Link>
              </li>
              <li>
                <Link
                  href={SITE_CONFIG.routes.forgotPassword}
                  className="transition-colors hover:text-[var(--text-primary)]"
                >
                  Reset Password
                </Link>
              </li>
              <li>
                <Link
                  href={SITE_CONFIG.routes.admin}
                  className="transition-colors hover:text-[var(--text-primary)]"
                >
                  Moderation Shell
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
          <p>VYBE Campus Platform • Midnight Romance Design System</p>
          <p className="inline-flex items-center gap-1.5">
            <span>Crafted with</span>
            <Heart
              className="h-3.5 w-3.5 fill-[var(--accent-rose)] text-[var(--accent-rose)]"
              aria-hidden="true"
            />
            <span>for campus communities</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
