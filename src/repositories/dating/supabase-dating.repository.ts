import { DEFAULT_COMPATIBILITY_WEIGHTS } from "@/services/dating/ranking";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Database, Json } from "@/lib/supabase/database.types";
import { getInitials } from "@/lib/utilities/formatters";
import type {
  ActiveMatchItem,
  BlindMatchOverview,
  BlindMatchSessionView,
  CompatibilitySignal,
  CompatibilityWeights,
  ComplimentItem,
  ComplimentsInbox,
  DailyCrushBatch,
  DatingCandidateCard,
  DatingPreferencesConfig,
  DatingProfileDetailResult,
  DiscoveryFeedResult,
  DiscoveryMode,
  DiscoveryStreakInfo,
  MatchSource,
  MatchStatus,
  PersonalityTraits,
  ProfilePrompt,
  SecretAdmirerSummary,
  SentSwipeItem,
  SwipeActionResult,
  SwipeActionType,
  UndoSwipeResult,
  VybeNotificationRecord,
} from "@/types";

type JsonRecord = Record<string, unknown>;

function asRecord(val: unknown): JsonRecord {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    return val as JsonRecord;
  }
  return {};
}

function asStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.filter((item): item is string => typeof item === "string");
}

function formatRelativeLabel(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60_000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export async function hydrateCandidateCard(
  raw: unknown,
): Promise<DatingCandidateCard | null> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as JsonRecord;
  const userId = typeof obj.userId === "string" ? obj.userId : "";
  const username = typeof obj.username === "string" ? obj.username : "";
  const displayName =
    typeof obj.displayName === "string" ? obj.displayName : "VYBE Member";
  if (!userId || !username) return null;

  const avatarPath =
    typeof obj.avatarPath === "string" && obj.avatarPath.trim().length > 0
      ? obj.avatarPath
      : null;

  const avatarUrl = avatarPath ?? "";
  const gallery: [] = [];

  const rawCollege =
    obj.college && typeof obj.college === "object" && !Array.isArray(obj.college)
      ? asRecord(obj.college)
      : null;

  const rawPrompts = Array.isArray(obj.prompts) ? obj.prompts : [];
  const prompts: ProfilePrompt[] = rawPrompts
    .map((p, idx): ProfilePrompt | null => {
      const pr = asRecord(p);
      if (typeof pr.question !== "string" || typeof pr.answer !== "string") {
        return null;
      }
      return {
        id: typeof pr.id === "string" ? pr.id : `prompt-${idx}`,
        question: pr.question,
        answer: pr.answer,
      };
    })
    .filter((item): item is ProfilePrompt => item !== null);

  const rawSignals = Array.isArray(obj.signals) ? obj.signals : [];
  const signals: CompatibilitySignal[] = rawSignals
    .map((s): CompatibilitySignal | null => {
      const sig = asRecord(s);
      if (typeof sig.label !== "string" || typeof sig.detail !== "string") {
        return null;
      }
      return { label: sig.label, detail: sig.detail };
    })
    .filter((item): item is CompatibilitySignal => item !== null);

  return {
    userId,
    username,
    displayName,
    avatarUrl,
    avatarPath,
    avatarObjectPosition:
      typeof obj.avatarObjectPosition === "string"
        ? obj.avatarObjectPosition
        : "50% 35%",
    initials: getInitials(displayName),
    age: typeof obj.age === "number" ? obj.age : null,
    showAge: Boolean(obj.showAge ?? true),
    gender: typeof obj.gender === "string" ? obj.gender : null,
    pronouns: typeof obj.pronouns === "string" ? obj.pronouns : null,
    bio: typeof obj.bio === "string" ? obj.bio : "",
    college: rawCollege
      ? {
          collegeName:
            typeof rawCollege.collegeName === "string"
              ? rawCollege.collegeName
              : undefined,
          universityName:
            typeof rawCollege.universityName === "string"
              ? rawCollege.universityName
              : undefined,
          degree:
            typeof rawCollege.degree === "string" ? rawCollege.degree : undefined,
          department:
            typeof rawCollege.department === "string"
              ? rawCollege.department
              : undefined,
          graduationYear:
            typeof rawCollege.graduationYear === "string"
              ? rawCollege.graduationYear
              : undefined,
          academicYear:
            typeof rawCollege.academicYear === "string"
              ? rawCollege.academicYear
              : undefined,
        }
      : null,
    interests: asStringArray(obj.interests),
    sharedInterests: asStringArray(obj.sharedInterests),
    personality: asRecord(obj.personality) as PersonalityTraits,
    favoriteMusic:
      typeof obj.favoriteMusic === "string" ? obj.favoriteMusic : null,
    favoriteMovies:
      typeof obj.favoriteMovies === "string" ? obj.favoriteMovies : null,
    favoriteFood:
      typeof obj.favoriteFood === "string" ? obj.favoriteFood : null,
    languages: asStringArray(obj.languages),
    relationshipIntentions: asStringArray(obj.relationshipIntentions),
    pinnedSong: typeof obj.pinnedSong === "string" ? obj.pinnedSong : null,
    prompts,
    gallery,
    compatibilityScore:
      typeof obj.compatibilityScore === "number" ? obj.compatibilityScore : 0,
    hasEnoughSignals: Boolean(obj.hasEnoughSignals),
    signals,
    doubleDateReady: Boolean(obj.doubleDateReady),
  };
}

