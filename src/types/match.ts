import type { UserProfile } from "./user";

export interface CompatibilitySignal {
  label: string;
  detail: string;
}

export interface MatchCandidate {
  id: string;
  profile: UserProfile;
  compatibilityPercent: number;
  distanceLabel: string;
  signals: CompatibilitySignal[];
  status: "pending" | "liked" | "matched";
}

export interface MatchConnection {
  id: string;
  profile: UserProfile;
  matchedAtLabel: string;
  icebreaker: string;
  unread: boolean;
}
