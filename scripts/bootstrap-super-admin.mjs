#!/usr/bin/env node
/**
 * VYBE Trusted Server-Side Super Admin Bootstrap Script (Phase 7)
 *
 * Usage:
 *   DATABASE_URL="postgresql://postgres:..." node scripts/bootstrap-super-admin.mjs --user-id <AUTH_USER_UUID> --reason "Initial platform owner bootstrap"
 *   OR
 *   DATABASE_URL="postgresql://postgres:..." node scripts/bootstrap-super-admin.mjs --email "owner@example.com" --reason "Initial platform owner bootstrap"
 *
 * Security Rules:
 * - Never auto-grants admin on signup or based on email domain.
 * - Requires an existing verified Supabase Auth account UUID/email AND a direct trusted database connection.
 * - Updates public.admin_assignments, public.user_roles, auth.users.raw_app_meta_data, and appends an immutable audit log record.
 * - Never prints database passwords or secrets.
 */

import pg from "pg";

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith("--") && argv[i + 1]) {
      out[arg.slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const userIdArg = args["user-id"]?.trim();
  const emailArg = args.email?.trim()?.toLowerCase();
  const reason =
    args.reason?.trim() || "Initial Super Admin bootstrap via trusted server CLI";

  if (!userIdArg && !emailArg) {
    console.error(
      "Usage: node scripts/bootstrap-super-admin.mjs --user-id <UUID> | --email <email> [--reason \"...\"]",
    );
    process.exit(1);
  }

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error(
      "Missing DATABASE_URL environment variable. Pass your Postgres connection string cleanly via env.",
    );
    process.exit(1);
  }

  const client = new pg.Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  try {
    await client.query("BEGIN");

    const userRes = userIdArg
      ? await client.query(
          `SELECT id, email FROM auth.users WHERE id = $1::uuid LIMIT 1`,
          [userIdArg],
        )
      : await client.query(
          `SELECT id, email FROM auth.users WHERE lower(email) = $1 LIMIT 1`,
          [emailArg],
        );

    if (userRes.rows.length === 0) {
      throw new Error("Matching Supabase Auth user was not found.");
    }

    const targetUser = userRes.rows[0];

    await client.query(
      `INSERT INTO public.admin_assignments (
        user_id, role_key, status, assigned_reason
      ) VALUES ($1, 'super_admin', 'active', $2)
      ON CONFLICT (user_id) DO UPDATE SET
        role_key = 'super_admin',
        status = 'active',
        revoked_permissions = ARRAY[]::text[],
        assigned_reason = EXCLUDED.assigned_reason,
        updated_at = now()`,
      [targetUser.id, reason],
    );

    await client.query(
      `INSERT INTO public.user_roles (user_id, role)
       VALUES ($1, 'moderator')
       ON CONFLICT (user_id) DO UPDATE SET role = 'moderator'`,
      [targetUser.id],
    );

    await client.query(
      `UPDATE auth.users
       SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"vybe_admin_role":"super_admin"}'::jsonb
       WHERE id = $1`,
      [targetUser.id],
    );

    await client.query(
      `INSERT INTO public.admin_audit_logs (
        actor_admin_id, action, target_type, target_id, reason, after_state
      ) VALUES ($1::uuid, 'rbac.super_admin_bootstrapped', 'admin_assignment', $2::text, $3::text, '{"roleKey":"super_admin","status":"active"}'::jsonb)`,
      [targetUser.id, String(targetUser.id), reason],
    );

    await client.query("COMMIT");
    console.log(
      `Super Admin bootstrapped cleanly for Auth UUID: ${targetUser.id}`,
    );
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Bootstrap failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

main();
