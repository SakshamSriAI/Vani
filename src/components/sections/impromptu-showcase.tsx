"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Reveal } from "@/components/ui/reveal";
import { SampleBadge } from "@/components/ui/sample-badge";
import { SectionHeading } from "@/components/ui/section-heading";

interface ImpromptuTopic {
  category: string;
  prompt: string;
  prepSeconds: string;
  speakTarget: string;
  tip: string;
}

const SAMPLE_TOPICS: readonly ImpromptuTopic[] = [
  {
    category: "Society & Everyday Life",
    prompt:
      "Why boredom might be the most underrated ingredient in creative work.",
    prepSeconds: "00:30",
    speakTarget: "2 min target",
    tip: "Open with a relatable everyday moment, then offer one clear takeaway.",
  },
  {
    category: "Student Life",
    prompt:
      "One class or campus experience that taught you more than any textbook.",
    prepSeconds: "00:30",
    speakTarget: "90 sec target",
    tip: "Anchor the story in a single turning point rather than listing events.",
  },
  {
    category: "Entrepreneurship",
    prompt:
      "The hardest lesson you learned from a project that didn't go to plan.",
    prepSeconds: "00:45",
    speakTarget: "2 min target",
    tip: "State the mistake plainly in the first 15 seconds, then focus on what changed.",
  },
  {
    category: "Public Speaking",
    prompt:
      "Should great speakers aim to sound polished, or aim to sound human?",
    prepSeconds: "00:30",
    speakTarget: "2 min target",
    tip: "Take a clear stance early and illustrate it with a brief contrast.",
  },
] as const;

const IMPROMPTU_STEPS = [
  "Receive a random speaking topic",
  "Use a focused preparation countdown",
  "Deliver your spontaneous speech aloud",
  "Review clarity, structure, and pacing notes",
] as const;

/**
 * Section 5 — Impromptu Mode Showcase.
 * Interactive topic-card and preparation countdown preview.
 */
export function ImpromptuShowcase() {
  const [topicIndex, setTopicIndex] = useState(0);
  const current = SAMPLE_TOPICS[topicIndex];

  const handleNextTopic = () => {
    setTopicIndex((prev) => (prev + 1) % SAMPLE_TOPICS.length);
  };

  return (
    <section
      id="impromptu-mode"
      aria-labelledby="impromptu-mode-heading"
      className="border-t border-hairline/80 py-16 sm:py-22 lg:py-28"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left: Interactive Topic & Countdown Card */}
          <Reveal className="order-2 lg:order-1 lg:col-span-6">
            <MotionConfig reducedMotion="user">
              <div className="overflow-hidden rounded-3xl border border-hairline bg-elevated shadow-[var(--shadow-editorial)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-parchment/75 px-4 py-3 sm:px-6">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-olive">
                    Impromptu Prompt Card
                  </span>
                  <SampleBadge />
                </div>

                <div className="p-5 sm:p-7">
                  <div className="flex items-center justify-between gap-4 rounded-2xl border border-hairline bg-parchment px-4 py-3.5">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                        Preparation Countdown
                      </p>
                      <p className="mt-0.5 font-mono text-2xl font-semibold tracking-tight text-terracotta sm:text-3xl">
                        {current.prepSeconds}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                        Session Length
                      </p>
                      <p className="mt-0.5 font-sans text-sm font-medium text-ink">
                        {current.speakTarget}
                      </p>
                    </div>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={current.prompt}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="mt-5 rounded-2xl border border-border-strong/60 bg-parchment p-5 sm:p-6"
                    >
                      <span className="inline-block rounded-full bg-olive/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-olive">
                        {current.category}
                      </span>
                      <h3 className="mt-3 font-display text-xl font-semibold leading-snug text-ink sm:text-2xl">
                        &ldquo;{current.prompt}&rdquo;
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                        <span className="font-medium text-ink">
                          Structure cue:
                        </span>{" "}
                        {current.tip}
                      </p>
                    </motion.div>
                  </AnimatePresence>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleNextTopic}
                    >
                      Draw Another Sample Topic
                    </Button>
                    <span className="font-mono text-[11px] text-ink-muted">
                      Topic {topicIndex + 1} of {SAMPLE_TOPICS.length}
                    </span>
                  </div>
                </div>
              </div>
            </MotionConfig>
          </Reveal>

          {/* Right: Editorial Copy */}
          <Reveal delay={0.08} className="order-1 lg:order-2 lg:col-span-6">
            <Eyebrow>IMPROMPTU MODE</Eyebrow>
            <div className="mt-5">
              <SectionHeading
                title={
                  <>
                    Think on your feet.{" "}
                    <span className="font-script text-[1.16em] font-normal text-terracotta">
                      Speak with confidence.
                    </span>
                  </>
                }
                subtitle="Not every great talk comes with a week of prep. Train your ability to organize a clear point of view in thirty seconds and deliver it calmly."
              />
            </div>

            <ol className="mt-7 space-y-3.5">
              {IMPROMPTU_STEPS.map((step, idx) => (
                <li key={step} className="flex items-start gap-3.5">
                  <span className="mt-0.5 font-mono text-xs font-medium text-terracotta">
                    0{idx + 1}
                  </span>
                  <span className="text-sm text-ink-secondary sm:text-base">
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
