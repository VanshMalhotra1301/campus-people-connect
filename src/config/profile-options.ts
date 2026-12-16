import type {
  InterestCategory,
  PersonalityTraits,
  SocialIntention,
  UserPreferences,
  UserPrivacySettings,
} from "@/types";

export const INTEREST_CATEGORIES: InterestCategory[] = [
  "Music",
  "Movies",
  "Gaming",
  "Photography",
  "Sports",
  "Fitness",
  "Travel",
  "Food",
  "Books",
  "Coding",
  "Art",
  "Dance",
  "Fashion",
  "Technology",
  "Entrepreneurship",
  "Anime",
  "Web series",
  "Other hobbies",
];

export interface PersonalityQuestionOption {
  key: keyof PersonalityTraits;
  label: string;
  choices: string[];
}

export const PERSONALITY_QUESTIONS: PersonalityQuestionOption[] = [
  {
    key: "socialEnergy",
    label: "Social Battery",
    choices: ["Introvert", "Extrovert", "Ambivert"],
  },
  {
    key: "beverage",
    label: "Caffeine Ritual",
    choices: ["Coffee", "Tea"],
  },
  {
    key: "scenery",
    label: "Weekend Escape",
    choices: ["Mountains", "Beaches"],
  },
  {
    key: "chronotype",
    label: "Peak Hours",
    choices: ["Night owl", "Early bird"],
  },
  {
    key: "pace",
    label: "Hangout Pace",
    choices: ["Chill", "Adventure"],
  },
  {
    key: "screenPick",
    label: "Watch Queue",
    choices: ["Movies", "Web series"],
  },
  {
    key: "communication",
    label: "Vibe Check",
    choices: ["Texting", "Calling"],
  },
];

export const SOCIAL_INTENTIONS: Array<{
  value: SocialIntention;
  description: string;
  requiresAdultDatingOptIn?: boolean;
}> = [
  {
    value: "Dating",
    description: "Opt-in romantic connections & 18+ dating discovery.",
    requiresAdultDatingOptIn: true,
  },
  {
    value: "Friendship",
    description: "Find close friends, coffee buddies, and hangout crews.",
  },
  {
    value: "Both",
    description: "Open to dating chemistry as well as genuine friendships.",
    requiresAdultDatingOptIn: true,
  },
  {
    value: "Meeting new people",
    description: "Expand your social circle across majors and neighborhoods.",
  },
  {
    value: "Social networking",
    description: "Collaborate on creative projects, startups, and clubs.",
  },
  {
    value: "Campus community participation",
    description: "Join events, polls, stories, and local student conversations.",
  },
];

export const CURATED_PROFILE_PROMPTS: string[] = [
  "My biggest green flag is...",
  "My ideal weekend is...",
  "I could talk about this forever...",
  "My perfect first date...",
  "A song that describes me...",
  "The most random thing about me...",
  "Two truths and a lie.",
  "My unpopular opinion.",
  "The fastest way to win me over...",
];

export const ACADEMIC_YEAR_OPTIONS = [
  "Freshman",
  "Sophomore",
  "Junior",
  "Senior",
  "Grad",
] as const;

export const RELATIONSHIP_STATUS_OPTIONS = [
  "Prefer not to say",
  "Single",
  "Seeing where things go",
  "Taken (here for friends & community)",
] as const;

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  ageRangeMin: 18,
  ageRangeMax: 26,
  relationshipIntentions: ["Friendship", "Meeting new people"],
  prioritizeSharedInterests: true,
  preferredCollege: "",
  datingDiscoveryEnabled: false,
  friendshipDiscoveryEnabled: true,
};

export const DEFAULT_PRIVACY_SETTINGS: UserPrivacySettings = {
  profileVisibility: "everyone",
  bioVisibility: "everyone",
  collegeVisibility: "everyone",
  interestsVisibility: "everyone",
  datingDiscoveryVisible: false,
  friendshipDiscoveryVisible: true,
  showOnlineStatus: true,
  showActivityStatus: true,
};

export const PROFILE_COMPLETION_WEIGHTS = {
  avatar: 20,
  bio: 15,
  interests: 15,
  personalInfo: 10,
  prompts: 15,
  gallery: 10,
  socialPreferences: 15,
} as const;
