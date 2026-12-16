import {
  createCircleSchema,
  createEventSchema,
  createStorySchema,
  isFutureOrTodayDate,
} from "@/lib/validation/social";
import { supabaseSocialRepository } from "@/repositories/social/supabase-social.repository";
import type {
  CampusEventCategory,
  CircleCategory,
  ExploreSearchCategory,
  NotificationCategory,
  NotificationPreferenceSettings,
  PersonalActivityKind,
  ReactionKind,
  StoryBgStyle,
  StoryFontStyle,
  StoryKind,
  StoryTextAlign,
  StoryVisibility,
} from "@/types";

export const socialService = {
  // Following & Close Friends
  followUser(targetId: string) {
    return supabaseSocialRepository.followUser(targetId);
  },

  unfollowUser(targetId: string) {
    return supabaseSocialRepository.unfollowUser(targetId);
  },

  removeFollower(followerId: string) {
    return supabaseSocialRepository.removeFollower(followerId);
  },

  respondFollowRequest(
    requestId: string,
    decision: "accept" | "decline" | "cancel",
  ) {
    return supabaseSocialRepository.respondFollowRequest(requestId, decision);
  },

  getFollowRelationship(targetId: string) {
    return supabaseSocialRepository.getFollowRelationship(targetId);
  },

  listFollowConnections(
    userId: string,
    kind: "followers" | "following",
    search = "",
    limit = 40,
  ) {
    return supabaseSocialRepository.listFollowConnections(
      userId,
      kind,
      search,
      limit,
    );
  },

  getFollowRequestsOverview() {
    return supabaseSocialRepository.getFollowRequestsOverview();
  },

  getFollowSuggestions(limit = 8) {
    return supabaseSocialRepository.getFollowSuggestions(limit);
  },

  manageCloseFriend(friendId: string, action: "add" | "remove") {
    return supabaseSocialRepository.manageCloseFriend(friendId, action);
  },

  listCloseFriends() {
    return supabaseSocialRepository.listCloseFriends();
  },

  // Text-Only Stories
  createTextStory(input: {
    textContent: string;
    storyKind: StoryKind;
    emojiAccent?: string | null;
    bgStyle: StoryBgStyle;
    fontStyle: StoryFontStyle;
    textAlign: StoryTextAlign;
    visibility: StoryVisibility;
    expiresHours?: number;
  }) {
    const parsed = createStorySchema.safeParse(input);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "Invalid story input.");
    }
    return supabaseSocialRepository.createTextStory(parsed.data);
  },

  getActiveStoriesTray() {
    return supabaseSocialRepository.getActiveStoriesTray();
  },

  markStoryViewed(storyId: string) {
    return supabaseSocialRepository.markStoryViewed(storyId);
  },

  getStoryViewers(storyId: string) {
    return supabaseSocialRepository.getStoryViewers(storyId);
  },

  reactToStory(storyId: string, reaction: string) {
    return supabaseSocialRepository.reactToStory(storyId, reaction);
  },

  replyToStory(storyId: string, content: string) {
    const clean = content.trim();
    if (!clean || clean.length > 360) {
      throw new Error("Reply must be between 1 and 360 characters.");
    }
    return supabaseSocialRepository.replyToStory(storyId, clean);
  },

  deleteStory(storyId: string) {
    return supabaseSocialRepository.deleteStory(storyId);
  },

  manageStoryHiddenUser(targetId: string, hide: boolean) {
    return supabaseSocialRepository.manageStoryHiddenUser(targetId, hide);
  },

  listStoryHiddenUsers() {
    return supabaseSocialRepository.listStoryHiddenUsers();
  },

  // Notifications
  getNotificationsCentre(
    category: "all" | NotificationCategory = "all",
    unreadOnly = false,
    limit = 40,
  ) {
    return supabaseSocialRepository.getNotificationsCentre(
      category,
      unreadOnly,
      limit,
    );
  },

  markNotificationRead(notificationId: string) {
    return supabaseSocialRepository.markNotificationRead(notificationId);
  },

  markAllNotificationsRead(category: "all" | NotificationCategory = "all") {
    return supabaseSocialRepository.markAllNotificationsRead(category);
  },

  deleteNotification(notificationId: string) {
    return supabaseSocialRepository.deleteNotification(notificationId);
  },

  syncNotificationPreferences(patch: Partial<NotificationPreferenceSettings>) {
    return supabaseSocialRepository.syncNotificationPreferences(patch);
  },

  subscribeToUserNotifications(userId: string, onSignal: () => void) {
    return supabaseSocialRepository.subscribeToUserNotifications(userId, onSignal);
  },

  // Explore, Search, Activity, Profile Posts & Reports
  globalExploreSearch(
    query: string,
    category: ExploreSearchCategory = "all",
    limit = 12,
  ) {
    return supabaseSocialRepository.globalExploreSearch(query, category, limit);
  },

  getPersonalActivity(filter: PersonalActivityKind = "all", limit = 40) {
    return supabaseSocialRepository.getPersonalActivity(filter, limit);
  },

  getMySubmittedReports() {
    return supabaseSocialRepository.getMySubmittedReports();
  },

  getPostsByUser(targetUserId: string, viewerUserId: string, limit = 15) {
    return supabaseSocialRepository.getPostsByUser(
      targetUserId,
      viewerUserId,
      limit,
    );
  },

  // Campus Circles
  createCircle(input: {
    name: string;
    category: CircleCategory;
    description: string;
    rules?: string;
    visibility: "public" | "private";
    themeStyle: StoryBgStyle;
  }) {
    const parsed = createCircleSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "Invalid circle details.");
    }
    return supabaseSocialRepository.createCircle(parsed.data);
  },

  listCircles(category: "All" | CircleCategory = "All", search = "") {
    return supabaseSocialRepository.listCircles(category, search);
  },

  getCircleDetail(circleId: string) {
    return supabaseSocialRepository.getCircleDetail(circleId);
  },

  joinOrLeaveCircle(circleId: string, action: "join" | "leave") {
    return supabaseSocialRepository.joinOrLeaveCircle(circleId, action);
  },

  manageCircleMember(
    circleId: string,
    memberId: string,
    action: "approve" | "remove" | "promote_mod" | "demote_member",
  ) {
    return supabaseSocialRepository.manageCircleMember(
      circleId,
      memberId,
      action,
    );
  },

  createCirclePost(input: {
    circleId: string;
    content: string;
    pollQuestion?: string;
    pollOptions?: string[];
  }) {
    const clean = input.content.trim();
    if (clean.length < 2 || clean.length > 1200) {
      throw new Error("Circle post must be between 2 and 1200 characters.");
    }
    return supabaseSocialRepository.createCirclePost({
      ...input,
      content: clean,
    });
  },

  toggleCirclePostReaction(circlePostId: string, reaction: ReactionKind) {
    return supabaseSocialRepository.toggleCirclePostReaction(
      circlePostId,
      reaction,
    );
  },

  addCircleComment(
    circlePostId: string,
    content: string,
    parentCommentId?: string | null,
  ) {
    const clean = content.trim();
    if (!clean || clean.length > 600) {
      throw new Error("Comment must be between 1 and 600 characters.");
    }
    return supabaseSocialRepository.addCircleComment(
      circlePostId,
      clean,
      parentCommentId,
    );
  },

  deleteCirclePost(circlePostId: string) {
    return supabaseSocialRepository.deleteCirclePost(circlePostId);
  },

  // Campus Events
  createEvent(input: {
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
  }) {
    const parsed = createEventSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "Invalid event fields.");
    }
    if (!isFutureOrTodayDate(parsed.data.eventDate)) {
      throw new Error("Event date cannot be in the past.");
    }
    return supabaseSocialRepository.createEvent(parsed.data);
  },

  updateEvent(
    eventId: string,
    patch: Parameters<typeof supabaseSocialRepository.updateEvent>[1],
  ) {
    return supabaseSocialRepository.updateEvent(eventId, patch);
  },

  cancelEvent(eventId: string) {
    return supabaseSocialRepository.cancelEvent(eventId);
  },

  listEvents(
    category: "All" | CampusEventCategory = "All",
    search = "",
    upcomingOnly = true,
  ) {
    return supabaseSocialRepository.listEvents(category, search, upcomingOnly);
  },

  rsvpEvent(
    eventId: string,
    status: "going" | "interested" | "withdrawn",
  ) {
    return supabaseSocialRepository.rsvpEvent(eventId, status);
  },

  getEventAttendees(eventId: string) {
    return supabaseSocialRepository.getEventAttendees(eventId);
  },
};
