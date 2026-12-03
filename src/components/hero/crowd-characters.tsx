import type { ReactNode } from "react";

export type CrowdCharacterId =
  | "afro-notes"
  | "pompadour-speaker"
  | "mustache-blazer"
  | "curls-listener"
  | "flattop-turtleneck"
  | "bob-sunglasses"
  | "sidepart-cardigan"
  | "topknot-glasses"
  | "spiky-attentive";

interface StickerFrameProps {
  children: ReactNode;
  className?: string;
}

/**
 * Shared SVG viewport with theme-aware sticker cut-out outline filter so every
 * illustrated character pops cleanly against the blurred background crowd.
 */
function StickerSvg({ children, className = "" }: StickerFrameProps) {
  return (
    <svg
      viewBox="0 0 120 148"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 select-none ${className}`}
      style={{
        filter:
          "drop-shadow(2px 0 0 var(--surface-parchment)) drop-shadow(-2px 0 0 var(--surface-parchment)) drop-shadow(0 -2px 0 var(--surface-parchment)) drop-shadow(0 2px 0 var(--surface-parchment))",
      }}
    >
      {children}
    </svg>
  );
}

/** 1. Afro + round glasses + patterned sweater + holding cue card */
function AfroNotesCharacter({ className }: { className?: string }) {
  return (
    <StickerSvg className={className}>
      {/* Afro hair */}
      <circle cx="60" cy="48" r="28" fill="var(--ink-primary)" />
      <circle cx="42" cy="44" r="14" fill="var(--ink-primary)" />
      <circle cx="78" cy="44" r="14" fill="var(--ink-primary)" />
      {/* Face */}
      <ellipse
        cx="60"
        cy="56"
        rx="14"
        ry="15.5"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Glasses */}
      <circle
        cx="54"
        cy="54"
        r="5"
        stroke="var(--ink-primary)"
        strokeWidth="2"
        fill="var(--surface-parchment)"
      />
      <circle
        cx="66"
        cy="54"
        r="5"
        stroke="var(--ink-primary)"
        strokeWidth="2"
        fill="var(--surface-parchment)"
      />
      <path d="M59 54h2" stroke="var(--ink-primary)" strokeWidth="2" />
      <circle cx="54" cy="54" r="1.4" fill="var(--ink-primary)" />
      <circle cx="66" cy="54" r="1.4" fill="var(--ink-primary)" />
      {/* Mustache & smile */}
      <path
        d="M54 63c2-2 10-2 12 0"
        stroke="var(--ink-primary)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Sweater torso */}
      <path
        d="M26 148c2-34 12-56 34-56s32 22 34 56H26Z"
        fill="var(--ink-primary)"
      />
      {/* Collar */}
      <path
        d="M50 92c4 6 16 6 20 0"
        stroke="var(--surface-parchment)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Subtle sweater flecks */}
      <circle cx="42" cy="116" r="1.6" fill="var(--surface-parchment)" />
      <circle cx="74" cy="112" r="1.6" fill="var(--surface-parchment)" />
      <circle cx="48" cy="132" r="1.6" fill="var(--surface-parchment)" />
      {/* Cue card in hand */}
      <rect
        x="68"
        y="114"
        width="22"
        height="26"
        rx="3"
        transform="rotate(-8 68 114)"
        fill="var(--surface-parchment)"
        stroke="var(--ink-primary)"
        strokeWidth="2.2"
      />
      <path
        d="M74 123h10M75 129h8"
        stroke="var(--accent-terracotta)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </StickerSvg>
  );
}

/** 2. Pompadour + striped tee + raised gesturing hand */
function PompadourSpeakerCharacter({ className }: { className?: string }) {
  return (
    <StickerSvg className={className}>
      {/* Raised hand on left */}
      <path
        d="M24 114c-6-10-10-18-6-22 3-3 8 3 10 8 2-6 5-10 8-7 2 2-1 10-3 15"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Torso */}
      <path
        d="M28 148c2-36 12-54 32-54s30 18 32 54H28Z"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Horizontal stripes */}
      <path
        d="M36 112h48M33 122h54M31 132h58M30 142h60"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Head */}
      <path
        d="M46 50c0-10 6-16 14-16s14 6 14 16v18c0 9-6 16-14 16s-14-7-14-16V50Z"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Pompadour hair */}
      <path
        d="M44 50c-3-16 8-28 24-26 8 1 13 7 10 15-5-4-16-4-24 1-4 2-7 6-10 10Z"
        fill="var(--ink-primary)"
      />
      {/* Eyes & smile */}
      <circle cx="55" cy="58" r="1.7" fill="var(--ink-primary)" />
      <circle cx="67" cy="58" r="1.7" fill="var(--ink-primary)" />
      <path
        d="M57 69c3 3 7 3 10 0"
        stroke="var(--ink-primary)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </StickerSvg>
  );
}

/** 3. Bald + round glasses + mustache + blazer & open gesturing hands */
function MustacheBlazerCharacter({ className }: { className?: string }) {
  return (
    <StickerSvg className={className}>
      {/* Blazer */}
      <path
        d="M24 148c2-36 14-56 36-56s34 20 36 56H24Z"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Inner dark shirt V */}
      <path d="M48 92l12 36 12-36H48Z" fill="var(--ink-primary)" />
      {/* Head */}
      <ellipse
        cx="60"
        cy="58"
        rx="16"
        ry="19"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Side hair tufts */}
      <path
        d="M44 54c-3-2-4 4-1 7M76 54c3-2 4 4 1 7"
        stroke="var(--ink-primary)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Glasses */}
      <circle
        cx="53"
        cy="56"
        r="5.5"
        stroke="var(--ink-primary)"
        strokeWidth="2"
        fill="var(--surface-parchment)"
      />
      <circle
        cx="67"
        cy="56"
        r="5.5"
        stroke="var(--ink-primary)"
        strokeWidth="2"
        fill="var(--surface-parchment)"
      />
      <path d="M58.5 56h3" stroke="var(--ink-primary)" strokeWidth="2" />
      <circle cx="53" cy="56" r="1.4" fill="var(--ink-primary)" />
      <circle cx="67" cy="56" r="1.4" fill="var(--ink-primary)" />
      {/* Full mustache */}
      <path
        d="M50 67c3-4 17-4 20 0-3 2-7 1-10-1-3 2-7 3-10 1Z"
        fill="var(--ink-primary)"
      />
      {/* Open hand */}
      <path
        d="M84 128c8-4 15-10 18-7 2 2-3 8-8 12"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </StickerSvg>
  );
}

/** 4. Curly hair + attentive listener + olive shirt */
function CurlsListenerCharacter({ className }: { className?: string }) {
  return (
    <StickerSvg className={className}>
      {/* Back curly hair */}
      <circle cx="44" cy="58" r="14" fill="var(--ink-primary)" />
      <circle cx="76" cy="58" r="14" fill="var(--ink-primary)" />
      <circle cx="60" cy="36" r="17" fill="var(--ink-primary)" />
      {/* Torso */}
      <path
        d="M28 148c3-34 14-54 32-54s29 20 32 54H28Z"
        fill="var(--accent-olive)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Face */}
      <ellipse
        cx="60"
        cy="56"
        rx="14"
        ry="16"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Bangs */}
      <path
        d="M46 50c5-8 23-8 28 0-6-2-22-2-28 0Z"
        fill="var(--ink-primary)"
      />
      {/* Eyes & friendly smile */}
      <circle cx="54.5" cy="56" r="1.8" fill="var(--ink-primary)" />
      <circle cx="65.5" cy="56" r="1.8" fill="var(--ink-primary)" />
      <path
        d="M55 64c3 3 7 3 10 0"
        stroke="var(--ink-primary)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </StickerSvg>
  );
}

/** 5. Flat-top + dark V-neck + calm posture */
function FlattopTurtleneckCharacter({ className }: { className?: string }) {
  return (
    <StickerSvg className={className}>
      {/* Torso */}
      <path
        d="M25 148c3-36 14-56 35-56s32 20 35 56H25Z"
        fill="var(--ink-primary)"
      />
      {/* Neckline */}
      <path
        d="M49 92l11 16 11-16"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Head */}
      <rect
        x="45"
        y="38"
        width="30"
        height="40"
        rx="13"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Flat-top hair */}
      <path
        d="M44 48V34c0-3 3-5 6-5h20c3 0 6 2 6 5v14c-4-4-28-4-32 0Z"
        fill="var(--ink-primary)"
      />
      {/* Eyes & smile */}
      <circle cx="54" cy="56" r="1.7" fill="var(--ink-primary)" />
      <circle cx="66" cy="56" r="1.7" fill="var(--ink-primary)" />
      <path
        d="M56 66c3 2.5 6 2.5 9 0"
        stroke="var(--ink-primary)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </StickerSvg>
  );
}

/** 6. Wavy bob + sunglasses + striped top + engaged gesture */
function BobSunglassesCharacter({ className }: { className?: string }) {
  return (
    <StickerSvg className={className}>
      {/* Bob hair */}
      <path
        d="M36 78c0-26 10-44 24-44s24 18 24 44c0 6-4 10-8 10H44c-4 0-8-4-8-10Z"
        fill="var(--ink-primary)"
      />
      {/* Striped shirt */}
      <path
        d="M26 148c2-34 14-54 34-54s32 20 34 54H26Z"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      <path
        d="M35 110h50M32 121h56M30 132h60M28 143h64"
        stroke="var(--accent-terracotta)"
        strokeWidth="2.5"
      />
      {/* Face */}
      <ellipse
        cx="60"
        cy="58"
        rx="14"
        ry="15.5"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Sunglasses */}
      <rect x="47" y="51" width="11" height="7" rx="2.5" fill="var(--ink-primary)" />
      <rect x="62" y="51" width="11" height="7" rx="2.5" fill="var(--ink-primary)" />
      <path d="M58 54h4" stroke="var(--ink-primary)" strokeWidth="2" />
      {/* Confident grin */}
      <path
        d="M53 65h14c-1 5-13 5-14 0Z"
        fill="var(--surface-parchment)"
        stroke="var(--ink-primary)"
        strokeWidth="2"
      />
    </StickerSvg>
  );
}

/** 7. Side-part + collared jacket + open palm */
function SidepartCardiganCharacter({ className }: { className?: string }) {
  return (
    <StickerSvg className={className}>
      {/* Jacket */}
      <path
        d="M24 148c3-36 14-56 36-56s33 20 36 56H24Z"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Cardigan lapels */}
      <path
        d="M48 92l12 40M72 92l-12 40"
        stroke="var(--ink-primary)"
        strokeWidth="2.4"
      />
      {/* Head */}
      <ellipse
        cx="60"
        cy="56"
        rx="15"
        ry="18"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Side-part hair */}
      <path
        d="M44 52c0-14 8-22 18-22 10 0 16 8 15 19-6-5-19-5-26 1-2 2-5 3-7 2Z"
        fill="var(--ink-primary)"
      />
      {/* Eyes & smile */}
      <circle cx="54" cy="56" r="1.7" fill="var(--ink-primary)" />
      <circle cx="66" cy="56" r="1.7" fill="var(--ink-primary)" />
      <path
        d="M55 66c3 2.5 7 2.5 10 0"
        stroke="var(--ink-primary)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </StickerSvg>
  );
}

/** 8. Top-knot bun + glasses + warm terracotta sweater */
function TopknotGlassesCharacter({ className }: { className?: string }) {
  return (
    <StickerSvg className={className}>
      {/* Top knot */}
      <circle cx="60" cy="24" r="9" fill="var(--ink-primary)" />
      {/* Hair base */}
      <path
        d="M42 54c0-14 8-22 18-22s18 8 18 22"
        fill="var(--ink-primary)"
      />
      {/* Sweater */}
      <path
        d="M26 148c3-34 14-54 34-54s31 20 34 54H26Z"
        fill="var(--accent-terracotta)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Face */}
      <ellipse
        cx="60"
        cy="57"
        rx="14"
        ry="16"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Glasses */}
      <rect
        x="48"
        y="51"
        width="10"
        height="8"
        rx="3"
        stroke="var(--ink-primary)"
        strokeWidth="2"
        fill="var(--surface-parchment)"
      />
      <rect
        x="62"
        y="51"
        width="10"
        height="8"
        rx="3"
        stroke="var(--ink-primary)"
        strokeWidth="2"
        fill="var(--surface-parchment)"
      />
      <path d="M58 55h4" stroke="var(--ink-primary)" strokeWidth="2" />
      <circle cx="53" cy="55" r="1.3" fill="var(--ink-primary)" />
      <circle cx="67" cy="55" r="1.3" fill="var(--ink-primary)" />
      <path
        d="M56 65c2.5 2 5.5 2 8 0"
        stroke="var(--ink-primary)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </StickerSvg>
  );
}

/** 9. Spiky curls + mustache + casual tee */
function SpikyAttentiveCharacter({ className }: { className?: string }) {
  return (
    <StickerSvg className={className}>
      {/* Torso */}
      <path
        d="M27 148c3-34 14-54 33-54s30 20 33 54H27Z"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Pocket detail */}
      <path
        d="M68 116h12v12c0 3-12 3-12 0v-12Z"
        stroke="var(--ink-primary)"
        strokeWidth="2"
      />
      {/* Head */}
      <ellipse
        cx="60"
        cy="58"
        rx="15"
        ry="17"
        fill="var(--surface-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
      />
      {/* Spiky curls */}
      <path
        d="M44 50l-3-10 8 4 3-11 7 7 5-10 6 10 8-6 1 11 7-3-3 10c-8-5-27-5-33-2Z"
        fill="var(--ink-primary)"
      />
      {/* Eyes & mustache */}
      <circle cx="54" cy="57" r="1.7" fill="var(--ink-primary)" />
      <circle cx="66" cy="57" r="1.7" fill="var(--ink-primary)" />
      <path
        d="M52 67c4-3 12-3 16 0"
        stroke="var(--ink-primary)"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </StickerSvg>
  );
}

export function CrowdCharacter({
  id,
  className = "",
}: {
  id: CrowdCharacterId;
  className?: string;
}) {
  switch (id) {
    case "afro-notes":
      return <AfroNotesCharacter className={className} />;
    case "pompadour-speaker":
      return <PompadourSpeakerCharacter className={className} />;
    case "mustache-blazer":
      return <MustacheBlazerCharacter className={className} />;
    case "curls-listener":
      return <CurlsListenerCharacter className={className} />;
    case "flattop-turtleneck":
      return <FlattopTurtleneckCharacter className={className} />;
    case "bob-sunglasses":
      return <BobSunglassesCharacter className={className} />;
    case "sidepart-cardigan":
      return <SidepartCardiganCharacter className={className} />;
    case "topknot-glasses":
      return <TopknotGlassesCharacter className={className} />;
    case "spiky-attentive":
      return <SpikyAttentiveCharacter className={className} />;
  }
}
