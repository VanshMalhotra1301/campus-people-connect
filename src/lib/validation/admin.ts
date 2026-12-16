import { z } from "zod";
import type { AdminPermissionKey, AdminSessionContext } from "@/types";

export const adminActionReasonSchema = z
  .string()
  .trim()
  .min(3, "A reason of at least 3 characters is mandatory.")
  .max(600, "Reason cannot exceed 600 characters.");

export const adminInvestigationSchema = z.object({
  caseId: z
    .string()
    .trim()
    .min(3, "Enter a formal safety Case ID (at least 3 characters).")
    .max(80),
  reason: z
    .string()
    .trim()
    .min(10, "Investigation justification must be at least 10 characters.")
    .max(600),
});

export const adminAnnouncementSchema = z.object({
  title: z.string().trim().min(3, "Title is required.").max(120),
  body: z.string().trim().min(5, "Body is required.").max(800),
  category: z.enum([
    "Platform Updates",
    "Maintenance",
    "Community Guidelines",
    "New Features",
    "Safety Notices",
  ]),
  targetAudience: z.enum([
    "all",
    "active",
    "dating_opt_in",
    "policy_affected",
  ]),
  status: z.enum(["draft", "scheduled", "published", "unpublished"]),
});

export function hasAdminPermission(
  session: AdminSessionContext | null | undefined,
  permission: AdminPermissionKey,
): boolean {
  return Boolean(
    session &&
      session.isAdmin &&
      session.status === "active" &&
      session.permissions.includes(permission),
  );
}

export function buildAnalyticsCsv(
  headers: string[],
  rows: Array<Array<string | number>>,
): string {
  const esc = (v: string | number) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [
    headers.map(esc).join(","),
    ...rows.map((r) => r.map(esc).join(",")),
  ].join("\n");
}
