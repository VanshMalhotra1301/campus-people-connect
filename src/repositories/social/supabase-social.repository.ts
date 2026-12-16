import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";
import { getInitials } from "@/lib/utilities/formatters";
import { fetchPollsMap } from "@/repositories/posts/supabase-post.repository";
import type {
  CampusEventAttendee,
  CampusEventCategory,
  CampusEventRecord,
  CircleCategory,
  CircleDetailView,
  CircleSummary,
  CloseFriendUser,
  ExploreSearchCategory,
  ExploreSearchResult,
  FollowConnectionUser,
  FollowRelationshipState,
  FollowRequestUser,
  FollowSuggestionItem,
  NotificationCategory,
  NotificationCentreOverview,
  NotificationPreferenceSettings,
  PersonalActivityItem,
  PersonalActivityKind,
  PostVisibility,
  ReactionKind,
  SocialPostView,
  StoryAnalyticsView,
  StoryAuthorGroup,
  StoryBgStyle,
  StoryFontStyle,
  StoryKind,
  StoryTextAlign,
  StoryVisibility,
  SubmittedReportSummary,
  TextStorySlide,
} from "@/types";

export class SupabaseSocialRepository {
  // -------------------------------------------------------------------------
  // Following & Close Friends
  // -------------------------------------------------------------------------
  async followUser(targetId: string): Promise<{
    action: "followed" | "requested" | "already_following" | "already_requested";
    isFollowing: boolean;
    requestStatus: "pending" | null;
  }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("follow_user", {
      p_target_id: targetId,
    });
    if (error) throw new Error(error.message);
    return data as {
      action: "followed" | "requested" | "already_following" | "already_requested";
      isFollowing: boolean;
      requestStatus: "pending" | null;
    };
  }

  async unfollowUser(targetId: string): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("unfollow_user", {
      p_target_id: targetId,
    });
    if (error) throw new Error(error.message);
  }

  async removeFollower(followerId: string): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("remove_follower", {
      p_follower_id: followerId,
    });
    if (error) throw new Error(error.message);
  }

  async respondFollowRequest(
    requestId: string,
    decision: "accept" | "decline" | "cancel",
  ): Promise<{ status: string }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("respond_follow_request", {
      p_request_id: requestId,
      p_decision: decision,
    });
    if (error) throw new Error(error.message);
    return data as { status: string };
  }

  async getFollowRelationship(targetId: string): Promise<FollowRelationshipState> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_follow_relationship", {
      p_target_id: targetId,
    });
    if (error) throw new Error(error.message);
    return data as unknown as FollowRelationshipState;
  }

  async listFollowConnections(
    userId: string,
    kind: "followers" | "following",
    search = "",
    limit = 40,
  ): Promise<{ restricted: boolean; items: FollowConnectionUser[] }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("list_follow_connections", {
      p_user_id: userId,
      p_kind: kind,
      p_search: search,
      p_limit: limit,
    });
    if (error) throw new Error(error.message);
    return data as unknown as {
      restricted: boolean;
      items: FollowConnectionUser[];
    };
  }

  async getFollowRequestsOverview(): Promise<{
    incoming: FollowRequestUser[];
    outgoing: FollowRequestUser[];
  }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_follow_requests_overview");
    if (error) throw new Error(error.message);
    return data as unknown as {
      incoming: FollowRequestUser[];
      outgoing: FollowRequestUser[];
    };
  }

  async getFollowSuggestions(limit = 8): Promise<FollowSuggestionItem[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_follow_suggestions", {
      p_limit: limit,
    });
    if (error) throw new Error(error.message);
    return (Array.isArray(data) ? data : []) as unknown as FollowSuggestionItem[];
  }

  async manageCloseFriend(
    friendId: string,
    action: "add" | "remove",
  ): Promise<{ isCloseFriend: boolean }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("manage_close_friend", {
      p_friend_id: friendId,
      p_action: action,
    });
    if (error) throw new Error(error.message);
    return data as { isCloseFriend: boolean };
  }

  async listCloseFriends(): Promise<CloseFriendUser[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("list_close_friends");
    if (error) throw new Error(error.message);
    return (Array.isArray(data) ? data : []) as unknown as CloseFriendUser[];
  }

  // -------------------------------------------------------------------------
  // Text-Only Stories
  // -------------------------------------------------------------------------
  async createTextStory(input: {
    textContent: string;
    storyKind: StoryKind;
    emojiAccent?: string | null;
    bgStyle: StoryBgStyle;
    fontStyle: StoryFontStyle;
    textAlign: StoryTextAlign;
    visibility: StoryVisibility;
    expiresHours?: number;
  }): Promise<TextStorySlide> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("create_text_story", {
      p_text_content: input.textContent,
      p_story_kind: input.storyKind,
      p_emoji_accent: input.emojiAccent ?? undefined,
      p_bg_style: input.bgStyle,
      p_font_style: input.fontStyle,
      p_text_align: input.textAlign,
      p_visibility: input.visibility,
      p_expires_hours: input.expiresHours ?? 24,
    });
    if (error) throw new Error(error.message);
    return data as unknown as TextStorySlide;
  }

  async getActiveStoriesTray(): Promise<StoryAuthorGroup[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_active_stories_tray");
    if (error) throw new Error(error.message);
    return (Array.isArray(data) ? data : []) as unknown as StoryAuthorGroup[];
  }

  async markStoryViewed(storyId: string): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("mark_story_viewed", {
      p_story_id: storyId,
    });
    if (error) throw new Error(error.message);
  }

  async getStoryViewers(storyId: string): Promise<StoryAnalyticsView> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_story_viewers", {
      p_story_id: storyId,
    });
    if (error) throw new Error(error.message);
    return data as unknown as StoryAnalyticsView;
  }

  async reactToStory(storyId: string, reaction: string): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("react_to_story", {
      p_story_id: storyId,
      p_reaction: reaction,
    });
    if (error) throw new Error(error.message);
  }

  async replyToStory(storyId: string, content: string): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("reply_to_story", {
      p_story_id: storyId,
      p_content: content,
    });
    if (error) throw new Error(error.message);
  }

  async deleteStory(storyId: string): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("delete_story", {
      p_story_id: storyId,
    });
    if (error) throw new Error(error.message);
  }

  async manageStoryHiddenUser(targetId: string, hide: boolean): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("manage_story_hidden_user", {
      p_target_id: targetId,
      p_hide: hide,
    });
    if (error) throw new Error(error.message);
  }

  async listStoryHiddenUsers(): Promise<CloseFriendUser[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("list_story_hidden_users");
    if (error) throw new Error(error.message);
    return (Array.isArray(data) ? data : []) as unknown as CloseFriendUser[];
  }

  // -------------------------------------------------------------------------
  // Notification Centre & Preferences + Private User Realtime Channel
  // -------------------------------------------------------------------------
  async getNotificationsCentre(
    category: "all" | NotificationCategory = "all",
    unreadOnly = false,
    limit = 40,
  ): Promise<NotificationCentreOverview> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_notifications_centre", {
      p_category: category,
      p_unread_only: unreadOnly,
      p_limit: limit,
    });
    if (error) throw new Error(error.message);
    return data as unknown as NotificationCentreOverview;
  }

  async markNotificationRead(notificationId: string): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("mark_notification_read", {
      p_notification_id: notificationId,
    });
    if (error) throw new Error(error.message);
  }

  async markAllNotificationsRead(
    category: "all" | NotificationCategory = "all",
  ): Promise<number> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("mark_all_notifications_read", {
      p_category: category,
    });
    if (error) throw new Error(error.message);
    return Number((data as { markedCount?: number } | null)?.markedCount ?? 0);
  }

  async deleteNotification(notificationId: string): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("delete_notification", {
      p_notification_id: notificationId,
    });
    if (error) throw new Error(error.message);
  }

  async syncNotificationPreferences(
    patch: Partial<NotificationPreferenceSettings>,
  ): Promise<NotificationPreferenceSettings> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc(
      "sync_notification_preferences",
      {
        p_patch: patch as unknown as Json,
      },
    );
    if (error) throw new Error(error.message);
    return data as unknown as NotificationPreferenceSettings;
  }

  subscribeToUserNotifications(userId: string, onSignal: () => void): () => void {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase.channel(`user:${userId}`, {
      config: { private: true },
    });

    channel
      .on("broadcast", { event: "notification_created" }, () => {
        onSignal();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }

  // -------------------------------------------------------------------------
  // Global Explore & Search + Personal Activity + Profile Posts
  // -------------------------------------------------------------------------
  async globalExploreSearch(
    query: string,
    category: ExploreSearchCategory = "all",
    limit = 12,
  ): Promise<ExploreSearchResult> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("global_explore_search", {
      p_query: query,
      p_category: category,
      p_limit: limit,
    });
    if (error) throw new Error(error.message);
    return data as unknown as ExploreSearchResult;
  }

  async getPersonalActivity(
    filter: PersonalActivityKind = "all",
    limit = 40,
  ): Promise<PersonalActivityItem[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_personal_activity", {
      p_filter: filter,
      p_limit: limit,
    });
    if (error) throw new Error(error.message);
    return (Array.isArray(data) ? data : []) as unknown as PersonalActivityItem[];
  }

  async getMySubmittedReports(): Promise<SubmittedReportSummary[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_my_submitted_reports");
    if (error) throw new Error(error.message);
    return (Array.isArray(data) ? data : []) as unknown as SubmittedReportSummary[];
  }

  async getPostsByUser(
    targetUserId: string,
    viewerUserId: string,
    limit = 15,
  ): Promise<SocialPostView[]> {
    const supabase = createSupabaseBrowserClient();
    const { data: rows, error } = await supabase
      .from("posts")
      .select(
        `
        id,
        user_id,
        content,
        mood,
        location_tag,
        visibility,
        created_at,
        updated_at,
        author:profiles!posts_user_id_fkey (
          id,
          username,
          display_name,
          avatar_path,
          university_name,
          department
        ),
        reactions:post_reactions (
          user_id,
          reaction_type
        ),
        bookmarks:post_bookmarks (
          user_id
        ),
        comments:post_comments (
          id
        ),
        hashtags:post_hashtags (
          hashtag:hashtags (
            name
          )
        )
      `,
      )
      .eq("user_id", targetUserId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error || !rows) return [];

    const postIds = rows.map((r) => r.id);
    const pollsMap = await fetchPollsMap(postIds, []);

    return rows.map((row) => {
      const authorRaw = row.author as unknown as {
        id: string;
        username: string;
        display_name: string;
        avatar_path: string | null;
        university_name: string | null;
        department: string | null;
      } | null;

      const reactionCounts: Record<ReactionKind, number> = {
        like: 0,
        love: 0,
        spark: 0,
        laugh: 0,
        hug: 0,
      };
      let viewerReaction: ReactionKind | null = null;
      const reactionRows = (row.reactions ?? []) as Array<{
        user_id: string;
        reaction_type: ReactionKind;
      }>;
      for (const r of reactionRows) {
        reactionCounts[r.reaction_type] =
          (reactionCounts[r.reaction_type] ?? 0) + 1;
        if (r.user_id === viewerUserId) viewerReaction = r.reaction_type;
      }

      const hashtags = ((row.hashtags ?? []) as Array<{
        hashtag: { name: string } | null;
      }>)
        .map((h) => h.hashtag?.name)
        .filter((n): n is string => Boolean(n));

      return {
        id: row.id,
        author: {
          id: authorRaw?.id ?? row.user_id,
          username: authorRaw?.username ?? "student",
          displayName: authorRaw?.display_name ?? "VYBE Member",
          avatarUrl: authorRaw?.avatar_path ?? "",
          initials: getInitials(authorRaw?.display_name ?? "VYBE"),
          collegeName: authorRaw?.university_name ?? undefined,
          department: authorRaw?.department ?? undefined,
        },
        content: row.content,
        mood: row.mood,
        locationTag: row.location_tag ?? undefined,
        visibility: row.visibility as PostVisibility,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        media: [],
        hashtags,
        reactionCounts,
        totalReactions: reactionRows.length,
        viewerReaction,
        commentsCount: (row.comments ?? []).length,
        viewerBookmarked: (
          (row.bookmarks ?? []) as Array<{ user_id: string }>
        ).some((b) => b.user_id === viewerUserId),
        poll: pollsMap.get(row.id) ?? null,
      };
    });
  }

  // -------------------------------------------------------------------------
  // Campus Circles
  // -------------------------------------------------------------------------
  async createCircle(input: {
    name: string;
    category: CircleCategory;
    description: string;
    rules?: string;
    visibility: "public" | "private";
    themeStyle: StoryBgStyle;
  }): Promise<{ id: string; slug: string; name: string }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("create_circle", {
      p_name: input.name,
      p_category: input.category,
      p_description: input.description,
      p_rules: input.rules ?? undefined,
      p_visibility: input.visibility,
      p_theme_style: input.themeStyle,
    });
    if (error) throw new Error(error.message);
    return data as { id: string; slug: string; name: string };
  }

  async listCircles(
    category: "All" | CircleCategory = "All",
    search = "",
  ): Promise<CircleSummary[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("list_circles", {
      p_category: category,
      p_search: search,
    });
    if (error) throw new Error(error.message);
    return (Array.isArray(data) ? data : []) as unknown as CircleSummary[];
  }

  async getCircleDetail(circleId: string): Promise<CircleDetailView> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_circle_detail", {
      p_circle_id: circleId,
    });
    if (error) throw new Error(error.message);
    return data as unknown as CircleDetailView;
  }

  async joinOrLeaveCircle(
    circleId: string,
    action: "join" | "leave",
  ): Promise<{ status: string }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("join_or_leave_circle", {
      p_circle_id: circleId,
      p_action: action,
    });
    if (error) throw new Error(error.message);
    return data as { status: string };
  }

  async manageCircleMember(
    circleId: string,
    memberId: string,
    action: "approve" | "remove" | "promote_mod" | "demote_member",
  ): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("manage_circle_member", {
      p_circle_id: circleId,
      p_member_id: memberId,
      p_action: action,
    });
    if (error) throw new Error(error.message);
  }

  async createCirclePost(input: {
    circleId: string;
    content: string;
    pollQuestion?: string;
    pollOptions?: string[];
  }): Promise<{ postId: string }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("create_circle_post", {
      p_circle_id: input.circleId,
      p_content: input.content,
      p_poll_question: input.pollQuestion ?? undefined,
      p_poll_options: input.pollOptions ?? undefined,
      p_poll_allow_multiple: false,
    });
    if (error) throw new Error(error.message);
    return data as { postId: string };
  }

  async toggleCirclePostReaction(
    circlePostId: string,
    reaction: ReactionKind,
  ): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("toggle_circle_post_reaction", {
      p_circle_post_id: circlePostId,
      p_reaction: reaction,
    });
    if (error) throw new Error(error.message);
  }

  async addCircleComment(
    circlePostId: string,
    content: string,
    parentCommentId?: string | null,
  ): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("add_circle_comment", {
      p_circle_post_id: circlePostId,
      p_content: content,
      p_parent_comment_id: parentCommentId ?? undefined,
    });
    if (error) throw new Error(error.message);
  }

  async deleteCirclePost(circlePostId: string): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("delete_circle_post", {
      p_circle_post_id: circlePostId,
    });
    if (error) throw new Error(error.message);
  }

  // -------------------------------------------------------------------------
  // Campus Events
  // -------------------------------------------------------------------------
  async createEvent(input: {
    title: string;
    description: string;
    category: CampusEventCategory;
    eventDate: string;
    startTime: string;
    endTime?: string;
    generalVenue: string;
    visibility: "public" | "followers" | "circle";
    circleId?: string | null;
    participantLimit?: number | null;
  }): Promise<{ id: string; title: string }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("create_event", {
      p_title: input.title,
      p_description: input.description,
      p_category: input.category,
      p_event_date: input.eventDate,
      p_start_time: input.startTime,
      p_general_venue: input.generalVenue,
      p_end_time: input.endTime ?? undefined,
      p_visibility: input.visibility,
      p_circle_id: input.circleId ?? undefined,
      p_participant_limit: input.participantLimit ?? undefined,
    });
    if (error) throw new Error(error.message);
    return data as { id: string; title: string };
  }

  async updateEvent(
    eventId: string,
    patch: {
      title?: string;
      description?: string;
      category?: CampusEventCategory;
      eventDate?: string;
      startTime?: string;
      endTime?: string | null;
      generalVenue?: string;
      visibility?: "public" | "followers" | "circle";
      participantLimit?: number | null;
    },
  ): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("update_event", {
      p_event_id: eventId,
      p_patch: patch as unknown as Json,
    });
    if (error) throw new Error(error.message);
  }

  async cancelEvent(eventId: string): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("cancel_event", {
      p_event_id: eventId,
    });
    if (error) throw new Error(error.message);
  }

  async listEvents(
    category: "All" | CampusEventCategory = "All",
    search = "",
    upcomingOnly = true,
  ): Promise<CampusEventRecord[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("list_events", {
      p_category: category,
      p_search: search,
      p_upcoming_only: upcomingOnly,
    });
    if (error) throw new Error(error.message);
    return (Array.isArray(data) ? data : []) as unknown as CampusEventRecord[];
  }

  async rsvpEvent(
    eventId: string,
    status: "going" | "interested" | "withdrawn",
  ): Promise<{ status: string; rsvpCount: number }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("rsvp_event", {
      p_event_id: eventId,
      p_status: status,
    });
    if (error) throw new Error(error.message);
    return data as { status: string; rsvpCount: number };
  }

  async getEventAttendees(eventId: string): Promise<CampusEventAttendee[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_event_attendees", {
      p_event_id: eventId,
    });
    if (error) throw new Error(error.message);
    return (Array.isArray(data) ? data : []) as unknown as CampusEventAttendee[];
  }
}

export const supabaseSocialRepository = new SupabaseSocialRepository();
