import {
  DEFAULT_PRIVACY_SETTINGS,
  DEFAULT_USER_PREFERENCES,
  INTEREST_CATEGORIES,
} from "@/config/profile-options";
import { projectPublicProfile } from "@/lib/security";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Database, Json } from "@/lib/supabase/database.types";
import { getInitials } from "@/lib/utilities/formatters";
import type {
  InterestCategory,
  OnboardingDraftData,
  PersonalityTraits,
  PrivateProfile,
  ProfilePrompt,
  PublicProfileView,
  SocialIntention,
  SocialLinks,
  StudentProfile,
  UserAccount,
  UserBundle,
  UserPreferences,
  UserPrivacySettings,
} from "@/types";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type PrivacyRow = Database["public"]["Tables"]["user_privacy_settings"]["Row"];
type PrivateRow = Database["public"]["Tables"]["private_profiles"]["Row"];
type PromptRow = Database["public"]["Tables"]["profile_prompts"]["Row"];

function mapPrivacyRow(row: PrivacyRow | null): UserPrivacySettings {
  if (!row) return { ...DEFAULT_PRIVACY_SETTINGS };
  return {
    profileVisibility: row.profile_visibility,
    bioVisibility: row.bio_visibility,
    collegeVisibility: row.college_visibility,
    interestsVisibility: row.interests_visibility,
    datingDiscoveryVisible: row.dating_discovery_visible,
    friendshipDiscoveryVisible: row.friendship_discovery_visible,
    showOnlineStatus: row.online_visibility,
    showActivityStatus: row.activity_visibility,
    whoCanFollow: (row.who_can_follow ?? "auto") as UserPrivacySettings["whoCanFollow"],
    whoCanSeeStories: (row.who_can_see_stories ?? "everyone") as UserPrivacySettings["whoCanSeeStories"],
  };
}

function mapPreferencesJson(json: Json | null): UserPreferences {
  if (!json || typeof json !== "object" || Array.isArray(json)) {
    return { ...DEFAULT_USER_PREFERENCES };
  }
  const obj = json as Record<string, unknown>;
  return {
    ageRangeMin:
      typeof obj.ageRangeMin === "number"
        ? Math.max(18, obj.ageRangeMin)
        : DEFAULT_USER_PREFERENCES.ageRangeMin,
    ageRangeMax:
      typeof obj.ageRangeMax === "number"
        ? Math.max(18, obj.ageRangeMax)
        : DEFAULT_USER_PREFERENCES.ageRangeMax,
    relationshipIntentions: Array.isArray(obj.relationshipIntentions)
      ? (obj.relationshipIntentions as SocialIntention[])
      : DEFAULT_USER_PREFERENCES.relationshipIntentions,
    prioritizeSharedInterests:
      typeof obj.prioritizeSharedInterests === "boolean"
        ? obj.prioritizeSharedInterests
        : true,
    preferredCollege:
      typeof obj.preferredCollege === "string" ? obj.preferredCollege : "",
    datingDiscoveryEnabled: Boolean(obj.datingDiscoveryEnabled),
    friendshipDiscoveryEnabled:
      typeof obj.friendshipDiscoveryEnabled === "boolean"
        ? obj.friendshipDiscoveryEnabled
        : true,
  };
}

const STANDARD_INTEREST_SET = new Set<string>(INTEREST_CATEGORIES);

