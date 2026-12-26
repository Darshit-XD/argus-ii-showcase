/**
 * Closing 360° showcase layout.
 *
 * The closing section presents the whole Argus II system as one 3D
 * constellation: the glasses, the body-worn video processing unit and the
 * 6 × 10 electrode implant. The composition is planned in CSS pixels from the
 * live closing lock-up (the free band between the top controls and the
 * headline) and converted to world units through the resting closing camera's
 * visible width — so the trio fits on desktop rows, portrait stacks and short
 * landscape phones alike, and the camera tilt pivot lands on the band centre.
 */
import { clamp } from '../lib/sceneState';
import { CLOSING_VIEW, COMPACT_BREAKPOINT, closingVisibleWidth, type V3 } from './camera';

export type ClosingPart = 'glasses' | 'vpu' | 'implant';

/**
 * Apparent silhouette size (pivot-plane world units, resting orientation) of
 * each model; measured by projecting the rendered meshes at rest. Slots are
 * sized against these so every component fills its planned box exactly.
 */
export const CLOSING_NATIVE = {
  glasses: { w: 5.35, h: 1.98 },
  vpu: { w: 1.29, h: 1.96 },
  implant: { w: 3.14, h: 1.56 },
} as const;

/** Visual centres of each model in its own local space (spin / placement centring). */
export const CLOSING_CENTRE: Record<ClosingPart, V3> = {
  glasses: [0.08, 0.1, -1.57],
  vpu: [0.006, 0.085, -0.04],
  implant: [0.285, 0.02, 0.06],
};

export interface ClosingSlot {
  /** slot centre relative to the orbit pivot on the camera-facing plane, px (+x right, +y down) */
  x: number;
  y: number;
  /** apparent slot bounding box at the pivot plane, px */
  w: number;
  h: number;
  /** same slot, converted to world units (+y up) and placed on the pivot plane */
  xW: number;
  yW: number;
  zW: number;
  wW: number;
  hW: number;
}

export interface ClosingPlan {
  /** how far (fraction of viewport height) the pivot sits above the centre */
  lift: number;
  stack: boolean;
  /** world units per CSS pixel at the pivot plane */
  wpp: number;
  items: Record<ClosingPart, ClosingSlot>;
}

/* ---- composition ratios ------------------------------------------------ */

const AG = CLOSING_NATIVE.glasses.w / CLOSING_NATIVE.glasses.h;
const AV = CLOSING_NATIVE.vpu.w / CLOSING_NATIVE.vpu.h;
const AI = CLOSING_NATIVE.implant.w / CLOSING_NATIVE.implant.h;

// Row (desktop / landscape): [implant] gap [glasses] gap [VPU], sized in `h` = glasses height
const ROW_VPU_H = 0.98;
const ROW_IMPLANT_W = 1.42;
const ROW_GAP = 0.3;
const ROW_TOTAL = AG + ROW_VPU_H * AV + ROW_IMPLANT_W + ROW_GAP * 2;

// Stack (portrait): glasses on top, [VPU] gap [implant] beneath, sized in `G` = glasses width
const STACK_GAP_Y = 0.09;
const STACK_VPU_H = 0.46;
const STACK_IMPLANT_W = 0.72;
const STACK_GAP_X = 0.085;
const STACK_ROW_W = STACK_VPU_H * AV + STACK_GAP_X + STACK_IMPLANT_W;
const STACK_TOTAL_W = STACK_ROW_W;
const STACK_TOTAL_H = 1 / AG + STACK_GAP_Y + STACK_VPU_H;

/* ---- pixel measurements ------------------------------------------------ */

interface BandInput {
  vw: number;
  vh: number;
  contentTop: number;
  controlsBottom: number;
  navBottom: number;
  hintRight: number;
  resetLeft: number;
}

