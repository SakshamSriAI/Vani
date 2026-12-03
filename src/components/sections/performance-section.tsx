import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Reveal } from "@/components/ui/reveal";
import { SampleBadge } from "@/components/ui/sample-badge";
import { SectionHeading } from "@/components/ui/section-heading";

const SAMPLE_METRICS = [
  { label: "Speaking Pace", value: "134 WPM", note: "Sample target: 125–145" },
  { label: "Clarity", value: "92%", note: "Illustrative trend: +11%" },
  { label: "Filler Frequency", value: "1.2 / min", note: "Down from 4.8 / min" },
  { label: "Confidence", value: "88 / 100", note: "Sample composite score" },
  { label: "Consistency", value: "Steady", note: "Across 6 sample talks" },
] as const;

const SAMPLE_SESSIONS = [
  {
    title: "Product Keynote Dry Run",
    mode: "Presentation",
    pace: "136 WPM",
    score: "91",
  },
  {
    title: "Q&A Defense — Cohort Data",
    mode: "Judge Panel",
    pace: "129 WPM",
    score: "88",
  },
  {
    title: "Why Boredom Sparks Creativity",
    mode: "Impromptu",
    pace: "134 WPM",
    score: "86",
  },
] as const;

/**
 * Section 6 — Performance Insights.
 * Illustrative analytics preview showing how multi-session speaking progress can be tracked.
 */
export function PerformanceSection() {
  return (
    <section
      id="performance-insights"
      aria-labelledby="performance-insights-heading"
      className="border-t border-hairline/80 bg-elevated/45 py-16 sm:py-22 lg:py-28"
    >
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal className="max-w-2xl">
            <Eyebrow>PERFORMANCE INSIGHTS</Eyebrow>
            <div className="mt-5">
              <SectionHeading
                title={
                  <>
                    See how far your voice{" "}
                    <span className="font-script text-[1.16em] font-normal text-terracotta">
                      can go.
                    </span>
                  </>
                }
                subtitle="Track speaking pace, clarity, filler-word frequency, confidence, and delivery consistency across sessions—so progress feels tangible, not guesswork."
              />
            </div>
          </Reveal>

          <Reveal delay={0.05}>
            <SampleBadge label="Illustrative Sample Data Only" />
          </Reveal>
        </div>

        {/* Analytics Ledger Preview */}
        <Reveal delay={0.1} className="mt-10">
          <div className="overflow-hidden rounded-3xl border border-hairline bg-elevated shadow-[var(--shadow-editorial)]">
            {/* Metric Strip */}
            <div className="grid grid-cols-2 divide-y divide-hairline border-b border-hairline sm:grid-cols-3 sm:divide-x lg:grid-cols-5 lg:divide-y-0">
              {SAMPLE_METRICS.map((metric) => (
                <div key={metric.label} className="p-4 sm:p-5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                    {metric.label}
                  </p>
                  <p className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink sm:text-[1.65rem]">
                    {metric.value}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-olive">
                    {metric.note}
                  </p>
                </div>
              ))}
            </div>

            {/* Trend Curve + Sample Session History */}
            <div className="grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:gap-8">
              {/* Left: Multi-Session SVG Trend Chart */}
              <div className="rounded-2xl border border-hairline bg-parchment p-5 lg:col-span-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                      Sample Clarity &amp; Confidence Trend
                    </p>
                    <p className="mt-1 font-sans text-sm font-medium text-ink">
                      Illustrative 6-session progression
                    </p>
                  </div>
                  <span className="rounded-full bg-olive/15 px-2.5 py-1 font-mono text-[10px] text-olive">
                    Sample Graph
                  </span>
                </div>

                <svg
                  viewBox="0 0 420 150"
                  role="img"
                  aria-label="Illustrative line chart showing sample clarity and confidence growth across six sessions"
                  className="mt-4 h-36 w-full"
                >
                  {/* Baseline grid */}
                  <line
                    x1="16"
                    y1="30"
                    x2="404"
                    y2="30"
                    stroke="var(--border-hairline)"
                    strokeDasharray="3 4"
                  />
                  <line
                    x1="16"
                    y1="75"
                    x2="404"
                    y2="75"
                    stroke="var(--border-hairline)"
                    strokeDasharray="3 4"
                  />
                  <line
                    x1="16"
                    y1="120"
                    x2="404"
                    y2="120"
                    stroke="var(--border-hairline)"
                  />

                  {/* Clarity curve */}
                  <path
                    d="M 24 108 C 84 96, 128 84, 176 74 C 228 62, 290 48, 396 30"
                    fill="none"
                    stroke="var(--accent-olive)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Confidence curve */}
                  <path
                    d="M 24 116 C 90 106, 134 94, 182 86 C 236 78, 302 58, 396 42"
                    fill="none"
                    stroke="var(--accent-terracotta)"
                    strokeWidth="2.25"
                    strokeLinecap="round"
                    strokeDasharray="5 4"
                  />

                  {/* Data nodes */}
                  {[
                    [24, 108],
                    [98, 92],
                    [176, 74],
                    [252, 58],
                    [324, 44],
                    [396, 30],
                  ].map(([cx, cy], idx) => (
                    <circle
                      key={idx}
                      cx={cx}
                      cy={cy}
                      r="4"
                      fill="var(--surface-elevated)"
                      stroke="var(--accent-olive)"
                      strokeWidth="2"
                    />
                  ))}
                </svg>

                <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-ink-muted">
                  <span>Session 01</span>
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1.5 text-olive">
                      <span className="h-2 w-2 rounded-full bg-olive" />
                      Clarity
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-terracotta">
                      <span className="h-2 w-2 rounded-full bg-terracotta" />
                      Confidence
                    </span>
                  </div>
                  <span>Session 06</span>
                </div>
              </div>

              {/* Right: Sample Session History */}
              <div className="rounded-2xl border border-hairline bg-parchment p-5 lg:col-span-6">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                    Recent Session History (Sample)
                  </p>
                  <span className="font-mono text-[11px] text-ink-muted">
                    Preview Only
                  </span>
                </div>

                <ul className="mt-4 divide-y divide-hairline">
                  {SAMPLE_SESSIONS.map((session) => (
                    <li
                      key={session.title}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                    >
                      <div>
                        <p className="font-sans text-sm font-medium text-ink">
                          {session.title}
                        </p>
                        <div className="mt-1 flex items-center gap-2 font-mono text-[11px] text-ink-muted">
                          <span className="text-olive">{session.mode}</span>
                          <span aria-hidden="true">·</span>
                          <span>{session.pace}</span>
                        </div>
                      </div>
                      <span className="rounded-full border border-hairline bg-elevated px-3 py-1 font-mono text-xs font-medium text-ink">
                        Sample {session.score}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
