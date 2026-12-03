import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";

const JOURNEY_STEPS = [
  {
    number: "01",
    title: "Choose your speaking mode",
    description:
      "Pick free-form Speech Practice, slide-driven Presentation Mode, or timed Impromptu speaking based on what you are preparing for.",
  },
  {
    number: "02",
    title: "Start speaking",
    description:
      "Step up to the microphone, deliver your talk aloud, or respond to simulated audience and judge questions.",
  },
  {
    number: "03",
    title: "Receive meaningful feedback",
    description:
      "Inspect your transcript, pacing, pauses, filler words, and content-aware notes without wading through noisy charts.",
  },
  {
    number: "04",
    title: "Practice, improve and repeat",
    description:
      "Carry one clear adjustment into your next session and watch your stage presence compound over time.",
  },
] as const;

/**
 * Section 7 — How Vani Works.
 * Editorial 4-step visual progression rather than a repetitive card grid.
 */
export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="border-t border-hairline/80 py-16 sm:py-22 lg:py-28"
    >
      <Container>
        <Reveal className="max-w-2xl">
          <Eyebrow>HOW VANI WORKS</Eyebrow>
          <div className="mt-5">
            <SectionHeading
              title={
                <>
                  A better speaker isn&apos;t born.{" "}
                  <span className="font-script text-[1.16em] font-normal text-terracotta">
                    They&apos;re built.
                  </span>
                </>
              }
              subtitle="Four calm, repeatable steps from first rehearsal to stepping on stage."
            />
          </div>
        </Reveal>

        {/* Connected Editorial Progression */}
        <ol className="relative mt-12 grid grid-cols-1 gap-8 border-t border-hairline pt-8 md:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          {JOURNEY_STEPS.map((step, idx) => (
            <Reveal key={step.number} delay={idx * 0.06}>
              <li className="relative flex flex-col">
                <div className="flex items-center gap-3">
                  <span className="font-display text-4xl font-semibold tracking-tight text-terracotta sm:text-5xl">
                    {step.number}
                  </span>
                  <span
                    className="h-px flex-1 bg-hairline"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold tracking-[-0.015em] text-ink">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary sm:text-base">
                  {step.description}
                </p>
              </li>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}