export class SupabaseDatingRepository {
  async getPreferences(userId: string): Promise<DatingPreferencesConfig> {
    const supabase = createSupabaseBrowserClient();

    const [{ data: dpRow, error: dpErr }, { data: ppRow }, { data: upsRow }] =
      await Promise.all([
        supabase
          .from("dating_preferences")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle(),
        supabase
          .from("private_profiles")
          .select("age_confirmed_18_plus")
          .eq("user_id", userId)
          .maybeSingle(),
        supabase
          .from("user_privacy_settings")
          .select("dating_discovery_visible")
          .eq("user_id", userId)
          .maybeSingle(),
      ]);

    if (dpErr) {
      throw new Error(dpErr.message);
    }

    return {
      userId,
      datingEnabled: dpRow?.dating_enabled ?? false,
      friendshipEnabled: dpRow?.friendship_enabled ?? true,
      discoveryMode: (dpRow?.discovery_mode ?? "friendship") as DiscoveryMode,
      isPaused: dpRow?.is_paused ?? false,
      minimumAge: Math.max(18, dpRow?.minimum_age ?? 18),
      maximumAge: Math.max(dpRow?.minimum_age ?? 18, dpRow?.maximum_age ?? 26),
      relationshipIntentions:
        dpRow?.relationship_intentions?.length
          ? dpRow.relationship_intentions
          : ["Open to possibilities"],
      preferredColleges: dpRow?.preferred_colleges ?? [],
      preferredGraduationYears: dpRow?.preferred_graduation_years ?? [],
      preferredLanguages: dpRow?.preferred_languages ?? [],
      preferredInterests: dpRow?.preferred_interests ?? [],
      prioritizeSharedInterests: dpRow?.prioritize_shared_interests ?? true,
      doubleDateReady: dpRow?.double_date_ready ?? false,
      ageConfirmed18Plus: ppRow?.age_confirmed_18_plus ?? false,
      datingDiscoveryVisible: upsRow?.dating_discovery_visible ?? false,
      updatedAt: dpRow?.updated_at ?? new Date().toISOString(),
    };
  }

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
    const supabase = createSupabaseBrowserClient();

    const { error } = await supabase.rpc("sync_dating_preferences", {
      p_dating_enabled: input.datingEnabled,
      p_friendship_enabled: input.friendshipEnabled,
      p_discovery_mode: input.discoveryMode,
      p_is_paused: input.isPaused,
      p_minimum_age: Math.max(18, input.minimumAge),
      p_maximum_age: Math.max(Math.max(18, input.minimumAge), input.maximumAge),
      p_relationship_intentions: input.relationshipIntentions,
      p_preferred_colleges: input.preferredColleges,
      p_preferred_graduation_years: input.preferredGraduationYears,
      p_preferred_languages: input.preferredLanguages,
      p_preferred_interests: input.preferredInterests,
      p_prioritize_shared_interests: input.prioritizeSharedInterests,
      p_double_date_ready: input.doubleDateReady,
      p_confirm_18_plus: Boolean(input.confirm18Plus),
    });

    if (error) {
      throw new Error(error.message);
    }