export class SupabaseProfileRepository {
  private hydrateStudentProfile(
    row: ProfileRow,
    promptsRows: PromptRow[],
    interestItems: Array<{ name: string; isCustom: boolean }>,
  ): StudentProfile {
    const avatarUrl = row.avatar_path ?? "";
    const socialLinksObj = (row.social_links ?? {}) as SocialLinks;

    const categories: InterestCategory[] = [];
    const customHobbies: string[] = [];
    for (const item of interestItems) {
      if (!item.isCustom && STANDARD_INTEREST_SET.has(item.name)) {
        categories.push(item.name as InterestCategory);
      } else {
        customHobbies.push(item.name);
      }
    }

    const prompts: ProfilePrompt[] = promptsRows
      .sort((a, b) => a.display_order - b.display_order)
      .map((p) => ({
        id: p.id,
        question: p.prompt,
        answer: p.answer,
      }));

    return {
      userId: row.id,
      username: row.username,
      displayName: row.display_name,
      avatarUrl,
      avatarStoragePath: row.avatar_path ?? undefined,
      avatarObjectPosition: row.avatar_object_position,
      initials: getInitials(row.display_name),
      bio: row.bio,
      age: row.age ?? undefined,
      showAge: row.show_age,
      gender: row.gender ?? undefined,
      pronouns: row.pronouns ?? undefined,
      college: {
        collegeName: row.college_name ?? undefined,
        universityName: row.university_name ?? undefined,
        department: row.department ?? undefined,
        degree: row.degree ?? undefined,
        graduationYear: row.graduation_year ?? undefined,
        academicYear: row.academic_year ?? undefined,
      },
      interests: {
        categories,
        customHobbies,
      },
      personality: (row.personality ?? {}) as PersonalityTraits,
      prompts,
      favoriteMusic: row.favorite_music ?? undefined,
      favoriteMovies: row.favorite_movies ?? undefined,
      favoriteFood: row.favorite_food ?? undefined,
      languages: row.languages ?? ["English"],
      socialIntentions: (row.social_intentions ?? []) as SocialIntention[],
      relationshipStatus: row.relationship_status ?? undefined,
      mood: row.mood ?? undefined,
      pinnedSong: row.pinned_song ?? undefined,
      profileTheme: socialLinksObj.theme,
      socialLinks: socialLinksObj,
      gallery: [],
      isOnline: true,
      lastActiveLabel: "Active now",
      mutualCount: 0,
      vibeScore: 95,
      followersCount: row.followers_count,
      followingCount: row.following_count,
      postsCount: row.posts_count,
    };
  }

  async getCurrentUserBundle(
    userId: string,
    email: string,
  ): Promise<UserBundle | null> {
    const supabase = createSupabaseBrowserClient();

    const [
      { data: profileRow },
      { data: privateRow },
      { data: privacyRow },
      { data: roleRow },
      { data: blocksRows },
      { data: promptsRows },
      { data: interestsRows },
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase
        .from("private_profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("user_privacy_settings")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("user_blocks")
        .select("blocked_id")
        .eq("blocker_id", userId),
      supabase.from("profile_prompts").select("*").eq("user_id", userId),
      supabase
        .from("profile_interests")
        .select("is_custom, interest:interests(name)")
        .eq("profile_id", userId),
    ]);

    if (!profileRow) return null;

    const mappedInterests = (interestsRows ?? [])
      .map((item) => {
        const rel = item.interest as { name?: string } | null;
        return rel?.name ? { name: rel.name, isCustom: item.is_custom } : null;
      })
      .filter((x): x is { name: string; isCustom: boolean } => Boolean(x));

    const profile = this.hydrateStudentProfile(
      profileRow,
      promptsRows ?? [],
      mappedInterests,
    );

    const privacySettings = mapPrivacyRow(privacyRow);
    const preferences = mapPreferencesJson(
      (privateRow as PrivateRow | null)?.preferences ?? null,
    );
    const blockedUserIds = (blocksRows ?? []).map((b) => b.blocked_id);
    const ageConfirmed = Boolean(
      (privateRow as PrivateRow | null)?.age_confirmed_18_plus ??
        profileRow.adult_eligibility_confirmed_at,
    );

    const consents = {
      ageConfirmed18Plus: ageConfirmed,
      termsAccepted: true,
      privacyPolicyAccepted: true,
      datingOptIn: preferences.datingDiscoveryEnabled,
      acceptedAt: profileRow.created_at,
    };

    const account: UserAccount = {
      id: userId,
      email,
      username: profileRow.username,
      fullName: profileRow.display_name,
      passwordHash: "supabase-auth-managed",
      passwordSalt: "",
      role: roleRow?.role === "moderator" ? "moderator" : "student",
      consents,
      onboardingCompleted: profileRow.onboarding_completed,
      onboardingStep: profileRow.onboarding_step,
      isDeleted:
        (privateRow as PrivateRow | null)?.account_status ===
        "deletion_requested",
      blockedUserIds,
      createdAt: profileRow.created_at,
      updatedAt: profileRow.updated_at,
    };

    const rawStatus = (privateRow as PrivateRow | null)?.account_status;
    const mappedAccountStatus: PrivateProfile["accountStatus"] =
      rawStatus === "deletion_requested"
        ? "deletion-requested"
        : rawStatus === "suspended"
          ? "suspended"
          : rawStatus === "banned"
            ? "banned"
            : "active";

    const privateProfile: PrivateProfile = {
      userId,
      email,
      ageConfirmed18Plus: ageConfirmed,
      preferences,
      privacySettings,
      consents,
      blockedUserIds,
      accountStatus: mappedAccountStatus,
    };

    return { account, profile, privateProfile };
  }

