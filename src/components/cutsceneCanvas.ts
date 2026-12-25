import { CUTSCENE, clamp01, easeOutCubic, smooth01 } from './cutsceneTimeline';

/**
 * Canvas renderer for the opening cutscene.
 *
 * The scene is a stylised phosphene / electrode field printed on the site's
 * light paper palette: 60 electrodes arranged in the Argus II 6 × 10 layout
 * ignite outward from the centre inside a slowly rotating instrument reticle,
 * with soft multi-colour washes underneath. It is drawn in 2D over the live
 * page so the iris reveal can open through to the WebGL hero and aurora.
 */

export interface CutsceneFrame {
  /** wall-clock seconds since the cutscene mounted */
  time: number;
  /** 0 before the reveal, then 0 → 1 while the iris opens */
  revealP: number;
  /** current aperture radius in CSS pixels (0 before the reveal) */
  irisRadius: number;
  /** cursor parallax in [-1, 1] */
  pointerX: number;
  pointerY: number;
}
export interface CutsceneRenderer {
  resize(): void;
  /** Draws one frame and returns how many electrodes are online (0 → 60). */
  draw(frame: CutsceneFrame): number;
  destroy(): void;
}

const TAU = Math.PI * 2;

/** Phosphene palette, sampled from the site's light editorial colours. */
const TONES = [
  { rgb: '37, 99, 235', solid: '#2563eb' }, // cobalt
  { rgb: '13, 148, 136', solid: '#0d9488' }, // teal
  { rgb: '122, 92, 230', solid: '#7a5ce6' }, // violet
  { rgb: '224, 97, 76', solid: '#e0614c' }, // coral
  { rgb: '199, 136, 28', solid: '#c7881c' }, // amber
] as const;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeGlowSprite(rgb: string) {
  const size = 96;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g2 = c.getContext('2d')!;
  const g = g2.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, `rgba(${rgb}, 0.95)`);
  g.addColorStop(0.18, `rgba(${rgb}, 0.6)`);
  g.addColorStop(0.36, `rgba(${rgb}, 0.3)`);
  g.addColorStop(0.62, `rgba(${rgb}, 0.1)`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  g2.fillStyle = g;
  g2.fillRect(0, 0, size, size);
  return c;
}

/** Weighted picks: mostly cobalt, with teal / violet / coral / amber accents. */
function pickTone(r: number) {
  return r < 0.5 ? 0 : r < 0.7 ? 1 : r < 0.84 ? 2 : r < 0.94 ? 3 : 4;
}

interface Electrode {
  /** offsets from the array centre in CSS pixels (rebuilt on resize) */
  x: number;
  y: number;
  start: number;
  phase: number;
  tone: number;
  row: number;
  col: number;
}

interface Mote {
  x: number;
  y: number;
  z: number;
  rise: number;
  drift: number;
  size: number;
  phase: number;
  tw: number;
  sway: number;
  tone: number;
}

function buildElectrodes(): Electrode[] {
  const rnd = mulberry32(20241107);
  const items: { row: number; col: number; nx: number; ny: number; key: number }[] = [];
  const COLS = 10;
  const ROWS = 6;
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const nx = (col - (COLS - 1) / 2) / ((COLS - 1) / 2); // -1 → 1
      const ny = (row - (ROWS - 1) / 2) / ((ROWS - 1) / 2); // -1 → 1
      const ang = (Math.atan2(ny, nx) + Math.PI) / TAU;
      // centre-out ignition with a gentle spiral so the wave feels organic
      const dist = Math.hypot(nx * 0.92, ny * 1.08);
      items.push({ row, col, nx, ny, key: dist + ang * 0.13 + rnd() * 0.03 });
    }
  }
  items.sort((a, b) => a.key - b.key);

  const startAt = CUTSCENE.ignitionStart / 1000;
  const settleAt = (CUTSCENE.ignitionEnd - 240) / 1000;
  return items.map((it, i) => {
    const r = rnd();
    return {
      x: 0,
      y: 0,
      start: startAt + (i / (items.length - 1)) * (settleAt - startAt) + (rnd() - 0.5) * 0.04,
      phase: rnd() * TAU,
      tone: pickTone(r),
      row: it.row,
      col: it.col,
    };
  });
}

