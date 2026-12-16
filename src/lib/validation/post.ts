import { z } from "zod";

export const createPostSchema = z.object({
  content: z
    .string()
    .trim()
    .min(4, "Share at least a few words with your campus.")
    .max(400, "Keep campus updates under 400 characters."),
  mood: z.enum(["Campus Life", "Coffee & Study", "Late Night", "Music", "Event"]),
  locationTag: z
    .string()
    .trim()
    .max(48, "Location tag must be 48 characters or fewer.")
    .optional(),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
