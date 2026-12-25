import { useMemo } from 'react';
import * as THREE from 'three';
import { makeCurveTube } from './geometry';

type V3 = [number, number, number];

/* ------------------------------------------------------------------ */
/*  Proportions                                                        */
/* ------------------------------------------------------------------ */

export const EYE_X = 1.21;
export const EYE_Y = 0.06;
export const EYE_WRAP = 0.1;

export const LENS_Z = 0.058;
export const LENS_OVERLAY_Z = LENS_Z + 0.014;
export const LENS_W = 1.76;
export const LENS_H = 1.095;

const FRAME_DEPTH = 0.155;
const FRAME_BEVEL = 0.05;
const RIM_FRONT = FRAME_DEPTH / 2 + FRAME_BEVEL * 0.86;

// ExtrudeGeometry's bevel expands the outer silhouette and contracts the
// hole, so the rendered rim ends up ~0.115–0.125 thick — a slim optical
// acetate brow with a slightly fuller top than the base.
const RIM_OUTER: ContourSpec = { w: 1.98, h: 1.3, nTop: 3.5, nBot: 2.8, taper: 0.05 };
const RIM_INNER: ContourSpec = {
  w: 1.935,
  h: 1.275,
  nTop: 3.35,
  nBot: 2.68,
  taper: 0.045,
  cy: -0.012,
};
const LENS_SPEC: ContourSpec = {
  w: LENS_W,
  h: LENS_H,
  nTop: 3.3,
  nBot: 2.66,
  taper: 0.045,
  cy: -0.012,
};

export interface ContourSpec {
  w: number;
  h: number;
  /** superellipse exponent of the upper half (higher = flatter brow) */
  nTop: number;
  /** superellipse exponent of the lower half (lower = rounder base) */
  nBot: number;
  /** bottom taper as a fraction of half-width */
  taper: number;
  cy?: number;
}

/* ------------------------------------------------------------------ */
/*  Organic lens / rim contours                                        */
/* ------------------------------------------------------------------ */

function contourPoints(spec: ContourSpec, samples = 144): THREE.Vector2[] {
  const { w, h, nTop, nBot, taper, cy = 0 } = spec;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const n = s >= 0 ? nTop : nBot;
    const x0 = Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
    const y0 = Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
    const lower = Math.max(0, -y0);
    pts.push(new THREE.Vector2((w / 2) * x0 * (1 - taper * Math.pow(lower, 1.5)), (h / 2) * y0 + cy));
  }
  return pts;
}

function contourShape(spec: ContourSpec, samples?: number) {
  return new THREE.Shape(contourPoints(spec, samples));
}

function contourHole(spec: ContourSpec, samples?: number) {
  return new THREE.Path(contourPoints(spec, samples).reverse());
}

function extrudeContour(
  shape: THREE.Shape,
  depth: number,
  bevel: number,
  bevelSegments = 8,
  curveSegments = 12,
) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel * 0.86,
    bevelSegments,
    steps: 1,
    curveSegments,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Keyhole (saddle) bridge. The yoke flows out of each brow, then rolls
 * down into two short legs that frame a soft arch over the nose. The
 * opening is wide enough to read clearly as a nose gap from the front.
 */
function makeBridgeGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.4, 0.7);
  s.lineTo(0.4, 0.7);
  s.quadraticCurveTo(0.47, 0.695, 0.47, 0.63);
  s.quadraticCurveTo(0.47, 0.565, 0.36, 0.545);
  s.quadraticCurveTo(0.27, 0.53, 0.235, 0.44);
  s.quadraticCurveTo(0.21, 0.36, 0.195, 0.29);
  s.quadraticCurveTo(0.18, 0.225, 0.135, 0.245);
  s.quadraticCurveTo(0.1, 0.265, 0.112, 0.335);
  s.quadraticCurveTo(0.125, 0.43, 0.085, 0.475);
  s.quadraticCurveTo(0, 0.505, -0.085, 0.475);
  s.quadraticCurveTo(-0.125, 0.43, -0.112, 0.335);
  s.quadraticCurveTo(-0.1, 0.265, -0.135, 0.245);
  s.quadraticCurveTo(-0.18, 0.225, -0.195, 0.29);
  s.quadraticCurveTo(-0.21, 0.36, -0.235, 0.44);
  s.quadraticCurveTo(-0.27, 0.53, -0.36, 0.545);
  s.quadraticCurveTo(-0.47, 0.565, -0.47, 0.63);
  s.quadraticCurveTo(-0.47, 0.695, -0.4, 0.7);
  const geo = extrudeContour(s, FRAME_DEPTH, FRAME_BEVEL, 9, 14);
  // just proud of the wrapped rims so the bridge reads as one sculpted front
  geo.translate(0, 0, 0.012);
  return geo;
}

function makeLensOverlayGeometry() {
  const geo = new THREE.ShapeGeometry(contourShape(LENS_SPEC), 12);
  geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const w = Math.max(1e-5, box.max.x - box.min.x);
  const h = Math.max(1e-5, box.max.y - box.min.y);
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - box.min.x) / w, (pos.getY(i) - box.min.y) / h);
  }
  uv.needsUpdate = true;
  return geo;
}

/* ------------------------------------------------------------------ */
/*  Swept temple / collar / ear-sock geometry                          */
/* ------------------------------------------------------------------ */

interface SweepOptions {
  tubularSegments?: number;
  radialSegments?: number;
  /** superellipse exponent: 2 = ellipse, higher = squarer with soft corners */
  exponent?: number;
  capped?: boolean;
}

const UP = new THREE.Vector3(0, 1, 0);

