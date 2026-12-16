"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  Compass,
  Flame,
  Heart,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SITE_CONFIG } from "@/config/site";
import { LANDING_HERO_FLOATING_CARDS } from "@/mock-data";

export function HeroSection() {
  const [ariaCard, leoCard] = LANDING_HERO_FLOATING_CARDS;

  return (
    <section className="relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-16 lg:pt-20">
      {/* Subtle atmospheric Midnight Romance ambient aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-[540px] w-[820px] -translate-x-1/2 rounded-full opacity-35 blur-[130px]"
        style={{
          background:
            "radial-gradient(circle, rgba(244,63,142,0.34) 0%, rgba(124,58,237,0.22) 48%, transparent 75%)",
        }}
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left Editorial Pitch */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="lg:col-span-6"
        >
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/80 px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <Sparkles
              className="h-3.5 w-3.5 text-[var(--accent-rose)]"
              aria-hidden="true"
            />
            <span>Independent Student Social &amp; Dating</span>
            <span className="h-1 w-1 rounded-full bg-[var(--accent-coral)]" />
            <span className="text-[var(--accent-rose)]">Open Sign-Up</span>
          </div>

          <h1 className="font-display text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]">
            Your Campus Has a{" "}
            <span className="font-serif italic font-normal vybe-brand-text">
              New Vibe.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            Meet new people. Find your people. Share secrets, discover
            connections and experience campus life differently.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Button variant="primary" size="lg" asChild>
              <Link href={SITE_CONFIG.routes.signup}>
                Join VYBE
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button variant="secondary" size="lg" asChild>
              <Link href={SITE_CONFIG.routes.home} prefetch={false}>
                <Compass
                  className="h-4 w-4 text-[var(--accent-rose)]"
                  aria-hidden="true"
                />
                Explore the Experience
              </Link>
            </Button>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-muted)]">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="h-4 w-4 text-[var(--accent-rose)]"
                aria-hidden="true"
              />
              <span>Register with any email — 18+ opt-in dating</span>
            </div>
            <div className="flex items-center gap-2">
              <Heart
                className="h-4 w-4 text-[var(--accent-coral)]"
                aria-hidden="true"
              />
              <span>Feed + Confessions + Intentional Connections</span>
            </div>
          </div>
        </motion.div>

        {/* Right Composed Interface Preview & Floating Profile Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1, ease: "easeOut" }}
          className="relative lg:col-span-6"
        >
          {/* Decorative subtle heart & sparkle accents */}
          <motion.span
            aria-hidden="true"
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -left-2 top-8 z-20 hidden h-10 w-10 items-center justify-center rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-elevated)] text-[var(--accent-rose)] shadow-[var(--glow-rose)] sm:flex"
          >
            <Heart className="h-4 w-4 fill-current" />
          </motion.span>
          <motion.span
            aria-hidden="true"
            animate={{ y: [0, 6, 0] }}
            transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -right-2 bottom-14 z-20 hidden h-10 w-10 items-center justify-center rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--accent-violet)] shadow-[var(--glow-violet)] sm:flex"
          >
            <Sparkles className="h-4 w-4" />
          </motion.span>

          {/* Main Composed Campus Preview Frame */}
          <div className="relative mx-auto max-w-xl rounded-[2rem] border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3.5 shadow-[var(--shadow-lg)]">
            <div className="relative overflow-hidden rounded-[1.5rem] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div className="relative aspect-[16/10] w-full">
                <Image
                  src="/images/campus-evening.jpg"
                  alt="University campus courtyard at twilight with glowing string lights"
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 560px"
                  className="object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(11,6,17,0.12) 0%, rgba(11,6,17,0.82) 100%)",
                  }}
                />
                <div className="absolute left-4 right-4 top-4 flex items-center justify-between">
                  <Badge variant="brand">Northbridge Tonight</Badge>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    1,840 active on quad
                  </span>
                </div>
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <div className="flex items-center gap-1.5 text-xs text-rose-200">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mercer Terrace & Main Quad</span>
                  </div>
                  <p className="mt-1 font-display text-lg font-semibold leading-snug">
                    Twilight Vinyl & Espresso Social
                  </p>
                </div>
              </div>

              {/* Embedded Confession Snippet */}
              <div className="grid gap-3 bg-[var(--bg-elevated)] p-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/75 p-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-rose)]">
                      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      Confession #NB-418
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      4F Library
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    &ldquo;Your playlist leaked out of your headphones by the north
                    windows and honestly it was elite.&rdquo;
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Today&apos;s Question
                  </p>
                  <p className="mt-1 text-xs font-medium text-[var(--text-primary)]">
                    Best spot after 7 p.m. to actually talk?
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                    <div className="h-full w-2/3 rounded-full vybe-brand-gradient" />
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Profile Card 1 */}
            {ariaCard ? (
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45, delay: 0.25 }}
                className="mt-3 flex items-center gap-3 rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-elevated)]/95 p-3 shadow-[var(--shadow-lg)] backdrop-blur-md sm:absolute sm:-left-8 sm:bottom-20 sm:mt-0 sm:w-64"
              >
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl ring-2 ring-[var(--accent-rose)]/40">
                  <Image
                    src={ariaCard.avatarUrl}
                    alt={ariaCard.name}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {ariaCard.name}
                    </p>
                    <span className="shrink-0 text-[10px] font-bold text-[var(--accent-rose)]">
                      94% Match
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-[var(--text-muted)]">
                    {ariaCard.meta}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                    {ariaCard.prompt}
                  </p>
                </div>
              </motion.div>
            ) : null}

            {/* Floating Profile Card 2 */}
            {leoCard ? (
              <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45, delay: 0.35 }}
                className="mt-2.5 flex items-center gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/95 p-3 shadow-[var(--shadow-lg)] backdrop-blur-md sm:absolute sm:-right-6 sm:-top-5 sm:mt-0 sm:w-60"
              >
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl ring-2 ring-[var(--accent-violet)]/40">
                  <Image
                    src={leoCard.avatarUrl}
                    alt={leoCard.name}
                    fill
                    sizes="44px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {leoCard.name}
                  </p>
                  <p className="truncate text-[11px] text-[var(--text-muted)]">
                    {leoCard.meta}
                  </p>
                  <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--accent-coral)]">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {leoCard.badge}
                  </span>
                </div>
              </motion.div>
            ) : null}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
