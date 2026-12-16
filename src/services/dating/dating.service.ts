import { getActiveBackendMode } from "@/lib/config/env";
import { supabaseDatingRepository } from "@/repositories/dating/supabase-dating.repository";
import { computeDeterministicCompatibility } from "@/services/dating/ranking";
import { SEEDED_STUDENT_PROFILES } from "@/mock-data";
import type {
  ActiveMatchItem,
  BlindMatchOverview,
  CompatibilityWeights,
  ComplimentsInbox,
  DailyCrushBatch,
  DatingCandidateCard,
  DatingPreferencesConfig,
  DatingProfileDetailResult,
  DiscoveryFeedResult,
  DiscoveryMode,
  DiscoveryStreakInfo,
  ProfileMedia,
  SecretAdmirerSummary,
  SentSwipeItem,
  StudentProfile,
  SwipeActionResult,
  SwipeActionType,
  UndoSwipeResult,
} from "@/types";

const isSupabaseBackend = () => getActiveBackendMode() === "supabase";

function mapMockProfileToCandidate(
  p: StudentProfile,
  viewerInterests: string[] = ["Music", "Photography"],
): DatingCandidateCard {
  const rank = computeDeterministicCompatibility({
    viewerInterests,
    candidateInterests: p.interests.categories,
    viewerIntentions: ["Dating", "Open to possibilities"],
    candidateIntentions: p.socialIntentions,
    viewerHobbies: ["Coffee", "Night owl"],
    candidateHobbies: Object.values(p.personality).filter(Boolean) as string[],
    viewerPromptCount: 2,
    candidatePromptCount: p.prompts.length,
    sameCampusOrCohort: true,
    campusLabel: p.college?.universityName ?? p.college?.collegeName,
  });

  return {
    userId: p.userId,
    username: p.username,
    displayName: p.displayName,
    avatarUrl: p.avatarUrl,
    avatarObjectPosition: p.avatarObjectPosition,
    initials: p.initials,
    age: p.showAge ? (p.age ?? 21) : null,
    showAge: p.showAge,
    gender: p.gender,
    pronouns: p.pronouns,
    bio: p.bio,
    college: p.college ?? null,
    interests: p.interests.categories,
    sharedInterests: rank.sharedInterests,
    personality: p.personality,
    favoriteMusic: p.favoriteMusic,
    favoriteMovies: p.favoriteMovies,
    favoriteFood: p.favoriteFood,
    languages: p.languages,
    relationshipIntentions: p.socialIntentions,
    pinnedSong: p.pinnedSong,
    prompts: p.prompts,
    gallery: p.gallery.map((g: ProfileMedia, i: number) => ({
      id: g.id,
      url: g.url,
      storagePath: g.storagePath ?? "",
      objectPosition: g.objectPosition ?? "50% 40%",
      displayOrder: i,
    })),
    compatibilityScore: rank.score,
    hasEnoughSignals: rank.hasEnoughSignals,
    signals: rank.signals,
    doubleDateReady: true,
  };
}

