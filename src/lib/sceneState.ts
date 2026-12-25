export type Zone = 'hero' | 'tech' | 'exploded' | 'how' | 'specs' | 'details';

/**
 * Mutable, frame-rate friendly state shared between DOM scroll triggers and
 * the WebGL scene. Keeping this outside React avoids re-rendering the tree on
 * every scroll tick.
 */
export const scene = {
  zone: 'hero' as Zone,
  ready: false,
  reducedMotion: false,
  mobile: false,
  /** 0 → 1 while the hero scrolls out of view */
  heroExit: 0,
  /** 0 → 1 across the pinned technology story */
  tech: 0,
  /** 0 → 1 while the exploded section slides over the viewport */
  explodedEnter: 0,
  /** 0 → 1 while the exploded section is pinned */
  explodedP: 0,
  /** true while the visitor can orbit the exploded model */
  orbit: false,
  /** 0 → 1 across the pinned product-detail gallery */
  details: 0,
  /** 0 → 1 while the closing section slides over the viewport */
  finalEnter: 0,
  pointerX: 0,
  pointerY: 0,
};

/** Orbit controls owned by the viewer, read by the scene render loop */
export const orbit = {
  azimuth: 0,
  elevation: 0,
  radiusScale: 1,
  dragging: false,
  lastInteraction: 0,
  /** set by Rig when it (re)initialises orbit camera */
  reset: false,
};

/**
 * Closing 360° overview: offsets applied on top of the final glasses framing.
 * `azimuth` accumulates the idle turntable spin as well as cursor drags, so
 * grabbing the model never makes it jump.
 */
export const overviewOrbit = {
  azimuth: 0,
  elevation: 0,
  dragging: false,
  lastInteraction: 0,
  reset: false,
};

export function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function smootherstep(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** Frame-rate independent exponential damping */
export function damp(current: number, target: number, lambda: number, dt: number) {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

/** Smooth bell curve, 1 at center */
export function bell(x: number, center: number, width: number) {
  const d = (x - center) / width;
  return Math.exp(-d * d);
}

export function lerp3(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
