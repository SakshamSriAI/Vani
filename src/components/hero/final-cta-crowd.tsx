"use client";

import {
  CrowdCharacter,
  type CrowdCharacterId,
} from "@/components/hero/crowd-characters";

const BACK_ROW_SEQUENCE: readonly CrowdCharacterId[] = [
  "curls-listener",
  "sidepart-cardigan",
  "bob-sunglasses",
  "spiky-attentive",
  "topknot-glasses",
  "flattop-turtleneck",
  "mustache-blazer",
  "afro-notes",
  "pompadour-speaker",
  "curls-listener",
  "bob-sunglasses",
  "sidepart-cardigan",
];

const FRONT_ROW_SEQUENCE: readonly CrowdCharacterId[] = [
  "afro-notes",
  "pompadour-speaker",
  "mustache-blazer",
  "flattop-turtleneck",
  "topknot-glasses",
  "bob-sunglasses",
  "spiky-attentive",
  "curls-listener",
  "sidepart-cardigan",
  "afro-notes",
  "mustache-blazer",
  "pompadour-speaker",
];

/**
 * Two-layer continuous horizontal moving-crowd backdrop for the Final CTA section.
 * - Background layer: softer, slightly blurred, lower opacity, slower scroll.
 * - Foreground layer: sharp sticker-outlined illustrated characters, faster scroll.
 * - Seamless loop: duplicated exact sequences animated 0% -> -50% via CSS translate3d.
 * - Respects prefers-reduced-motion via globals.css.
 */
export function FinalCtaCrowd() {
  const backTrack = [...BACK_ROW_SEQUENCE, ...BACK_ROW_SEQUENCE];
  const frontTrack = [...FRONT_ROW_SEQUENCE, ...FRONT_ROW_SEQUENCE];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Subtle warm editorial olive tint echoing the reference backdrop */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 85% 65% at 50% 95%, color-mix(in srgb, var(--accent-olive) 14%, transparent) 0%, transparent 72%)",
        }}
      />

      {/* Background Blurred Crowd Layer (slower, softer) */}
      <div className="absolute inset-x-0 bottom-5 sm:bottom-7 overflow-hidden opacity-35 blur-[2px] sm:opacity-45">
        <div className="vani-crowd-track-back flex w-max items-end">
          {backTrack.map((characterId, idx) => (
            <div key={`back-${idx}`} className="-mx-2.5 sm:-mx-2">
              <CrowdCharacter
                id={characterId}
                className="h-24 w-20 sm:h-32 sm:w-28"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Foreground Sharp Sticker-Outlined Crowd Layer (faster, prominent) */}
      <div className="absolute inset-x-0 bottom-0 overflow-hidden opacity-90">
        <div className="vani-crowd-track-front flex w-max items-end">
          {frontTrack.map((characterId, idx) => (
            <div key={`front-${idx}`} className="-mx-3 sm:-mx-2">
              <CrowdCharacter
                id={characterId}
                className="h-28 w-24 sm:h-36 sm:w-32"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Top-to-bottom readability scrim keeping CTA text crisp above the crowd horizon */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom, var(--surface-parchment) 0%, color-mix(in srgb, var(--surface-parchment) 92%, transparent) 46%, color-mix(in srgb, var(--surface-parchment) 28%, transparent) 78%, transparent 100%)",
        }}
      />
    </div>
  );
}
