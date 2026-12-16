import type { ModerationStatusType, ReportReasonType, ReportTargetType } from "./social";

export type AdminRoleKey =
  | "super_admin"
  | "platform_admin"
  | "moderator"
  | "support_agent"
  | "analyst";

export type AdminPermissionKey =
  | "users.view"
  | "users.view_email"
  | "users.warn"
  | "users.suspend"
  | "users.ban"
  | "users.restore"
  | "users.restrict"
  | "users.delete_request"
  | "users.notes"
  | "posts.view"
  | "posts.remove"
  | "posts.restore"
  | "confessions.moderate"
  | "confessions.investigate_author"
  | "dating.moderate"
  | "messaging.safety_view"
  | "messaging.investigate_context"
  | "communities.manage"
  | "events.manage"
  | "reports.review"
  | "reports.assign"
  | "reports.resolve"
  | "appeals.review"
  | "appeals.resolve"
  | "notifications.publish"
  | "analytics.view"
  | "analytics.export"
  | "admins.manage"
  | "roles.assign"
  | "settings.manage"
  | "audit_logs.view"
  | "privacy_requests.manage"
  | "operations.view";

export interface AdminSessionContext {
  isAdmin: boolean;
  userId: string | null;
  roleKey: AdminRoleKey | null;
  displayName: string | null;
  hierarchyRank: number;
  status: "active" | "suspended" | "revoked" | null;
  permissions: AdminPermissionKey[];
}

export interface AdminCommandCentreMetrics {
  totalUsers: number;
  activeUsersToday: number;
  activeUsersWeek: number;
  newRegistrationsToday: number;
  newRegistrationsMonth: number;
  suspendedAccounts: number;
  bannedAccounts: number;
  pendingReports: number;
  resolvedReports: number;
  pendingAppeals: number;
  pendingPrivacyRequests: number;
  totalPosts: number;
  totalConfessions: number;
  activeDatingProfiles: number;
  totalMatches: number;
  activeConversations: number;
  messagesInPeriod: number;
  activeCircles: number;
  upcomingEvents: number;
}

export interface AdminTimeSeriesPoint {
  date: string;
  registrations: number;
  posts: number;
  confessions: number;
  matches: number;
  messages: number;
  reports: number;
}

export interface AdminCommandCentreData {
  metrics: AdminCommandCentreMetrics;
  series: AdminTimeSeriesPoint[];
  live: {
    latestRegistrations: Array<{
      userId: string;
      username: string;
      displayName: string;
      createdAt: string;
    }>;
    latestReports: Array<{
      id: string;
      targetType: ReportTargetType;
      reason: ReportReasonType;
      priority: string;
      caseStatus: string;
      createdAt: string;
    }>;
    recentModerationActions: Array<{
      id: string;
      targetType: string;
      actionTaken: string;
      reason: string;
      actorUsername: string | null;
      createdAt: string;
    }>;
    recentAuditLogs: Array<{
      id: string;
      action: string;
      targetType: string;
      reason: string;
      actorUsername: string | null;
      createdAt: string;
    }>;
    recentErrors: Array<{
      id: string;
      source: string;
      severity: string;
      message: string;
      status: string;
      createdAt: string;
    }>;
  };
}

export type AdminUserFilter =
  | "all"
  | "active"
  | "suspended"
  | "banned"
  | "recent"
  | "most_active"
  | "private"
  | "dating_enabled"
  | "multi_reported"
  | "moderated";

export interface AdminUserSummary {
  userId: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
  email: string | null;
  accountStatus: "active" | "suspended" | "banned" | "deletion_requested";
  suspendedUntil: string | null;
  profileVisibility: string;
  datingEnabled: boolean;
  followersCount: number;
  postsCount: number;
  reportsCount: number;
  moderationCount: number;
  adminRole: AdminRoleKey | null;
  restrictions: {
    posting: boolean;
    commenting: boolean;
    messaging: boolean;
    dating: boolean;
  };
  lastSignInAt: string | null;
  createdAt: string;
}

