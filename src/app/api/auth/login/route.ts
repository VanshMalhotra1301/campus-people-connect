import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSupabaseServerClient,
  createSupabaseServiceRoleClient,
} from "@/lib/supabase/server";

const bodySchema = z.object({
  identifier: z.string().trim().min(2),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: "Invalid login credentials." },
        { status: 400 },
      );
    }

    const { identifier, password } = parsed.data;
    let emailToAuth = identifier.toLowerCase();

    if (!identifier.includes("@")) {
      // Server-only username resolution (never returns email to client or exposes existence)
      const adminClient = createSupabaseServiceRoleClient();
      if (!adminClient) {
        return NextResponse.json(
          {
            ok: false,
            message:
              "Sign in using your registered email address (username lookup requires server service configuration).",
          },
          { status: 400 },
        );
      }

      const { data: resolvedEmail } = await adminClient.rpc(
        "resolve_login_email",
        { p_username: identifier.toLowerCase() },
      );

      if (!resolvedEmail) {
        return NextResponse.json(
          { ok: false, message: "Invalid login credentials." },
          { status: 401 },
        );
      }

      emailToAuth = resolvedEmail;
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailToAuth,
      password,
    });

    if (error || !data.user) {
      // Generic message: never reveal whether email or username exists
      return NextResponse.json(
        { ok: false, message: "Invalid login credentials." },
        { status: 401 },
      );
    }

    const { data: profileRow } = await supabase
      .from("profiles")
      .select("username, display_name")
      .eq("id", data.user.id)
      .maybeSingle();

    return NextResponse.json({
      ok: true,
      userId: data.user.id,
      email: data.user.email ?? emailToAuth,
      username: profileRow?.username ?? "",
      fullName: profileRow?.display_name ?? "VYBE Member",
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: "Unable to sign in right now." },
      { status: 500 },
    );
  }
}
