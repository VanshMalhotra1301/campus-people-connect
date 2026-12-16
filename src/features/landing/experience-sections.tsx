import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Flame,
  Heart,
  MessageCircleHeart,
  Radio,
  Sparkles,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SITE_CONFIG } from "@/config/site";
import {
  LANDING_COMMUNITY_PILLARS,
  LANDING_CONFESSIONS_SHOWCASE,
  LANDING_HOW_IT_WORKS,
  LANDING_PEOPLE_TAGS,
  MOCK_STORIES,
  SUGGESTED_PROFILES,
} from "@/mock-data";

export function ExperienceSections() {
  const [communityPillar, connectionPillar] = LANDING_COMMUNITY_PILLARS;
  const featuredProfile = SUGGESTED_PROFILES[0];

  return (
    <div className="space-y-20 pb-20 sm:space-y-28 sm:pb-28">
      {/* 1. How VYBE Works */}
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="romantic">How VYBE Works</Badge>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Built for how campus connections actually start.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Three effortless steps from open registration to customizing your
            profile and discovering shared interests.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {LANDING_HOW_IT_WORKS.map((item) => (
            <Card key={item.step} interactive className="p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[var(--accent-rose)]">
                  STEP {item.step}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <h3 className="mt-5 font-display text-lg font-semibold text-[var(--text-primary)]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {item.description}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* 2. Meet Your Campus Community */}
      <section id="discover" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Badge variant="violet">{communityPillar?.eyebrow}</Badge>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              {communityPillar?.title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {communityPillar?.description}
            </p>
            <ul className="mt-6 space-y-3">
              {communityPillar?.highlights.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm text-[var(--text-primary)]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-rose)]"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7">
            <Card variant="elevated" className="overflow-hidden p-5 sm:p-6">
              <div className="grid gap-5 sm:grid-cols-5">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl sm:col-span-3 sm:aspect-auto sm:min-h-[260px]">
                  <Image
                    src="/images/campus-lounge.jpg"
                    alt="Campus rooftop music and coffee lounge at dusk"
                    fill
                    sizes="(max-width: 768px) 100vw, 420px"
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-col justify-between gap-4 sm:col-span-2">
                  <div>
                    <Badge variant="coral">Live Quad Pulse</Badge>
                    <h3 className="mt-3 font-display text-lg font-semibold text-[var(--text-primary)]">
                      Mercer Rooftop Lounge
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      Student DJs spinning indie vinyl until 10:30 p.m. Iced oat
                      lattes & polaroids on the east terrace.
                    </p>
                  </div>
                  <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-muted)]">Attending</span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        128 students going
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--accent-rose)]">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tonight • 7:30 PM</span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* 3. Discover Meaningful Connections */}
      <section id="features" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="order-2 lg:order-1 lg:col-span-6">
            {featuredProfile ? (
              <Card variant="romance" className="p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="relative h-16 w-16 overflow-hidden rounded-2xl ring-2 ring-[var(--accent-rose)]/50">
                      <Image
                        src={featuredProfile.avatarUrl}
                        alt={featuredProfile.name}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                          {featuredProfile.name}, {featuredProfile.age}
                        </h3>
                        {featuredProfile.collegeName ? (
                          <Badge variant="violet">
                            {featuredProfile.collegeName}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {featuredProfile.major} • {featuredProfile.classYear}
                      </p>
                    </div>
                  </div>
                  <Badge variant="brand">
                    {featuredProfile.vibeScore}% Match
                  </Badge>
                </div>

                <div className="mt-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-rose)]">
                    {featuredProfile.prompts[0]?.question}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                    {featuredProfile.prompts[0]?.answer}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {featuredProfile.interests.map((tag) => (
                      <Badge key={tag} variant="default">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-coral)]">
                    <MessageCircleHeart className="h-4 w-4" aria-hidden="true" />
                    {featuredProfile.intent}
                  </span>
                </div>
              </Card>
            ) : null}
          </div>

          <div className="order-1 lg:order-2 lg:col-span-6">
            <Badge variant="romantic">{connectionPillar?.eyebrow}</Badge>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              {connectionPillar?.title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {connectionPillar?.description}
            </p>
            <ul className="mt-6 space-y-3">
              {connectionPillar?.highlights.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm text-[var(--text-primary)]"
                >
                  <Heart
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-rose)]"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 4. Share Your Campus Stories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card variant="subtle" className="overflow-hidden p-6 sm:p-10">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <Badge variant="coral">24h Ephemeral Campus Moments</Badge>
              <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                Share your campus stories as the day unfolds.
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
                From morning matcha walks to post-studio sunset reels — catch
                what friends and crushes are up to across campus right now.
              </p>
            </div>
            <Button variant="secondary" size="sm" asChild>
              <Link href={SITE_CONFIG.routes.stories}>
                Preview Stories
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MOCK_STORIES.slice(1, 5).map((story) => (
              <div
                key={story.id}
                className="group relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 transition-all hover:border-[var(--border-romantic)]"
              >
                <div className="flex items-center gap-3">
                  <div className="relative h-12 w-12 shrink-0 rounded-full vybe-story-ring p-[2px]">
                    <div className="relative h-full w-full overflow-hidden rounded-full ring-2 ring-[var(--bg-elevated)]">
                      <Image
                        src={story.avatarUrl}
                        alt={story.authorName}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {story.authorName}
                    </p>
                    <p className="truncate text-xs text-[var(--accent-rose)]">
                      {story.campusSpot}
                    </p>
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {story.caption}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* 5. Anonymous Confessions */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Badge variant="romantic">
              <Flame className="h-3 w-3" aria-hidden="true" />
              Anonymous Campus Confessions
            </Badge>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Say what everyone on the quad is thinking.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Library crushes, late-night dining hall lore, and candid moments
              — shared anonymously inside your student community with safety
              moderation built in.
            </p>
            <Button variant="romantic" size="md" className="mt-6" asChild>
              <Link href={SITE_CONFIG.routes.confessions}>
                Explore Confessions Board
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {LANDING_CONFESSIONS_SHOWCASE.map((confession) => (
              <Card key={confession.code} variant="romance" className="p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[var(--accent-rose)]">
                    {confession.code}
                  </span>
                  <Badge variant="default">{confession.category}</Badge>
                </div>
                <p className="mt-4 font-serif text-lg italic leading-relaxed text-[var(--text-primary)]">
                  &ldquo;{confession.quote}&rdquo;
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
                  <span>{confession.zone}</span>
                  <span className="inline-flex items-center gap-1 text-[var(--accent-coral)]">
                    <Heart className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    {confession.hearts}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Find Your People */}
      <section id="about" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-6 sm:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Badge variant="violet">
                <Users className="h-3 w-3" aria-hidden="true" />
                Find Your People
              </Badge>
              <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                Micro-communities that turn huge campuses into familiar rooms.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                Whether you are looking for a co-founder at 1 a.m., a film-walk
                partner, or a Friday night rooftop crew, VYBE connects niche
                student circles organically.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 lg:col-span-5">
              {LANDING_PEOPLE_TAGS.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                >
                  <Radio
                    className="h-3 w-3 text-[var(--accent-rose)]"
                    aria-hidden="true"
                  />
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Final Call To Action */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] border border-[var(--border-romantic)] vybe-card-romance px-6 py-12 text-center shadow-[var(--shadow-lg)] sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent-rose)] to-transparent opacity-60"
          />
          <Badge variant="brand">Now Previewing Phase 1</Badge>
          <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Ready to experience your campus with a completely new{" "}
            <span className="font-serif italic font-normal vybe-brand-text">
              story?
            </span>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Preview the student authentication flow or step directly into the
            interactive Midnight Romance campus dashboard.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Button variant="primary" size="lg" asChild>
              <Link href={SITE_CONFIG.routes.signup}>
                Join VYBE
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button variant="secondary" size="lg" asChild>
              <Link href={SITE_CONFIG.routes.home} prefetch={false}>
                Explore the Experience
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
