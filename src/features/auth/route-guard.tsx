"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { VybeLogo } from "@/components/branding/vybe-logo";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE_CONFIG } from "@/config/site";
import { useAuth } from "@/providers/auth-provider";

interface RouteGuardProps {
  children: React.ReactNode;
}

/**
 * Protects authenticated routes and enforces suspended/banned redirection in client mode.
 * Production authorization relies on proxy.ts server checks, SSR session verification, and Supabase RLS.
 */
export function RouteGuard({ children }: RouteGuardProps) {
  const { isReady, isAuthenticated, privateProfile } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isRestricted =
    privateProfile?.accountStatus === "suspended" ||
    privateProfile?.accountStatus === "banned";

  React.useEffect(() => {
    if (isReady && !isAuthenticated) {
      const nextParam = encodeURIComponent(pathname || SITE_CONFIG.routes.home);
      router.replace(`${SITE_CONFIG.routes.login}?next=${nextParam}`);
      return;
    }

    if (isReady && isAuthenticated && isRestricted && pathname !== "/suspended") {
      router.replace("/suspended");
    }
  }, [isReady, isAuthenticated, isRestricted, pathname, router]);

  if (!isReady || !isAuthenticated || isRestricted) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4">
        <div className="w-full max-w-md space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-lg)]">
          <div className="flex items-center justify-between">
            <VybeLogo href="/" size="sm" />
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Checking session...
            </span>
          </div>
          <Skeleton className="h-12 w-full rounded-2xl" />
          <Skeleton className="h-28 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