function makeSweptGeometry(
  points: V3[],
  profile: (t: number) => { w: number; h: number },
  { tubularSegments = 96, radialSegments = 20, exponent = 2.8, capped = true }: SweepOptions = {},
) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
    false,
    'centripetal',
    0.5,
  );
  const positions: number[] = [];
  const indices: number[] = [];
  const rings = tubularSegments + 1;
  const cols = radialSegments + 1;
  const power = 2 / exponent;

  for (let i = 0; i < rings; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tangent, UP);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    else side.normalize();
    const up2 = new THREE.Vector3().crossVectors(side, tangent).normalize();
    const { w, h } = profile(t);

    for (let j = 0; j < cols; j++) {
      const a = (j / radialSegments) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const cx = Math.sign(ca) * Math.pow(Math.abs(ca), power) * w;
      const cy = Math.sign(sa) * Math.pow(Math.abs(sa), power) * h;
      positions.push(
        p.x + side.x * cx + up2.x * cy,
        p.y + side.y * cx + up2.y * cy,
        p.z + side.z * cx + up2.z * cy,
      );
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + j + 1;
      const d = i * cols + j + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  if (capped) {
    const pStart = curve.getPointAt(0);
    const pEnd = curve.getPointAt(1);
    const startCenter = positions.length / 3;
    positions.push(pStart.x, pStart.y, pStart.z);
    const endCenter = startCenter + 1;
    positions.push(pEnd.x, pEnd.y, pEnd.z);
    const lastBase = tubularSegments * cols;
    for (let j = 0; j < radialSegments; j++) {
      indices.push(startCenter, j + 1, j);
      indices.push(endCenter, lastBase + j, lastBase + j + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

// Half-extents of the temple cross-section (Z-sweep: w = thickness, h = height).
const templeProfile = (t: number) => {
  const k = smooth(clamp01(t / 0.78));
  return { w: 0.043 - 0.01 * k, h: 0.092 - 0.028 * k };
};

const collarProfile = (t: number) => ({
  w: 0.048 - 0.003 * t,
  h: 0.099 - 0.006 * t,
});

const tipProfile = (t: number) => {
  const s = smooth(t);
  const k = clamp01((t - 0.86) / 0.14);
  const round = Math.sqrt(Math.max(0, 1 - k * k));
  const fade = 0.45 + 0.55 * round;
  return { w: (0.041 - 0.007 * s) * fade, h: (0.07 - 0.009 * s) * fade };
};

const TEMPLE_POINTS: V3[] = [
  [2.258, 0.421, -0.17],
  [2.33, 0.424, -0.4],
  [2.43, 0.434, -0.88],
  [2.52, 0.442, -1.45],
  [2.595, 0.437, -2.05],
  [2.64, 0.33, -2.62],
  [2.625, 0.03, -3.08],
  [2.56, -0.36, -3.35],
  [2.47, -0.62, -3.43],
  [2.41, -0.72, -3.41],
];

const COLLAR_POINTS: V3[] = [
  [2.255, 0.421, -0.16],
  [2.28, 0.422, -0.225],
  [2.325, 0.424, -0.35],
];

const TIP_POINTS: V3[] = [
  [2.643, 0.35, -2.55],
  [2.641, 0.27, -2.79],
  [2.621, 0.09, -3.02],
  [2.585, -0.16, -3.23],
  [2.53, -0.44, -3.39],
  [2.46, -0.66, -3.43],
  [2.407, -0.73, -3.4],
];

/** Point on the front of the wrapped right brow, expressed in world coords. */
function onBrow(xLocal: number, yWorld: number, lift = 0.016): V3 {
  const zl = RIM_FRONT + lift;
  return [
    EYE_X + xLocal * Math.cos(EYE_WRAP) + zl * Math.sin(EYE_WRAP),
    yWorld,
    -xLocal * Math.sin(EYE_WRAP) + zl * Math.cos(EYE_WRAP),
  ];
}

/* ------------------------------------------------------------------ */
/*  Canvas textures                                                    */
/* ------------------------------------------------------------------ */

function makeLensOverlayTexture() {
  const w = 1024;
  const h = 640;
  const base = document.createElement('canvas');
  base.width = w;
  base.height = h;
  const ctx = base.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // faint cool optical tint, kept low so the lens stays clear rather than milky
  const tint = ctx.createLinearGradient(0, 0, w, h);
  tint.addColorStop(0, 'rgba(213, 234, 255, 0.13)');
  tint.addColorStop(0.42, 'rgba(160, 200, 244, 0.03)');
  tint.addColorStop(0.62, 'rgba(255, 255, 255, 0.012)');
  tint.addColorStop(1, 'rgba(118, 160, 230, 0.1)');
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, w, h);

  const pool = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    inner: string,
    mid: string,
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, inner);
    g.addColorStop(0.45, mid);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-1.1, -1.1, 2.2, 2.2);
    ctx.restore();
  };

  // anti-reflective coating blooms in the corners
  pool(108, 520, 330, 250, 'rgba(72, 126, 238, 0.32)', 'rgba(86, 146, 236, 0.08)');
  pool(930, 110, 270, 210, 'rgba(124, 150, 255, 0.26)', 'rgba(130, 160, 255, 0.05)');
  pool(196, 132, 190, 150, 'rgba(168, 138, 250, 0.12)', 'rgba(168, 138, 250, 0.02)');
  // whisper of warm studio bounce from the aurora
  pool(852, 548, 190, 112, 'rgba(255, 170, 148, 0.11)', 'rgba(255, 170, 148, 0.025)');

  // soft-edged studio-softbox reflection band (offscreen gradient + alpha mask)
  const band = (
    cx: number,
    cy: number,
    len: number,
    width: number,
    rot: number,
    alpha: number,
  ) => {
    const bw = 512;
    const bh = 128;
    const c = document.createElement('canvas');
    c.width = bw;
    c.height = bh;
    const b = c.getContext('2d')!;
    const lg = b.createLinearGradient(0, 0, bw, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)');
    lg.addColorStop(0.2, `rgba(234,247,255,${alpha * 0.42})`);
    lg.addColorStop(0.45, `rgba(255,255,255,${alpha})`);
    lg.addColorStop(0.72, `rgba(238,249,255,${alpha * 0.72})`);
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    b.fillStyle = lg;
    b.fillRect(0, 0, bw, bh);
    b.globalCompositeOperation = 'destination-in';
    const vg = b.createLinearGradient(0, 0, 0, bh);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.24, 'rgba(0,0,0,0.88)');
    vg.addColorStop(0.5, 'rgba(0,0,0,1)');
    vg.addColorStop(0.76, 'rgba(0,0,0,0.88)');
    vg.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = vg;
    b.fillRect(0, 0, bw, bh);

    ctx.save();
    ctx.translate(cx * w, cy * h);
    ctx.rotate(rot);
    ctx.drawImage(c, (-len * w) / 2, (-width * h) / 2, len * w, width * h);
    ctx.restore();
  };

  // primary softbox sweep across the upper-left of the lens
  band(0.38, 0.34, 0.66, 0.23, -0.6, 0.55);
  band(0.31, 0.25, 0.48, 0.07, -0.6, 0.42);
  // crisp secondary glint and a quiet counter-reflection lower right
  band(0.16, 0.2, 0.16, 0.028, -0.6, 0.46);
  band(0.77, 0.79, 0.34, 0.065, -0.6, 0.22);

  // compressed specular glints near the rim
  pool(118, 78, 46, 16, 'rgba(255,255,255,0.5)', 'rgba(255,255,255,0.1)');
  pool(912, 566, 68, 15, 'rgba(230,244,255,0.3)', 'rgba(230,244,255,0.05)');

  const tex = new THREE.CanvasTexture(base);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeTempleWordmarkTexture() {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(222, 235, 250, 0.92)';
  ctx.font = '600 52px "Manrope", "Segoe UI", sans-serif';
  if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = '6px';
  ctx.fillText('ARGUS II', 16, 48);

  ctx.fillStyle = 'rgba(116, 176, 255, 0.95)';
  ctx.fillRect(18, 86, 68, 4);

  ctx.fillStyle = 'rgba(176, 202, 232, 0.72)';
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = '3px';
  ctx.fillText('BIONIC VISION', 256, 50);
  ctx.fillStyle = 'rgba(160, 190, 224, 0.46)';
  ctx.font = '400 16px "IBM Plex Mono", monospace';
  ctx.fillText('SECOND SIGHT', 256, 80);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makePodEtchTexture() {
  const w = 512;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(196, 216, 238, 0.7)';
  ctx.font = '500 27px "IBM Plex Mono", monospace';
  if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = '5px';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ARGUS II  ·  OPTICAL', w / 2, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ------------------------------------------------------------------ */
/*  Geometry builder                                                   */
/* ------------------------------------------------------------------ */

export function useGlassesGeometry() {
  return useMemo(() => {
    const rimShape = contourShape(RIM_OUTER);
    rimShape.holes.push(contourHole(RIM_INNER));
    const rim = extrudeContour(rimShape, FRAME_DEPTH, FRAME_BEVEL, 10);

    const bridge = makeBridgeGeometry();

    const gasketShape = contourShape({
      ...LENS_SPEC,
      w: LENS_W + 0.03,
      h: LENS_H + 0.03,
      taper: LENS_SPEC.taper,
    });
    gasketShape.holes.push(contourHole(LENS_SPEC));
    const lensGasket = extrudeContour(gasketShape, 0.018, 0.004, 3);
    lensGasket.translate(0, 0, LENS_Z - 0.006);

    const lens = extrudeContour(contourShape(LENS_SPEC), 0.009, 0.0055, 3);
    const lensOverlay = makeLensOverlayGeometry();

    /* ---- temples, collars and ear socks ---- */
    const templeR = makeSweptGeometry(TEMPLE_POINTS, templeProfile, {
      tubularSegments: 108,
      radialSegments: 24,
      exponent: 3.1,
    });
    const templeL = makeSweptGeometry(
      TEMPLE_POINTS.map(([x, y, z]) => [-x, y, z] as V3),
      templeProfile,
      { tubularSegments: 108, radialSegments: 24, exponent: 3.1 },
    );

    const collarR = makeSweptGeometry(COLLAR_POINTS, collarProfile, {
      tubularSegments: 20,
      radialSegments: 20,
      exponent: 3.1,
    });
    const collarL = makeSweptGeometry(
      COLLAR_POINTS.map(([x, y, z]) => [-x, y, z] as V3),
      collarProfile,
      { tubularSegments: 20, radialSegments: 20, exponent: 3.1 },
    );

    const tipR = makeSweptGeometry(TIP_POINTS, tipProfile, {
      tubularSegments: 76,
      radialSegments: 22,
      exponent: 2.8,
    });
    const tipL = makeSweptGeometry(
      TIP_POINTS.map(([x, y, z]) => [-x, y, z] as V3),
      tipProfile,
      { tubularSegments: 76, radialSegments: 22, exponent: 2.8 },
    );

    /* ---- short nose-pad arms tucked behind the keyhole legs ---- */
    const noseArmR = makeCurveTube(
      [
        [0.17, 0.31, -0.055],
        [0.178, 0.235, -0.088],
        [0.178, 0.19, -0.098],
        [0.176, 0.14, -0.102],
      ],
      0.008,
      32,
      10,
    );
    const noseArmL = noseArmR.clone();
    noseArmL.scale(-1, 1, 1);
    noseArmL.computeVertexNormals();

    /* ---- camera flex cable hidden behind the brow, surfacing at the hinge ---- */
    const cameraCablePts: V3[] = [
      [0.205, 0.615, 0.105],
      [0.26, 0.635, 0.1],
      onBrow(-0.84, 0.642, -0.034),
      onBrow(-0.6, 0.658, -0.034),
      onBrow(-0.34, 0.668, -0.034),
      onBrow(-0.06, 0.672, -0.034),
      onBrow(0.22, 0.668, -0.034),
      onBrow(0.5, 0.652, -0.04),
      onBrow(0.74, 0.618, -0.045),
      [2.17, 0.56, -0.085],
      [2.185, 0.52, -0.12],
      [2.195, 0.48, -0.145],
      [2.195, 0.445, -0.155],
    ];
    const cameraCable = makeCurveTube(cameraCablePts, 0.012, 120, 10);
    const cameraBoot = makeCurveTube(
      [
        [0.17, 0.602, 0.075],
        [0.22, 0.622, 0.085],
        [0.275, 0.642, 0.075],
      ],
      0.022,
      24,
      14,
    );

    /* ---- etched wordmark seated on the outer right temple surface ---- */
    const templeCurve = new THREE.CatmullRomCurve3(
      TEMPLE_POINTS.map((p) => new THREE.Vector3(...p)),
      false,
      'centripetal',
      0.5,
    );
    let bestT = 0;
    let bestDist = Infinity;
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const d = Math.abs(templeCurve.getPointAt(t).z + 0.99);
      if (d < bestDist) {
        bestDist = d;
        bestT = t;
      }
    }
    const wp = templeCurve.getPointAt(bestT);
    const wt = templeCurve.getTangentAt(bestT).normalize();
    const wn = new THREE.Vector3(-wt.z, 0, wt.x).normalize();
    const ww = templeProfile(bestT).w + 0.004;
    const wordmark = {
      position: [wp.x + wn.x * ww, wp.y + 0.008, wp.z + wn.z * ww] as V3,
      rotationY: Math.atan2(wn.x, wn.z),
    };

    return {
      rim,
      bridge,
      lensGasket,
      lens,
      lensOverlay,
      noseArmR,
      noseArmL,
      templeR,
      templeL,
      collarR,
      collarL,
      tipR,
      tipL,
      cameraCable,
      cameraBoot,
      wordmark,
    };
  }, []);
}

export { makeLensOverlayTexture, makeTempleWordmarkTexture, makePodEtchTexture };
