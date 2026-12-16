import Link from "next/link";
import { ArrowLeft, Heart, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { VybeLogo } from "@/components/branding/vybe-logo";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { SITE_CONFIG } from "@/config/site";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="relative flex min-h-screen flex-col bg-[var(--bg-canvas)]">
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <div className="flex items-center gap-4">
          <Link
            href={SITE_CONFIG.routes.landing}
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </Link>
          <VybeLogo href="/" size="sm" />
        </div>
        <ThemeToggle showLabel />
      </header>

      {/* Main Split Container */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-6 sm:px-6 lg:py-10">
        <div className="grid w-full items-stretch gap-8 lg:grid-cols-12">
          {/* Editorial Community Panel (Desktop) */}
          <aside className="hidden flex-col justify-between rounded-[2rem] border border-[var(--border-romantic)] vybe-card-romance p-8 shadow-[var(--shadow-lg)] lg:col-span-5 lg:flex">
            <div>
              <Badge variant="brand">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Independent Student Community
              </Badge>
              <h2 className="mt-5 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                Meet people on your{" "}
                <span className="font-serif italic font-normal vybe-brand-text">
                  terms
                </span>
                , with zero gatekeeping.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                {SITE_CONFIG.tagline} VYBE is an independent social and dating
                space built for students — no university affiliation or
                institutional email required.
              </p>

              <div className="mt-8 space-y-3.5">
                <div className="flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4">
                  <UserCheck
                    className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-rose)]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Register With Any Ordinary Email
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      Use Gmail, Outlook, iCloud, or any email you prefer — no
                      OTP codes, invite gates, or college verification needed.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4">
                  <Heart
                    className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-coral)]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      18+ Opt-In Dating & Optional College Info
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      Share your college or major optionally on your profile, and
                      enable dating discovery only if you are 18+ and opt in.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4">
                  <ShieldCheck
                    className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-violet)]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Phase 2 Demo Mode Auth
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      Demo sessions hash credentials locally in-browser and stay
                      cleanly isolated from future Supabase Auth production mode.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-5 text-xs text-[var(--text-muted)]">
              <span>{SITE_CONFIG.phaseLabel}</span>
              <span>Independent Platform</span>
            </div>
          </aside>

          {/* Form Card */}
          <section className="flex items-center justify-center lg:col-span-7">
            <div className="w-full max-w-md rounded-[2rem] border border-[var(--border-default)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-lg)] sm:p-8">
              <div className="mb-6">
                <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                  {title}
                </h1>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                  {subtitle}
                </p>
              </div>
              {children}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
