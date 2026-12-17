export interface TourBeat {
  id: string;
  label: string;
  line: string;
  // Normalized full-image focus coordinates (0..1), measured against the 941x1672 portrait
  u: number;
  v: number;
  // Normalized feature bounding span for adaptive desktop/mobile framing
  spanU: number;
  spanV: number;
  // Desired viewport coverage (desktop / narrow portrait)
  fillW: number;
  fillH: number;
  // Screen vertical anchor (0..1) keeping the feature framed cleanly above the lower-third caption
  anchorY: number;
  duration: number; // seconds
  blinkAt?: number; // optional soft blink offset in seconds after beat starts
  isFinale?: boolean;
  // Soft-feathered real-photo reveal ellipse in normalized full-image coordinates (feature + surrounding halo)
  revealRx: number;
  revealRy: number;
  revealInner: number; // 0..1 inner radius where real photo is at full opacity before feathering back into phrases
}

// Timing anchors (in seconds) after the swirling circular phrase assembly completes
export const POST_ASSEMBLE_BREATH = 0.85;
export const PULLBACK_DURATION = 1.6;

export const TOUR_BEATS: readonly TourBeat[] = [
  {
    id: 'eyes',
    label: 'Her Eyes',
    line: 'Two quiet nights holding all the warmth of dawn — even a hundred and seventeen apologies soften the moment they look back.',
    u: 0.496,
    v: 0.409,
    spanU: 0.56,
    spanV: 0.14,
    fillW: 0.72,
    fillH: 0.44,
    anchorY: 0.42,
    duration: 4.3,
    blinkAt: 1.5,
    revealRx: 0.34,
    revealRy: 0.105,
    revealInner: 0.42,
  },
  {
    id: 'bindi-tika',
    label: 'The Bindi & Tika',
    line: 'A single drop of midnight beneath a bloom of tiny colors — every shade turns gentler the instant it chooses her forehead.',
    u: 0.491,
    v: 0.312,
    spanU: 0.24,
    spanV: 0.14,
    fillW: 0.56,
    fillH: 0.52,
    anchorY: 0.42,
    duration: 3.9,
    revealRx: 0.19,
    revealRy: 0.105,
    revealInner: 0.42,
  },
  {
    id: 'warmth',
    label: 'Her Warmth',
    line: 'Soft-scattered stars kissed lightly across her cheek — proof that even the quietest details on her were painted with love.',
    u: 0.335,
    v: 0.515,
    spanU: 0.28,
    spanV: 0.16,
    fillW: 0.58,
    fillH: 0.48,
    anchorY: 0.42,
    duration: 3.7,
    revealRx: 0.20,
    revealRy: 0.11,
    revealInner: 0.40,
  },
  {
    id: 'smile',
    label: 'Her Smile',
    line: 'A gentle curve that turns ordinary air into stillness — the one quiet mercy I would cross every language just to see again.',
    u: 0.502,
    v: 0.574,
    spanU: 0.36,
    spanV: 0.12,
    fillW: 0.62,
    fillH: 0.44,
    anchorY: 0.43,
    duration: 4.0,
    revealRx: 0.27,
    revealRy: 0.10,
    revealInner: 0.42,
  },
  {
    id: 'hibiscus',
    label: 'The Hibiscus',
    line: 'Resting behind her ear like a whispered verse of velvet and crimson — it spent its whole life learning how to bloom, only to discover that beside her, even the rarest flower learns how to blush.',
    u: 0.124,
    v: 0.402,
    spanU: 0.24,
    spanV: 0.18,
    fillW: 0.58,
    fillH: 0.62,
    anchorY: 0.42,
    duration: 5.5,
    isFinale: true,
    revealRx: 0.20,
    revealRy: 0.145,
    revealInner: 0.44,
  },
];

export const TOUR_TOTAL_DURATION = TOUR_BEATS.reduce((acc, b) => acc + b.duration, 0);

export function getIntroTotalDuration(assembleDur: number): number {
  return assembleDur + POST_ASSEMBLE_BREATH + TOUR_TOTAL_DURATION + PULLBACK_DURATION;
}
