import * as React from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { requireServerAdminRoute } from "@/lib/admin/server-auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AdminCommandCentreData } from "@/types";

export const metadata: Metadata = {
  title: {
    default: "Master Control Centre | VYBE Admin",
    template: "%s | VYBE Admin",
  },
  description: "Enterprise operations, moderation, safety, analytics, and RBAC control console.",
};

async function AdminLayoutGate({ children }: { children: React.ReactNode }) {
  const { email, adminSession, authorized } = await requireServerAdminRoute("/admin");

  let initialBadges = {
    pendingReports: 0,
    pendingAppeals: 0,
    pendingPrivacyRequests: 0,
  };

  if (authorized && adminSession.isAdmin) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data } = await supabase.rpc("admin_get_command_centre", {
        p_days: 7,
      });
      const cc = data as unknown as AdminCommandCentreData | null;
      if (cc?.metrics) {
        initialBadges = {
          pendingReports: cc.metrics.pendingReports ?? 0,
          pendingAppeals: cc.metrics.pendingAppeals ?? 0,
          pendingPrivacyRequests: cc.metrics.pendingPrivacyRequests ?? 0,
        };
      }
    } catch {
      // Keep zero counts on transient read issue
    }
  }

  return (
    <AdminShell
      session={adminSession}
      email={email}
      initialBadges={initialBadges}
      authorized={authorized}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-[#08090f] p-6">
          <Skeleton className="h-14 w-full rounded-2xl bg-[#10111a]" />
          <div className="mt-6 grid gap-4 sm:grid-cols-4">
            <Skeleton className="h-28 rounded-2xl bg-[#10111a]" />
            <Skeleton className="h-28 rounded-2xl bg-[#10111a]" />
            <Skeleton className="h-28 rounded-2xl bg-[#10111a]" />
            <Skeleton className="h-28 rounded-2xl bg-[#10111a]" />
          </div>
        </div>
      }
    >
      <AdminLayoutGate>{children}</AdminLayoutGate>
    </React.Suspense>
  );
}
