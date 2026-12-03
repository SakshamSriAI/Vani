import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";

const SPEAKING_FRICTIONS = [
  {
    index: "01",
    title: "Losing confidence in front of an audience",
    detail:
      "Even well-prepared ideas can wobble the moment twenty pairs of eyes turn toward the stage.",
  },
  {
    index: "02",
    title: "Speaking too quickly or too quietly",
    detail:
      "Nerves compress your pacing and volume, rushing past your strongest points before they land.",
  },
  {
    index: "03",
    title: "Forgetting what to say mid-thought",
    detail:
      "A single lost transition can derail your rhythm when you have only rehearsed silently in your head.",
  },
  {
    index: "04",
    title: "Struggling with unexpected questions",
    detail:
      "Slides end, hands go up, and spontaneous follow-ups test clarity more than any script.",
  },
  {
    index: "05",
    title: "Not knowing how to improve after a presentation",
    detail:
      "Polite applause rarely tells you where your pace slipped, which fillers crept in, or what resonated.",
  },
] as const;

/**
 * Section 1 — Problem / The Speaking Gap.
 * Editorial two-column composition pairing a bold typographic statement with a numbered ledger.
 */
export function ProblemSection() {
  return (
    <section
      id="speaking-gap"
      aria-labelledby="speaking-gap-heading"
      className="border-t border-hairline/80 py-16 sm:py-22 lg:py-28"
    >
      <Container>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left: Editorial Pull Statement */}
          <Reveal className="lg:col-span-5">
            <Eyebrow>THE SPEAKING GAP</Eyebrow>
            <div className="mt-5">
              <SectionHeading
                title={
                  <>
                    Knowing what to say is different from{" "}
                    <span className="font-script text-[1.15em] font-normal text-terracotta">
                      knowing how
                    </span>{" "}
                    to say it.
                  </>
                }
                subtitle="Most speakers spend hours polishing slides and almost no time rehearsing the moment their voice meets the room."
              />
            </div>

            <div className="mt-8 rounded-2xl border border-hairline bg-muted-surface/65 p-5 sm:p-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-olive">
                Why silent rehearsal falls short
              </p>
              <p className="mt-2 font-sans text-sm leading-relaxed text-ink-secondary">
                Reading notes at your desk feels effortless. Delivering them
                aloud—with steady pacing, intentional pauses, and room
                awareness—is a physical craft you only build by speaking out
                loud.
              </p>
            </div>
          </Reveal>

          {/* Right: Numbered Editorial Ledger (No identical card grid) */}
          <div className="lg:col-span-7">
            <ol
              aria-labelledby="speaking-gap-heading"
              className="divide-y divide-hairline border-y border-hairline"
            >
              {SPEAKING_FRICTIONS.map((item, idx) => (
                <Reveal key={item.index} delay={idx * 0.05}>
                  <li className="group grid grid-cols-[auto_1fr] items-start gap-4 py-5 transition-colors sm:gap-6 sm:py-6">
                    <span className="mt-1 font-mono text-xs font-medium tracking-[0.14em] text-terracotta transition-colors group-hover:text-olive">
                      {item.index}
                    </span>
                    <div>
                      <h3 className="font-display text-lg font-medium tracking-[-0.015em] text-ink transition-colors group-hover:text-olive sm:text-xl">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </Container>
    </section>
  );
}
