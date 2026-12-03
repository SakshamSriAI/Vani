import { SiteHeader } from "@/components/layout/site-header";
import { FinalCtaSection } from "@/components/sections/final-cta-section";
import { HeroSection } from "@/components/sections/hero-section";
import { HowItWorksSection } from "@/components/sections/how-it-works-section";
import { ImpromptuShowcase } from "@/components/sections/impromptu-showcase";
import { IntroSection } from "@/components/sections/intro-section";
import { PerformanceSection } from "@/components/sections/performance-section";
import { PracticeShowcase } from "@/components/sections/practice-showcase";
import { PresentationShowcase } from "@/components/sections/presentation-showcase";
import { ProblemSection } from "@/components/sections/problem-section";
import { SiteFooter } from "@/components/sections/site-footer";

export default function Home() {
  return (
    <div id="top" className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <HeroSection />
        <ProblemSection />
        <IntroSection />
        <PracticeShowcase />
        <PresentationShowcase />
        <ImpromptuShowcase />
        <PerformanceSection />
        <HowItWorksSection />
        <FinalCtaSection />
      </main>
      <SiteFooter />
    </div>
  );
}
