import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildAnalyticsCsv, hasAdminPermission } from "@/lib/validation/admin";
import type { AdminCommandCentreData, AdminSessionContext } from "@/types";

export async function GET(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }

  const { data: sessData } = await supabase.rpc("admin_get_my_session");
  const adminSess = sessData as unknown as AdminSessionContext | null;
  if (!adminSess || !hasAdminPermission(adminSess, "analytics.export")) {
    return NextResponse.json(
      { error: "Forbidden: requires analytics.export permission." },
      { status: 403 },
    );
  }

  const url = new URL(request.url);
  const days = Math.max(
    1,
    Math.min(365, Number(url.searchParams.get("days") ?? 30) || 30),
  );
  const format = url.searchParams.get("format") === "json" ? "json" : "csv";

  const { data, error } = await supabase.rpc("admin_get_command_centre", {
    p_days: days,
  });
  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to query analytics." },
      { status: 500 },
    );
  }

  const cc = data as unknown as AdminCommandCentreData;
  if (format === "json") {
    return NextResponse.json({
      exportedAt: new Date().toISOString(),
      windowDays: days,
      metrics: cc.metrics,
      series: cc.series,
    });
  }

  const csv = buildAnalyticsCsv(
    ["Date", "Registrations", "Posts", "Confessions", "Matches", "Messages", "Reports"],
    cc.series.map((row) => [
      row.date,
      row.registrations,
      row.posts,
      row.confessions,
      row.matches,
      row.messages,
      row.reports,
    ]),
  );

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vybe-analytics-${days}d.csv"`,
    },
  });
}
