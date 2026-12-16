"use client";

import * as React from "react";
import type { AdminPermissionKey, AdminSessionContext } from "@/types";

interface AdminBadgeCounts {
  pendingReports: number;
  pendingAppeals: number;
  pendingPrivacyRequests: number;
}

interface AdminContextValue {
  session: AdminSessionContext;
  can: (permission: AdminPermissionKey) => boolean;
  badges: AdminBadgeCounts;
  setBadges: React.Dispatch<React.SetStateAction<AdminBadgeCounts>>;
}

const AdminContext = React.createContext<AdminContextValue | null>(null);

export function AdminProvider({
  session,
  initialBadges,
  children,
}: {
  session: AdminSessionContext;
  initialBadges: AdminBadgeCounts;
  children: React.ReactNode;
}) {
  const [badges, setBadges] = React.useState<AdminBadgeCounts>(initialBadges);

  const can = React.useCallback(
    (permission: AdminPermissionKey) =>
      Boolean(
        session.isAdmin &&
          session.status === "active" &&
          session.permissions.includes(permission),
      ),
    [session],
  );

  return (
    <AdminContext.Provider value={{ session, can, badges, setBadges }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdminSession() {
  const ctx = React.useContext(AdminContext);
  if (!ctx) {
    throw new Error("useAdminSession must be used within AdminProvider.");
  }
  return ctx;
}
