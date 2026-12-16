import { describe, expect, it } from "vitest";
import { ADMIN_NAV_GROUPS } from "@/config/admin-navigation";
import {
  adminActionReasonSchema,
  adminAnnouncementSchema,
  adminInvestigationSchema,
  buildAnalyticsCsv,
  hasAdminPermission,
} from "@/lib/validation/admin";
import type { AdminSessionContext } from "@/types";

const BASE_SESSION: AdminSessionContext = {
  isAdmin: true,
  userId: "11111111-1111-4111-8111-111111111111",
  roleKey: "moderator",
  displayName: "Moderator",
  hierarchyRank: 60,
  status: "active",
  permissions: ["users.view", "reports.review", "posts.remove"],
};

describe("Phase 7 Admin RBAC & Validation", () => {
  it("grants only active sessions holding the exact permission key", () => {
    expect(hasAdminPermission(BASE_SESSION, "reports.review")).toBe(true);
    expect(hasAdminPermission(BASE_SESSION, "admins.manage")).toBe(false);
    expect(
      hasAdminPermission({ ...BASE_SESSION, status: "suspended" }, "reports.review"),
    ).toBe(false);
    expect(
      hasAdminPermission({ ...BASE_SESSION, status: "revoked" }, "reports.review"),
    ).toBe(false);
    expect(
      hasAdminPermission({ ...BASE_SESSION, isAdmin: false }, "reports.review"),
    ).toBe(false);
    expect(hasAdminPermission(null, "users.view")).toBe(false);
  });

  it("enforces mandatory reasons for admin moderation actions", () => {
    expect(adminActionReasonSchema.safeParse("  ").success).toBe(false);
    expect(adminActionReasonSchema.safeParse("ok").success).toBe(false);
    expect(
      adminActionReasonSchema.safeParse("Violates harassment policy §3").success,
    ).toBe(true);
  });

  it("enforces Case ID and justification minimums for confession investigations", () => {
    expect(
      adminInvestigationSchema.safeParse({
        caseId: "A1",
        reason: "Checking author identity",
      }).success,
    ).toBe(false);

    expect(
      adminInvestigationSchema.safeParse({
        caseId: "SAFE-2026-091",
        reason: "short",
      }).success,
    ).toBe(false);

    expect(
      adminInvestigationSchema.safeParse({
        caseId: "SAFE-2026-091",
        reason:
          "Escalated threat of physical harm reported across two campus threads.",
      }).success,
    ).toBe(true);
  });

  it("validates announcement category and target audience enums", () => {
    expect(
      adminAnnouncementSchema.safeParse({
        title: "Scheduled Maintenance",
        body: "Database indexing will occur between 02:00 and 02:15 UTC.",
        category: "Maintenance",
        targetAudience: "all",
        status: "published",
      }).success,
    ).toBe(true);

    expect(
      adminAnnouncementSchema.safeParse({
        title: "Bad",
        body: "Valid body content here",
        category: "InvalidCat",
        targetAudience: "all",
        status: "published",
      }).success,
    ).toBe(false);
  });

  it("safely escapes CSV export fields containing commas, quotes, and newlines", () => {
    const csv = buildAnalyticsCsv(
      ["Domain", "Metric", "Value"],
      [
        ["Social", 'Posts "weekly", total', 42],
        ["Safety", "Line1\nLine2", 7],
      ],
    );
    expect(csv).toContain('"Posts ""weekly"", total"');
    expect(csv).toContain('"Line1\nLine2"');
  });

  it("exposes all 15 admin sections cleanly across ADMIN_NAV_GROUPS", () => {
    const hrefs = ADMIN_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.href));
    expect(hrefs).toContain("/admin");
    expect(hrefs).toContain("/admin/users");
    expect(hrefs).toContain("/admin/moderation");
    expect(hrefs).toContain("/admin/appeals");
    expect(hrefs).toContain("/admin/dating");
    expect(hrefs).toContain("/admin/messaging");
    expect(hrefs).toContain("/admin/announcements");
    expect(hrefs).toContain("/admin/analytics");
    expect(hrefs).toContain("/admin/administrators");
    expect(hrefs).toContain("/admin/roles");
    expect(hrefs).toContain("/admin/audit-logs");
    expect(hrefs).toContain("/admin/settings");
    expect(hrefs).toContain("/admin/operations");
    expect(hrefs).toContain("/admin/privacy");
  });
});