export const datingService = {
  async getPreferences(userId: string): Promise<DatingPreferencesConfig> {
    if (!isSupabaseBackend()) {
      return {
        userId,
        datingEnabled: true,
        friendshipEnabled: true,
        discoveryMode: "both",
        isPaused: false,
        minimumAge: 18,
        maximumAge: 26,
        relationshipIntentions: ["Open to possibilities"],
        preferredColleges: [],
        preferredGraduationYears: [],
        preferredLanguages: [],
        preferredInterests: [],
        prioritizeSharedInterests: true,
        doubleDateReady: false,
        ageConfirmed18Plus: true,
        datingDiscoveryVisible: true,
        updatedAt: new Date().toISOString(),
      };
    }
    return supabaseDatingRepository.getPreferences(userId);
  },

  async savePreferences(input: {
    userId: string;
    datingEnabled: boolean;
    friendshipEnabled: boolean;
    discoveryMode: DiscoveryMode;
    isPaused: boolean;
    minimumAge: number;
    maximumAge: number;
    relationshipIntentions: string[];
    preferredColleges: string[];
    preferredGraduationYears: string[];
    preferredLanguages: string[];
    preferredInterests: string[];
    prioritizeSharedInterests: boolean;
    doubleDateReady: boolean;
    confirm18Plus?: boolean;
  }): Promise<DatingPreferencesConfig> {
    if (!isSupabaseBackend()) {
      return {
        ...input,
        ageConfirmed18Plus: Boolean(input.confirm18Plus ?? true),
        datingDiscoveryVisible: input.datingEnabled && !input.isPaused,
        updatedAt: new Date().toISOString(),
      };
    }
    return supabaseDatingRepository.savePreferences(input);
  },

  async getDiscoveryFeed(params?: {
    limit?: number;
    cursorScore?: number | null;
    cursorId?: string | null;
    weights?: CompatibilityWeights;
  }): Promise<DiscoveryFeedResult> {
    if (!isSupabaseBackend()) {
      return {
        eligible: true,
        reason: null,
        items: SEEDED_STUDENT_PROFILES.slice(1, 10).map((p: StudentProfile) =>
          mapMockProfileToCandidate(p),
        ),
        hasMore: false,
        nextCursorScore: null,
        nextCursorId: null,
      };
    }
    return supabaseDatingRepository.getDiscoveryFeed(params);
  },

  async getProfileByUsername(
    username: string,
  ): Promise<DatingProfileDetailResult | null> {
    if (!isSupabaseBackend()) {
      const found = SEEDED_STUDENT_PROFILES.find(
        (p: StudentProfile) =>
          p.username.toLowerCase() === username.trim().toLowerCase(),
      );
      if (!found) return null;
      return {
        profile: mapMockProfileToCandidate(found),
        isOwnProfile: false,
        isMatched: false,
        matchId: null,
        mySwipeAction: null,
        hasSecretCrushSent: false,
        datingEligibleTarget: true,
      };
    }
    return supabaseDatingRepository.getDatingProfileByUsername(username);
  },

  async swipe(
    targetId: string,
    action: SwipeActionType,
  ): Promise<SwipeActionResult> {
    if (!isSupabaseBackend()) {
      return {
        swipeId: `demo-swipe-${Date.now()}`,
        targetId,
        actionType: action,
        matched: false,
        matchId: null,
        matchSource: null,
        matchedProfile: null,
      };
    }
    return supabaseDatingRepository.recordSwipe(targetId, action);
  },

  async undoLastSwipe(): Promise<UndoSwipeResult> {
    if (!isSupabaseBackend()) {
      return { undone: false, reason: "no_recent_swipe" };
    }
    return supabaseDatingRepository.undoLastSwipe();
  },

  async getMatches(): Promise<ActiveMatchItem[]> {
    if (!isSupabaseBackend()) return [];
    return supabaseDatingRepository.getMyMatches();
  },

  async getSentSwipes(): Promise<SentSwipeItem[]> {
    if (!isSupabaseBackend()) return [];
    return supabaseDatingRepository.getMySentSwipes();
  },

  async unmatch(matchId: string): Promise<void> {
    if (!isSupabaseBackend()) return;
    return supabaseDatingRepository.unmatchUser(matchId);
  },

  async sendSecretLike(targetId: string) {
    if (!isSupabaseBackend()) {
      return {
        sent: true,
        matched: false,
        revealed: false,
        matchId: null,
        matchedProfile: null,
      };
    }
    return supabaseDatingRepository.sendSecretLike(targetId);
  },

  async removeSecretLike(targetId: string) {
    if (!isSupabaseBackend()) return;
    return supabaseDatingRepository.removeSecretLike(targetId);
  },

  async getSecretAdmirerSummary(): Promise<SecretAdmirerSummary> {
    if (!isSupabaseBackend()) {
      return {
        pendingAdmirersCount: 0,
        maskedAdmirers: [],
        sentCrushes: [],
        revealedMatches: [],
      };
    }
    return supabaseDatingRepository.getSecretAdmirerSummary();
  },

  async getDailyCrushBatch(limit = 4): Promise<DailyCrushBatch> {
    if (!isSupabaseBackend()) {
      return {
        eligible: true,
        reason: null,
        rankingBasis:
          "Ranked deterministically by shared interests, intentions, hobbies, and prompts.",
        items: SEEDED_STUDENT_PROFILES.slice(1, 5).map((p: StudentProfile) =>
          mapMockProfileToCandidate(p),
        ),
      };
    }
    return supabaseDatingRepository.getDailyCrushBatch(limit);
  },

  async sendFirstMoveCompliment(input: {
    receiverId: string;
    message: string;
    contextSource?: "discover" | "crush_lab" | "profile";
  }) {
    if (!isSupabaseBackend()) {
      return { complimentId: `demo-comp-${Date.now()}`, remainingToday: 4 };
    }
    return supabaseDatingRepository.sendFirstMoveCompliment(input);
  },

  async respondToCompliment(
    complimentId: string,
    decision: "accept" | "dismiss",
  ) {
    if (!isSupabaseBackend()) {
      return {
        complimentId,
        status: decision,
        matched: false,
        matchId: null,
        matchedProfile: null,
      };
    }
    return supabaseDatingRepository.respondToCompliment(complimentId, decision);
  },

  async getComplimentsInbox(): Promise<ComplimentsInbox> {
    if (!isSupabaseBackend()) {
      return { remainingToday: 5, dailyLimit: 5, received: [], sent: [] };
    }
    return supabaseDatingRepository.getComplimentsInbox();
  },

  async getBlindMatchOverview(): Promise<BlindMatchOverview> {
    if (!isSupabaseBackend()) {
      return { hasEligibleCandidate: false, sessions: [] };
    }
    return supabaseDatingRepository.getBlindMatchOverview();
  },

  async startOrAnswerBlindMatch(input: {
    sessionId?: string | null;
    promptQuestion: string;
    answer: string;
  }) {
    if (!isSupabaseBackend()) {
      return { sessionId: null, reason: "demo_mode" };
    }
    return supabaseDatingRepository.startOrAnswerBlindMatch(input);
  },

  async respondBlindMatchReveal(sessionId: string, consent: boolean) {
    if (!isSupabaseBackend()) {
      return {
        sessionId,
        status: consent ? "active" : "passed",
        revealed: false,
        matchId: null,
        revealedProfile: null,
      };
    }
    return supabaseDatingRepository.respondBlindMatchReveal(sessionId, consent);
  },

  async recordDiscoveryStreak(): Promise<DiscoveryStreakInfo> {
    if (!isSupabaseBackend()) {
      return {
        userId: "demo",
        currentStreak: 1,
        longestStreak: 1,
        lastActiveDate: new Date().toISOString().slice(0, 10),
        weeklyCheckins: 1,
      };
    }
    return supabaseDatingRepository.recordDiscoveryStreak();
  },
};
