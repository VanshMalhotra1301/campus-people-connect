import type {
  WingmateMode,
  WingmateSuggestionItem,
  WingmateSuggestionResponse,
} from "@/types";

export interface WingmateInput {
  mode: WingmateMode;
  peerName?: string;
  sharedInterests?: string[];
  sharedPrompt?: { question: string; answer: string } | null;
  consentToContext: boolean;
  selectedSnippets?: string[];
}

export function generateDemoWingmateSuggestions(
  input: WingmateInput,
): WingmateSuggestionResponse {
  const name = input.peerName?.trim() || "them";
  const topInterest = input.sharedInterests?.[0] || "campus nights";
  const secondInterest = input.sharedInterests?.[1] || "good coffee";
  const promptAnswer = input.sharedPrompt?.answer?.trim();
  const contextLine =
    input.consentToContext && input.selectedSnippets?.length
      ? input.selectedSnippets[input.selectedSnippets.length - 1]
      : undefined;

  let suggestions: WingmateSuggestionItem[] = [];

  switch (input.mode) {
    case "starter":
      suggestions = [
        {
          id: "w-1",
          toneLabel: "Warm Opener",
          text: promptAnswer
            ? `Okay I have to ask about "${promptAnswer.slice(0, 60)}" — what's the backstory there?`
            : `Noticing we both vibe with ${topInterest} — what's been your favorite discovery lately?`,
        },
        {
          id: "w-2",
          toneLabel: "Easy & Natural",
          text: `Hey ${name}! Clearly we share taste in ${topInterest} and ${secondInterest} — how's your week treating you?`,
        },
        {
          id: "w-3",
          toneLabel: "Playful Spark",
          text: `Quick debate to break the ice: late-night ${topInterest} session or morning ${secondInterest} run?`,
        },
      ];
      break;

    case "funny":
      suggestions = [
        {
          id: "w-1",
          toneLabel: "Light Humour",
          text: contextLine
            ? `Hold on — "${contextLine.slice(0, 48)}..." sounds suspiciously like the plot twist of the week 😂 tell me everything.`
            : `Full transparency: my social battery stays charged strictly on iced coffee and chaotic ${topInterest} takes.`,
        },
        {
          id: "w-2",
          toneLabel: "Banter",
          text: `So on a scale of 1 to ordering snacks at 1 AM, how seriously do you take ${topInterest}?`,
        },
        {
          id: "w-3",
          toneLabel: "Self-Aware",
          text: `I promised myself I'd send a smooth opener, so please pretend this message radiated effortless charisma ✨`,
        },
      ];
      break;

    case "flirty":
      suggestions = [
        {
          id: "w-1",
          toneLabel: "Subtle Charm",
          text: `Okay our shared love for ${topInterest} might already be my favorite green flag this semester 💫`,
        },
        {
          id: "w-2",
          toneLabel: "Sweet & Bold",
          text: promptAnswer
            ? `Wait, "${promptAnswer.slice(0, 45)}"? Careful — saying things like that makes me want to steal you for coffee soon.`
            : `Won't lie, seeing you pop up in my matches definitely upgraded my evening.`,
        },
        {
          id: "w-3",
          toneLabel: "Charming Invite",
          text: `Tell me your go-to campus spot and let's see if we agree on ratings over tea or coffee sometime.`,
        },
      ];
      break;

    case "thoughtful":
      suggestions = [
        {
          id: "w-1",
          toneLabel: "Curiosity",
          text: `What's something small this month that unexpectedly made your whole week better?`,
        },
        {
          id: "w-2",
          toneLabel: "Deep Dive",
          text: `Outside classes and busy schedules, what kind of hobby completely makes you lose track of time?`,
        },
        {
          id: "w-3",
          toneLabel: "Storytelling",
          text: `If you had a completely unscheduled Saturday with zero deadlines, how would you spend it from noon to midnight?`,
        },
      ];
      break;

    case "topics":
      suggestions = [
        {
          id: "w-1",
          toneLabel: "Shared Taste",
          text: `Top 3 ${topInterest} favorites everyone needs to check out — go!`,
        },
        {
          id: "w-2",
          toneLabel: "Campus Culture",
          text: `Most underrated quiet hangout corner around campus or the neighborhood?`,
        },
        {
          id: "w-3",
          toneLabel: "Hot Take",
          text: `What's an unpopular opinion you'll defend about ${secondInterest}?`,
        },
      ];
      break;

    case "continue":
    default:
      suggestions = [
        {
          id: "w-1",
          toneLabel: "Keep Momentum",
          text: contextLine
            ? `Wait I'm hooked on that — what got you into it originally?`
            : `Wait I want the unfiltered version of that story — how did it turn out?`,
        },
        {
          id: "w-2",
          toneLabel: "Two-Way Bounce",
          text: `Totally feel that! Speaking of which, are you more of a spontaneous plans person or weekend planner?`,
        },
        {
          id: "w-3",
          toneLabel: "Warm Pivot",
          text: `Love that energy. What's the one song currently living rent-free in your queue today?`,
        },
      ];
      break;
  }

  return {
    providerMode: "demo",
    label: "Demo Wingmate • Suggestions Only (Never auto-sent)",
    mode: input.mode,
    usedSelectedContext: Boolean(
      input.consentToContext && input.selectedSnippets?.length,
    ),
    suggestions,
  };
}
