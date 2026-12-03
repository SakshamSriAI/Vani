"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useState } from "react";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Reveal } from "@/components/ui/reveal";
import { SampleBadge } from "@/components/ui/sample-badge";
import { SectionHeading } from "@/components/ui/section-heading";

type SimulationMode = "audience" | "judge";

const PRESENTATION_WORKFLOW = [
  { step: "01", label: "Upload PPT, PPTX, or PDF" },
  { step: "02", label: "Vani reads slide context" },
  { step: "03", label: "Present your deck aloud" },
  { step: "04", label: "Face audience questions" },
  { step: "05", label: "Respond via microphone" },
  { step: "06", label: "Review full evaluation" },
] as const;

const MODE_PREVIEWS: Record<
  SimulationMode,
  {
    tabLabel: string;
    roleTag: string;
    questionTitle: string;
    questionBody: string;
    speakerResponse: string;
    metrics: readonly { label: string; value: string }[];
  }
> = {
  audience: {
    tabLabel: "Live Audience Simulation",
    roleTag: "Audience Member · Natural Pause",
    questionTitle:
      "“You mentioned cutting onboarding time in half—what changed for first-time teams?”",
    questionBody:
      "Triggered at a natural pause on Slide 04 so you practice handling mid-talk curiosity without losing flow.",
    speakerResponse:
      "“Great question. We replaced the 40-page handbook with a 10-minute guided walkthrough on day one…”",
    metrics: [
      { label: "Composure", value: "Steady" },
      { label: "Relevance", value: "94%" },
      { label: "Recovery", value: "Smooth" },
    ],
  },
  judge: {
    tabLabel: "AI Judge Panel",
    roleTag: "Post-Presentation Judge · Gemini",
    questionTitle:
      "“Your Slide 04 projections assume 30% organic retention. How would you defend that under tighter budgets?”",
    questionBody:
      "After your closing slide, the AI Judge Panel asks content-aware questions grounded in your deck and evaluates your answers.",
    speakerResponse:
      "“Even if paid acquisition drops, our cohort data from Q2 shows referral loops sustain 28–32% retention…”",
    metrics: [
      { label: "Evidence", value: "Strong" },
      { label: "Clarity", value: "91%" },
      { label: "Confidence", value: "89 / 100" },
    ],
  },
};

/**
 * Section 4 — Presentation Mode Showcase.
 * Highlights slide-aware Live Audience Simulation and Post-Presentation AI Judge Panel.
 */
