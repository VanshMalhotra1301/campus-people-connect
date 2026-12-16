import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  getServerBackendMode,
  isProductionRuntime,
  publicEnv,
} from "@/lib/config/env";
import type { Database } from "./database.types";

const PROTECTED_PREFIXES = [
  "/home",
  "/explore",
  "/search",
  "/notifications",
  "/activity",
  "/discover",
  "/confessions",
  "/matches",
  "/crush-lab",
  "/secret-admirers",
  "/dating",
  "/messages",
  "/message-requests",
  "/stories",
  "/circles",
  "/communities",
  "/events",
  "/profile",
  "/settings",
  "/onboarding",
  "/admin",
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function applyPrivateNoStore(res: NextResponse, pathname: string): NextResponse {
  if (isProtectedPath(pathname) || pathname.startsWith("/api/")) {
    res.headers.set("Cache-Control", "private, no-store, max-age=0");
  }
  return res;
}

export async function updateSupabaseSession(request: NextRequest) {
  let response = NextResponse.next({
    request,
  });

  const { pathname } = request.nextUrl;

  if (getServerBackendMode() !== "supabase") {
    return applyPrivateNoStore(response, pathname);
  }

  if (!publicEnv.supabaseUrl || !publicEnv.supabasePublishableKey) {
    if (isProductionRuntime() && (isProtectedPath(pathname) || pathname.startsWith("/api/"))) {
      return NextResponse.json(
        {
          error:
            "VYBE server configuration error: Supabase environment variables are missing.",
        },
        { status: 503 },
      );
    }
    return applyPrivateNoStore(response, pathname);
  }

  const supabase = createServerClient<Database>(
    publicEnv.supabaseUrl,
    publicEnv.supabasePublishableKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Refreshes session cookies and verifies user with Supabase Auth server
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtectedPath(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && isProtectedPath(pathname)) {
    const { data: priv } = await supabase
      .from("private_profiles")
      .select("account_status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (
      priv?.account_status === "suspended" ||
      priv?.account_status === "banned"
    ) {
      const suspendedUrl = request.nextUrl.clone();
      suspendedUrl.pathname = "/suspended";
      suspendedUrl.searchParams.delete("next");
      return NextResponse.redirect(suspendedUrl);
    }
  }

  if (user && (pathname === "/login" || pathname === "/signup")) {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = "/home";
    homeUrl.searchParams.delete("next");
    return NextResponse.redirect(homeUrl);
  }

  return applyPrivateNoStore(response, pathname);
}
