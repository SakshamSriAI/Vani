"use client";

import { motion } from "motion/react";
import type { AudienceMember } from "@/components/hero/audience-data";

const TONE_FILL: Record<AudienceMember["tone"], string> = {
  olive: "var(--accent-olive)",
  terracotta: "var(--accent-terracotta)",
  charcoal: "var(--ink-primary)",
  ochre: "var(--accent-olive-soft)",
};

interface AudienceCrowdLayerProps {
  members: readonly AudienceMember[];
  activeMemberId?: string;
  interactiveMemberMap?: ReadonlyMap<string, number>;
  onSelectMoment?: (momentIndex: number) => void;
  paused?: boolean;
  baseOpacity?: number;
}

/**
 * Reusable SVG crowd layer rendering stylized audience members with continuous,
 * subtle breathing/swaying motion. Shared by the Hero AudienceStage and Final CTA.
 */
export function AudienceCrowdLayer({
  members,
  activeMemberId,
  interactiveMemberMap,
  onSelectMoment,
  paused = false,
  baseOpacity = 0.84,
}: AudienceCrowdLayerProps) {
  return (
    <>
      {members.map((member) => {
        const isHighlighted = activeMemberId === member.id;
        const momentIndex = interactiveMemberMap?.get(member.id);
        const isClickable =
          momentIndex !== undefined && onSelectMoment !== undefined;

        return (
          <g
            key={member.id}
            transform={`translate(${member.x}, ${member.y}) scale(${member.scale})`}
            onClick={
              isClickable ? () => onSelectMoment(momentIndex) : undefined
            }
            className={isClickable ? "cursor-pointer" : undefined}
          >
            <motion.g
              animate={
                paused
                  ? { y: 0 }
                  : { y: [0, isHighlighted ? -4 : -2.4, 0] }
              }
              transition={{
                duration: isHighlighted ? 2.2 : 3.4,
                repeat: paused ? 0 : Infinity,
                delay: member.swayDelay,
                ease: "easeInOut",
              }}
            >
              {isHighlighted ? (
                <circle
                  cx="0"
                  cy="-6"
                  r="20"
                  fill="var(--accent-terracotta)"
                  opacity="0.16"
                />
              ) : null}

              {/* Listener Shoulders */}
              <path
                d="M -14 14 C -14 -2, 14 -2, 14 14 Z"
                fill={
                  isHighlighted
                    ? "var(--accent-terracotta)"
                    : TONE_FILL[member.tone]
                }
                opacity={isHighlighted ? 1 : baseOpacity}
              />

              {/* Listener Head */}
              <circle
                cx="0"
                cy="-11"
                r="8.2"
                fill={
                  isHighlighted
                    ? "var(--ink-primary)"
                    : "var(--ink-secondary)"
                }
                opacity={isHighlighted ? 1 : baseOpacity}
              />

              {/* Interactive seat ring hint */}
              {isClickable && !isHighlighted ? (
                <circle
                  cx="0"
                  cy="-11"
                  r="12"
                  fill="none"
                  stroke="var(--border-strong)"
                  strokeWidth="1"
                  strokeDasharray="2 3"
                  opacity="0.65"
                />
              ) : null}
            </motion.g>
          </g>
        );
      })}
    </>
  );
}