    return this.getPreferences(input.userId);
  }

  async getDiscoveryFeed(params?: {
    limit?: number;
    cursorScore?: number | null;
    cursorId?: string | null;
    weights?: CompatibilityWeights;
  }): Promise<DiscoveryFeedResult> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_dating_discovery_feed", {
      p_limit: params?.limit ?? 10,
      p_cursor_score: params?.cursorScore ?? undefined,
      p_cursor_id: params?.cursorId ?? undefined,
      p_weights: (params?.weights ?? DEFAULT_COMPATIBILITY_WEIGHTS) as unknown as Json,
    });

    if (error) {
      throw new Error(error.message);
    }

    const obj = asRecord(data);
    const rawItems = Array.isArray(obj.items) ? obj.items : [];
    const items = (
      await Promise.all(rawItems.map((item) => hydrateCandidateCard(item)))
    ).filter((item): item is DatingCandidateCard => item !== null);

    return {
      eligible: Boolean(obj.eligible),
      reason: typeof obj.reason === "string" ? obj.reason : null,
      items,
      hasMore: Boolean(obj.hasMore),
      nextCursorScore:
        typeof obj.nextCursorScore === "number" ? obj.nextCursorScore : null,
      nextCursorId:
        typeof obj.nextCursorId === "string" ? obj.nextCursorId : null,
    };
  }

  async getDatingProfileByUsername(
    username: string,
  ): Promise<DatingProfileDetailResult | null> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_dating_profile_by_username", {
      p_username: username,
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!data) return null;
    const obj = asRecord(data);
    const profile = await hydrateCandidateCard(obj.profile);
    if (!profile) return null;

    return {
      profile,
      isOwnProfile: Boolean(obj.isOwnProfile),
      isMatched: Boolean(obj.isMatched),
      matchId: typeof obj.matchId === "string" ? obj.matchId : null,
      mySwipeAction:
        typeof obj.mySwipeAction === "string"
          ? (obj.mySwipeAction as SwipeActionType)
          : null,
      hasSecretCrushSent: Boolean(obj.hasSecretCrushSent),
      datingEligibleTarget: Boolean(obj.datingEligibleTarget),
    };
  }

  async recordSwipe(
    targetId: string,
    action: SwipeActionType,
  ): Promise<SwipeActionResult> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("record_dating_swipe", {
      p_target_id: targetId,
      p_action: action,
    });

    if (error) {
      throw new Error(error.message);
    }

    const obj = asRecord(data);
    const matchedProfile = obj.matchedProfile
      ? await hydrateCandidateCard(obj.matchedProfile)
      : null;

    return {
      swipeId: typeof obj.swipeId === "string" ? obj.swipeId : "",
      targetId: typeof obj.targetId === "string" ? obj.targetId : targetId,
      actionType: (typeof obj.actionType === "string"
        ? obj.actionType
        : action) as SwipeActionType,
      matched: Boolean(obj.matched),
      matchId: typeof obj.matchId === "string" ? obj.matchId : null,
      matchSource:
        typeof obj.matchSource === "string"
          ? (obj.matchSource as MatchSource)
          : null,
      matchedProfile,
    };
  }

  async undoLastSwipe(): Promise<UndoSwipeResult> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("undo_last_dating_swipe");
    if (error) {
      throw new Error(error.message);
    }
    const obj = asRecord(data);
    const restoredProfile = obj.restoredProfile
      ? await hydrateCandidateCard(obj.restoredProfile)
      : null;

    return {
      undone: Boolean(obj.undone),
      reason: typeof obj.reason === "string" ? obj.reason : undefined,
      targetId: typeof obj.targetId === "string" ? obj.targetId : undefined,
      previousAction:
        typeof obj.previousAction === "string"
          ? (obj.previousAction as SwipeActionType)
          : undefined,
      restoredProfile,
    };
  }

  async getMyMatches(): Promise<ActiveMatchItem[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_my_matches");
    if (error) {
      throw new Error(error.message);
    }
    const rows = Array.isArray(data) ? data : [];
    const hydrated = await Promise.all(
      rows.map(async (item): Promise<ActiveMatchItem | null> => {
        const obj = asRecord(item);
        const profile = await hydrateCandidateCard(obj.profile);
        if (!profile || typeof obj.matchId !== "string") return null;
        return {
          matchId: obj.matchId,
          source: (typeof obj.source === "string"
            ? obj.source
            : "swipe") as MatchSource,
          status: (typeof obj.status === "string"
            ? obj.status
            : "active") as MatchStatus,
          matchedAt:
            typeof obj.matchedAt === "string"
              ? obj.matchedAt
              : new Date().toISOString(),
          profile,
        };
      }),
    );
    return hydrated.filter((item): item is ActiveMatchItem => item !== null);
  }

  async getMySentSwipes(): Promise<SentSwipeItem[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_my_sent_swipes");
    if (error) {
      throw new Error(error.message);
    }
    const rows = Array.isArray(data) ? data : [];
    const hydrated = await Promise.all(
      rows.map(async (item): Promise<SentSwipeItem | null> => {
        const obj = asRecord(item);
        const profile = await hydrateCandidateCard(obj.profile);
        if (!profile || typeof obj.swipeId !== "string") return null;
        return {
          swipeId: obj.swipeId,
          actionType: obj.actionType === "super_like" ? "super_like" : "like",
          createdAt:
            typeof obj.createdAt === "string"
              ? obj.createdAt
              : new Date().toISOString(),
          isMatched: Boolean(obj.isMatched),
          profile,
        };
      }),
    );
    return hydrated.filter((item): item is SentSwipeItem => item !== null);
  }

  async unmatchUser(matchId: string): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("unmatch_user", {
      p_match_id: matchId,
    });
    if (error) {
      throw new Error(error.message);
    }
  }

  async sendSecretLike(targetId: string): Promise<{
    sent: boolean;
    matched: boolean;
    revealed: boolean;
    matchId: string | null;
    matchedProfile: DatingCandidateCard | null;
  }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("send_secret_like", {
      p_target_id: targetId,
    });
    if (error) {
      throw new Error(error.message);
    }
    const obj = asRecord(data);
    const matchedProfile = obj.matchedProfile
      ? await hydrateCandidateCard(obj.matchedProfile)
      : null;
    return {
      sent: Boolean(obj.sent),
      matched: Boolean(obj.matched),
      revealed: Boolean(obj.revealed),
      matchId: typeof obj.matchId === "string" ? obj.matchId : null,
      matchedProfile,
    };
  }

  async removeSecretLike(targetId: string): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("remove_secret_like", {
      p_target_id: targetId,
    });
    if (error) {
      throw new Error(error.message);
    }
  }

  async getSecretAdmirerSummary(): Promise<SecretAdmirerSummary> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_secret_admirer_summary");
    if (error) {
      throw new Error(error.message);
    }
    const obj = asRecord(data);
    const rawMasked = Array.isArray(obj.maskedAdmirers)
      ? obj.maskedAdmirers
      : [];
    const rawSent = Array.isArray(obj.sentCrushes) ? obj.sentCrushes : [];
    const rawRevealed = Array.isArray(obj.revealedMatches)
      ? obj.revealedMatches
      : [];

    const sentCrushes = (
      await Promise.all(
        rawSent.map(async (item) => {
          const row = asRecord(item);
          const profile = await hydrateCandidateCard(row.profile);
          if (!profile || typeof row.targetId !== "string") return null;
          return {
            targetId: row.targetId,
            status: (typeof row.status === "string"
              ? row.status
              : "pending") as "pending" | "revealed" | "withdrawn",
            sentAt:
              typeof row.sentAt === "string"
                ? row.sentAt
                : new Date().toISOString(),
            revealedAt:
              typeof row.revealedAt === "string" ? row.revealedAt : null,
            matchId: typeof row.matchId === "string" ? row.matchId : null,
            profile,
          };
        }),
      )
    ).filter((item): item is NonNullable<typeof item> => item !== null);

    const revealedMatches = (
      await Promise.all(
        rawRevealed.map(async (item) => {
          const row = asRecord(item);
          const profile = await hydrateCandidateCard(row.profile);
          if (!profile || typeof row.matchId !== "string") return null;
          return {
            matchId: row.matchId,
            matchedAt:
              typeof row.matchedAt === "string"
                ? row.matchedAt
                : new Date().toISOString(),
            profile,
          };
        }),
      )
    ).filter((item): item is NonNullable<typeof item> => item !== null);

    return {
      pendingAdmirersCount:
        typeof obj.pendingAdmirersCount === "number"
          ? obj.pendingAdmirersCount
          : 0,
      maskedAdmirers: rawMasked.map((item, idx) => {
        const m = asRecord(item);
        return {
          maskedSlot:
            typeof m.maskedSlot === "string"
              ? m.maskedSlot
              : `secret-slot-${idx + 1}`,
          label:
            typeof m.label === "string"
              ? m.label
              : `Campus Admirer #${idx + 1}`,
          subtitle:
            typeof m.subtitle === "string"
              ? m.subtitle
              : "Identity stays hidden until mutual interest",
        };
      }),
      sentCrushes,
      revealedMatches,
    };
  }

  async getDailyCrushBatch(limit = 4): Promise<DailyCrushBatch> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_daily_crush_batch", {
      p_limit: limit,
    });
    if (error) {
      throw new Error(error.message);
    }
    const obj = asRecord(data);
    const rawItems = Array.isArray(obj.items) ? obj.items : [];
    const items = (
      await Promise.all(rawItems.map((item) => hydrateCandidateCard(item)))
    ).filter((item): item is DatingCandidateCard => item !== null);

    return {
      eligible: Boolean(obj.eligible),
      reason: typeof obj.reason === "string" ? obj.reason : null,
      rankingBasis:
        typeof obj.rankingBasis === "string"
          ? obj.rankingBasis
          : "Ranked deterministically by shared interests, intentions, hobbies, and prompts.",
      items,
    };
  }

  async sendFirstMoveCompliment(input: {
    receiverId: string;
    message: string;
    contextSource?: "discover" | "crush_lab" | "profile";
  }): Promise<{ complimentId: string; remainingToday: number }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("send_first_move_compliment", {
      p_receiver_id: input.receiverId,
      p_message: input.message,
      p_context_source: input.contextSource ?? "crush_lab",
    });
    if (error) {
      throw new Error(error.message);
    }
    const obj = asRecord(data);
    return {
      complimentId:
        typeof obj.complimentId === "string" ? obj.complimentId : "",
      remainingToday:
        typeof obj.remainingToday === "number" ? obj.remainingToday : 0,
    };
  }

  async respondToCompliment(
    complimentId: string,
    decision: "accept" | "dismiss",
  ): Promise<{
    complimentId: string;
    status: string;
    matched: boolean;
    matchId: string | null;
    matchedProfile: DatingCandidateCard | null;
  }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("respond_to_compliment", {
      p_compliment_id: complimentId,
      p_decision: decision,
    });
    if (error) {
      throw new Error(error.message);
    }
    const obj = asRecord(data);
    const matchedProfile = obj.matchedProfile
      ? await hydrateCandidateCard(obj.matchedProfile)
      : null;

    return {
      complimentId:
        typeof obj.complimentId === "string" ? obj.complimentId : complimentId,
      status: typeof obj.status === "string" ? obj.status : decision,
      matched: Boolean(obj.matched),
      matchId: typeof obj.matchId === "string" ? obj.matchId : null,
      matchedProfile,
    };
  }

  async getComplimentsInbox(): Promise<ComplimentsInbox> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_compliments_inbox");
    if (error) {
      throw new Error(error.message);
    }
    const obj = asRecord(data);
    const hydrateList = async (list: unknown[]): Promise<ComplimentItem[]> => {
      const results = await Promise.all(
        list.map(async (item): Promise<ComplimentItem | null> => {
          const row = asRecord(item);
          const profile = await hydrateCandidateCard(row.profile);
          if (!profile || typeof row.id !== "string") return null;
          return {
            id: row.id,
            message: typeof row.message === "string" ? row.message : "",
            status: (typeof row.status === "string"
              ? row.status
              : "pending") as ComplimentItem["status"],
            contextSource: (typeof row.contextSource === "string"
              ? row.contextSource
              : "crush_lab") as ComplimentItem["contextSource"],
            createdAt:
              typeof row.createdAt === "string"
                ? row.createdAt
                : new Date().toISOString(),
            profile,
          };
        }),
      );
      return results.filter((item): item is ComplimentItem => item !== null);
    };

    const [received, sent] = await Promise.all([
      hydrateList(Array.isArray(obj.received) ? obj.received : []),
      hydrateList(Array.isArray(obj.sent) ? obj.sent : []),
    ]);

    return {
      remainingToday:
        typeof obj.remainingToday === "number" ? obj.remainingToday : 5,
      dailyLimit: typeof obj.dailyLimit === "number" ? obj.dailyLimit : 5,
      received,
      sent,
    };
  }

  async getBlindMatchOverview(): Promise<BlindMatchOverview> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_blind_match_overview");
    if (error) {
      throw new Error(error.message);
    }
    const obj = asRecord(data);
    const rawSessions = Array.isArray(obj.sessions) ? obj.sessions : [];

    const sessions = (
      await Promise.all(
        rawSessions.map(async (item): Promise<BlindMatchSessionView | null> => {
          const s = asRecord(item);
          if (typeof s.sessionId !== "string") return null;
          const revealedProfile = s.revealedProfile
            ? await hydrateCandidateCard(s.revealedProfile)
            : null;
          return {
            sessionId: s.sessionId,
            mysteryAlias:
              typeof s.mysteryAlias === "string"
                ? s.mysteryAlias
                : "Mystery Campus Match",
            promptQuestion:
              typeof s.promptQuestion === "string" ? s.promptQuestion : "",
            myAnswer: typeof s.myAnswer === "string" ? s.myAnswer : null,
            partnerAnswer:
              typeof s.partnerAnswer === "string" ? s.partnerAnswer : null,
            myConsent: Boolean(s.myConsent),
            partnerConsent: Boolean(s.partnerConsent),
            sharedInterestsCount:
              typeof s.sharedInterestsCount === "number"
                ? s.sharedInterestsCount
                : 0,
            status: (typeof s.status === "string"
              ? s.status
              : "active") as BlindMatchSessionView["status"],
            revealedAt: typeof s.revealedAt === "string" ? s.revealedAt : null,
            matchId: typeof s.matchId === "string" ? s.matchId : null,
            revealedProfile,
          };
        }),
      )
    ).filter((item): item is BlindMatchSessionView => item !== null);

    return {
      hasEligibleCandidate: Boolean(obj.hasEligibleCandidate),
      sessions,
    };
  }

  async startOrAnswerBlindMatch(input: {
    sessionId?: string | null;
    promptQuestion: string;
    answer: string;
  }): Promise<{ sessionId: string | null; reason?: string }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("start_or_answer_blind_match", {
      p_session_id: input.sessionId ?? undefined,
      p_prompt_question: input.promptQuestion,
      p_answer: input.answer,
    });
    if (error) {
      throw new Error(error.message);
    }
    const obj = asRecord(data);
    return {
      sessionId: typeof obj.sessionId === "string" ? obj.sessionId : null,
      reason: typeof obj.reason === "string" ? obj.reason : undefined,
    };
  }

  async respondBlindMatchReveal(
    sessionId: string,
    consent: boolean,
  ): Promise<{
    sessionId: string;
    status: string;
    revealed: boolean;
    matchId: string | null;
    revealedProfile: DatingCandidateCard | null;
  }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("respond_blind_match_reveal", {
      p_session_id: sessionId,
      p_consent: consent,
    });
    if (error) {
      throw new Error(error.message);
    }
    const obj = asRecord(data);
    const revealedProfile = obj.revealedProfile
      ? await hydrateCandidateCard(obj.revealedProfile)
      : null;

    return {
      sessionId: typeof obj.sessionId === "string" ? obj.sessionId : sessionId,
      status: typeof obj.status === "string" ? obj.status : "active",
      revealed: Boolean(obj.revealed),
      matchId: typeof obj.matchId === "string" ? obj.matchId : null,
      revealedProfile,
    };
  }

  async recordDiscoveryStreak(): Promise<DiscoveryStreakInfo> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("record_discovery_streak");
    if (error) {
      throw new Error(error.message);
    }
    const obj = asRecord(data);
    return {
      userId: typeof obj.user_id === "string" ? obj.user_id : "",
      currentStreak:
        typeof obj.current_streak === "number" ? obj.current_streak : 1,
      longestStreak:
        typeof obj.longest_streak === "number" ? obj.longest_streak : 1,
      lastActiveDate:
        typeof obj.last_active_date === "string" ? obj.last_active_date : null,
      weeklyCheckins:
        typeof obj.weekly_checkins === "number" ? obj.weekly_checkins : 1,
    };
  }

  async getNotifications(userId: string): Promise<VybeNotificationRecord[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []).map(
      (row: Database["public"]["Tables"]["notifications"]["Row"]) => ({
        id: row.id,
        type: row.type,
        title: row.title,
        description: row.description,
        href: row.href,
        relatedMatchId: row.related_match_id,
        relatedUserId: row.related_user_id,
        isRead: row.is_read,
        createdAt: row.created_at,
      }),
    );
  }

  async markNotificationRead(id: string): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id);

    if (error) {
      throw new Error(error.message);
    }
  }
}

export const supabaseDatingRepository = new SupabaseDatingRepository();
export { formatRelativeLabel };
