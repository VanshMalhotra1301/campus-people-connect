import { SITE_CONFIG } from "./site";

export type NavIconName =
  | "home"
  | "search"
  | "bell"
  | "activity"
  | "compass"
  | "flame"
  | "heart"
  | "heart-handshake"
  | "message-circle"
  | "sparkles"
  | "wand-sparkles"
  | "sliders-horizontal"
  | "users"
  | "calendar"
  | "user"
  | "settings"
  | "shield";

export interface AppNavItem {
  id: string;
  label: string;
  mobileLabel?: string;
  href: string;
  icon: NavIconName;
  badge?: string;
  section?: "core" | "dating" | "campus" | "account";
}

export interface MarketingNavLink {
  label: string;
  href: string;
}

export const MARKETING_NAV_LINKS: MarketingNavLink[] = [
  { label: "Discover", href: "#discover" },
  { label: "Features", href: "#features" },
  { label: "About", href: "#about" },
];

export const STUDENT_SIDEBAR_NAV: AppNavItem[] = [
  {
    id: "home",
    label: "Home",
    href: SITE_CONFIG.routes.home,
    icon: "home",
    section: "core",
  },
  {
    id: "explore",
    label: "Explore & Search",
    href: SITE_CONFIG.routes.explore,
    icon: "search",
    section: "core",
  },
  {
    id: "notifications",
    label: "Notifications",
    href: SITE_CONFIG.routes.notifications,
    icon: "bell",
    section: "core",
  },
  {
    id: "confessions",
    label: "Confessions",
    href: SITE_CONFIG.routes.confessions,
    icon: "flame",
    section: "core",
  },
  {
    id: "messages",
    label: "Messages",
    href: SITE_CONFIG.routes.messages,
    icon: "message-circle",
    section: "core",
  },
  {
    id: "stories",
    label: "Stories",
    href: SITE_CONFIG.routes.stories,
    icon: "sparkles",
    section: "campus",
  },
  {
    id: "circles",
    label: "Campus Circles",
    href: SITE_CONFIG.routes.circles,
    icon: "users",
    section: "campus",
  },
  {
    id: "events",
    label: "Events",
    href: SITE_CONFIG.routes.events,
    icon: "calendar",
    section: "campus",
  },
  {
    id: "discover",
    label: "Discover 18+",
    href: SITE_CONFIG.routes.discover,
    icon: "compass",
    section: "dating",
  },
  {
    id: "matches",
    label: "Matches",
    href: SITE_CONFIG.routes.matches,
    icon: "heart",
    section: "dating",
  },
  {
    id: "crush-lab",
    label: "Crush Lab",
    href: SITE_CONFIG.routes.crushLab,
    icon: "wand-sparkles",
    section: "dating",
  },
  {
    id: "secret-admirers",
    label: "Secret Admirers",
    href: SITE_CONFIG.routes.secretAdmirers,
    icon: "heart-handshake",
    section: "dating",
  },
  {
    id: "dating-preferences",
    label: "Dating Prefs",
    href: SITE_CONFIG.routes.datingPreferences,
    icon: "sliders-horizontal",
    section: "dating",
  },
  {
    id: "activity",
    label: "Activity",
    href: SITE_CONFIG.routes.activity,
    icon: "activity",
    section: "account",
  },
  {
    id: "profile",
    label: "Profile",
    href: SITE_CONFIG.routes.profile,
    icon: "user",
    section: "account",
  },
  {
    id: "settings",
    label: "Settings",
    href: SITE_CONFIG.routes.settings,
    icon: "settings",
    section: "account",
  },
];

export const STUDENT_MOBILE_BOTTOM_NAV: AppNavItem[] = [
  {
    id: "home",
    label: "Home",
    href: SITE_CONFIG.routes.home,
    icon: "home",
  },
  {
    id: "explore",
    label: "Explore",
    href: SITE_CONFIG.routes.explore,
    icon: "search",
  },
  {
    id: "stories",
    label: "Stories",
    href: SITE_CONFIG.routes.stories,
    icon: "sparkles",
  },
  {
    id: "discover",
    label: "Dating",
    href: SITE_CONFIG.routes.discover,
    icon: "heart",
  },
  {
    id: "messages",
    label: "Chat",
    href: SITE_CONFIG.routes.messages,
    icon: "message-circle",
  },
];

export const STUDENT_MOBILE_MORE_NAV: AppNavItem[] = STUDENT_SIDEBAR_NAV.filter(
  (item) =>
    !["home", "explore", "stories", "discover", "messages"].includes(item.id),
);
