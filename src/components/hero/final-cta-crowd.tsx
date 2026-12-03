"use client";

import { MotionConfig } from "motion/react";
import { AcousticCanvas } from "@/components/hero/acoustic-canvas";
import { AudienceCrowdLayer } from "@/components/hero/audience-crowd-layer";
import { CTA_AUDIENCE_MEMBERS } from "@/components/hero/audience-data";

/**
 * Animated public-speaking audience backdrop for the Final CTA section.
 * Reuses AcousticCanvas and AudienceCrowdLayer with a soft theme-aware scrim
 * so foreground headline, supporting copy, and buttons remain crisp and legible.
 */
export function FinalCtaCrowd() {
  return (
    <MotionConfig reducedMotion="user">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <AcousticCanvas originRatioX={0.5} originRatioY={0.82} />

        <svg
          viewBox="0 0 800 340"
          preserveAspectRatio="xMidYMid slice"
          className="relative z-0 h-full w-full opacity-50 sm:opacity-60"
        >
          {/* Subtle amphitheater floor arcs */}
          <path
            d="M 40 290 Q 400 220 760 290"
            fill="none"
            stroke="var(--border-hairline)"
            strokeWidth="1.25"
            strokeDasharray="4 5"
          />
          <path
            d="M 20 220 Q 400 155 780 220"
            fill="none"
            stroke="var(--border-hairline)"
            strokeWidth="1"
          />

          <AudienceCrowdLayer
            members={CTA_AUDIENCE_MEMBERS}
            baseOpacity={0.78}
          />
        </svg>

        {/* Soft radial parchment scrim to guarantee foreground text contrast */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 68% 72% at 50% 48%, color-mix(in srgb, var(--surface-parchment) 92%, transparent) 0%, color-mix(in srgb, var(--surface-parchment) 76%, transparent) 55%, color-mix(in srgb, var(--surface-parchment) 28%, transparent) 100%)",
          }}
        />
      </div>
    </MotionConfig>
  );
}