  private async syncInterests(
    userId: string,
    categories: InterestCategory[],
    customHobbies: string[],
  ) {
    const supabase = createSupabaseBrowserClient();

    const desired: Array<{ name: string; isCustom: boolean }> = [
      ...categories.map((name) => ({ name, isCustom: false })),
      ...customHobbies
        .map((h) => h.trim())
        .filter(Boolean)
        .map((name) => ({ name, isCustom: true })),
    ];

    const { error: delErr } = await supabase
      .from("profile_interests")
      .delete()
      .eq("profile_id", userId);
    if (delErr) throw new Error(delErr.message);

    if (desired.length === 0) return;

    const { data: existingInterests, error: lookupErr } = await supabase
      .from("interests")
      .select("id, name")
      .in(
        "name",
        desired.map((d) => d.name),
      );
    if (lookupErr) throw new Error(lookupErr.message);

    const idByName = new Map(
      (existingInterests ?? []).map((row) => [row.name.toLowerCase(), row.id]),
    );

    const missing = desired.filter(
      (item) => !idByName.has(item.name.toLowerCase()),
    );
    if (missing.length > 0) {
      const { data: createdRows, error: upsertErr } = await supabase
        .from("interests")
        .upsert(
          missing.map((item) => ({
            name: item.name,
            category: item.isCustom ? "Custom" : "General",
          })),
          { onConflict: "name" },
        )
        .select("id, name");
      if (upsertErr) throw new Error(upsertErr.message);
      for (const created of createdRows ?? []) {
        idByName.set(created.name.toLowerCase(), created.id);
      }
    }

    const joins = desired
      .map((item) => {
        const interestId = idByName.get(item.name.toLowerCase());
        return interestId
          ? {
              profile_id: userId,
              interest_id: interestId,
              is_custom: item.isCustom,
            }
          : null;
      })
      .filter(
        (x): x is { profile_id: string; interest_id: string; is_custom: boolean } =>
          Boolean(x),
      );

    if (joins.length > 0) {
      const { error: joinErr } = await supabase
        .from("profile_interests")
        .insert(joins);
      if (joinErr) throw new Error(joinErr.message);
    }
  }

  private async syncPrompts(userId: string, prompts: ProfilePrompt[]) {
    const supabase = createSupabaseBrowserClient();
    const { error: delErr } = await supabase
      .from("profile_prompts")
      .delete()
      .eq("user_id", userId);
    if (delErr) throw new Error(delErr.message);

    const rows = prompts
      .filter((p) => p.answer.trim().length > 0)
      .map((p, index) => ({
        user_id: userId,
        prompt: p.question.trim(),
        answer: p.answer.trim(),
        display_order: index,
      }));

    if (rows.length > 0) {
      const { error: insErr } = await supabase
        .from("profile_prompts")
        .insert(rows);
      if (insErr) throw new Error(insErr.message);
    }
  }