export interface AdminUserDetail {
  account: {
    userId: string;
    username: string;
    displayName: string;
    avatarPath: string | null;
    bio: string | null;
    collegeName: string | null;
    email: string | null;
    accountStatus: "active" | "suspended" | "banned" | "deletion_requested";
    ageConfirmed18Plus: boolean;
    suspendedUntil: string | null;
    suspensionReason: string | null;
    bannedAt: string | null;
    banReason: string | null;
    profileVisibility: string;
    adminRole: AdminRoleKey | null;
    lastSignInAt: string | null;
    createdAt: string;
    restrictions: {
      posting: boolean;
      commenting: boolean;
      messaging: boolean;
      dating: boolean;
    };
  };
  socialSummary: {
    followersCount: number;
    followingCount: number;
    postsCount: number;
    commentsCount: number;
    storiesCount: number;
    circlesCount: number;
    eventsRsvpCount: number;
  };
  datingSummary: {
    datingEnabled: boolean;
    discoveryMode: string;
    matchesCount: number;
    swipesGivenCount: number;
  };
  restrictionsHistory: Array<{
    id: string;
    actionType: string;
    restrictionsApplied: Record<string, boolean>;
    reason: string;
    expiresAt: string | null;
    liftedAt: string | null;
    liftReason: string | null;
    issuedByUsername: string | null;
    createdAt: string;
  }>;
  reportHistory: Array<{
    id: string;
    targetType: string;
    reason: string;
    caseStatus: string;
    priority: string;
    createdAt: string;
  }>;
  notes: Array<{
    id: string;
    note: string;
    authorUsername: string | null;
    createdAt: string;
  }>;
}

