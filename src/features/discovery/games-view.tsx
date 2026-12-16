import { Gamepad2, Heart, Music, Sparkles } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const UPCOMING_GAMES = [
  {
    title: "Campus Hot Takes",
    subtitle: "Vote on anonymous campus dilemmas and see who agrees with you.",
    badge: "Social Icebreaker",
    icon: Sparkles,
  },
  {
    title: "Song & Vibe Match",
    subtitle: "Guess a match's top late-night track before unlocking chat.",
    badge: "Music Play",
    icon: Music,
  },
  {
    title: "Two Truths, One Campus Myth",
    subtitle: "Playful profile mini-game built right into matching cards.",
    badge: "Dating Warmup",
    icon: Heart,
  },
];

export function GamesView() {
  return (
    <div className="space-y-5">
      <PageHeader
        badge="Social Games Shell"
        title="Playful campus icebreakers"
        description="Mini social games designed to turn mutual curiosity into effortless conversations."
      />

      <div className="grid gap-4 md:grid-cols-3">
        {UPCOMING_GAMES.map((game) => {
          const Icon = game.icon;
          return (
            <Card key={game.title} variant="romance" className="p-5">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <Badge variant="violet">{game.badge}</Badge>
              </div>
              <h3 className="mt-4 font-display text-base font-semibold text-[var(--text-primary)]">
                {game.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {game.subtitle}
              </p>
            </Card>
          );
        })}
      </div>

      <EmptyState
        icon={Gamepad2}
        badgeLabel="Planned For Later Phase"
        title="Interactive campus games arrive after Phase 2"
        description="Once real-time rooms and user sessions are live, you will be able to invite matches and friend groups into quick icebreaker rounds."
      />
    </div>
  );
}
