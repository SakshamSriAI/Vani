import { FinalCtaCrowd } from "@/components/hero/final-cta-crowd";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/ui/reveal";

/**
 * Section 8 — Final Editorial Call to Action.
 * Features the shared animated public-speaking audience crowd in the background.
 */
export function FinalCtaSection() {
  return (
    <section
      id="start-speaking"
      aria-labelledby="final-cta-heading"
      className="border-t border-hairline/80 bg-elevated/55 py-18 sm:py-24 lg:py-30"
    >
      <Container size="default">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-hairline bg-parchment px-6 pt-12 pb-36 text-center shadow-[var(--shadow-editorial)] sm:px-14 sm:pt-16 sm:pb-44">
            <FinalCtaCrowd />
            <div className="relative z-10 mx-auto max-w-2xl">
              <p className="font-script text-3xl text-terracotta sm:text-4xl">
                Find your voice. Own the room.
              </p>
              <h2
                id="final-cta-heading"
                className="mt-3 font-display text-[clamp(2rem,4.5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-ink"
              >
                The next time you step on stage, own it.
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-ink-secondary sm:text-lg">
                Start building the confidence, clarity and presence your voice
                deserves.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <ButtonLink href="#audience-stage" variant="primary" size="lg">
                  <span>Start Speaking</span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </ButtonLink>
                <ButtonLink href="#meet-vani" variant="secondary" size="lg">
                  Explore Modes
                </ButtonLink>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
