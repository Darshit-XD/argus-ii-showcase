/**
 * Shared timing for the opening cutscene. One wall-clock timeline drives the
 * electrode constellation, the title lock-up, the iris wipe and the hand-off
 * into the hero (via `onReveal` at `revealAt`).
 */
export const CUTSCENE = {
  /** ms after mount when the first electrode lights */
  ignitionStart: 450,
  /** ms by which the 60-electrode constellation has fully lit */
  ignitionEnd: 1500,
  /** the iris begins opening over the live site */
  revealAt: 2350,
  /** the aperture has cleared the whole viewport */
  revealEnd: 3650,
  /** unmount hand-off */
  duration: 3800,
  /** short static version for `prefers-reduced-motion: reduce` */
  reducedDuration: 650,
} as const;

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
