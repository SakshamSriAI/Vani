import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Reveal } from "@/components/ui/reveal";
import { SampleBadge } from "@/components/ui/sample-badge";
import { SectionHeading } from "@/components/ui/section-heading";

const PRACTICE_CAPABILITIES = [
  "Record speeches with a distraction-free stage timer",
  "Review word-for-word transcripts after you finish",
  "Track speaking pace (WPM) and natural pause rhythm",
  "Spot filler words before they become habits",
  "Strengthen vocal clarity and intentional delivery",
  "Receive concise, actionable coaching recommendations",
] as const;

const WAVE_HEIGHTS = [
  24, 42, 68, 54, 86, 48, 32, 74, 92, 60, 44, 78, 56, 36, 66, 84, 50, 30, 58,
  72, 40, 28,
] as const;

/**
 * Section 3 — Practice Mode Showcase.
 * Illustrative preview of speech recording, waveform, transcript filler highlights, and AI feedback.
 */
export function PracticeShowcase() {
  return (
    <section
      id="practice-mode"
      aria-labelledby="practice-mode-heading"
      className="border-t border-hairline/80 py-16 sm:py-22 lg:py-28"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left: Editorial Copy */}
          <Reveal className="lg:col-span-5">
            <Eyebrow>PRACTICE MODE</Eyebrow>
            <div className="mt-5">
              <SectionHeading
                title={
                  <>
                    Make every practice session{" "}
                    <span className="font-script text-[1.16em] font-normal text-terracotta">
                      count.
                    </span>
                  </>
                }
                subtitle="Turn solitary rehearsals into structured feedback loops. Speak naturally, inspect your transcript, and refine your delivery one habit at a time."
              />
            </div>

            <ul className="mt-7 space-y-3">
              {PRACTICE_CAPABILITIES.map((capability) => (
                <li
                  key={capability}
                  className="flex items-start gap-3 text-sm text-ink-secondary sm:text-base"
                >
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-olive"
                    aria-hidden="true"
                  />
                  <span>{capability}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          {/* Right: Illustrative Practice Studio Preview */}
          <Reveal delay={0.1} className="lg:col-span-7">
            <div className="overflow-hidden rounded-3xl border border-hairline bg-elevated shadow-[var(--shadow-editorial)]">
              {/* Mockup Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-parchment/75 px-4 py-3 sm:px-6">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full bg-terracotta"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink">
                    Practice Studio · Key Takeaways
                  </span>
                </div>
                <SampleBadge />
              </div>

              <div className="space-y-5 p-5 sm:p-6">
                {/* Recording Transport & Waveform */}
                <div className="rounded-2xl border border-hairline bg-parchment p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-terracotta text-parchment"
                        aria-hidden="true"
                      >
                        <svg
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                          <line x1="12" x2="12" y1="19" y2="22" />
                        </svg>
                      </span>
                      <div>
                        <p className="font-sans text-sm font-medium text-ink">
                          Opening Hook Rehearsal
                        </p>
                        <p className="font-mono text-[11px] text-ink-muted">
                          02:14 recorded · Concept preview
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className="rounded-full border border-hairline bg-elevated px-2.5 py-1 text-olive">
                        134 WPM
                      </span>
                      <span className="rounded-full border border-hairline bg-elevated px-2.5 py-1 text-terracotta">
                        2 Fillers
                      </span>
                    </div>
                  </div>

                  {/* Stylized Audio Waveform */}
                  <div
                    aria-hidden="true"
                    className="mt-4 flex h-12 items-center justify-between gap-1 sm:gap-1.5"
                  >
                    {WAVE_HEIGHTS.map((height, idx) => (
                      <span
                        key={idx}
                        className={`w-full rounded-full ${
                          idx > 6 && idx < 15 ? "bg-terracotta" : "bg-olive-soft"
                        }`}
                        style={{ height: `${height}%`, opacity: idx > 6 && idx < 15 ? 0.95 : 0.65 }}
                      />
                    ))}
                  </div>
                </div>

                {/* Transcript Panel with Filler & Pause Annotations */}
                <div className="rounded-2xl border border-hairline bg-parchment p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
                      Annotated Transcript (Sample)
                    </p>
                    <span className="font-mono text-[11px] text-olive">
                      92% Clarity
                    </span>
                  </div>
                  <p className="mt-3 font-sans text-sm leading-relaxed text-ink sm:text-[15px]">
                    &ldquo;Every strong talk begins with a single question.{" "}
                    <span className="rounded bg-olive/15 px-1.5 py-0.5 font-mono text-[11px] text-olive">
                      [0.9s pause]
                    </span>{" "}
                    When we{" "}
                    <span className="rounded bg-terracotta/20 px-1.5 py-0.5 font-medium text-terracotta underline decoration-terracotta/60 decoration-wavy">
                      um
                    </span>{" "}
                    rush the opening sentence, the audience misses why it
                    matters—so let&apos;s{" "}
                    <span className="rounded bg-terracotta/20 px-1.5 py-0.5 font-medium text-terracotta underline decoration-terracotta/60 decoration-wavy">
                      like
                    </span>{" "}
                    slow down and anchor the room.&rdquo;
                  </p>
                </div>

                {/* Actionable Coaching Note */}
                <div className="flex flex-col gap-2 rounded-2xl border border-olive/30 bg-olive/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-olive">
                      Sample Delivery Feedback
                    </p>
                    <p className="mt-1 text-sm text-ink">
                      Your 0.9s pause after the opening line worked well.
                      Replace &ldquo;um&rdquo; and &ldquo;like&rdquo; with a
                      breath before your final clause.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
