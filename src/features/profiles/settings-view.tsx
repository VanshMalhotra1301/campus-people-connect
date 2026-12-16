"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  Bell,
  Check,
  Edit3,
  Lock,
  LogOut,
  MessageCircle,
  Moon,
  Palette,
  Shield,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SITE_CONFIG } from "@/config/site";
import { THEME_OPTIONS } from "@/config/theme";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { useAuth } from "@/providers/auth-provider";
import { useVybeTheme } from "@/providers/theme-provider";

export function SettingsView() {
  const router = useRouter();
  const { theme, setTheme } = useVybeTheme();
  const { logout } = useAuth();
  const { toast } = useToast();

  return (
    <div className="space-y-5">
      <PageHeader
        badge="Settings & Preferences"
        title="Customize your VYBE account"
        description="Jump to profile editing, privacy & discovery controls, onboarding, or switch between Midnight Romance and Light Rose themes."
      />

      {/* Quick Navigation Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href={SITE_CONFIG.routes.profileEdit}
          className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 transition-all hover:border-[var(--border-romantic)]"
        >
          <Edit3
            className="h-5 w-5 text-[var(--accent-rose)]"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-display text-sm font-semibold text-[var(--text-primary)]">
            Profile Editor
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Avatar style, bio, college info, interests &amp; prompts.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-rose)]">
            Open <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </Link>

        <Link
          href={SITE_CONFIG.routes.accountSettings}
          className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 transition-all hover:border-[var(--border-romantic)]"
        >
          <Shield
            className="h-5 w-5 text-[var(--accent-coral)]"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-display text-sm font-semibold text-[var(--text-primary)]">
            Account &amp; Password
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Display name, username, password reset &amp; account deletion.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-rose)]">
            Manage <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </Link>

        <Link
          href={SITE_CONFIG.routes.privacySettings}
          className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 transition-all hover:border-[var(--border-romantic)]"
        >
          <Lock
            className="h-5 w-5 text-[var(--accent-violet)]"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-display text-sm font-semibold text-[var(--text-primary)]">
            Privacy &amp; Safety
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Followers &amp; story controls, 18+ dating visibility &amp; blocking.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-rose)]">
            Configure <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </Link>

        <Link
          href={SITE_CONFIG.routes.followerSettings}
          className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 transition-all hover:border-[var(--border-romantic)]"
        >
          <Users
            className="h-5 w-5 text-[var(--accent-rose)]"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-display text-sm font-semibold text-[var(--text-primary)]">
            Followers &amp; Close Friends
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Approve follow requests, search followers &amp; manage Close Friends.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-rose)]">
            Open <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </Link>

        <Link
          href={SITE_CONFIG.routes.notificationSettings}
          className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 transition-all hover:border-[var(--border-romantic)]"
        >
          <Bell
            className="h-5 w-5 text-[var(--accent-violet)]"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-display text-sm font-semibold text-[var(--text-primary)]">
            Notification Preferences
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Control likes, comments, followers, matches, DMs &amp; events alerts.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-rose)]">
            Configure <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </Link>

        <Link
          href={SITE_CONFIG.routes.messagingSettings}
          className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 transition-all hover:border-[var(--border-romantic)]"
        >
          <MessageCircle
            className="h-5 w-5 text-[var(--accent-rose)]"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-display text-sm font-semibold text-[var(--text-primary)]">
            Messaging Privacy
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Message requests, read receipts &amp; live online presence.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-rose)]">
            Configure <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </Link>

        <Link
          href={SITE_CONFIG.routes.activity}
          className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 transition-all hover:border-[var(--border-romantic)]"
        >
          <Activity
            className="h-5 w-5 text-[var(--accent-coral)]"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-display text-sm font-semibold text-[var(--text-primary)]">
            Personal Activity
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Review your own posts, comments, reactions &amp; social history.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-rose)]">
            View History <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </Link>

        <Link
          href={SITE_CONFIG.routes.onboarding}
          className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 transition-all hover:border-[var(--border-romantic)]"
        >
          <Sparkles
            className="h-5 w-5 text-[var(--accent-coral)]"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-display text-sm font-semibold text-[var(--text-primary)]">
            Onboarding Wizard
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Walk through the 10-step profile setup flow anytime.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-rose)]">
            Launch <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </Link>
      </div>

      {/* Theme Selector */}
      <Card className="p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-[var(--accent-rose)]" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Visual Theme
          </h2>
        </div>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Midnight Romance is VYBE&apos;s signature dark aesthetic. Light Rose is
          available for bright daytime browsing.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {THEME_OPTIONS.map((option) => {
            const active = theme === option.id;
            const Icon = option.id === "midnight-romance" ? Moon : Sun;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  setTheme(option.id);
                  toast({
                    title: `Theme switched to ${option.label}`,
                    description: "Applied across all VYBE views.",
                    tone: "romance",
                  });
                }}
                className={cn(
                  "flex cursor-pointer items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-all",
                  active
                    ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/75 shadow-[var(--glow-rose)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-default)]",
                )}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <Icon
                      className="h-4 w-4 text-[var(--accent-rose)]"
                      aria-hidden="true"
                    />
                    <span>{option.label}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {option.description}
                  </p>
                </div>
                {active ? (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full vybe-brand-gradient text-white">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Session Sign Out */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Demo Session
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            Sign out to return to the login screen or test another demo account.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => {
            void logout().then(() => router.push(SITE_CONFIG.routes.login));
          }}
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign Out
        </Button>
      </Card>
    </div>
  );
}
