import { afterEach, describe, expect, it, vi } from "vitest";

describe("Production Environment Hardening (Phase 8)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("never falls back to demo mode when NODE_ENV is production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_BACKEND_MODE", "demo");
    vi.stubEnv("BACKEND_MODE", "demo");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");

    const envModule = await import("@/lib/config/env");
    expect(envModule.isProductionRuntime()).toBe(true);
    expect(envModule.publicEnv.backendMode).toBe("supabase");
    expect(envModule.getActiveBackendMode()).toBe("supabase");
    expect(envModule.getServerBackendMode()).toBe("supabase");
    expect(envModule.isSupabaseConfigured()).toBe(false);
  });

  it("resolves Vercel HTTPS metadata base cleanly from VERCEL_PROJECT_PRODUCTION_URL", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "vybe-campus.vercel.app");

    const envModule = await import("@/lib/config/env");
    expect(envModule.publicEnv.appUrl).toBe("https://vybe-campus.vercel.app");
  });

  it("keeps demo mode explicitly available only in non-production environments", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("NEXT_PUBLIC_BACKEND_MODE", "demo");
    vi.stubEnv("BACKEND_MODE", "demo");

    const envModule = await import("@/lib/config/env");
    expect(envModule.isProductionRuntime()).toBe(false);
    expect(envModule.getActiveBackendMode()).toBe("demo");
    expect(envModule.getServerBackendMode()).toBe("demo");
  });
});
