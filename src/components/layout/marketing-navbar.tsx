"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, Sparkles, X } from "lucide-react";
import { VybeLogo } from "@/components/branding/vybe-logo";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { Button, IconButton } from "@/components/ui/button";
import { MARKETING_NAV_LINKS } from "@/config/navigation";
import { SITE_CONFIG } from "@/config/site";

export function MarketingNavbar() {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] vybe-glass">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <VybeLogo href="/" size="md" />

        <nav
          aria-label="Primary marketing navigation"
          className="hidden items-center gap-8 md:flex"
        >
          {MARKETING_NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <ThemeToggle />
          <Button variant="ghost" size="sm" asChild>
            <Link href={SITE_CONFIG.routes.login}>Login</Link>
          </Button>
          <Button variant="primary" size="sm" asChild>
            <Link href={SITE_CONFIG.routes.signup}>
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Join VYBE
            </Link>
          </Button>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <IconButton
            label={mobileOpen ? "Close menu" : "Open menu"}
            variant="subtle"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </IconButton>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-4 md:hidden">
          <nav
            aria-label="Mobile marketing navigation"
            className="flex flex-col gap-2"
          >
            {MARKETING_NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[var(--border-subtle)] pt-4">
            <Button variant="secondary" size="md" asChild>
              <Link
                href={SITE_CONFIG.routes.login}
                onClick={() => setMobileOpen(false)}
              >
                Login
              </Link>
            </Button>
            <Button variant="primary" size="md" asChild>
              <Link
                href={SITE_CONFIG.routes.signup}
                onClick={() => setMobileOpen(false)}
              >
                Join VYBE
              </Link>
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
