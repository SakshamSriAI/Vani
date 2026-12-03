"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useState } from "react";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Reveal } from "@/components/ui/reveal";
import { SampleBadge } from "@/components/ui/sample-badge";
import { SectionHeading } from "@/components/ui/section-heading";

interface VaniPillar {
  id: string;
  label: string;
  headline: string;
  description: string;
  highlights: readonly string[];
  sampleMetricLabel: string;
  sampleMetricValue: string;
  sampleNote: string;
}

const PILLARS: readonly VaniPillar[] = [
  {
    id: "practice",
    label: "Speech Practice",
    headline: "Rehearse out loud with structured delivery feedback",
    description:
      "Record speeches in a calm studio space and review clear notes on pace, pauses, filler words, and vocal clarity.",
    highlights: ["Full transcript review", "Pace & pause rhythm", "Filler-word detection"],
    sampleMetricLabel: "Sample Pace",
    sampleMetricValue: "134 WPM",
    sampleNote: "Steady conversational cadence with intentional two-beat pauses.",
  },
  {
    id: "presentation",
    label: "Presentation Room",
    headline: "Step in front of a simulated audience with your slides",
    description:
      "Upload PPT, PPTX, or PDF decks so Vani understands your content, asks timely audience questions, and runs judge-style Q&A.",
    highlights: ["Slide-aware context", "Mid-talk audience Q&A", "Post-talk AI judge panel"],
    sampleMetricLabel: "Deck Sync",
    sampleMetricValue: "Slide 04 / 12",
    sampleNote: "Audience prompt triggered naturally after your key takeaway.",
  },
  {
    id: "impromptu",
    label: "Impromptu",
    headline: "Build composure when you have seconds to prepare",
    description:
      "Draw a fresh speaking topic, organize your thoughts during a short countdown, and deliver a focused spontaneous response.",
    highlights: ["Curated topic prompts", "Preparation timer", "Structure & clarity notes"],
    sampleMetricLabel: "Prep Timer",
    sampleMetricValue: "00:30",
    sampleNote: "Practice opening strong without over-scripting every word.",
  },
  {
    id: "insights",
    label: "Performance Insights",
    headline: "Watch your delivery habits evolve session by session",
    description:
      "Compare clarity, pacing consistency, and filler-word reduction across multiple talks so every rehearsal compounds.",
    highlights: ["Multi-session trends", "Delivery consistency", "Targeted next-step focus"],
    sampleMetricLabel: "Sample Trend",
    sampleMetricValue: "+14% Clarity",
    sampleNote: "Illustrative progression across six consecutive practice talks.",
  },
] as const;

/**
 * Section 2 — Introducing Vani.
 * Interactive editorial product showcase unifying all core Vani speaking workflows.
 */
export function IntroSection() {
  const [activeId, setActiveId] = useState<string>(PILLARS[0].id);
  const activePillar = PILLARS.find((p) => p.id === activeId) ?? PILLARS[0];

  return (
    <section
      id="meet-vani"
      aria-labelledby="meet-vani-heading"
      className="border-t border-hairline/80 bg-elevated/45 py-16 sm:py-22 lg:py-28"
    >
      <Container>
        <Reveal className="max-w-3xl">
          <Eyebrow>MEET VANI</Eyebrow>
          <div className="mt-5">
            <SectionHeading
              title={
                <>
                  Meet the speaking partner that helps you{" "}
                  <span className="font-script text-[1.16em] font-normal text-terracotta">
                    find your voice.
                  </span>
                </>
              }
              subtitle="Vani brings speech practice, AI-powered feedback, audience simulation, presentation interaction, and performance insights into one quiet, focused studio."
            />
          </div>
        </Reveal>

        {/* Interactive Studio Showcase Frame */}
        <MotionConfig reducedMotion="user">
          <Reveal delay={0.08} className="mt-10 sm:mt-12">
            <div className="overflow-hidden rounded-3xl border border-hairline bg-elevated shadow-[var(--shadow-editorial)]">
              {/* Mode Switcher Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-parchment/70 px-4 py-3.5 sm:px-6">
                <div
                  role="tablist"
                  aria-label="Vani speaking modes"
                  className="flex flex-wrap items-center gap-2"
                >
                  {PILLARS.map((pillar) => {
                    const selected = pillar.id === activePillar.id;
                    return (
                      <button
                        key={pillar.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveId(pillar.id)}
                        className={`rounded-full px-3.5 py-1.5 font-sans text-xs font-medium transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive sm:text-sm ${
                          selected
                            ? "bg-olive text-parchment shadow-sm"
                            : "border border-hairline bg-elevated text-ink-secondary hover:border-border-strong hover:text-ink"
                        }`}
                      >
                        {pillar.label}
                      </button>
                    );
                  })}
                </div>

                <SampleBadge />
              </div>

              {/* Active Pillar Preview Body */}
              <div className="p-6 sm:p-8 lg:p-10">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activePillar.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
                  >
                    <div className="lg:col-span-7">
                      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                        {activePillar.label}
                      </p>
                      <h3 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-ink sm:text-3xl">
                        {activePillar.headline}
                      </h3>
                      <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-secondary">
                        {activePillar.description}
                      </p>

                      <ul className="mt-6 flex flex-wrap gap-2.5">
                        {activePillar.highlights.map((item) => (
                          <li
                            key={item}
                            className="inline-flex items-center gap-2 rounded-full border border-hairline bg-parchment px-3.5 py-1.5 font-sans text-xs font-medium text-ink sm:text-sm"
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-olive"
                              aria-hidden="true"
                            />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="lg:col-span-5">
                      <div className="rounded-2xl border border-hairline bg-parchment p-5 sm:p-6">
                        <div className="flex items-center justify-between border-b border-hairline pb-3">
                          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                            {activePillar.sampleMetricLabel}
                          </span>
                          <span className="font-mono text-xs text-olive">
                            Sample Studio Readout
                          </span>
                        </div>
                        <p className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                          {activePillar.sampleMetricValue}
                        </p>
                        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                          {activePillar.sampleNote}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </Reveal>
        </MotionConfig>
      </Container>
    </section>
  );
}
