import {
  adminActionReasonSchema,
  adminAnnouncementSchema,
  adminInvestigationSchema,
} from "@/lib/validation/admin";
import { supabaseAdminRepository } from "@/repositories/admin/supabase-admin.repository";
import type {
  AdminContentKind,
  AdminPermissionKey,
  AdminRoleKey,
  AdminUserFilter,
  PlatformAnnouncementItem,
} from "@/types";

export const adminService = {
  getMySession() {
    return supabaseAdminRepository.getMySession();
  },

  getCommandCentre(days = 30) {
    return supabaseAdminRepository.getCommandCentre(days);
  },

  listUsers(params: {
    search?: string;
    filter?: AdminUserFilter;
    limit?: number;
    offset?: number;
  }) {
    return supabaseAdminRepository.listUsers(params);
  },

  getUserDetail(targetId: string) {
    return supabaseAdminRepository.getUserDetail(targetId);
  },

  performUserAction(params: {
    targetId: string;
    action:
      | "warning"
      | "suspend"
      | "lift_suspension"
      | "ban"
      | "restore"
      | "restrict"
      | "force_reauth"
      | "request_deletion";
    reason: string;
    suspendDays?: number;
    restrictions?: {
      posting?: boolean;
      commenting?: boolean;
      messaging?: boolean;
      dating?: boolean;
    };
  }) {
    const reasonCheck = adminActionReasonSchema.safeParse(params.reason);
    if (!reasonCheck.success) {
      throw new Error(reasonCheck.error.issues[0]?.message);
    }
    return supabaseAdminRepository.performUserAction({
      ...params,
      reason: reasonCheck.data,
    });
  },

  addUserNote(targetId: string, note: string) {
    if (note.trim().length < 2) {
      throw new Error("Administrative note cannot be empty.");
    }
    return supabaseAdminRepository.addUserNote(targetId, note.trim());
  },

  listReportsQueue(params: {
    status?: string;
    targetType?: string;
    priority?: string;
    limit?: number;
  }) {
    return supabaseAdminRepository.listReportsQueue(params);
  },

  moderateReport(params: {
    reportId: string;
    action:
      | "assign"
      | "in_review"
      | "escalate"
      | "resolve"
      | "dismiss"
      | "remove_content"
      | "restore_content"
      | "add_note";
    reason: string;
    note?: string;
    priority?: "low" | "normal" | "high" | "urgent";
    assignTo?: string;
  }) {
    const reasonCheck = adminActionReasonSchema.safeParse(params.reason);
    if (!reasonCheck.success) {
      throw new Error(reasonCheck.error.issues[0]?.message);
    }
    return supabaseAdminRepository.moderateReport({
      ...params,
      reason: reasonCheck.data,
    });
  },

  listContent(kind: AdminContentKind, search = "", limit = 40) {
    return supabaseAdminRepository.listContent(kind, search, limit);
  },

  performContentAction(params: {
    kind: string;
    targetId: string;
    action: "remove" | "restore";
    reason: string;
  }) {
    const reasonCheck = adminActionReasonSchema.safeParse(params.reason);
    if (!reasonCheck.success) {
      throw new Error(reasonCheck.error.issues[0]?.message);
    }
    return supabaseAdminRepository.performContentAction({
      ...params,
      reason: reasonCheck.data,
    });
  },

  investigateConfessionAuthor(params: {
    targetKind: "confession" | "confession_comment";
    targetId: string;
    caseId: string;
    reason: string;
  }) {
    const parsed = adminInvestigationSchema.safeParse({
      caseId: params.caseId,
      reason: params.reason,
    });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message);
    }
    return supabaseAdminRepository.investigateConfessionAuthor({
      targetKind: params.targetKind,
      targetId: params.targetId,
      caseId: parsed.data.caseId,
      reason: parsed.data.reason,
    });
  },

  listAppeals(status = "all") {
    return supabaseAdminRepository.listAppeals(status);
  },

  resolveAppeal(params: {
    appealId: string;
    decision: "approved" | "rejected" | "escalated";
    reason: string;
  }) {
    if (params.reason.trim().length < 5) {
      throw new Error("Appeal decision rationale must be at least 5 characters.");
    }
    return supabaseAdminRepository.resolveAppeal({
      ...params,
      reason: params.reason.trim(),
    });
  },

  getDatingOverview(search = "") {
    return supabaseAdminRepository.getDatingOverview(search);
  },

  listMessageReports(status = "all") {
    return supabaseAdminRepository.listMessageReports(status);
  },

  inspectReportedMessageContext(messageReportId: string, reason: string) {
    if (reason.trim().length < 10) {
      throw new Error(
        "Inspection reason must be at least 10 characters and is permanently logged.",
      );
    }
    return supabaseAdminRepository.inspectReportedMessageContext(
      messageReportId,
      reason.trim(),
    );
  },

  moderateMessageReport(params: {
    reportId: string;
    action:
      | "resolve"
      | "dismiss"
      | "escalate"
      | "remove_message"
      | "restrict_sender_messaging";
    reason: string;
  }) {
    const reasonCheck = adminActionReasonSchema.safeParse(params.reason);
    if (!reasonCheck.success) {
      throw new Error(reasonCheck.error.issues[0]?.message);
    }
    return supabaseAdminRepository.moderateMessageReport({
      ...params,
      reason: reasonCheck.data,
    });
  },

  manageCircle(
    circleId: string,
    action: "make_private" | "make_public",
    reason: string,
  ) {
    const reasonCheck = adminActionReasonSchema.safeParse(reason);
    if (!reasonCheck.success) {
      throw new Error(reasonCheck.error.issues[0]?.message);
    }
    return supabaseAdminRepository.manageCircle(
      circleId,
      action,
      reasonCheck.data,
    );
  },

  listAnnouncements() {
    return supabaseAdminRepository.listAnnouncements();
  },

  saveOrPublishAnnouncement(params: {
    id?: string;
    title: string;
    body: string;
    category: PlatformAnnouncementItem["category"];
    targetAudience: PlatformAnnouncementItem["targetAudience"];
    status: PlatformAnnouncementItem["status"];
  }) {
    const parsed = adminAnnouncementSchema.safeParse(params);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message);
    }
    return supabaseAdminRepository.saveOrPublishAnnouncement({
      id: params.id,
      ...parsed.data,
    });
  },

  getAdvancedAnalytics(days = 30) {
    return supabaseAdminRepository.getAdvancedAnalytics(days);
  },

  getRbacOverview() {
    return supabaseAdminRepository.getRbacOverview();
  },

  assignOrUpdateRole(params: {
    targetUserId: string;
    roleKey: AdminRoleKey;
    status: "active" | "suspended" | "revoked";
    reason: string;
    extraPermissions?: AdminPermissionKey[];
    revokedPermissions?: AdminPermissionKey[];
  }) {
    if (params.reason.trim().length < 5) {
      throw new Error("A detailed reason (min 5 characters) is mandatory for role updates.");
    }
    return supabaseAdminRepository.assignOrUpdateRole({
      ...params,
      reason: params.reason.trim(),
    });
  },

  createInvitation(params: {
    email: string;
    roleKey: AdminRoleKey;
    reason: string;
  }) {
    const reasonCheck = adminActionReasonSchema.safeParse(params.reason);
    if (!reasonCheck.success) {
      throw new Error(reasonCheck.error.issues[0]?.message);
    }
    return supabaseAdminRepository.createInvitation({
      ...params,
      reason: reasonCheck.data,
    });
  },

  listAuditLogs(action = "all", search = "", limit = 60) {
    return supabaseAdminRepository.listAuditLogs(action, search, limit);
  },

  getSettingsAndFlags() {
    return supabaseAdminRepository.getSettingsAndFlags();
  },

  updateSetting(key: string, value: unknown, reason: string) {
    const reasonCheck = adminActionReasonSchema.safeParse(reason);
    if (!reasonCheck.success) {
      throw new Error(reasonCheck.error.issues[0]?.message);
    }
    return supabaseAdminRepository.updateSetting(key, value, reasonCheck.data);
  },

  toggleFeatureFlag(flagKey: string, isEnabled: boolean, reason: string) {
    const reasonCheck = adminActionReasonSchema.safeParse(reason);
    if (!reasonCheck.success) {
      throw new Error(reasonCheck.error.issues[0]?.message);
    }
    return supabaseAdminRepository.toggleFeatureFlag(
      flagKey,
      isEnabled,
      reasonCheck.data,
    );
  },

  listPrivacyRequests(status = "all") {
    return supabaseAdminRepository.listPrivacyRequests(status);
  },

  resolvePrivacyRequest(
    requestId: string,
    status: "in_review" | "completed" | "rejected",
    notes: string,
  ) {
    const reasonCheck = adminActionReasonSchema.safeParse(notes);
    if (!reasonCheck.success) {
      throw new Error(reasonCheck.error.issues[0]?.message);
    }
    return supabaseAdminRepository.resolvePrivacyRequest(
      requestId,
      status,
      reasonCheck.data,
    );
  },

  getOperationsStatus(severity = "all", status = "all") {
    return supabaseAdminRepository.getOperationsStatus(severity, status);
  },

  resolveErrorEvent(
    errorId: string,
    status: "acknowledged" | "resolved",
  ) {
    return supabaseAdminRepository.resolveErrorEvent(errorId, status);
  },

  runExpiredMaintenance() {
    return supabaseAdminRepository.runExpiredMaintenance();
  },
};
