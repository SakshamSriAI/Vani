import { AudienceStage } from "@/components/hero/audience-stage";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/eyebrow";

/**
 * Vani Signature Hero Section — Expressive editorial layout pairing oversized
 * typography with the interactive animated audience experience.
 */
export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden py-10 sm:py-14 lg:py-20"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-5">
            <Eyebrow pulse>YOUR AI PUBLIC SPEAKING PARTNER</Eyebrow>

            <h1
              id="hero-heading"
              className="mt-5 font-display text-[clamp(2.5rem,5.2vw,4.25rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink"
            >
              Your voice deserves to be{" "}
              <span className="font-script text-[1.18em] font-normal text-terracotta">
                heard.
              </span>
            </h1>

            <p className="mt-4 max-w-md text-base leading-relaxed text-ink-secondary sm:mt-5 sm:text-lg">
              Practice with confidence. Present without fear. Become the speaker
              people remember.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5 sm:mt-8">
              <ButtonLink href="#start-speaking" variant="primary" size="lg">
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
                Explore Vani
              </ButtonLink>
            </div>

            {/* Editorial Tagline & Mode Summary */}
            <div className="mt-8 border-t border-hairline pt-5 sm:mt-10">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-olive">
                Find your voice. Own the room.
              </p>
              <p className="mt-1.5 text-sm text-ink-muted">
                Built for speeches, keynote presentations, audience Q&amp;A, and
                impromptu speaking.
              </p>
            </div>
          </div>

          {/* Interactive Animated Audience Stage */}
          <div className="lg:col-span-7">
            <AudienceStage />
          </div>
        </div>
      </Container>
    </section>
  );
}
