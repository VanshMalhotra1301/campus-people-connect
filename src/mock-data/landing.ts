export interface LandingStep {
  step: string;
  title: string;
  description: string;
}

export interface LandingFeaturePillar {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  highlights: string[];
}

export const LANDING_HERO_FLOATING_CARDS = [
  {
    id: "hero-card-aria",
    name: "Aria, 21",
    meta: "Architecture • Junior",
    badge: "94% Vibe Match",
    prompt: "Two iced cortados on the quad at dusk",
    avatarUrl: "/images/portrait-aria.jpg",
  },
  {
    id: "hero-card-leo",
    name: "Leo, 21",
    meta: "Music Prod • Senior",
    badge: "Mercer Roof Tonight",
    prompt: "Spinning twilight vinyl until 10:30",
    avatarUrl: "/images/portrait-leo.jpg",
  },
];

export const LANDING_HOW_IT_WORKS: LandingStep[] = [
  {
    step: "01",
    title: "Sign up with any email",
    description:
      "Create an account with your everyday email and 18+ self-declaration — no institutional verification or invite gates required.",
  },
  {
    step: "02",
    title: "Shape your vibe & prompts",
    description:
      "Customize your profile, optional college details, interests, and prompts — built for genuine chemistry over endless swiping.",
  },
  {
    step: "03",
    title: "Connect where life already happens",
    description:
      "Move seamlessly from community feeds and stories to friendships, shared hobbies, and opt-in dating.",
  },
];

export const LANDING_COMMUNITY_PILLARS: LandingFeaturePillar[] = [
  {
    id: "community",
    eyebrow: "Campus Social Feed",
    title: "Meet your campus community in real time.",
    description:
      "Follow what is unfolding across quads, studios, and late-night coffee bars without noisy global algorithms drowning out your own school.",
    highlights: [
      "Chronological & campus-tuned discovery tabs",
      "Club drops, study spot alerts, and photo journals",
      "Zero public internet strangers — student-only spaces",
    ],
  },
  {
    id: "connections",
    eyebrow: "Intentional Dating & Friends",
    title: "Discover meaningful connections without the awkwardness.",
    description:
      "Match on shared majors, music taste, campus rhythms, and playful prompts — whether you are looking for romance or a new creative circle.",
    highlights: [
      "Compatibility signals rooted in real campus life",
      "Soft intent badges: Dating, Coffee & Study, or Friends",
      "Conversation-first icebreakers instead of dry openers",
    ],
  },
];

export const LANDING_CONFESSIONS_SHOWCASE = [
  {
    code: "#NB-418",
    zone: "Sterling Library • 4F",
    category: "Crush",
    quote:
      "To the guy near the north windows with two highlighters and an iced espresso — your playlist leaked out of your headphones once and it was elite.",
    hearts: 142,
    relates: 38,
  },
  {
    code: "#NB-415",
    zone: "Main Quad • 7:15 PM",
    category: "Late Night",
    quote:
      "Walking across the quad at twilight feels like an indie film until you make eye contact with someone from your 9 a.m. lab.",
    hearts: 306,
    relates: 164,
  },
];

export const LANDING_PEOPLE_TAGS = [
  "35mm Film Walks",
  "Late-Night Espresso",
  "Indie Vinyl Sets",
  "Architecture Studio",
  "Sunset Tennis",
  "Poetry Open Mics",
  "Hackathon Nights",
  "Campus Book Swaps",
];