function measureBand(vw: number, vh: number): BandInput {
  let contentTop = vh * 0.56;
  let controlsBottom = vh * 0.14;
  let navBottom = 60;
  let hintRight = vw * 0.3;
  let resetLeft = vw * 0.7;

  if (typeof document !== 'undefined') {
    const sticky = document.querySelector<HTMLElement>('.closing__sticky');
    const content = document.querySelector<HTMLElement>('.closing__content');
    const hint = document.querySelector<HTMLElement>('.closing__hint');
    const reset = document.querySelector<HTMLElement>('.closing__reset');
    const nav = document.querySelector<HTMLElement>('.nav');
    // Measure relative to the sticky frame so the values describe the pinned
    // lock-up even while the section is still scrolling into place.
    const baseTop = sticky?.getBoundingClientRect().top ?? 0;
    if (content) {
      // `.closing__content` itself is not animated by the reveal (only its
      // children are), so its top is the stable top edge of the lock-up.
      contentTop = clamp(content.getBoundingClientRect().top - baseTop, vh * 0.34, vh * 0.8);
    }
    const hr = hint?.getBoundingClientRect();
    const rr = reset?.getBoundingClientRect();
    controlsBottom = Math.max(
      hr ? hr.bottom - baseTop : 0,
      rr ? rr.bottom - baseTop : 0,
      vh * 0.1,
    );
    const nb = nav?.getBoundingClientRect().bottom ?? 0;
    navBottom = clamp(nb, 52, 96);
    if (hr && hr.width > 0) hintRight = hr.right;
    if (rr && rr.width > 0) resetLeft = rr.left;
  }

  return { vw, vh, contentTop, controlsBottom, navBottom, hintRight, resetLeft };
}

function makeSlot(x: number, y: number, w: number, h: number, wpp: number): ClosingSlot {
  // The closing camera rests at a slight azimuth, so the pivot plane is yawed
  // with it: screen-right maps to (cos az, 0, -sin az), keeping the planned px
  // offsets exact on screen without perspective drift across the row.
  const sx = x * wpp;
  const az = CLOSING_VIEW.az;
  return {
    x,
    y,
    w,
    h,
    xW: sx * Math.cos(az),
    yW: -y * wpp,
    zW: -sx * Math.sin(az),
    wW: w * wpp,
    hW: h * wpp,
  };
}

