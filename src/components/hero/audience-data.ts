export interface AudienceMember {
  id: string;
  x: number;
  y: number;
  scale: number;
  row: 1 | 2 | 3;
  tone: "olive" | "terracotta" | "charcoal" | "ochre";
  swayDelay: number;
}

export interface AudienceMoment {
  id: string;
  memberId: string;
  badge: string;
  reaction: string;
  transcript: string;
  pace: string;
  clarity: string;
}

export const SPEAKER_ORIGIN = {
  x: 112,
  y: 214,
} as const;

export const AUDIENCE_MEMBERS: AudienceMember[] = [
  // Row 1 (front-closest to speaker, larger scale)
  { id: "r1-1", x: 300, y: 158, scale: 1.04, row: 1, tone: "olive", swayDelay: 0.1 },
  { id: "r1-2", x: 332, y: 218, scale: 1.06, row: 1, tone: "terracotta", swayDelay: 0.5 },
  { id: "r1-3", x: 312, y: 282, scale: 1.04, row: 1, tone: "charcoal", swayDelay: 0.9 },

  // Row 2 (mid-amphitheater)
  { id: "r2-1", x: 412, y: 120, scale: 0.96, row: 2, tone: "ochre", swayDelay: 0.3 },
  { id: "r2-2", x: 438, y: 178, scale: 0.98, row: 2, tone: "charcoal", swayDelay: 0.7 },
  { id: "r2-3", x: 444, y: 238, scale: 0.98, row: 2, tone: "olive", swayDelay: 1.1 },
  { id: "r2-4", x: 420, y: 298, scale: 0.96, row: 2, tone: "terracotta", swayDelay: 0.4 },

  // Row 3 (upper amphitheater)
  { id: "r3-1", x: 526, y: 102, scale: 0.88, row: 3, tone: "terracotta", swayDelay: 0.6 },
  { id: "r3-2", x: 552, y: 156, scale: 0.9, row: 3, tone: "olive", swayDelay: 1.0 },
  { id: "r3-3", x: 562, y: 214, scale: 0.9, row: 3, tone: "ochre", swayDelay: 0.2 },
  { id: "r3-4", x: 550, y: 272, scale: 0.9, row: 3, tone: "charcoal", swayDelay: 0.8 },
  { id: "r3-5", x: 522, y: 324, scale: 0.88, row: 3, tone: "olive", swayDelay: 1.2 },

  // Row 4 (back gallery — subtle depth, hidden on smallest mobile if needed)
  { id: "r4-1", x: 646, y: 126, scale: 0.82, row: 3, tone: "charcoal", swayDelay: 0.45 },
  { id: "r4-2", x: 668, y: 184, scale: 0.82, row: 3, tone: "terracotta", swayDelay: 0.95 },
  { id: "r4-3", x: 668, y: 244, scale: 0.82, row: 3, tone: "olive", swayDelay: 0.25 },
  { id: "r4-4", x: 644, y: 300, scale: 0.82, row: 3, tone: "ochre", swayDelay: 0.75 },
];

/**
 * Wide amphitheater audience arrangement for the Final CTA background,
 * framing the centered foreground call-to-action on both left and right flanks.
 */
export const CTA_AUDIENCE_MEMBERS: AudienceMember[] = [
  // Left flank (front to back)
  { id: "cta-l1", x: 64, y: 268, scale: 1.08, row: 1, tone: "olive", swayDelay: 0.1 },
  { id: "cta-l2", x: 118, y: 242, scale: 1.0, row: 1, tone: "terracotta", swayDelay: 0.55 },
  { id: "cta-l3", x: 88, y: 196, scale: 0.92, row: 2, tone: "charcoal", swayDelay: 0.9 },
  { id: "cta-l4", x: 152, y: 176, scale: 0.88, row: 2, tone: "ochre", swayDelay: 0.35 },
  { id: "cta-l5", x: 176, y: 282, scale: 1.02, row: 1, tone: "charcoal", swayDelay: 1.15 },
  { id: "cta-l6", x: 46, y: 146, scale: 0.84, row: 3, tone: "olive", swayDelay: 0.7 },

  // Right flank (front to back)
  { id: "cta-r1", x: 736, y: 268, scale: 1.08, row: 1, tone: "terracotta", swayDelay: 0.25 },
  { id: "cta-r2", x: 682, y: 242, scale: 1.0, row: 1, tone: "olive", swayDelay: 0.8 },
  { id: "cta-r3", x: 712, y: 196, scale: 0.92, row: 2, tone: "ochre", swayDelay: 0.45 },
  { id: "cta-r4", x: 648, y: 176, scale: 0.88, row: 2, tone: "charcoal", swayDelay: 1.05 },
  { id: "cta-r5", x: 624, y: 282, scale: 1.02, row: 1, tone: "ochre", swayDelay: 0.6 },
  { id: "cta-r6", x: 754, y: 146, scale: 0.84, row: 3, tone: "terracotta", swayDelay: 0.15 },

  // Subtle lower-gallery silhouettes across the bottom edge
  { id: "cta-b1", x: 256, y: 298, scale: 0.9, row: 3, tone: "olive", swayDelay: 0.4 },
  { id: "cta-b2", x: 344, y: 306, scale: 0.86, row: 3, tone: "charcoal", swayDelay: 0.95 },
  { id: "cta-b3", x: 456, y: 306, scale: 0.86, row: 3, tone: "terracotta", swayDelay: 0.3 },
  { id: "cta-b4", x: 544, y: 298, scale: 0.9, row: 3, tone: "ochre", swayDelay: 0.85 },
];

export const AUDIENCE_MOMENTS: AudienceMoment[] = [
  {
    id: "moment-qa",
    memberId: "r2-2",
    badge: "LIVE Q&A",
    reaction: "Audience Q: How does this scale?",
    transcript: "Let's look at what happens when clarity meets conviction.",
    pace: "132 WPM",
    clarity: "95% Clarity",
  },
  {
    id: "moment-delivery",
    memberId: "r1-2",
    badge: "DELIVERY",
    reaction: "Engaged · Leaning in",
    transcript: "Pause for two beats before your core takeaway.",
    pace: "126 WPM",
    clarity: "Strong Pause",
  },
  {
    id: "moment-judge",
    memberId: "r3-3",
    badge: "JUDGING",
    reaction: "Judge Note: Compelling hook",
    transcript: "Every room remembers how you open and how you close.",
    pace: "138 WPM",
    clarity: "High Presence",
  },
  {
    id: "moment-sim",
    memberId: "r2-4",
    badge: "SIMULATION",
    reaction: "Audience Q: Can we see the data?",
    transcript: "Our pilot cut prep time in half across three teams.",
    pace: "134 WPM",
    clarity: "Zero Fillers",
  },
];
