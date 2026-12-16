import { z } from "zod";
import { DATING_INTENTION_OPTIONS } from "@/types/dating";

export const datingPreferencesSchema = z
  .object({
    datingEnabled: z.boolean(),
    friendshipEnabled: z.boolean(),
    discoveryMode: z.enum(["dating", "friendship", "both"]),
    isPaused: z.boolean(),
    minimumAge: z.coerce
      .number()
      .int("Minimum age must be a whole number")
      .min(18, "Minimum age for dating must be at least 18")
      .max(99, "Minimum age must be 99 or under"),
    maximumAge: z.coerce
      .number()
      .int("Maximum age must be a whole number")
      .min(18, "Maximum age must be at least 18")
      .max(99, "Maximum age must be 99 or under"),
    relationshipIntentions: z
      .array(z.string().min(1))
      .min(1, "Select at least one intention")
      .max(5),
    preferredColleges: z.array(z.string().trim().min(1)).max(8),
    preferredGraduationYears: z.array(z.string().trim().min(4)).max(8),
    preferredLanguages: z.array(z.string().trim().min(1)).max(8),
    preferredInterests: z.array(z.string().trim().min(1)).max(18),
    prioritizeSharedInterests: z.boolean(),
    doubleDateReady: z.boolean(),
    confirm18Plus: z.boolean().optional(),
  })
  .refine((val) => val.maximumAge >= val.minimumAge, {
    message: "Maximum age must be greater than or equal to minimum age",
    path: ["maximumAge"],
  });

export type DatingPreferencesFormValues = z.infer<typeof datingPreferencesSchema>;

export const firstMoveComplimentSchema = z.object({
  receiverId: z.string().uuid("Select an eligible student"),
  message: z
    .string()
    .trim()
    .min(2, "Write at least 2 characters for your First Move note")
    .max(220, "Keep your First Move note within 220 characters"),
  contextSource: z.enum(["discover", "crush_lab", "profile"]).default("crush_lab"),
});

export const blindMatchAnswerSchema = z.object({
  promptQuestion: z.string().trim().min(5).max(160),
  answer: z
    .string()
    .trim()
    .min(2, "Share a thoughtful answer (at least 2 characters)")
    .max(320, "Keep your Blind Match answer under 320 characters"),
});

export { DATING_INTENTION_OPTIONS };
