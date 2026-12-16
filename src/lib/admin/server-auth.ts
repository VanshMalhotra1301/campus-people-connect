import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getServerBackendMode } from "@/lib/config/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasAdminPermission } from "@/lib/validation/admin";
import type { AdminPermissionKey, AdminSessionContext } from "@/types";

const EMPTY_ADMIN_SESSION: AdminSessionContext = {
  isAdmin: false,
  userId: null,
  roleKey: null,
  displayName: null,
  hierarchyRank: 0,
  status: null,
  permissions: [],
};

/**
 * Verifies the active Supabase Auth session with the Auth server and resolves
 * authoritative RBAC role + permission matrix from PostgreSQL.
 */
export async function getServerAdminSession(): Promise<{
  authenticated: boolean;
  email: string | null;
  adminSession: AdminSessionContext;
}> {
  await connection();

  if (getServerBackendMode() !== "supabase") {
    return {
      authenticated: false,
      email: null,
      adminSession: EMPTY_ADMIN_SESSION,
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      authenticated: false,
      email: null,
      adminSession: EMPTY_ADMIN_SESSION,
    };
  }

  const { data, error } = await supabase.rpc("admin_get_my_session");
  if (error || !data || typeof data !== "object" || Array.isArray(data)) {
    return {
      authenticated: true,
      email: user.email ?? null,
      adminSession: { ...EMPTY_ADMIN_SESSION, userId: user.id },
    };
  }

  const parsed = data as unknown as AdminSessionContext;
  return {
    authenticated: true,
    email: user.email ?? null,
    adminSession: {
      isAdmin: Boolean(parsed.isAdmin),
      userId: parsed.userId ?? user.id,
      roleKey: parsed.roleKey ?? null,
      displayName: parsed.displayName ?? null,
      hierarchyRank: Number(parsed.hierarchyRank ?? 0),
      status: parsed.status ?? null,
      permissions: Array.isArray(parsed.permissions) ? parsed.permissions : [],
    },
  };
}

/**
 * Server Component route guard for every /admin route.
 * Unauthenticated visitors redirect to /login; non-admins or unauthorized roles receive an explicit authorization block.
 */
export async function requireServerAdminRoute(
  nextPath = "/admin",
  requiredPermission?: AdminPermissionKey,
): Promise<{
  email: string | null;
  adminSession: AdminSessionContext;
  authorized: boolean;
  missingPermission?: AdminPermissionKey;
}> {
  const { authenticated, email, adminSession } = await getServerAdminSession();
  if (!authenticated) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  if (!adminSession.isAdmin) {
    return { email, adminSession, authorized: false };
  }

  if (requiredPermission && !hasAdminPermission(adminSession, requiredPermission)) {
    return {
      email,
      adminSession,
      authorized: false,
      missingPermission: requiredPermission,
    };
  }

  return { email, adminSession, authorized: true };
}