function buildMotes(): Mote[] {
  const rnd = mulberry32(9031);
  const motes: Mote[] = [];
  const count = 60;
  for (let i = 0; i < count; i++) {
    const r = rnd();
    motes.push({
      x: rnd(),
      y: rnd(),
      z: 0.35 + rnd() * 0.9,
      rise: 0.006 + rnd() * 0.014,
      drift: (rnd() - 0.5) * 0.007,
      size: 0.5 + rnd() * 1.1,
      phase: rnd() * TAU,
      tw: 0.7 + rnd() * 1.9,
      sway: 0.25 + rnd() * 0.5,
      tone: pickTone(r),
    });
  }
  return motes;
}

export function createCutsceneRenderer(canvas: HTMLCanvasElement, root: HTMLElement): CutsceneRenderer {
  const ctx = canvas.getContext('2d', { alpha: true })!;
  const sprites = TONES.map((tone) => makeGlowSprite(tone.rgb));
  const electrodes = buildElectrodes();
  const motes = buildMotes();

  let w = 0;
  let h = 0;
  let dpr = 1;
  let cx = 0;
  let cy = 0;
  let R = 120;
  const grid: Electrode[][] = Array.from({ length: 6 }, () => Array<Electrode>(10));
  for (const e of electrodes) grid[e.row][e.col] = e;

  function readLayout() {
    const rect = root.getBoundingClientRect();
    w = Math.max(1, Math.round(rect.width || window.innerWidth));
    h = Math.max(1, Math.round(rect.height || window.innerHeight));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    const cs = getComputedStyle(root);
    const cxPct = parseFloat(cs.getPropertyValue('--cutscene-cx'));
    const cyPct = parseFloat(cs.getPropertyValue('--cutscene-cy'));
    cx = w * ((Number.isFinite(cxPct) ? cxPct : 50) / 100);
    cy = h * ((Number.isFinite(cyPct) ? cyPct : 54) / 100);

    const compactLandscape = w > h && h <= 640;
    const portraitCompact = !compactLandscape && w <= 640;
    if (compactLandscape) {
      R = Math.max(56, Math.min(h * 0.2, w * 0.16, 108));
    } else if (portraitCompact) {
      R = Math.max(84, Math.min(w * 0.29, h * 0.2, 132));
    } else {
      R = Math.max(92, Math.min(w * 0.3, h * 0.195, 166, Math.max(131, h * 0.168)));
    }

    for (const e of electrodes) {
      e.x = (e.col - 4.5) * R * 0.16;
      e.y = (e.row - 2.5) * R * 0.15;
    }
  }

  function wash(x: number, y: number, radius: number, rgb: string, alpha: number) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    g.addColorStop(0.5, `rgba(${rgb}, ${alpha * 0.38})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }

  function draw(frame: CutsceneFrame): number {
    if (!w || !h) readLayout();
    const { time: t, revealP, irisRadius, pointerX: px, pointerY: py } = frame;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';

    const appear = smooth01(0, 0.8, t);
    const driftX = Math.sin(t * 0.17) * R * 0.14;
    const driftY = Math.cos(t * 0.13) * R * 0.1;
    const reach = Math.max(w, h);

    // ---- ambient colour washes -------------------------------------------
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    wash(
      cx + driftX + px * 26,
      cy - R * 0.9 + driftY + py * 18,
      reach * 0.58,
      '37, 99, 235',
      0.2 * appear,
    );
    wash(
      cx + R * 2.1 - driftX * 0.7 + px * 14,
      cy + R * 0.7 + driftY * 0.8,
      reach * 0.5,
      '13, 148, 136',
      (0.16 + 0.04 * Math.sin(t * 0.5)) * appear,
    );
    wash(
      cx - R * 2.2 + driftY * 0.6,
      cy - R * 0.8 - driftX * 0.4 + py * 10,
      reach * 0.46,
      '122, 92, 230',
      0.15 * appear,
    );
    wash(
      cx + R * 0.5,
      cy + R * 2.5,
      reach * 0.42,
      '224, 97, 76',
      0.14 * appear,
    );
    wash(
      cx - R * 1.3 + driftX * 0.5,
      cy + R * 2.0,
      reach * 0.32,
      '199, 136, 28',
      0.1 * appear,
    );
    ctx.restore();

    // ---- drifting coloured dust (phosphene motes) -------------------------
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    for (const m of motes) {
      let mx = (m.x + t * m.drift + Math.sin(t * m.sway + m.phase) * 0.011 + px * m.z * 0.016) % 1;
      if (mx < 0) mx += 1;
      let my = (m.y - t * m.rise) % 1;
      if (my < 0) my += 1;
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * m.tw + m.phase));
      const size = m.size * (7 + 15 * m.z);
      const alpha = twinkle * 0.42 * appear * (0.3 + 0.7 * m.z);
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprites[m.tone], mx * w - size / 2, my * h - size / 2, size, size);
    }
    ctx.restore();

    // ---- instrument reticle + electrode array ----------------------------
    const revealFade = 1 - smooth01(0.05, 0.55, revealP);
    ctx.save();
    ctx.translate(cx, cy);
    const scaleIn = 0.9 + 0.1 * easeOutCubic(appear);
    ctx.scale(scaleIn, scaleIn);

    // outer tick ring (slow clockwise rotation)
    ctx.save();
    ctx.rotate(t * 0.032);
    for (let i = 0; i < 84; i++) {
      const a = (i / 84) * TAU;
      const major = i % 7 === 0;
      const r0 = R * (major ? 1.49 : 1.5);
      const r1 = R * (major ? 1.575 : 1.545);
      ctx.strokeStyle = major
        ? `rgba(37, 99, 235, ${0.5 * appear * revealFade})`
        : `rgba(34, 54, 78, ${0.24 * appear * revealFade})`;
      ctx.lineWidth = major ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();

    // orbiting long arcs — one per palette colour
    const arcs: [number, number, number, number, number, number][] = [
      // radius × R, start angle, span, line width, alpha, tone
      [1.575, -0.55 + t * 0.075, 1.08, 2, 0.6, 0],
      [1.575, 0.92 - t * 0.055, 0.4, 1.6, 0.55, 1],
      [1.575, 2.16 + t * 0.045, 0.56, 1.8, 0.5, 2],
      [0.995, -t * 0.06, 1.15, 1.6, 0.55, 3],
      [0.995, 1.5 - t * 0.045, 0.78, 1.4, 0.45, 4],
    ];
    for (const [rm, a0, len, lw, alpha, tone] of arcs) {
      ctx.strokeStyle = `rgba(${TONES[tone].rgb}, ${alpha * appear * revealFade})`;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(0, 0, R * rm, a0, a0 + len);
      ctx.stroke();
    }

    // inner dashed ring
    ctx.save();
    ctx.rotate(-t * 0.02);
    ctx.setLineDash([1.5, 6.5]);
    ctx.strokeStyle = `rgba(34, 54, 78, ${0.28 * appear * revealFade})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, R * 1.02, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // cardinal markers in four different colours
    for (let i = 0; i < 4; i++) {
      const a = i * (Math.PI / 2) + Math.PI / 2;
      const rr = R * 1.575;
      ctx.save();
      ctx.translate(Math.cos(a) * rr, Math.sin(a) * rr);
      ctx.rotate(a);
      ctx.fillStyle = `rgba(${TONES[i].rgb}, ${0.8 * appear * revealFade})`;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(0, 2.6);
      ctx.lineTo(-6, 0);
      ctx.lineTo(0, -2.6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // centre crosshair (very faint — sits behind the array)
    ctx.strokeStyle = `rgba(34, 54, 78, ${0.14 * appear * revealFade})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-R * 0.9, 0);
    ctx.lineTo(R * 0.9, 0);
    ctx.moveTo(0, -R * 0.62);
    ctx.lineTo(0, R * 0.62);
    ctx.stroke();

    // ---- array field ------------------------------------------------------
    const actOf = (e: Electrode) => smooth01(e.start - 0.02, e.start + 0.24, t);
    const climax = 1 + 0.42 * Math.exp(-Math.pow((t - 2.05) / 0.2, 2));
    let online = 0;

    // neighbour links between ignited electrodes, tinted by grid position
    ctx.save();
    ctx.lineWidth = 1;
    const linkAlpha = (a: number, b: number, col: number, row: number) => {
      const m = Math.min(a, b);
      if (m <= 0.01) return 0;
      return m * appear * revealFade * (0.16 + 0.06 * Math.sin(t * 1.7 + col * 0.68 + row * 0.52));
    };
    for (const e of electrodes) {
      const a = actOf(e);
      if (e.col < 9) {
        const right = grid[e.row][e.col + 1];
        const al = linkAlpha(a, actOf(right), e.col, e.row);
        if (al > 0.004) {
          ctx.strokeStyle = `rgba(${TONES[(e.row + e.col) % TONES.length].rgb}, ${al})`;
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(right.x, right.y);
          ctx.stroke();
        }
      }
      if (e.row < 5) {
        const down = grid[e.row + 1][e.col];
        const al = linkAlpha(a, actOf(down), e.col, e.row);
        if (al > 0.004) {
          ctx.strokeStyle = `rgba(${TONES[(e.row + e.col + 2) % TONES.length].rgb}, ${al})`;
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(down.x, down.y);
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    // ignition sweep ring running outward across the array
    const sweep = clamp01((t - (CUTSCENE.ignitionStart / 1000 - 0.06)) / 1.32);
    if (sweep > 0 && sweep < 1) {
      const sr = R * (0.25 + 2.05 * sweep);
      const sa = Math.sin(Math.PI * sweep) * 0.32 * appear * revealFade;
      ctx.strokeStyle = `rgba(37, 99, 235, ${sa})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, sr, 0, TAU);
      ctx.stroke();
    }

    // completion pulse rings (cobalt, then violet)
    for (let k = 0; k < 2; k++) {
      const c = (t - 2.0 - k * 0.13) / 0.62;
      if (c > 0 && c < 1) {
        const rr = R * (1.1 + c * 0.85 + k * 0.12);
        const alpha = Math.pow(1 - c, 2) * (0.5 - k * 0.18) * appear * revealFade;
        ctx.strokeStyle = `rgba(${TONES[k === 0 ? 0 : 2].rgb}, ${alpha})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, TAU);
        ctx.stroke();
      }
    }

    // inactive electrodes first
    const baseDot = Math.max(1.6, R * 0.013);
    ctx.fillStyle = `rgba(34, 54, 78, ${0.2 * appear * revealFade})`;
    for (const e of electrodes) {
      if (actOf(e) > 0.02) continue;
      ctx.beginPath();
      ctx.arc(e.x, e.y, baseDot, 0, TAU);
      ctx.fill();
    }

    // live electrodes — coloured halos first, then beads on top
    ctx.save();
    for (const e of electrodes) {
      const a = actOf(e);
      if (a <= 0.02) continue;
      online++;
      const age = t - e.start;
      const pop = Math.sin(Math.PI * clamp01(age / 0.46));
      const breath = 0.86 + 0.14 * Math.sin(t * 2.15 + e.phase);
      const glowSize = R * 0.28 * (0.72 + 0.28 * a) * breath * climax * (1 + 0.34 * pop);
      ctx.globalAlpha = 0.55 * a * appear * revealFade;
      ctx.drawImage(sprites[e.tone], e.x - glowSize / 2, e.y - glowSize / 2, glowSize, glowSize);
    }

    for (const e of electrodes) {
      const a = actOf(e);
      if (a <= 0.02) continue;
      const age = t - e.start;
      const pop = Math.sin(Math.PI * clamp01(age / 0.46));
      const rgb = TONES[e.tone].rgb;

      // expanding ring right at ignition
      if (age < 0.5) {
        const u = clamp01(age / 0.5);
        ctx.globalAlpha = (1 - u) * 0.6 * appear;
        ctx.strokeStyle = `rgba(${rgb}, 0.9)`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, R * 0.022 + u * R * 0.12, 0, TAU);
        ctx.stroke();
      }

      // solid bead + specular highlight
      const dot = baseDot * (0.9 + 0.5 * a + 0.42 * pop);
      ctx.globalAlpha = (0.74 + 0.26 * a) * appear * revealFade;
      ctx.fillStyle = TONES[e.tone].solid;
      ctx.beginPath();
      ctx.arc(e.x, e.y, dot, 0, TAU);
      ctx.fill();

      ctx.globalAlpha = 0.82 * appear * revealFade;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.beginPath();
      ctx.arc(e.x - dot * 0.3, e.y - dot * 0.32, dot * 0.34, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore(); // reticle group

    // ---- iris reveal: soft bloom + light rays spilling past the rim -------
    if (revealP > 0 && revealP < 1 && irisRadius > 0) {
      const fade =
        Math.pow(1 - revealP, 0.7) * (0.45 + 0.55 * smooth01(0, 0.1, revealP));
      ctx.save();
      ctx.translate(cx, cy);

      const haloR = irisRadius + R * 1.35;
      const inner = clamp01(irisRadius / haloR);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, haloR);
      g.addColorStop(0, 'rgba(255, 255, 255, 0)');
      g.addColorStop(Math.max(0, inner - 0.004), 'rgba(255, 255, 255, 0)');
      g.addColorStop(inner, `rgba(255, 255, 255, ${0.95 * fade})`);
      g.addColorStop(Math.min(1, inner + 0.014), `rgba(255, 255, 255, ${0.72 * fade})`);
      g.addColorStop(Math.min(1, inner + 0.055), `rgba(37, 99, 235, ${0.36 * fade})`);
      g.addColorStop(Math.min(1, inner + 0.15), `rgba(122, 92, 230, ${0.22 * fade})`);
      g.addColorStop(Math.min(1, inner + 0.3), `rgba(13, 148, 136, ${0.13 * fade})`);
      g.addColorStop(1, 'rgba(13, 148, 136, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, TAU);
      ctx.fill();

      // light rays breaking past the rim
      const rayFade = fade * smooth01(0.02, 0.2, revealP);
      for (let i = 0; i < 36; i++) {
        const seed = Math.sin((i + 1) * 12.9898) * 43758.5453;
        const frac = seed - Math.floor(seed);
        const seed2 = Math.sin((i + 1) * 78.233) * 12543.123;
        const frac2 = seed2 - Math.floor(seed2);
        const a = (i / 36) * TAU + frac * 0.2;
        const len = R * (0.7 + frac2 * 2.1) * (0.4 + 0.6 * revealP);
        const rgb = TONES[i % TONES.length].rgb;
        const x0 = Math.cos(a) * (irisRadius + 1);
        const y0 = Math.sin(a) * (irisRadius + 1);
        const x1 = Math.cos(a) * (irisRadius + 1 + len);
        const y1 = Math.sin(a) * (irisRadius + 1 + len);
        const grad = ctx.createLinearGradient(x0, y0, x1, y1);
        grad.addColorStop(0, `rgba(${rgb}, ${0.55 * rayFade})`);
        grad.addColorStop(0.35, `rgba(${rgb}, ${0.22 * rayFade})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = i % 6 === 0 ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      ctx.restore();
    }

    return online;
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
