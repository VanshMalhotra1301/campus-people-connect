import { describe, expect, it } from "vitest";
import {
  CAMPUS_EVENT_CATEGORIES,
  CIRCLE_CATEGORIES,
  computeStoryRemainingLabel,
  createCircleSchema,
  createEventSchema,
  createStorySchema,
  getStoryBgGradientClass,
  getStoryFontClass,
  isFutureOrTodayDate,
} from "@/lib/validation/social";

describe("Phase 6 text-first social, stories, circles & events validators", () => {
  it("validates text-only story schema and rejects blank or oversized text", () => {
    const ok = createStorySchema.safeParse({
      textContent: "Coffee & playlists at Main Quad",
      storyKind: "mood",
      emojiAccent: "☕",
      bgStyle: "midnight-plum",
      fontStyle: "serif",
      textAlign: "center",
      visibility: "close_friends",
      expiresHours: 24,
    });
    expect(ok.success).toBe(true);

    const blank = createStorySchema.safeParse({
      textContent: "   ",
      storyKind: "thought",
      bgStyle: "midnight-plum",
      fontStyle: "sans",
      textAlign: "left",
      visibility: "everyone",
    });
    expect(blank.success).toBe(false);

    const over48h = createStorySchema.safeParse({
      textContent: "Valid content",
      storyKind: "thought",
      bgStyle: "midnight-plum",
      fontStyle: "sans",
      textAlign: "center",
      visibility: "followers",
      expiresHours: 72,
    });
    expect(over48h.success).toBe(false);
  });

  it("computes remaining story time accurately and flags expired timestamps", () => {
    const now = new Date("2026-12-16T12:00:00Z").getTime();
    expect(
      computeStoryRemainingLabel("2026-12-16T11:59:59Z", now).expired,
    ).toBe(true);
    expect(
      computeStoryRemainingLabel("2026-12-16T12:45:00Z", now),
    ).toEqual({ expired: false, label: "45m left" });
    expect(
      computeStoryRemainingLabel("2026-12-16T20:00:00Z", now),
    ).toEqual({ expired: false, label: "8h left" });
  });

  it("provides all 14 non-gaming Circle categories and validates circle creation", () => {
    expect(CIRCLE_CATEGORIES).toHaveLength(14);
    expect(CIRCLE_CATEGORIES).toContain("Coding");
    expect(CIRCLE_CATEGORIES).toContain("General Discussions");

    const ok = createCircleSchema.safeParse({
      name: "Midnight Indie Vinyl",
      category: "Music",
      description: "Sharing album recommendations and acoustic study playlists.",
      visibility: "private",
      themeStyle: "velvet-rose",
    });
    expect(ok.success).toBe(true);

    const badCat = createCircleSchema.safeParse({
      name: "Invalid Category Circle",
      category: "Leaderboard",
      description: "Gamified board should fail validation.",
      visibility: "public",
      themeStyle: "midnight-plum",
    });
    expect(badCat.success).toBe(false);
  });

  it("validates public venue campus events without residential location leaks", () => {
    expect(CAMPUS_EVENT_CATEGORIES.length).toBeGreaterThanOrEqual(8);
    expect(isFutureOrTodayDate("2026-12-20", "2026-12-16")).toBe(true);
    expect(isFutureOrTodayDate("2026-12-10", "2026-12-16")).toBe(false);

    const ok = createEventSchema.safeParse({
      title: "Evening Study Mixer",
      description: "Quiet coffee table session at the campus student union.",
      category: "Coffee & Study",
      eventDate: "2026-12-25",
      startTime: "5:00 PM",
      generalVenue: "Central Student Union Terrace",
      visibility: "public",
      participantLimit: 40,
    });
    expect(ok.success).toBe(true);
  });

  it("maps gradient and typography preset helpers deterministically", () => {
    expect(getStoryBgGradientClass("velvet-rose")).toContain("from-");
    expect(getStoryFontClass("serif")).toContain("font-serif");
  });
});
