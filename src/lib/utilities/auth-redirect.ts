import { SITE_CONFIG } from "@/config/site";

const AUTH_EXCLUDED_PATHS = ["/login", "/signup", "/forgot-password"];

/**
 * Resolves a safe post-authentication redirect path.
 * Never redirects through /onboarding after login or signup, and rejects external/protocol-relative URLs.
 */
export function resolvePostAuthDestination(nextPath?: string | null): string {
  if (!nextPath || typeof nextPath !== "string") {
    return SITE_CONFIG.routes.home;
  }

  const trimmed = nextPath.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return SITE_CONFIG.routes.home;
  }

  const pathOnly = trimmed.split(/[?#]/, 1)[0] ?? "";
  if (
    AUTH_EXCLUDED_PATHS.some(
      (authPath) =>
        pathOnly === authPath || pathOnly.startsWith(`${authPath}/`),
    )
  ) {
    return SITE_CONFIG.routes.home;
  }

  return trimmed;
}

/**
 * Performs a full browser navigation across authentication state transitions so
 * fresh Supabase session cookies bypass any stale Next.js Client Router Cache.
 */
export function performHardNavigation(
  destination: string,
  routerReplace?: (href: string) => void,
): void {
  if (typeof window !== "undefined" && window.location) {
    window.location.replace(destination);
    return;
  }
  routerReplace?.(destination);
}
