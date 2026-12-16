import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { ReportReasonType, ReportTargetType } from "@/types";

export class SupabaseReportRepository {
  async submitReport(input: {
    reporterUserId: string;
    targetType: ReportTargetType;
    targetId: string;
    reason: ReportReasonType;
    details?: string;
  }): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.from("reports").insert({
      reporter_user_id: input.reporterUserId,
      target_type: input.targetType,
      target_id: input.targetId,
      reason: input.reason,
      details: input.details?.trim() || null,
    });
    if (error) throw new Error(error.message);
  }

  async toggleBlock(
    blockerId: string,
    blockedId: string,
    currentlyBlocked: boolean,
  ): Promise<boolean> {
    if (blockerId === blockedId) {
      throw new Error("You cannot block yourself.");
    }
    const supabase = createSupabaseBrowserClient();
    if (currentlyBlocked) {
      const { error } = await supabase
        .from("user_blocks")
        .delete()
        .eq("blocker_id", blockerId)
        .eq("blocked_id", blockedId);
      if (error) throw new Error(error.message);
      return false;
    }

    const { error } = await supabase
      .from("user_blocks")
      .insert({ blocker_id: blockerId, blocked_id: blockedId });
    if (error) throw new Error(error.message);
    return true;
  }
}

export const supabaseReportRepository = new SupabaseReportRepository();
