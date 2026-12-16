import { NextResponse } from "next/server";
import { wingmateRequestSchema } from "@/lib/validation/messaging";
import { generateDemoWingmateSuggestions } from "@/services/wingmate/wingmate.service";

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = wingmateRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid Wingmate request input",
        },
        { status: 400 },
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
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(
      { error: "Unable to prepare Wingmate suggestions right now." },
      { status: 500 },
    );
  }
}
