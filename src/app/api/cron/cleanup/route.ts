import { NextResponse } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

/**
 * Scheduled Vercel Cron handler for automated story expiry cleanup and expired
 * suspension lifting. Requires Authorization: Bearer <CRON_SECRET> and server
 * SUPABASE_SERVICE_ROLE_KEY.
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization");

  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured on this deployment." },
      { status: 503 },
    );
  }

  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const adminClient = createSupabaseServiceRoleClient();
  if (!adminClient) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SERVICE_ROLE_KEY is required for automated maintenance cron execution.",
      },
      { status: 503 },
    );
  }

  try {
    const { data: storiesCleaned, error: storyErr } = await adminClient.rpc(
      "cleanup_expired_stories",
    );
    if (storyErr) {
      return NextResponse.json({ error: storyErr.message }, { status: 500 });
    }

    const { data: liftedRows, error: liftErr } = await adminClient
      .from("private_profiles")
      .update({
        account_status: "active",
        suspended_until: null,
        suspension_reason: null,
      })
      .eq("account_status", "suspended")
      .not("suspended_until", "is", null)
      .lte("suspended_until", new Date().toISOString())
      .select("user_id");

    if (liftErr) {
      return NextResponse.json({ error: liftErr.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      storiesCleaned: Number(storiesCleaned ?? 0),
      suspensionsLifted: liftedRows?.length ?? 0,
      ranAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Scheduled cleanup sweep failed." },
      { status: 500 },
    );
  }
}
