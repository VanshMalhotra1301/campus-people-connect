import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";
import type {
  AdminAdvancedAnalytics,
  AdminAppealCase,
  AdminAuditLogOverview,
  AdminCommandCentreData,
  AdminContentItem,
  AdminContentKind,
  AdminDatingOverview,
  AdminMessageContextExcerpt,
  AdminMessageReportItem,
  AdminOperationsOverview,
  AdminPermissionKey,
  AdminRbacOverview,
  AdminReportCase,
  AdminRoleKey,
  AdminSessionContext,
  AdminSettingsAndFlags,
  AdminUserDetail,
  AdminUserFilter,
  AdminUserSummary,
  ConfessionInvestigationResult,
  PlatformAnnouncementItem,
  PrivacyRequestItem,
} from "@/types";

export class SupabaseAdminRepository {
  async getMySession(): Promise<AdminSessionContext> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_get_my_session");
    if (error) throw new Error(error.message);
    return data as unknown as AdminSessionContext;
  }

  async getCommandCentre(days = 30): Promise<AdminCommandCentreData> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_get_command_centre", {
      p_days: days,
    });
    if (error) throw new Error(error.message);
    return data as unknown as AdminCommandCentreData;
  }

  async listUsers(params: {
    search?: string;
    filter?: AdminUserFilter;
    limit?: number;
    offset?: number;
  }): Promise<{ total: number; items: AdminUserSummary[] }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_list_users", {
      p_search: params.search ?? "",
      p_filter: params.filter ?? "all",
      p_limit: params.limit ?? 30,
      p_offset: params.offset ?? 0,
    });
    if (error) throw new Error(error.message);
    return data as unknown as { total: number; items: AdminUserSummary[] };
  }

  async getUserDetail(targetId: string): Promise<AdminUserDetail> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_get_user_detail", {
      p_target_id: targetId,
    });
    if (error) throw new Error(error.message);
    return data as unknown as AdminUserDetail;
  }

  async performUserAction(params: {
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
  }): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("admin_user_action", {
      p_target_id: params.targetId,
      p_action: params.action,
      p_reason: params.reason,
      p_suspend_days: params.suspendDays ?? 7,
      p_restrictions: (params.restrictions ?? {}) as unknown as Json,
    });
    if (error) throw new Error(error.message);
  }

  async addUserNote(targetId: string, note: string): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("admin_add_user_note", {
      p_target_id: targetId,
      p_note: note,
    });
    if (error) throw new Error(error.message);
  }

  async listReportsQueue(params: {
    status?: string;
    targetType?: string;
    priority?: string;
    limit?: number;
  }): Promise<AdminReportCase[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_list_reports_queue", {
      p_status: params.status ?? "all",
      p_target_type: params.targetType ?? "all",
      p_priority: params.priority ?? "all",
      p_limit: params.limit ?? 50,
    });
    if (error) throw new Error(error.message);
    return (Array.isArray(data) ? data : []) as unknown as AdminReportCase[];
  }

  async moderateReport(params: {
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
  }): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("admin_moderate_report", {
      p_report_id: params.reportId,
      p_action: params.action,
      p_reason: params.reason,
      p_note: params.note ?? undefined,
      p_priority: params.priority ?? undefined,
      p_assign_to: params.assignTo ?? undefined,
    });
    if (error) throw new Error(error.message);
  }

  async listContent(
    kind: AdminContentKind,
    search = "",
    limit = 40,
  ): Promise<AdminContentItem[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_list_content", {
      p_kind: kind,
      p_search: search,
      p_limit: limit,
    });
    if (error) throw new Error(error.message);
    return (Array.isArray(data) ? data : []) as unknown as AdminContentItem[];
  }

  async performContentAction(params: {
    kind: string;
    targetId: string;
    action: "remove" | "restore";
    reason: string;
  }): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("admin_content_action", {
      p_kind: params.kind,
      p_target_id: params.targetId,
      p_action: params.action,
      p_reason: params.reason,
    });
    if (error) throw new Error(error.message);
  }

  async investigateConfessionAuthor(params: {
    targetKind: "confession" | "confession_comment";
    targetId: string;
    caseId: string;
    reason: string;
  }): Promise<ConfessionInvestigationResult> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc(
      "admin_investigate_confession_author",
      {
        p_target_kind: params.targetKind,
        p_target_id: params.targetId,
        p_case_id: params.caseId,
        p_reason: params.reason,
      },
    );
    if (error) throw new Error(error.message);
    return data as unknown as ConfessionInvestigationResult;
  }

  async listAppeals(status = "all"): Promise<AdminAppealCase[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_list_appeals", {
      p_status: status,
    });
    if (error) throw new Error(error.message);
    return (Array.isArray(data) ? data : []) as unknown as AdminAppealCase[];
  }

  async resolveAppeal(params: {
    appealId: string;
    decision: "approved" | "rejected" | "escalated";
    reason: string;
  }): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("admin_resolve_appeal", {
      p_appeal_id: params.appealId,
      p_decision: params.decision,
      p_reason: params.reason,
    });
    if (error) throw new Error(error.message);
  }

  async getDatingOverview(search = ""): Promise<AdminDatingOverview> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_get_dating_overview", {
      p_search: search,
    });
    if (error) throw new Error(error.message);
    return data as unknown as AdminDatingOverview;
  }

  async listMessageReports(status = "all"): Promise<AdminMessageReportItem[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_list_message_reports", {
      p_status: status,
    });
    if (error) throw new Error(error.message);
    return (
      Array.isArray(data) ? data : []
    ) as unknown as AdminMessageReportItem[];
  }

  async inspectReportedMessageContext(
    messageReportId: string,
    reason: string,
  ): Promise<AdminMessageContextExcerpt> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc(
      "admin_inspect_reported_message_context",
      {
        p_message_report_id: messageReportId,
        p_reason: reason,
      },
    );
    if (error) throw new Error(error.message);
    return data as unknown as AdminMessageContextExcerpt;
  }

  async moderateMessageReport(params: {
    reportId: string;
    action:
      | "resolve"
      | "dismiss"
      | "escalate"
      | "remove_message"
      | "restrict_sender_messaging";
    reason: string;
  }): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("admin_moderate_message_report", {
      p_report_id: params.reportId,
      p_action: params.action,
      p_reason: params.reason,
    });
    if (error) throw new Error(error.message);
  }

  async manageCircle(
    circleId: string,
    action: "make_private" | "make_public",
    reason: string,
  ): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("admin_manage_circle", {
      p_circle_id: circleId,
      p_action: action,
      p_reason: reason,
    });
    if (error) throw new Error(error.message);
  }

  async listAnnouncements(): Promise<PlatformAnnouncementItem[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_list_announcements");
    if (error) throw new Error(error.message);
    return (
      Array.isArray(data) ? data : []
    ) as unknown as PlatformAnnouncementItem[];
  }

  async saveOrPublishAnnouncement(params: {
    id?: string;
    title: string;
    body: string;
    category: PlatformAnnouncementItem["category"];
    targetAudience: PlatformAnnouncementItem["targetAudience"];
    status: PlatformAnnouncementItem["status"];
  }): Promise<{ id: string; status: string; notifiedCount: number }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc(
      "admin_save_or_publish_announcement",
      {
        p_id: params.id ?? undefined,
        p_title: params.title,
        p_body: params.body,
        p_category: params.category,
        p_target_audience: params.targetAudience,
        p_status: params.status,
      },
    );
    if (error) throw new Error(error.message);
    return data as { id: string; status: string; notifiedCount: number };
  }

  async getAdvancedAnalytics(days = 30): Promise<AdminAdvancedAnalytics> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_get_advanced_analytics", {
      p_days: days,
    });
    if (error) throw new Error(error.message);
    return data as unknown as AdminAdvancedAnalytics;
  }

  async getRbacOverview(): Promise<AdminRbacOverview> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_list_rbac_overview");
    if (error) throw new Error(error.message);
    return data as unknown as AdminRbacOverview;
  }

  async assignOrUpdateRole(params: {
    targetUserId: string;
    roleKey: AdminRoleKey;
    status: "active" | "suspended" | "revoked";
    reason: string;
    extraPermissions?: AdminPermissionKey[];
    revokedPermissions?: AdminPermissionKey[];
  }): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("admin_assign_or_update_role", {
      p_target_user_id: params.targetUserId,
      p_role_key: params.roleKey,
      p_status: params.status,
      p_reason: params.reason,
      p_extra_permissions: params.extraPermissions ?? [],
      p_revoked_permissions: params.revokedPermissions ?? [],
    });
    if (error) throw new Error(error.message);
  }

  async createInvitation(params: {
    email: string;
    roleKey: AdminRoleKey;
    reason: string;
  }): Promise<{ id: string; existingUserId: string | null }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_create_invitation", {
      p_email: params.email,
      p_role_key: params.roleKey,
      p_reason: params.reason,
    });
    if (error) throw new Error(error.message);
    return data as { id: string; existingUserId: string | null };
  }

  async listAuditLogs(
    action = "all",
    search = "",
    limit = 60,
  ): Promise<AdminAuditLogOverview> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_list_audit_logs", {
      p_action: action,
      p_search: search,
      p_limit: limit,
    });
    if (error) throw new Error(error.message);
    return data as unknown as AdminAuditLogOverview;
  }

  async getSettingsAndFlags(): Promise<AdminSettingsAndFlags> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_list_settings_and_flags");
    if (error) throw new Error(error.message);
    return data as unknown as AdminSettingsAndFlags;
  }

  async updateSetting(key: string, value: unknown, reason: string): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("admin_update_setting", {
      p_key: key,
      p_value: value as Json,
      p_reason: reason,
    });
    if (error) throw new Error(error.message);
  }

  async toggleFeatureFlag(
    flagKey: string,
    isEnabled: boolean,
    reason: string,
  ): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("admin_toggle_feature_flag", {
      p_flag_key: flagKey,
      p_is_enabled: isEnabled,
      p_reason: reason,
    });
    if (error) throw new Error(error.message);
  }

  async listPrivacyRequests(status = "all"): Promise<PrivacyRequestItem[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_list_privacy_requests", {
      p_status: status,
    });
    if (error) throw new Error(error.message);
    return (Array.isArray(data) ? data : []) as unknown as PrivacyRequestItem[];
  }

  async resolvePrivacyRequest(
    requestId: string,
    status: "in_review" | "completed" | "rejected",
    notes: string,
  ): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("admin_resolve_privacy_request", {
      p_request_id: requestId,
      p_status: status,
      p_notes: notes,
    });
    if (error) throw new Error(error.message);
  }

  async getOperationsStatus(
    severity = "all",
    status = "all",
  ): Promise<AdminOperationsOverview> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_get_operations_status", {
      p_severity: severity,
      p_status: status,
    });
    if (error) throw new Error(error.message);
    return data as unknown as AdminOperationsOverview;
  }

  async resolveErrorEvent(
    errorId: string,
    status: "acknowledged" | "resolved",
  ): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("admin_resolve_error_event", {
      p_error_id: errorId,
      p_status: status,
    });
    if (error) throw new Error(error.message);
  }

  async runExpiredMaintenance(): Promise<{
    storiesCleaned: number;
    suspensionsLifted: number;
  }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_run_expired_maintenance");
    if (error) throw new Error(error.message);
    return data as { storiesCleaned: number; suspensionsLifted: number };
  }
}

export const supabaseAdminRepository = new SupabaseAdminRepository();
