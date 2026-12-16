import { z } from "zod";
import type {
  CampusEventCategory,
  CircleCategory,
  StoryBgStyle,
  StoryFontStyle,
  StoryKind,
} from "@/types";

export const CIRCLE_CATEGORIES: CircleCategory[] = [
  "Music",
  "Movies",
  "Gaming",
  "Photography",
  "Fitness",
  "Food",
  "Travel",
  "Books",
  "Technology",
  "Coding",
  "Fashion",
  "College Life",
  "Relationships",
  "General Discussions",
];

export const CAMPUS_EVENT_CATEGORIES: CampusEventCategory[] = [
  "Social Mixer",
  "Music & Arts",
  "Coffee & Study",
  "Sports & Fitness",
  "Tech & Builder",
  "Food & Hangout",
  "Film & Culture",
  "Community Meetup",
];

export const STORY_KINDS: Array<{
  id: StoryKind;
  label: string;
  placeholder: string;
}> = [
  { id: "thought", label: "Thought", placeholder: "Share a late-night thought or campus spark..." },
  { id: "mood", label: "Mood", placeholder: "What's the vibe right now?" },
  { id: "question", label: "Question", placeholder: "Ask your circle or followers something fun..." },
  { id: "quote", label: "Quote", placeholder: "Drop a line or lyric stuck in your head..." },
  { id: "update", label: "Update", placeholder: "Quick campus update without a full feed post..." },
];

export const STORY_BG_STYLES: Array<{
  id: StoryBgStyle;
  label: string;
  gradientClass: string;
}> = [
  {
    id: "midnight-plum",
    label: "Midnight Plum",
    gradientClass: "from-[#220f24] via-[#341236] to-[#130a18]",
  },
  {
    id: "velvet-rose",
    label: "Velvet Rose",
    gradientClass: "from-[#49122d] via-[#711e44] to-[#230e1c]",
  },
  {
    id: "obsidian-violet",
    label: "Obsidian Violet",
    gradientClass: "from-[#1d143c] via-[#452473] to-[#120d26]",
  },
  {
    id: "burgundy-glow",
    label: "Burgundy Glow",
    gradientClass: "from-[#3b0f1b] via-[#5e172a] to-[#1a0a12]",
  },
  {
    id: "lavender-dusk",
    label: "Lavender Dusk",
    gradientClass: "from-[#2e1e48] via-[#6b3979] to-[#23142e]",
  },
  {
    id: "coral-sunset",
    label: "Coral Sunset",
    gradientClass: "from-[#4e1d29] via-[#9b3d4a] to-[#2a1222]",
  },
];

export const STORY_FONT_STYLES: Array<{
  id: StoryFontStyle;
  label: string;
  fontClass: string;
}> = [
  { id: "sans", label: "Clean", fontClass: "font-sans tracking-normal" },
  { id: "display", label: "Editorial", fontClass: "font-semibold tracking-tight" },
  { id: "serif", label: "Poetic", fontClass: "font-serif italic" },
  { id: "mono", label: "Minimal", fontClass: "font-mono text-base sm:text-lg" },
];

export const createStorySchema = z.object({
  textContent: z
    .string()
    .trim()
    .min(1, "Write something for your story.")
    .max(380, "Stories stay concise (up to 380 characters)."),
  storyKind: z.enum(["thought", "mood", "question", "quote", "update"]),
  emojiAccent: z.string().trim().max(16).optional().nullable(),
  bgStyle: z.enum([
    "midnight-plum",
    "velvet-rose",
    "obsidian-violet",
    "burgundy-glow",
    "lavender-dusk",
    "coral-sunset",
  ]),
  fontStyle: z.enum(["sans", "display", "mono", "serif"]),
  textAlign: z.enum(["left", "center"]),
  visibility: z.enum(["everyone", "followers", "close_friends"]),
  expiresHours: z.number().int().min(1).max(48).default(24),
});

export const createCircleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Circle name needs at least 3 characters.")
    .max(64, "Circle name cannot exceed 64 characters."),
  category: z.enum([
    "Music",
    "Movies",
    "Gaming",
    "Photography",
    "Fitness",
    "Food",
    "Travel",
    "Books",
    "Technology",
    "Coding",
    "Fashion",
    "College Life",
    "Relationships",
    "General Discussions",
  ]),
  description: z
    .string()
    .trim()
    .min(10, "Describe the circle topic in at least 10 characters.")
    .max(420, "Description cannot exceed 420 characters."),
  rules: z.string().trim().max(1000).optional(),
  visibility: z.enum(["public", "private"]),
  themeStyle: z.enum([
    "midnight-plum",
    "velvet-rose",
    "obsidian-violet",
    "burgundy-glow",
    "lavender-dusk",
    "coral-sunset",
  ]),
});

export const createEventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(4, "Event title must be at least 4 characters.")
    .max(100, "Event title cannot exceed 100 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Add a short description (at least 10 characters).")
    .max(900, "Description cannot exceed 900 characters."),
  category: z.enum([
    "Social Mixer",
    "Music & Arts",
    "Coffee & Study",
    "Sports & Fitness",
    "Tech & Builder",
    "Food & Hangout",
    "Film & Culture",
    "Community Meetup",
  ]),
  eventDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid event date (YYYY-MM-DD)."),
  startTime: z
    .string()
    .trim()
    .min(3, "Add a start time.")
    .max(24, "Keep time short (e.g. 6:30 PM)."),
  endTime: z.string().trim().max(24).optional(),
  generalVenue: z
    .string()
    .trim()
    .min(2, "Specify a general public venue (never a private address).")
    .max(100, "Venue name cannot exceed 100 characters."),
  visibility: z.enum(["public", "followers", "circle"]),
  circleId: z.string().uuid().optional().nullable(),
  participantLimit: z
    .number()
    .int()
    .min(2, "Capacity must be at least 2.")
    .max(500, "Capacity capped at 500.")
    .optional()
    .nullable(),
});

export function getStoryBgGradientClass(bgStyle: StoryBgStyle): string {
  return (
    STORY_BG_STYLES.find((item) => item.id === bgStyle)?.gradientClass ??
    STORY_BG_STYLES[0].gradientClass
  );
}

export function getStoryFontClass(fontStyle: StoryFontStyle): string {
  return (
    STORY_FONT_STYLES.find((item) => item.id === fontStyle)?.fontClass ??
    STORY_FONT_STYLES[0].fontClass
  );
}

export function computeStoryRemainingLabel(
  expiresAtIso: string,
  nowMs = Date.now(),
): { expired: boolean; label: string } {
  const diffMs = new Date(expiresAtIso).getTime() - nowMs;
  if (!Number.isFinite(diffMs) || diffMs <= 0) {
    return { expired: true, label: "Expired" };
  }
  const mins = Math.ceil(diffMs / 60000);
  if (mins < 60) return { expired: false, label: `${mins}m left` };
  const hours = Math.floor(mins / 60);
  return { expired: false, label: `${hours}h left` };
}

export function isFutureOrTodayDate(dateStr: string, todayIso?: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const today = todayIso ?? new Date().toISOString().slice(0, 10);
  return dateStr >= today;
}
