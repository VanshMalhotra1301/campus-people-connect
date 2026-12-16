import { describe, expect, it } from "vitest";
import {
  AVATAR_PALETTES,
  AVATAR_STYLES,
  deterministicAvatarFromSeed,
  parseVybeAvatarToken,
} from "@/config/avatars";

describe("Avatar Seed & Token Resolution Regression Tests", () => {
  it("handles high-bit unsigned hashes without negative index undefined crashes", () => {
    const validStyles = new Set<string>(AVATAR_STYLES.map((s) => s.id));
    const validPalettes = new Set<string>(AVATAR_PALETTES.map((p) => p.id));

    const testSeeds = [
      "",
      "CDP Tester",
      "Vansh Malhotra",
      "A",
      "vybe-user-with-bit31-overflow-1234567890",
      ...Array.from({ length: 200 }, (_, i) => `campus_student_${i}_${String.fromCharCode(65 + (i % 50))}`),
    ];

    for (const seed of testSeeds) {
      const resolved = deterministicAvatarFromSeed(seed);
      expect(validStyles.has(resolved.style)).toBe(true);
      expect(validPalettes.has(resolved.palette)).toBe(true);

      const parsed = parseVybeAvatarToken(null, seed);
      expect(parsed.paletteConfig).toBeDefined();
      expect(parsed.paletteConfig.gradientCss.length).toBeGreaterThan(0);
    }
  });
});