  async completeOnboarding(
    userId: string,
    data: OnboardingDraftData,
    ageConfirmed18Plus: boolean,
  ) {
    const supabase = createSupabaseBrowserClient();
    const wantsDating =
      data.socialIntentions.includes("Dating") ||
      data.socialIntentions.includes("Both") ||
      data.preferences.datingDiscoveryEnabled;
    const datingEnabled = ageConfirmed18Plus && wantsDating;

    const avatarStoragePath =
      data.avatarStoragePath ??
      (data.avatarUrl && !data.avatarUrl.startsWith("blob:")
        ? data.avatarUrl
        : undefined);

    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        username: data.username.trim().toLowerCase(),
        display_name: data.displayName.trim(),
        bio: data.bio.trim(),
        avatar_path: avatarStoragePath ?? null,
        avatar_object_position: data.avatarObjectPosition ?? "50% 35%",
        age: data.age && data.age >= 18 ? data.age : null,
        show_age: data.showAge,
        gender: data.gender?.trim() || null,
        pronouns: data.pronouns?.trim() || null,
        college_name: data.college.collegeName?.trim() || null,
        university_name: data.college.universityName?.trim() || null,
        degree: data.college.degree?.trim() || null,
        department: data.college.department?.trim() || null,
        graduation_year: data.college.graduationYear?.trim() || null,
        academic_year: data.college.academicYear?.trim() || null,
        personality: data.personality as unknown as NonNullable<Json>,
        social_intentions: data.socialIntentions,
        onboarding_completed: true,
        onboarding_step: 10,
      })
      .eq("id", userId);

    if (profileError) {
      throw new Error(profileError.message);
    }

    await Promise.all([
      this.syncInterests(
        userId,
        data.interests.categories,
        data.interests.customHobbies,
      ),
      this.syncPrompts(userId, data.prompts),
      supabase
        .from("private_profiles")
        .update({
          preferences: {
            ...data.preferences,
            ageRangeMin: Math.max(18, data.preferences.ageRangeMin),
            ageRangeMax: Math.max(
              Math.max(18, data.preferences.ageRangeMin),
              data.preferences.ageRangeMax,
            ),
            datingDiscoveryEnabled: datingEnabled,
          } as unknown as NonNullable<Json>,
        })
        .eq("user_id", userId),
      supabase
        .from("user_privacy_settings")
        .update({
          profile_visibility: data.privacySettings.profileVisibility,
          bio_visibility: data.privacySettings.bioVisibility,
          college_visibility: data.privacySettings.collegeVisibility,
          interests_visibility: data.privacySettings.interestsVisibility,
          dating_discovery_visible:
            datingEnabled && data.privacySettings.datingDiscoveryVisible,
          friendship_discovery_visible:
            data.privacySettings.friendshipDiscoveryVisible,
          online_visibility: data.privacySettings.showOnlineStatus,
          activity_visibility: data.privacySettings.showActivityStatus,
        })
        .eq("user_id", userId),
      supabase
        .from("dating_preferences")
        .upsert(
          {
            user_id: userId,
            dating_enabled: datingEnabled,
            friendship_enabled: data.preferences.friendshipDiscoveryEnabled,
            discovery_mode:
              datingEnabled && data.preferences.friendshipDiscoveryEnabled
                ? "both"
                : datingEnabled
                  ? "dating"
                  : "friendship",
            is_paused: datingEnabled && !data.privacySettings.datingDiscoveryVisible,
            minimum_age: Math.max(18, data.preferences.ageRangeMin),
            maximum_age: Math.max(
              Math.max(18, data.preferences.ageRangeMin),
              data.preferences.ageRangeMax,
            ),
            relationship_intentions: data.preferences.relationshipIntentions,
            preferred_colleges: data.preferences.preferredCollege?.trim()
              ? [data.preferences.preferredCollege.trim()]
              : [],
            prioritize_shared_interests:
              data.preferences.prioritizeSharedInterests,
          },
          { onConflict: "user_id" },
        ),
    ]);
  }

  async updateOwnProfile(userId: string, patch: Partial<StudentProfile>) {
    const supabase = createSupabaseBrowserClient();

    const updatePayload: Database["public"]["Tables"]["profiles"]["Update"] = {};
    if (patch.username !== undefined)
      updatePayload.username = patch.username.trim().toLowerCase();
    if (patch.displayName !== undefined)
      updatePayload.display_name = patch.displayName.trim();
    if (patch.bio !== undefined) updatePayload.bio = patch.bio.trim();
    if (patch.avatarStoragePath !== undefined || patch.avatarUrl !== undefined) {
      const nextPath = patch.avatarStoragePath ?? patch.avatarUrl;
      if (nextPath && !nextPath.startsWith("blob:")) {
        updatePayload.avatar_path = nextPath;
      }
    }
    if (patch.avatarObjectPosition !== undefined)
      updatePayload.avatar_object_position = patch.avatarObjectPosition;
    if (patch.age !== undefined)
      updatePayload.age = patch.age && patch.age >= 18 ? patch.age : null;
    if (patch.showAge !== undefined) updatePayload.show_age = patch.showAge;
    if (patch.gender !== undefined)
      updatePayload.gender = patch.gender?.trim() || null;
    if (patch.pronouns !== undefined)
      updatePayload.pronouns = patch.pronouns?.trim() || null;
    if (patch.college !== undefined) {
      updatePayload.college_name = patch.college.collegeName?.trim() || null;
      updatePayload.university_name =
        patch.college.universityName?.trim() || null;
      updatePayload.degree = patch.college.degree?.trim() || null;
      updatePayload.department = patch.college.department?.trim() || null;
      updatePayload.graduation_year =
        patch.college.graduationYear?.trim() || null;
      updatePayload.academic_year = patch.college.academicYear?.trim() || null;
    }
    if (patch.personality !== undefined)
      updatePayload.personality = patch.personality as unknown as NonNullable<Json>;
    if (patch.favoriteMusic !== undefined)
      updatePayload.favorite_music = patch.favoriteMusic?.trim() || null;
    if (patch.favoriteMovies !== undefined)
      updatePayload.favorite_movies = patch.favoriteMovies?.trim() || null;
    if (patch.favoriteFood !== undefined)
      updatePayload.favorite_food = patch.favoriteFood?.trim() || null;
    if (patch.languages !== undefined)
      updatePayload.languages = patch.languages;
    if (patch.socialIntentions !== undefined)
      updatePayload.social_intentions = patch.socialIntentions;
    if (patch.relationshipStatus !== undefined)
      updatePayload.relationship_status =
        patch.relationshipStatus?.trim() || null;
    if (patch.mood !== undefined) updatePayload.mood = patch.mood?.trim() || null;
    if (patch.pinnedSong !== undefined)
      updatePayload.pinned_song = patch.pinnedSong?.trim() || null;
    if (patch.socialLinks !== undefined)
      updatePayload.social_links = patch.socialLinks as unknown as NonNullable<Json>;

    if (Object.keys(updatePayload).length > 0) {
      const { error } = await supabase
        .from("profiles")
        .update(updatePayload)
        .eq("id", userId);
      if (error) {
        throw new Error(error.message);
      }
    }

    if (patch.interests) {
      await this.syncInterests(
        userId,
        patch.interests.categories,
        patch.interests.customHobbies,
      );
    }
    if (patch.prompts) {
      await this.syncPrompts(userId, patch.prompts);
    }
  }

  async updatePrivacyAndPreferences(
    userId: string,
    ageConfirmed18Plus: boolean,
    input: {
      privacySettings?: UserPrivacySettings;
      preferences?: UserPreferences;
    },
  ) {
    const supabase = createSupabaseBrowserClient();
    const ops: PromiseLike<unknown>[] = [];

    if (input.privacySettings) {
      ops.push(
        supabase
          .from("user_privacy_settings")
          .update({
            profile_visibility: input.privacySettings.profileVisibility,
            bio_visibility: input.privacySettings.bioVisibility,
            college_visibility: input.privacySettings.collegeVisibility,
            interests_visibility: input.privacySettings.interestsVisibility,
            dating_discovery_visible:
              ageConfirmed18Plus &&
              input.privacySettings.datingDiscoveryVisible,
            friendship_discovery_visible:
              input.privacySettings.friendshipDiscoveryVisible,
            online_visibility: input.privacySettings.showOnlineStatus,
            activity_visibility: input.privacySettings.showActivityStatus,
            ...(input.privacySettings.whoCanFollow
              ? { who_can_follow: input.privacySettings.whoCanFollow }
              : {}),
            ...(input.privacySettings.whoCanSeeStories
              ? { who_can_see_stories: input.privacySettings.whoCanSeeStories }
              : {}),
          })
          .eq("user_id", userId),
      );
    }

    if (input.preferences) {
      const minAge = Math.max(18, input.preferences.ageRangeMin);
      const maxAge = Math.max(minAge, input.preferences.ageRangeMax);
      ops.push(
        supabase
          .from("private_profiles")
          .update({
            preferences: {
              ...input.preferences,
              ageRangeMin: minAge,
              ageRangeMax: maxAge,
              datingDiscoveryEnabled:
                ageConfirmed18Plus && input.preferences.datingDiscoveryEnabled,
            } as unknown as NonNullable<Json>,
          })
          .eq("user_id", userId),
      );
      ops.push(
        supabase
          .from("dating_preferences")
          .upsert(
            {
              user_id: userId,
              dating_enabled:
                ageConfirmed18Plus && input.preferences.datingDiscoveryEnabled,
              friendship_enabled: input.preferences.friendshipDiscoveryEnabled,
              discovery_mode:
                ageConfirmed18Plus &&
                input.preferences.datingDiscoveryEnabled &&
                input.preferences.friendshipDiscoveryEnabled
                  ? "both"
                  : ageConfirmed18Plus && input.preferences.datingDiscoveryEnabled
                    ? "dating"
                    : "friendship",
              minimum_age: minAge,
              maximum_age: maxAge,
              relationship_intentions:
                input.preferences.relationshipIntentions,
              preferred_colleges: input.preferences.preferredCollege?.trim()
                ? [input.preferences.preferredCollege.trim()]
                : [],
              prioritize_shared_interests:
                input.preferences.prioritizeSharedInterests,
            },
            { onConflict: "user_id" },
          ),
      );
    }

    if (input.privacySettings) {
      ops.push(
        supabase
          .from("dating_preferences")
          .update({
            is_paused:
              !(ageConfirmed18Plus && input.privacySettings.datingDiscoveryVisible),
            friendship_enabled: input.privacySettings.friendshipDiscoveryVisible,
          })
          .eq("user_id", userId),
      );
    }

    await Promise.all(ops);
  }

  async getPublicProfileByUsername(
    username: string,
    viewerUserId?: string | null,
  ): Promise<PublicProfileView | null> {
    const supabase = createSupabaseBrowserClient();
    const { data: row } = await supabase
      .from("profiles")
      .select("*")
      .ilike("username", username.trim())
      .maybeSingle();

    if (!row) return null;

    const [{ data: promptsRows }, { data: interestsRows }] =
      await Promise.all([
        supabase.from("profile_prompts").select("*").eq("user_id", row.id),
        supabase
          .from("profile_interests")
          .select("is_custom, interest:interests(name)")
          .eq("profile_id", row.id),
      ]);

    const mappedInterests = (interestsRows ?? [])
      .map((item) => {
        const rel = item.interest as { name?: string } | null;
        return rel?.name ? { name: rel.name, isCustom: item.is_custom } : null;
      })
      .filter((x): x is { name: string; isCustom: boolean } => Boolean(x));

    const profile = this.hydrateStudentProfile(
      row,
      promptsRows ?? [],
      mappedInterests,
    );

    const { data: privacyRow } =
      viewerUserId === row.id
        ? await supabase
            .from("user_privacy_settings")
            .select("*")
            .eq("user_id", row.id)
            .maybeSingle()
        : { data: null };

    return projectPublicProfile(profile, mapPrivacyRow(privacyRow), {
      viewerUserId,
    });
  }

  async listVisibleProfiles(
    viewerUserId?: string | null,
  ): Promise<PublicProfileView[]> {
    const supabase = createSupabaseBrowserClient();
    const { data: rows } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30);

    if (!rows || rows.length === 0) return [];

    return rows.map((row) => {
      const avatarUrl = row.avatar_path ?? "";
      const socialLinksObj = (row.social_links ?? {}) as SocialLinks;

      const base: StudentProfile = {
        userId: row.id,
        username: row.username,
        displayName: row.display_name,
        avatarUrl,
        avatarObjectPosition: row.avatar_object_position,
        initials: getInitials(row.display_name),
        bio: row.bio,
        age: row.age ?? undefined,
        showAge: row.show_age,
        gender: row.gender ?? undefined,
        pronouns: row.pronouns ?? undefined,
        college: {
          collegeName: row.college_name ?? undefined,
          universityName: row.university_name ?? undefined,
          department: row.department ?? undefined,
          degree: row.degree ?? undefined,
          graduationYear: row.graduation_year ?? undefined,
          academicYear: row.academic_year ?? undefined,
        },
        interests: { categories: [], customHobbies: [] },
        personality: {},
        prompts: [],
        languages: row.languages ?? ["English"],
        socialIntentions: (row.social_intentions ?? []) as SocialIntention[],
        profileTheme: socialLinksObj.theme,
        socialLinks: socialLinksObj,
        gallery: [],
        isOnline: true,
        mutualCount: 0,
        followersCount: row.followers_count,
        followingCount: row.following_count,
        postsCount: row.posts_count,
      };

      return projectPublicProfile(base, DEFAULT_PRIVACY_SETTINGS, {
        viewerUserId,
      });
    });
  }
}

export const supabaseProfileRepository = new SupabaseProfileRepository();
