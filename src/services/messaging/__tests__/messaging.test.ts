import { describe, expect, it } from "vitest";
import { BUNDLED_VYBE_STICKERS, findStickerByToken } from "@/components/messaging/vybe-stickers";
import { EMOJI_CATEGORIES, QUICK_MESSAGE_REACTIONS } from "@/config/emojis";
import { encodeVybeAvatarToken, parseVybeAvatarToken } from "@/config/avatars";
import {
  MAX_CHAT_MESSAGE_LENGTH,
  sendMessageRequestSchema,
  sendMessageSchema,
  wingmateRequestSchema,
} from "@/lib/validation/messaging";
import { generateDemoWingmateSuggestions } from "@/services/wingmate/wingmate.service";

describe("Phase 5 Text-First Messaging, Stickers, Avatars & Wingmate", () => {
  it("validates chat message character bounds and rejects blank payloads", () => {
    const valid = sendMessageSchema.safeParse({
      conversationId: "11111111-1111-4111-8111-111111111111",
      messageType: "text",
      content: "Hey! Ready for coffee?",
    });
    expect(valid.success).toBe(true);

    const tooLong = sendMessageSchema.safeParse({
      conversationId: "11111111-1111-4111-8111-111111111111",
      messageType: "text",
      content: "a".repeat(MAX_CHAT_MESSAGE_LENGTH + 1),
    });
    expect(tooLong.success).toBe(false);

    const blankReq = sendMessageRequestSchema.safeParse({
      receiverId: "11111111-1111-4111-8111-111111111111",
      initialMessage: "   ",
    });
    expect(blankReq.success).toBe(false);
  });

  it("provides categorized emojis and locally bundled SVG stickers without external media URLs", () => {
    expect(EMOJI_CATEGORIES.length).toBe(8);
    expect(QUICK_MESSAGE_REACTIONS.length).toBe(6);
    expect(BUNDLED_VYBE_STICKERS.length).toBeGreaterThanOrEqual(10);

    const sticker = findStickerByToken("sticker:cute-rose");
    expect(sticker.id).toBe("cute-rose");
    expect(sticker.token).toBe("sticker:cute-rose");
  });

  it("encodes and parses bundled SVG avatar tokens without storage URLs", () => {
    const token = encodeVybeAvatarToken("midnight-moon", "violet-night");
    expect(token).toBe("vybe-avatar:midnight-moon:violet-night");
    const parsed = parseVybeAvatarToken(token, "fallback");
    expect(parsed.style).toBe("midnight-moon");
    expect(parsed.palette).toBe("violet-night");
  });

  it("generates Demo Wingmate suggestions cleanly while respecting explicit context consent", () => {
    const withoutConsent = generateDemoWingmateSuggestions({
      mode: "continue",
      peerName: "Aria",
      sharedInterests: ["Music"],
      consentToContext: false,
      selectedSnippets: ["Secret snippet phrase"],
    });
    expect(withoutConsent.providerMode).toBe("demo");
    expect(withoutConsent.usedSelectedContext).toBe(false);
    expect(withoutConsent.suggestions).toHaveLength(3);

    const withConsent = generateDemoWingmateSuggestions({
      mode: "funny",
      peerName: "Aria",
      sharedInterests: ["Coffee"],
      consentToContext: true,
      selectedSnippets: ["Just spilled espresso on my sketchpad"],
    });
    expect(withConsent.usedSelectedContext).toBe(true);
    expect(withConsent.suggestions[0]!.text).toContain("Just spilled espresso");

    const parsedWingmate = wingmateRequestSchema.safeParse({
      mode: "starter",
      consentToContext: false,
    });
    expect(parsedWingmate.success).toBe(true);
  });
});
