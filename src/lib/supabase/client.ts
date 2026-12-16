import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/config/env";
import type { Database } from "./database.types";

let browserClient: SupabaseClient<Database> | null = null;

/**
 * Official @supabase/ssr cookie-backed browser client.
 * Never stores auth tokens in localStorage.
 */
export function createSupabaseBrowserClient(): SupabaseClient<Database> {
  if (!publicEnv.supabaseUrl || !publicEnv.supabasePublishableKey) {
    throw new Error(
      "Supabase URL and Publishable Key must be set in .env.local.",
    );
  }

  if (!browserClient) {
    browserClient = createBrowserClient<Database>(
      publicEnv.supabaseUrl,
      publicEnv.supabasePublishableKey,
    );
  }

  return browserClient;
}
