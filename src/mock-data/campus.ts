import type {
  CampusCommunity,
  CampusEvent,
  CampusHighlight,
  ConversationPreview,
  MatchCandidate,
  NotificationItem,
  TodaysQuestion,
  TrendingTopic,
} from "@/types";
import { SUGGESTED_PROFILES } from "./profiles";

export const MOCK_TRENDING_TOPICS: TrendingTopic[] = [
  {
    id: "topic-1",
    tag: "#MidnightVinyl",
    category: "Mercer Rooftop",
    postsCountLabel: "412 posts",
  },
  {
    id: "topic-2",
    tag: "#Sterling4thFloor",
    category: "Confessions",
    postsCountLabel: "289 posts",
  },
  {
    id: "topic-3",
    tag: "#FridayOpenMic",
    category: "Campus Events",
    postsCountLabel: "196 posts",
  },
  {
    id: "topic-4",
    tag: "#MatchaRanking",
    category: "Student Debates",
    postsCountLabel: "148 posts",
  },
];

export const MOCK_TODAYS_QUESTION: TodaysQuestion = {
  id: "tq-1",
  prompt: "Best first-hangout spot on campus after 7 p.m.?",
  campusTag: "Northbridge Daily Pulse",
  totalResponses: 486,
  options: [
    { id: "opt-1", label: "Mercer Rooftop String Lights", votes: 214 },
    { id: "opt-2", label: "Commons Late-Night Espresso Bar", votes: 158 },
    { id: "opt-3", label: "Conservatory Greenhouse Walk", votes: 114 },
  ],
};

export const MOCK_UPCOMING_EVENTS: CampusEvent[] = [
  {
    id: "evt-1",
    title: "Twilight Vinyl & Espresso Social",
    hostCommunity: "Northbridge Sound Collective",
    location: "Mercer Hall Terrace",
    dateLabel: "Thu, Oct 24",
    timeLabel: "7:30 PM — 10:30 PM",
    attendeesCount: 128,
    spotsHighlight: "18 spots left",
    category: "Music",
    imageUrl: "/images/campus-lounge.jpg",
  },
  {
    id: "evt-2",
    title: "Conservatory Acoustic Open Mic",
    hostCommunity: "Campus Poets & Indie Guild",
    location: "Botanical Patio",
    dateLabel: "Fri, Oct 25",
    timeLabel: "8:00 PM — 11:00 PM",
    attendeesCount: 94,
    spotsHighlight: "Open RSVP",
    category: "Social",
    imageUrl: "/images/campus-evening.jpg",
  },
];

export const MOCK_CAMPUS_HIGHLIGHTS: CampusHighlight[] = [
  {
    id: "hl-1",
    title: "Active Student Circle",
    subtitle: "Students discovering friends & hangouts tonight",
    metric: "1,840 live",
  },
  {
    id: "hl-2",
    title: "Weekly Vibe Sparks",
    subtitle: "Coffee & study meetups sparked this week",
    metric: "312 sparks",
  },
];

export const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    type: "match",
    title: "New mutual spark with Aria Lin",
    description: "You both tapped interested on Twilight Vinyl & Espresso.",
    createdAtLabel: "6m ago",
    isRead: false,
    href: "/matches",
  },
  {
    id: "notif-2",
    type: "confession",
    title: "Confession #NB-418 is trending",
    description: "142 students reacted to a post from Sterling Library 4F.",
    createdAtLabel: "24m ago",
    isRead: false,
    href: "/confessions",
  },
  {
    id: "notif-3",
    type: "event",
    title: "Mercer Terrace opens in 2 hours",
    description: "128 students RSVP'd for tonight's acoustic hangout.",
    createdAtLabel: "1h ago",
    isRead: true,
    href: "/events",
  },
];

export const MOCK_MATCH_CANDIDATES: MatchCandidate[] = SUGGESTED_PROFILES.map(
  (profile, index) => ({
    id: `match-${profile.id}`,
    profile,
    compatibilityPercent: profile.vibeScore ?? 90 - index * 2,
    distanceLabel: index % 2 === 0 ? "Same Quad • 4m walk" : "Across Campus • 8m walk",
    signals: [
      { label: "Shared Taste", detail: profile.interests.slice(0, 2).join(" & ") },
      { label: "Campus Rhythm", detail: "Evening studio & coffee hours" },
    ],
    status: index === 0 ? "matched" : "pending",
  }),
);

export const MOCK_CONVERSATIONS: ConversationPreview[] = [
  {
    id: "conv-1",
    participantId: "user-aria",
    participantName: "Aria Lin",
    participantHandle: "arialin",
    participantAvatarUrl: "/images/portrait-aria.jpg",
    participantInitials: "AL",
    participantMajor: "Architecture '27",
    isOnline: true,
    lastMessage: "Saving you a seat near the string lights at Mercer if you make it by 8!",
    lastActivityLabel: "4m",
    unreadCount: 2,
  },
  {
    id: "conv-2",
    participantId: "user-leo",
    participantName: "Leo Morales",
    participantHandle: "leomorales",
    participantAvatarUrl: "/images/portrait-leo.jpg",
    participantInitials: "LM",
    participantMajor: "Music Prod '26",
    isOnline: true,
    lastMessage: "Drop the track ID from your story — putting it on tonight's setlist.",
    lastActivityLabel: "27m",
    unreadCount: 1,
  },
  {
    id: "conv-3",
    participantId: "user-zayd",
    participantName: "Zayd Hassan",
    participantHandle: "zaydh",
    participantAvatarUrl: "/images/portrait-zayd.jpg",
    participantInitials: "ZH",
    participantMajor: "Journalism '26",
    isOnline: false,
    lastMessage: "Did you end up submitting your cafe ranking for Friday's issue?",
    lastActivityLabel: "3h",
    unreadCount: 0,
  },
];

export const MOCK_COMMUNITIES: CampusCommunity[] = [
  {
    id: "comm-1",
    name: "Analog & 35mm Film Club",
    slug: "analog-film",
    category: "Creative Arts",
    description: "Darkroom nights, twilight photo walks, and shared film rolls across campus.",
    membersCount: 418,
    activeTodayCount: 34,
    accentColor: "rose",
    isJoined: true,
  },
  {
    id: "comm-2",
    name: "Late-Night Espresso & Study",
    slug: "espresso-study",
    category: "Campus Spots",
    description: "Real-time table availability, lo-fi study playlists, and coffee crawl meetups.",
    membersCount: 792,
    activeTodayCount: 68,
    accentColor: "violet",
    isJoined: true,
  },
  {
    id: "comm-3",
    name: "Mercer Vinyl Collective",
    slug: "mercer-vinyl",
    category: "Music",
    description: "Weekly rooftop listening sessions, crate digs, and student DJ showcases.",
    membersCount: 340,
    activeTodayCount: 22,
    accentColor: "coral",
    isJoined: false,
  },
];
