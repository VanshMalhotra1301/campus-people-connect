import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/config/env";
import type { Database } from "./database.types";

/**
 * Official @supabase/ssr server client using Next.js 16 async cookies().
 */
export async function createSupabaseServerClient() {
  if (!publicEnv.supabaseUrl || !publicEnv.supabasePublishableKey) {
    throw new Error(
      "Supabase URL and Publishable Key must be configured for server queries.",
    );
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(
    publicEnv.supabaseUrl,
    publicEnv.supabasePublishableKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Safe no-op inside Server Component read-only render contexts;
            // proxy.ts handles cookie refresh across navigations.
          }
        },
      },
    },
  );
}

/**
 * Optional server-only elevated client if SUPABASE_SERVICE_ROLE_KEY is configured.
 * Never imported or callable from client modules.
 */
export function createSupabaseServiceRoleClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!publicEnv.supabaseUrl || !serviceKey) {
    return null;
  }

  return createClient<Database>(publicEnv.supabaseUrl, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