export function PresentationShowcase() {
  const [mode, setMode] = useState<SimulationMode>("audience");
  const current = MODE_PREVIEWS[mode];

  return (
    <section
      id="presentation-mode"
      aria-labelledby="presentation-mode-heading"
      className="border-t border-hairline/80 bg-elevated/45 py-16 sm:py-22 lg:py-28"
    >
      <Container>
        <Reveal className="max-w-3xl">
          <Eyebrow>PRESENTATION MODE</Eyebrow>
          <div className="mt-5">
            <SectionHeading
              title={
                <>
                  Don&apos;t just rehearse your slides.{" "}
                  <span className="font-script text-[1.16em] font-normal text-terracotta">
                    Rehearse the room.
                  </span>
                </>
              }
              subtitle="Upload your deck, present it out loud, and practice handling real-sounding audience interruptions and judge-panel follow-ups before the real day arrives."
            />
          </div>
        </Reveal>

        {/* 6-Step Presentation Workflow Strip */}
        <Reveal delay={0.05} className="mt-9">
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {PRESENTATION_WORKFLOW.map((item) => (
              <li
                key={item.step}
                className="rounded-2xl border border-hairline bg-parchment/85 px-3.5 py-3"
              >
                <span className="font-mono text-[10px] font-medium tracking-[0.14em] text-terracotta">
                  STEP {item.step}
                </span>
                <p className="mt-1 font-sans text-xs font-medium leading-snug text-ink sm:text-sm">
                  {item.label}
                </p>
              </li>
            ))}
          </ol>
        </Reveal>

        {/* Interactive Dual-Mode Presentation Mockup */}
        <MotionConfig reducedMotion="user">
          <Reveal delay={0.1} className="mt-8">
            <div className="overflow-hidden rounded-3xl border border-hairline bg-elevated shadow-[var(--shadow-editorial)]">
              {/* Top Mode Toggle Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-parchment/80 px-4 py-3.5 sm:px-6">
                <div
                  role="tablist"
                  aria-label="Presentation simulation modes"
                  className="flex flex-wrap items-center gap-2"
                >
                  {(["audience", "judge"] as const).map((key) => {
                    const selected = mode === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setMode(key)}
                        className={`rounded-full px-3.5 py-1.5 font-sans text-xs font-medium transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive sm:text-sm ${
                          selected
                            ? "bg-terracotta text-parchment shadow-sm"
                            : "border border-hairline bg-elevated text-ink-secondary hover:border-border-strong hover:text-ink"
                        }`}
                      >
                        {MODE_PREVIEWS[key].tabLabel}
                      </button>
                    );
                  })}
                </div>

                <SampleBadge label="Concept Preview · Sample Deck" />
              </div>

              {/* Mockup Split: Slide Preview + Q&A Panel */}
              <div className="grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:gap-8">
                {/* Left: Slide Deck Preview */}
                <div className="lg:col-span-6">
                  <div className="flex h-full flex-col justify-between rounded-2xl border border-hairline bg-parchment p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                        Quarterly_Pitch.pptx
                      </span>
                      <span className="shrink-0 whitespace-nowrap rounded-full border border-hairline bg-elevated px-2.5 py-0.5 font-mono text-[11px] text-olive">
                        Slide 04 / 12
                      </span>
                    </div>

                    {/* Stylized Slide Canvas */}
                    <div className="my-5 rounded-xl border border-border-strong/60 bg-elevated p-4 sm:p-5">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-terracotta">
                        Go-to-Market Expansion
                      </p>
                      <h3 className="mt-2 font-display text-xl font-semibold text-ink sm:text-2xl">
                        Cutting Team Onboarding from 14 Days to 48 Hours
                      </h3>
                      <div className="mt-4 grid grid-cols-3 gap-2">
                        <div className="rounded-lg bg-muted-surface p-2 sm:p-2.5">
                          <p className="font-mono text-[10px] text-ink-muted">
                            Setup
                          </p>
                          <p className="mt-0.5 font-display text-lg font-semibold text-olive">
                            -52%
                          </p>
                        </div>
                        <div className="rounded-lg bg-muted-surface p-2 sm:p-2.5">
                          <p className="font-mono text-[10px] text-ink-muted">
                            Retention
                          </p>
                          <p className="mt-0.5 font-display text-lg font-semibold text-ink">
                            30%
                          </p>
                        </div>
                        <div className="rounded-lg bg-muted-surface p-2 sm:p-2.5">
                          <p className="font-mono text-[10px] text-ink-muted">
                            NPS
                          </p>
                          <p className="mt-0.5 font-display text-lg font-semibold text-terracotta">
                            +44
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-ink-muted">
                      <span>Slide context indexed by Vani</span>
                      <span className="font-mono text-[11px]">
                        PPT · PPTX · PDF
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Audience / Judge Q&A + Mic Response + Evaluation */}
                <div className="lg:col-span-6">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={mode}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="flex h-full flex-col justify-between gap-4"
                    >
                      {/* Question Card */}
                      <div className="rounded-2xl border border-terracotta/35 bg-parchment p-5">
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-terracotta">
                          {current.roleTag}
                        </span>
                        <p className="mt-2 font-display text-lg font-medium leading-snug text-ink sm:text-xl">
                          {current.questionTitle}
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-ink-secondary sm:text-sm">
                          {current.questionBody}
                        </p>
                      </div>

                      {/* Speaker Microphone Response Area */}
                      <div className="rounded-2xl border border-hairline bg-parchment p-4 sm:p-5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-olive">
                            Your Mic Response (Sample)
                          </span>
                          <span className="font-mono text-[10px] text-ink-muted">
                            00:28 spoken
                          </span>
                        </div>
                        <p className="mt-2 text-sm italic leading-relaxed text-ink">
                          {current.speakerResponse}
                        </p>
                      </div>

                      {/* Evaluation Indicators */}
                      <div className="grid grid-cols-3 gap-2.5">
                        {current.metrics.map((metric) => (
                          <div
                            key={metric.label}
                            className="rounded-xl border border-hairline bg-parchment px-3 py-2.5 text-center"
                          >
                            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                              {metric.label}
                            </p>
                            <p className="mt-1 font-display text-base font-semibold text-ink sm:text-lg">
                              {metric.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </Reveal>
        </MotionConfig>
      </Container>
    </section>
  );
}
