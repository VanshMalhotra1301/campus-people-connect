import { supabaseReportRepository } from "@/repositories/reports/supabase-report.repository";
import type { ReportReasonType, ReportTargetType } from "@/types";

export const reportBlockService = {
  submitReport(input: {
    reporterUserId: string;
    targetType: ReportTargetType;
    targetId: string;
    reason: ReportReasonType;
    details?: string;
  }) {
    return supabaseReportRepository.submitReport(input);
  },

  toggleBlock(
    blockerId: string,
    blockedId: string,
    currentlyBlocked: boolean,
  ) {
    return supabaseReportRepository.toggleBlock(
      blockerId,
      blockedId,
      currentlyBlocked,
    );
  },
};
