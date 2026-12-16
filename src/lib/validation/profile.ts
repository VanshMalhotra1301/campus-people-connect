import { z } from "zod";
import { usernameSchema } from "./auth";

export const optionalCollegeSchema = z.object({
  collegeName: z.string().trim().max(80).optional(),
  universityName: z.string().trim().max(80).optional(),
  degree: z.string().trim().max(80).optional(),
  department: z.string().trim().max(80).optional(),
  graduationYear: z.string().trim().max(12).optional(),
  academicYear: z.string().trim().max(24).optional(),
});

export const profilePromptSchema = z.object({
  id: z.string().min(1),
  question: z.string().trim().min(3).max(140),
  answer: z.string().trim().min(2, "Share a short answer for this prompt.").max(260),
});

export const visibilitySchema = z.enum(["everyone", "connections", "hidden"]);

export const privacySettingsSchema = z.object({
  profileVisibility: visibilitySchema,
  bioVisibility: visibilitySchema,
  collegeVisibility: visibilitySchema,
  interestsVisibility: visibilitySchema,
  datingDiscoveryVisible: z.boolean(),
  friendshipDiscoveryVisible: z.boolean(),
  showOnlineStatus: z.boolean(),
  showActivityStatus: z.boolean(),
});

export const discoveryPreferencesSchema = z
  .object({
    ageRangeMin: z.number().int().min(18, "Minimum age must be at least 18.").max(99),
    ageRangeMax: z.number().int().min(18).max(99),
    relationshipIntentions: z.array(
      z.enum([
        "Dating",
        "Friendship",
        "Both",
        "Meeting new people",
        "Social networking",
        "Campus community participation",
      ]),
    ),
    prioritizeSharedInterests: z.boolean(),
    preferredCollege: z.string().trim().max(80).optional(),
    datingDiscoveryEnabled: z.boolean(),
    friendshipDiscoveryEnabled: z.boolean(),
  })
  .refine((data) => data.ageRangeMax >= data.ageRangeMin, {
    message: "Max age must be greater than or equal to minimum age.",
    path: ["ageRangeMax"],
  });

export const profileEditorSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(50, "Display name must be 50 characters or fewer."),
  username: usernameSchema,
  bio: z
    .string()
    .trim()
    .max(320, "Biography must be 320 characters or fewer."),
  age: z
    .number()
    .int()
    .min(18, "Must be 18 or older.")
    .max(99, "Enter a valid age.")
    .optional(),
  showAge: z.boolean(),
  gender: z.string().trim().max(40).optional(),
  pronouns: z.string().trim().max(32).optional(),
  college: optionalCollegeSchema,
  favoriteMusic: z.string().trim().max(80).optional(),
  favoriteMovies: z.string().trim().max(80).optional(),
  favoriteFood: z.string().trim().max(80).optional(),
  pinnedSong: z.string().trim().max(90).optional(),
  relationshipStatus: z.string().trim().max(60).optional(),
  mood: z.string().trim().max(60).optional(),
  instagram: z.string().trim().max(60).optional(),
  spotify: z.string().trim().max(120).optional(),
  githubOrPortfolio: z.string().trim().max(120).optional(),
});

export type ProfileEditorFormInput = z.infer<typeof profileEditorSchema>;
export type PrivacySettingsInput = z.infer<typeof privacySettingsSchema>;
export type DiscoveryPreferencesInput = z.infer<typeof discoveryPreferencesSchema>;
