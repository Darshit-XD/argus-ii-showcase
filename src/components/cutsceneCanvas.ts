import { CUTSCENE, clamp01, easeOutCubic, smooth01 } from './cutsceneTimeline';

/**
 * Canvas renderer for the opening cutscene.
 *
 * A single, quiet motif: the Argus II 6 × 10 electrode array as 60 cobalt
 * beads on the light paper palette. A diagonal wave lights them from left to
 * right, each bead popping with a soft halo, then the whole constellation
 * settles and waits for the iris to open onto the live page.
 */

export interface CutsceneFrame {
  /** wall-clock seconds since the cutscene mounted */
  time: number;
}
export interface CutsceneRenderer {
  resize(): void;
  draw(frame: CutsceneFrame): void;
  destroy(): void;
}

const TAU = Math.PI * 2;
const COLS = 10;
const ROWS = 6;

function makeGlowSprite() {
  const size = 96;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g2 = c.getContext('2d')!;
  const g = g2.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(37, 99, 235, 0.9)');
  g.addColorStop(0.22, 'rgba(37, 99, 235, 0.5)');
  g.addColorStop(0.5, 'rgba(37, 99, 235, 0.16)');
  g.addColorStop(1, 'rgba(37, 99, 235, 0)');
  g2.fillStyle = g;
  g2.fillRect(0, 0, size, size);
  return c;
}

interface Dot {
  x: number;
  y: number;
  /** seconds since mount when this electrode starts to light */
  start: number;
  phase: number;
}

export function createCutsceneRenderer(canvas: HTMLCanvasElement): CutsceneRenderer {
  const ctx = canvas.getContext('2d', { alpha: true })!;
  const sprite = makeGlowSprite();
  const dots: Dot[] = [];

  const windowSec = (CUTSCENE.ignitionEnd - CUTSCENE.ignitionStart) / 1000;
  const startBase = CUTSCENE.ignitionStart / 1000;

  let w = 0;
  let h = 0;
  let dpr = 1;
  /** horizontal pitch between electrodes, CSS px */
  let unit = 32;
  let cx = 0;
  let cy = 0;

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      // Diagonal wave: columns lead, rows trail slightly.
      const order = (col / (COLS - 1)) * 0.82 + (row / (ROWS - 1)) * 0.18;
      dots.push({
        x: 0,
        y: 0,
        start: startBase + order * windowSec * 0.9,
        phase: row * 0.7 + col * 0.45,
      });
    }
  }

  function readLayout() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, Math.round(rect.width || 360));
    h = Math.max(1, Math.round(rect.height || 180));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    unit = Math.min((w * 0.84) / (COLS - 1), (h * 0.78) / ((ROWS - 1) * 0.84));
    const px = unit;
    const py = unit * 0.84;
    cx = w / 2;
    cy = h / 2;

    let i = 0;
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const d = dots[i++];
        d.x = cx + (col - (COLS - 1) / 2) * px;
        d.y = cy + (row - (ROWS - 1) / 2) * py;
      }
    }
  }

  function draw(frame: CutsceneFrame) {
    if (!w || !h) readLayout();
    const t = frame.time;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const appear = smooth01(0, 0.45, t);
    if (appear <= 0) return;

    const settle = Math.exp(-Math.pow((t - CUTSCENE.ignitionEnd / 1000) / 0.24, 2));
    const breathe = 0.5 + 0.5 * Math.sin(t * 1.9);
    const scale = 0.965 + 0.035 * easeOutCubic(appear);
    const dotR = Math.max(2.2, unit * 0.1);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);

    // resting beads (quiet slate before the wave arrives)
    ctx.fillStyle = `rgba(34, 54, 78, ${(0.16 * appear).toFixed(3)})`;
    for (const d of dots) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, dotR * 0.82, 0, TAU);
      ctx.fill();
    }

    // soft cobalt halos on lit beads
    for (const d of dots) {
      const a = smooth01(d.start, d.start + 0.34, t);
      if (a <= 0.01) continue;
      const halo = dotR * (8.2 + 0.5 * breathe + 1.5 * settle) * (0.86 + 0.14 * a);
      ctx.globalAlpha = clamp01((0.44 * a + 0.1 * settle) * (0.9 + 0.1 * breathe) * appear);
      ctx.drawImage(sprite, d.x - halo / 2, d.y - halo / 2, halo, halo);
    }
    ctx.globalAlpha = 1;

    // beads + specular highlight
    for (const d of dots) {
      const a = smooth01(d.start, d.start + 0.34, t);
      if (a <= 0.01) continue;
      const age = t - d.start;
      const pop = Math.sin(Math.PI * clamp01(age / 0.5));
      const r = dotR * (0.82 + 0.3 * a + 0.28 * pop);
      ctx.fillStyle = `rgba(37, 99, 235, ${(0.92 * a * appear).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.7 * a * appear).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(d.x - r * 0.3, d.y - r * 0.32, r * 0.34, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  readLayout();
  return {
    resize: readLayout,
    draw,
    destroy() {
      // Nothing to dispose beyond the canvas itself; kept for symmetry.
    },
  };
}
