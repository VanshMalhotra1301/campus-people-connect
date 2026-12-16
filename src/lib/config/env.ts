import { DEFAULT_THEME, type VybeTheme } from "@/config/theme";

export type BackendMode = "supabase" | "demo";

function resolveAppUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured;

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return vercelProd.startsWith("http") ? vercelProd : `https://${vercelProd}`;
  }

  const vercelPreview = process.env.VERCEL_URL?.trim();
  if (vercelPreview) {
    return vercelPreview.startsWith("http")
      ? vercelPreview
      : `https://${vercelPreview}`;
  }

  return "http://localhost:3000";
}

export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production";
}

/**
 * Public client-safe environment configuration.
 * Never read or re-export secret server keys from this module.
 */
export const publicEnv = {
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? "VYBE",
  appTagline:
    process.env.NEXT_PUBLIC_APP_TAGLINE ??
    "Your Campus. Your People. Your Story.",
  appUrl: resolveAppUrl(),
  backendMode:
    !isProductionRuntime() &&
    (process.env.NEXT_PUBLIC_BACKEND_MODE as BackendMode | undefined) === "demo"
      ? ("demo" as const)
      : ("supabase" as const),
  defaultTheme:
    (process.env.NEXT_PUBLIC_DEFAULT_THEME as VybeTheme | undefined) ??
    DEFAULT_THEME,
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabasePublishableKey:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    "",
} as const;

export function isSupabaseConfigured(): boolean {
  return Boolean(publicEnv.supabaseUrl && publicEnv.supabasePublishableKey);
}

/**
 * Production runtime NEVER falls back silently to demo mode or mock data.
 * Local development and unit tests (NODE_ENV !== "production") may use explicit demo mode.
 */
export function getActiveBackendMode(): BackendMode {
  if (isProductionRuntime()) {
    return "supabase";
  }
  if (publicEnv.backendMode === "demo") return "demo";
  return isSupabaseConfigured() ? "supabase" : "demo";
}

export function getServerBackendMode(): BackendMode {
  if (isProductionRuntime()) {
    return "supabase";
  }
  const raw =
    process.env.BACKEND_MODE ?? process.env.NEXT_PUBLIC_BACKEND_MODE ?? "supabase";
  if (raw === "demo") return "demo";
  return isSupabaseConfigured() ? "supabase" : "demo";
}
