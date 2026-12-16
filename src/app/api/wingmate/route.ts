import { apiErrorResponse, apiJsonResponse } from "@/lib/api/responses";
import { getServerBackendMode } from "@/lib/config/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { wingmateRequestSchema } from "@/lib/validation/messaging";
import { generateDemoWingmateSuggestions } from "@/services/wingmate/wingmate.service";

export async function POST(request: Request) {
  try {
    if (getServerBackendMode() === "supabase") {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        return apiErrorResponse("Authentication required.", 401);
      }
    }

    const raw = await request.json();
    const parsed = wingmateRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return apiErrorResponse(
        parsed.error.issues[0]?.message ?? "Invalid Wingmate request input",
        400,
      );
    }

    // Never forwards full private chat histories; respects explicit consent toggle
    const safeInput = {
      ...parsed.data,
      selectedSnippets: parsed.data.consentToContext
        ? parsed.data.selectedSnippets
        : undefined,
    };

    const payload = generateDemoWingmateSuggestions(safeInput);
    return apiJsonResponse(payload, 200);
  } catch {
    return apiErrorResponse(
      "Unable to prepare Wingmate suggestions right now.",
      500,
    );
  }
}