function planLayout(m: BandInput): ClosingPlan {
  const { vw, vh, contentTop, controlsBottom, navBottom, hintRight, resetLeft } = m;
  const compact = vw < COMPACT_BREAKPOINT;
  const aspect = Math.max(0.35, vw / Math.max(1, vh));
  const wpp = closingVisibleWidth(compact, aspect) / Math.max(1, vw);

  const padX = clamp(vw * 0.035, 14, 72);
  const padY = clamp(vh * 0.012, 4, 12);

  // Full-width band below both top controls and above the headline.
  const fullTop = controlsBottom + 8;
  const fullBottom = contentTop - Math.max(10, padY);
  const fullW = Math.max(0, vw - padX * 2);
  const fullH = Math.max(0, fullBottom - fullTop);

  // Tighter strip between the two top pills; on short landscape phones it is
  // taller than the full-width band, so the row can sit between the pills.
  const stripLeft = hintRight + 14;
  const stripRight = resetLeft - 14;
  const stripTop = Math.max(navBottom + 4, 66);
  const stripBottom = contentTop - 8;
  const stripW = Math.max(0, stripRight - stripLeft);
  const stripH = Math.max(0, stripBottom - stripTop);

  // Portrait / square-ish bands stack the trio; wide bands run in a row.
  if (fullW < 1.9 * fullH) {
    const padS = clamp(vw * 0.055, 14, 64);
    const availW = Math.max(0, vw - padS * 2);
    const availH = fullH * 0.94;
    const G = Math.max(0, Math.min(availW / STACK_TOTAL_W, availH / STACK_TOTAL_H));
    const glassesH = G / AG;
    const vpuH = STACK_VPU_H * G;
    const vpuW = vpuH * AV;
    const implantW = STACK_IMPLANT_W * G;
    const implantH = implantW / AI;
    const rowH = Math.max(vpuH, implantH);
    const gapY = STACK_GAP_Y * G;
    const totalH = glassesH + gapY + rowH;
    const cyBand = (fullTop + fullBottom) / 2;
    const topY = cyBand - totalH / 2;
    const glassesY = topY + glassesH / 2;
    const rowY = topY + glassesH + gapY + rowH / 2;
    const rowW = vpuW + STACK_GAP_X * G + implantW;
    const rowLeft = vw / 2 - rowW / 2;
    const vpuX = rowLeft + vpuW / 2;
    const implantX = rowLeft + vpuW + STACK_GAP_X * G + implantW / 2;

    return {
      lift: clamp(0.5 - cyBand / vh, 0.03, 0.45),
      stack: true,
      wpp,
      items: {
        glasses: makeSlot(0, glassesY - cyBand, G, glassesH, wpp),
        vpu: makeSlot(vpuX - vw / 2, rowY - cyBand, vpuW, vpuH, wpp),
        implant: makeSlot(implantX - vw / 2, rowY - cyBand, implantW, implantH, wpp),
      },
    };
  }

  const fitRow = (left: number, right: number, top: number, bottom: number) => {
    const w = right - left;
    const hgt = bottom - top;
    if (w < 100 || hgt < 20) return null;
    const h = Math.min(hgt * 0.9, w / ROW_TOTAL);
    return { h, cx: (left + right) / 2, cy: (top + bottom) / 2 };
  };
  const fullFit = fitRow(padX, vw - padX, fullTop, fullBottom);
  const stripFit = fitRow(stripLeft, stripRight, stripTop, stripBottom);
  // Prefer the centred full-width band unless the strip between the pills
  // gives a meaningfully larger composition (short landscape phones).
  const pick =
    fullFit && stripFit
      ? stripFit.h > fullFit.h * 1.06
        ? stripFit
        : fullFit
      : fullFit ?? stripFit ?? { h: Math.max(8, fullH * 0.6), cx: vw / 2, cy: (fullTop + fullBottom) / 2 };

  const h = pick.h;
  const gW = AG * h;
  const vW = ROW_VPU_H * h * AV;
  const vH = ROW_VPU_H * h;
  const iW = ROW_IMPLANT_W * h;
  const iH = iW / AI;
  const gap = ROW_GAP * h;
  const totalW = gW + vW + iW + gap * 2;
  const left = pick.cx - totalW / 2;
  const implantX = left + iW / 2;
  const glassesX = left + iW + gap + gW / 2;
  const vpuX = left + iW + gap + gW + gap + vW / 2;

  return {
    lift: clamp(0.5 - pick.cy / vh, 0.03, 0.45),
    stack: false,
    wpp,
    items: {
      glasses: makeSlot(glassesX - vw / 2, 0, gW, h, wpp),
      vpu: makeSlot(vpuX - vw / 2, 0, vW, vH, wpp),
      implant: makeSlot(implantX - vw / 2, 0, iW, iH, wpp),
    },
  };
}

/* ---- cached entry point ------------------------------------------------ */

let cacheKey = '';
let cachePlan: ClosingPlan | null = null;

/** Live layout plan for the closing showcase at the given viewport size. */
export function closingShowcase(vw: number, vh: number): ClosingPlan {
  const m = measureBand(vw, vh);
  const key = `${vw}|${vh}|${m.contentTop.toFixed(1)}|${m.controlsBottom.toFixed(1)}|${m.navBottom.toFixed(1)}|${m.hintRight.toFixed(1)}|${m.resetLeft.toFixed(1)}`;
  if (cachePlan && cacheKey === key) return cachePlan;
  cacheKey = key;
  cachePlan = planLayout(m);
  return cachePlan;
}
