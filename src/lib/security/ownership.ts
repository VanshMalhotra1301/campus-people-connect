import type { AuthSession, StudentProfile, UserAccount } from "@/types";

export class OwnershipError extends Error {
  constructor(message = "You do not have permission to modify this resource.") {
    super(message);
    this.name = "OwnershipError";
  }
}

/**
 * Verifies that an active session owns the target account or profile.
 * In production, PostgreSQL RLS policies enforce this at the database boundary.
 */
export function assertAccountOwnership(
  session: AuthSession | null,
  targetUserId: string,
): asserts session is AuthSession {
  if (!session || session.userId !== targetUserId) {
    throw new OwnershipError(
      "Authentication and account ownership are required for this action.",
    );
  }
}

const IMMUTABLE_PROFILE_KEYS = new Set([
  "userId",
  "id",
  "role",
  "email",
  "passwordHash",
  "passwordSalt",
  "mutualCount",
  "vibeScore",
]);

/**
 * Strips privileged or immutable fields before applying profile edits.
 * Users cannot escalate their role or mutate server-owned metadata.
 */
export function sanitizeProfilePatch(
  patch: Record<string, unknown>,
): Partial<StudentProfile> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (!IMMUTABLE_PROFILE_KEYS.has(key) && value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned as Partial<StudentProfile>;
}

/**
 * Strips privileged fields from account updates; role changes are always forbidden client-side.
 */
export function sanitizeAccountPatch(
  patch: Record<string, unknown>,
): Partial<Pick<UserAccount, "username" | "fullName" | "onboardingCompleted" | "onboardingStep">> {
  const allowedKeys = new Set([
    "username",
    "fullName",
    "onboardingCompleted",
    "onboardingStep",
  ]);
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (allowedKeys.has(key) && value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned;
}