export interface AdminReportCase {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReasonType;
  details: string | null;
  priority: "low" | "normal" | "high" | "urgent";
  caseStatus: "pending" | "in_review" | "escalated" | "resolved" | "dismissed";
  reporterUsername: string | null;
  reportedUserId: string | null;
  reportedUsername: string | null;
  assignedToUsername: string | null;
  resolutionReason: string | null;
  contentPreview: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export type AdminContentKind =
  | "posts"
  | "confessions"
  | "comments"
  | "stories"
  | "circles"
  | "events";

export interface AdminContentItem {
  id: string;
  kind: string;
  authorUserId?: string;
  authorUsername: string;
  category?: string;
  content: string;
  visibility?: string;
  status: ModerationStatusType | string;
  membersCount?: number;
  rsvpCount?: number;
  expiresAt?: string;
  deletedAt?: string | null;
  createdAt: string;
}

export interface ConfessionInvestigationResult {
  found: boolean;
  caseId: string;
  authorUserId?: string;
  username?: string;
  displayName?: string;
  loggedAt?: string;
}

export interface AdminAppealCase {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  originalDecision: string;
  originalReason: string | null;
  originalActorUsername: string | null;
  userJustification: string;
  status: "pending" | "in_review" | "escalated" | "approved" | "rejected";
  reviewedByUsername: string | null;
  decisionReason: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface AdminDatingOverview {
  metrics: {
    activeDatingProfiles: number;
    pausedDatingProfiles: number;
    restrictedDatingProfiles: number;
    totalLikesAndSuperLikes: number;
    activeMutualMatches: number;
    datingProfileReports: number;
  };
  profiles: Array<{
    userId: string;
    username: string;
    displayName: string;
    ageConfirmed18Plus: boolean;
    datingEnabled: boolean;
    isPaused: boolean;
    discoveryMode: string;
    datingRestricted: boolean;
    accountStatus: string;
    reportsCount: number;
  }>;
}

export interface AdminMessageReportItem {
  id: string;
  messageId: string;
  reason: ReportReasonType;
  description: string;
  caseStatus: "pending" | "in_review" | "escalated" | "resolved" | "dismissed";
  priority: string;
  reporterUsername: string | null;
  senderId: string | null;
  senderUsername: string | null;
  evidenceSnapshot: {
    messageId?: string;
    conversationId?: string;
    senderId?: string;
    messageType?: string;
    contentExcerpt?: string;
    messageCreatedAt?: string;
    capturedAt?: string;
  };
  resolutionReason: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface AdminMessageContextExcerpt {
  reportId: string;
  messages: Array<{
    id: string;
    senderUsername: string;
    content: string;
    isReportedTarget: boolean;
    createdAt: string;
  }>;
}

export interface PlatformAnnouncementItem {
  id: string;
  title: string;
  body: string;
  category:
    | "Platform Updates"
    | "Maintenance"
    | "Community Guidelines"
    | "New Features"
    | "Safety Notices";
  targetAudience: "all" | "active" | "dating_opt_in" | "policy_affected";
  status: "draft" | "scheduled" | "published" | "unpublished";
  scheduledFor: string | null;
  publishedAt: string | null;
  createdByUsername: string | null;
  createdAt: string;
}

export interface AdminAdvancedAnalytics {
  windowDays: number;
  userAnalytics: {
    totalRegistrations: number;
    newInWindow: number;
    dau: number;
    wau: number;
    mau: number;
    suspensions: number;
    deletionRequests: number;
  };
  socialAnalytics: {
    posts: number;
    comments: number;
    reactions: number;
    confessions: number;
    stories: number;
    follows: number;
  };
  datingAnalytics: {
    optedInCount: number;
    swipesInWindow: number;
    mutualMatchesInWindow: number;
    activeMatchesTotal: number;
    datingProfileReports: number;
  };
  messagingAnalytics: {
    messagesInWindow: number;
    activeConversations: number;
    pendingRequests: number;
    acceptedRequests: number;
    reportedMessagesInWindow: number;
  };
  communityAnalytics: {
    circlesTotal: number;
    circleMemberships: number;
    circlePostsInWindow: number;
    upcomingEvents: number;
    eventRsvpsGoing: number;
  };
  moderationAnalytics: {
    reportsInWindow: number;
    pendingReports: number;
    resolvedReports: number;
    avgResolutionHours: number;
    appealsTotal: number;
  };
}

export interface AdminRbacOverview {
  roles: Array<{
    roleKey: AdminRoleKey;
    displayName: string;
    description: string;
    hierarchyRank: number;
    permissions: AdminPermissionKey[];
  }>;
  allPermissions: Array<{
    permissionKey: AdminPermissionKey;
    category: string;
    description: string;
  }>;
  admins: Array<{
    userId: string;
    username: string;
    displayName: string;
    email: string;
    roleKey: AdminRoleKey;
    status: "active" | "suspended" | "revoked";
    extraPermissions: AdminPermissionKey[];
    revokedPermissions: AdminPermissionKey[];
    assignedReason: string | null;
    createdAt: string;
  }>;
  invitations: Array<{
    id: string;
    email: string;
    roleKey: AdminRoleKey;
    status: string;
    inviteReason: string;
    expiresAt: string;
    createdAt: string;
  }>;
}

export interface AdminAuditLogOverview {
  auditLogs: Array<{
    id: string;
    actorAdminId: string | null;
    actorUsername: string | null;
    action: string;
    targetType: string;
    targetId: string | null;
    reason: string;
    beforeState: Record<string, unknown> | null;
    afterState: Record<string, unknown> | null;
    metadata: Record<string, unknown>;
    createdAt: string;
  }>;
  confessionAccessLogs: Array<{
    id: string;
    confessionId: string | null;
    commentId: string | null;
    caseId: string;
    reason: string;
    adminUsername: string | null;
    createdAt: string;
  }>;
}

export interface AdminSettingsAndFlags {
  settings: Array<{
    key: string;
    value: unknown;
    category: "platform" | "community" | "user" | "rate_limits";
    description: string;
    updatedAt: string;
  }>;
  flags: Array<{
    flagKey: string;
    label: string;
    description: string;
    isEnabled: boolean;
    updatedAt: string;
  }>;
}

export interface PrivacyRequestItem {
  id: string;
  requesterId: string;
  requesterUsername: string;
  requesterDisplayName: string;
  requestType:
    | "account_deletion"
    | "data_export"
    | "privacy_complaint"
    | "data_correction";
  details: string | null;
  status: "pending" | "in_review" | "completed" | "rejected";
  resolutionNotes: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface AdminOperationsOverview {
  databaseConnectivity: string;
  checkedAt: string;
  expiredStoriesPendingCleanup: number;
  expiredSuspensionsPendingLift: number;
  openErrorsCount: number;
  errors: Array<{
    id: string;
    source: string;
    severity: "info" | "warning" | "error" | "critical";
    errorCode: string | null;
    message: string;
    context: Record<string, unknown>;
    status: "open" | "acknowledged" | "resolved";
    createdAt: string;
    resolvedAt: string | null;
  }>;
}
