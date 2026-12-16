import type {
  CompatibilityWeights,
  DatingCandidateCard,
} from "@/types/dating";
import type { CompatibilitySignal } from "@/types/match";

export const DEFAULT_COMPATIBILITY_WEIGHTS: CompatibilityWeights = {
  interests: 35,
  intentions: 25,
  hobbies: 15,
  prompts: 15,
  academic: 10,
};

export interface RankingCandidateInput {
  viewerInterests: string[];
  candidateInterests: string[];
  viewerIntentions: string[];
  candidateIntentions: string[];
  viewerHobbies: string[];
  candidateHobbies: string[];
  viewerPromptCount: number;
  candidatePromptCount: number;
  sameCampusOrCohort: boolean;
  campusLabel?: string | null;
}

export interface DeterministicRankingResult {
  score: number;
  hasEnoughSignals: boolean;
  sharedInterests: string[];
  signals: CompatibilitySignal[];
}

/**
 * Computes transparent, deterministic compatibility signals matching the server-side PostgreSQL engine.
 * Never infers sensitive attributes or displays arbitrary percentages when profile data is sparse.
 */
export function computeDeterministicCompatibility(
  input: RankingCandidateInput,
  weights: CompatibilityWeights = DEFAULT_COMPATIBILITY_WEIGHTS,
): DeterministicRankingResult {
  const viewerInterestSet = new Set(input.viewerInterests);
  const sharedInterests = Array.from(
    new Set(input.candidateInterests.filter((item) => viewerInterestSet.has(item))),
  ).sort((a, b) => a.localeCompare(b));

  const viewerIntentionSet = new Set(input.viewerIntentions);
  const sharedIntentions = input.candidateIntentions.filter((item) =>
    viewerIntentionSet.has(item),
  );

  const viewerHobbySet = new Set(
    input.viewerHobbies.map((h) => h.trim().toLowerCase()).filter(Boolean),
  );
  const sharedHobbyCount = input.candidateHobbies.filter((h) =>
    viewerHobbySet.has(h.trim().toLowerCase()),
  ).length;

  const weightSum = Math.max(
    1,
    weights.interests +
      weights.intentions +
      weights.hobbies +
      weights.prompts +
      weights.academic,
  );

  const signals: CompatibilitySignal[] = [];
  let facets = 0;

  let sInterests = 0;
  if (sharedInterests.length > 0) {
    const denom = Math.max(1, Math.min(5, input.viewerInterests.length));
    sInterests = Math.min(1, sharedInterests.length / denom);
    facets += 1;
    signals.push({
      label: `${sharedInterests.length} shared ${
        sharedInterests.length === 1 ? "interest" : "interests"
      }`,
      detail: sharedInterests.slice(0, 3).join(", "),
    });
  }

  let sIntentions = 0;
  if (sharedIntentions.length > 0) {
    sIntentions = 1;
    facets += 1;
    signals.push({
      label: "Similar relationship intentions",
      detail: sharedIntentions.slice(0, 2).join(", "),
    });
  }

  let sHobbies = 0;
  if (sharedHobbyCount > 0) {
    sHobbies = Math.min(1, sharedHobbyCount / 4);
    facets += 1;
    signals.push({
      label: "Aligned personality rhythm",
      detail: `${sharedHobbyCount} matching daily vibe preferences`,
    });
  }

  let sPrompts = 0;
  if (input.viewerPromptCount > 0 && input.candidatePromptCount > 0) {
    sPrompts = Math.min(
      1,
      Math.min(input.viewerPromptCount, input.candidatePromptCount) / 3,
    );
    facets += 1;
    signals.push({
      label: "Storytelling match",
      detail: `${input.candidatePromptCount} answered prompts ready to spark conversation`,
    });
  }

  let sAcademic = 0;
  if (input.sameCampusOrCohort) {
    sAcademic = 1;
    facets += 1;
    signals.push({
      label: "Campus overlap",
      detail: input.campusLabel || "Same cohort year",
    });
  }

  const raw =
    ((sInterests * weights.interests +
      sIntentions * weights.intentions +
      sHobbies * weights.hobbies +
      sPrompts * weights.prompts +
      sAcademic * weights.academic) /
      weightSum) *
    100;

  const score = Math.round(raw * 100) / 100;
  const hasEnoughSignals = sharedInterests.length >= 1 || facets >= 2;

  return {
    score,
    hasEnoughSignals,
    sharedInterests,
    signals,
  };
}

export function formatCompatibilityHeadline(
  card: Pick<DatingCandidateCard, "hasEnoughSignals" | "signals" | "sharedInterests">,
): string {
  if (!card.hasEnoughSignals || card.signals.length === 0) {
    return "Still discovering your vibe";
  }
  if (card.sharedInterests.length > 0) {
    return `${card.sharedInterests.length} shared ${
      card.sharedInterests.length === 1 ? "interest" : "interests"
    } • ${card.signals[0].detail}`;
  }
  return card.signals[0].label;
}

export function areMutualAgePreferencesCompatible(
  viewerAge: number | null | undefined,
  viewerMin: number,
  viewerMax: number,
  candidateAge: number | null | undefined,
  candidateMin: number,
  candidateMax: number,
): boolean {
  if (viewerMin < 18 || candidateMin < 18) return false;
  if (candidateAge !== null && candidateAge !== undefined) {
    if (candidateAge < 18 || candidateAge < viewerMin || candidateAge > viewerMax) {
      return false;
    }
  }
  if (viewerAge !== null && viewerAge !== undefined) {
    if (viewerAge < 18 || viewerAge < candidateMin || viewerAge > candidateMax) {
      return false;
    }
  }
  return true;
}

export function maskSecretAdmirersList(count: number) {
  const safeCount = Math.max(0, Math.min(20, Math.floor(count)));
  return Array.from({ length: safeCount }, (_, idx) => ({
    maskedSlot: `secret-slot-${idx + 1}`,
    label: `Campus Admirer #${idx + 1}`,
    subtitle: "Identity stays hidden until mutual interest",
  }));
}
