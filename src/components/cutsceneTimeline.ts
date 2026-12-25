/**
 * Shared timing for the opening cutscene. One wall-clock timeline drives the
 * canvas phosphene field, the kinetic typography, the iris wipe and the
 * hand-off into the hero (via `onReveal` at `revealAt`).
 */
export const CUTSCENE = {
  /** milliseconds since mount when each act's word enters */
  phases: [0, 1000, 2150] as const,
  /** electrode ignition window */
  ignitionStart: 720,
  ignitionEnd: 1860,
  /** the iris begins opening over the live site */
  revealAt: 2550,
  /** the aperture has cleared the whole viewport */
  revealEnd: 4150,
  /** unmount hand-off */
  duration: 4400,
  /** short static version for `prefers-reduced-motion: reduce` */
  reducedDuration: 650,
} as const;

export const CUTSCENE_PHASES = [
  {
    kicker: 'CAPTURE',
    word: 'LIGHT',
    caption: 'Captured through the glasses-mounted camera.',
  },
  {
    kicker: 'TRANSLATE',
    word: 'SIGNAL',
    caption: 'Translated into patterns of stimulation across 60 electrodes.',
  },
  {
    kicker: 'PERCEIVE',
    word: 'PERSPECTIVE',
    caption: 'Engineering a new perspective on the visual world.',
  },
] as const;

export function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function smooth01(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t: number) {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(t: number) {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}
