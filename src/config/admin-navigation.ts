import type { AdminPermissionKey } from "@/types";

export interface AdminNavItem {
  id: string;
  label: string;
  href: string;
  icon:
    | "layout-dashboard"
    | "users"
    | "shield-alert"
    | "flag"
    | "scale"
    | "message-square-warning"
    | "heart-handshake"
    | "lock"
    | "calendar-range"
    | "megaphone"
    | "bar-chart-3"
    | "user-cog"
    | "key-round"
    | "scroll-text"
    | "sliders-horizontal"
    | "database"
    | "file-lock"
    | "layers";
  requiredPermission?: AdminPermissionKey;
  badgeKey?: "pendingReports" | "pendingAppeals" | "pendingPrivacyRequests";
}

export interface AdminNavGroup {
  id: string;
  label: string;
  defaultOpen?: boolean;
  items: AdminNavItem[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: "command",
    label: "Command & Overview",
    defaultOpen: true,
    items: [
      {
        id: "overview",
        label: "Overview",
        href: "/admin",
        icon: "layout-dashboard",
      },
      {
        id: "analytics",
        label: "Analytics & Insights",
        href: "/admin/analytics",
        icon: "bar-chart-3",
        requiredPermission: "analytics.view",
      },
    ],
  },
  {
    id: "trust-safety",
    label: "Users, Moderation & Safety",
    defaultOpen: true,
    items: [
      {
        id: "users",
        label: "User Management",
        href: "/admin/users",
        icon: "users",
        requiredPermission: "users.view",
      },
      {
        id: "moderation",
        label: "Moderation Centre",
        href: "/admin/moderation",
        icon: "shield-alert",
        requiredPermission: "reports.review",
        badgeKey: "pendingReports",
      },
      {
        id: "reports",
        label: "Reports Queue",
        href: "/admin/reports",
        icon: "flag",
        requiredPermission: "reports.review",
        badgeKey: "pendingReports",
      },
      {
        id: "appeals",
        label: "Appeals Review",
        href: "/admin/appeals",
        icon: "scale",
        requiredPermission: "appeals.review",
        badgeKey: "pendingAppeals",
      },
      {
        id: "messaging",
        label: "Messaging Safety",
        href: "/admin/messaging",
        icon: "message-square-warning",
        requiredPermission: "messaging.safety_view",
      },
    ],
  },
  {
    id: "platform-surfaces",
    label: "Platform Surfaces & Content",
    defaultOpen: true,
    items: [
      {
        id: "social",
        label: "Social Management",
        href: "/admin/social",
        icon: "layers",
        requiredPermission: "posts.view",
      },
      {
        id: "content-posts",
        label: "Posts Manager",
        href: "/admin/content/posts",
        icon: "layers",
        requiredPermission: "posts.view",
      },
      {
        id: "content-confessions",
        label: "Confessions & Audit",
        href: "/admin/content/confessions",
        icon: "lock",
        requiredPermission: "confessions.moderate",
      },
      {
        id: "content-comments",
        label: "Comments Manager",
        href: "/admin/content/comments",
        icon: "layers",
        requiredPermission: "posts.view",
      },
      {
        id: "content-stories",
        label: "Stories Manager",
        href: "/admin/content/stories",
        icon: "layers",
        requiredPermission: "posts.view",
      },
      {
        id: "dating",
        label: "Dating Management",
        href: "/admin/dating",
        icon: "heart-handshake",
        requiredPermission: "dating.moderate",
      },
      {
        id: "content-circles",
        label: "Circles Community",
        href: "/admin/content/circles",
        icon: "calendar-range",
        requiredPermission: "posts.view",
      },
      {
        id: "content-events",
        label: "Events Oversight",
        href: "/admin/content/events",
        icon: "calendar-range",
        requiredPermission: "posts.view",
      },
      {
        id: "announcements",
        label: "Announcements",
        href: "/admin/announcements",
        icon: "megaphone",
        requiredPermission: "notifications.publish",
      },
    ],
  },
  {
    id: "governance",
    label: "Governance, Ops & Compliance",
    defaultOpen: true,
    items: [
      {
        id: "administrators",
        label: "Administrators",
        href: "/admin/administrators",
        icon: "user-cog",
        requiredPermission: "admins.manage",
      },
      {
        id: "roles",
        label: "Roles & Permissions",
        href: "/admin/roles",
        icon: "key-round",
      },
      {
        id: "audit-logs",
        label: "Audit Logs",
        href: "/admin/audit-logs",
        icon: "scroll-text",
        requiredPermission: "audit_logs.view",
      },
      {
        id: "settings",
        label: "System Settings & Flags",
        href: "/admin/settings",
        icon: "sliders-horizontal",
        requiredPermission: "settings.manage",
      },
      {
        id: "operations",
        label: "Database & Operations",
        href: "/admin/operations",
        icon: "database",
        requiredPermission: "operations.view",
      },
      {
        id: "privacy",
        label: "Privacy & Compliance",
        href: "/admin/privacy",
        icon: "file-lock",
        requiredPermission: "privacy_requests.manage",
        badgeKey: "pendingPrivacyRequests",
      },
    ],
  },
];
