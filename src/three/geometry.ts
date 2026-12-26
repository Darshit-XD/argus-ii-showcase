import * as THREE from 'three';

/* ------------------------------------------------------------------ */
/*  Shapes                                                             */
/* ------------------------------------------------------------------ */

function traceRoundedRect(
  path: THREE.Shape | THREE.Path,
  w: number,
  h: number,
  r: number,
  cx: number,
  cy: number,
  clockwise = false,
) {
  const x = cx - w / 2;
  const y = cy - h / 2;
  const radius = Math.min(r, w / 2, h / 2);

  if (!clockwise) {
    path.moveTo(x + radius, y);
    path.lineTo(x + w - radius, y);
    path.quadraticCurveTo(x + w, y, x + w, y + radius);
    path.lineTo(x + w, y + h - radius);
    path.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    path.lineTo(x + radius, y + h);
    path.quadraticCurveTo(x, y + h, x, y + h - radius);
    path.lineTo(x, y + radius);
    path.quadraticCurveTo(x, y, x + radius, y);
  } else {
    path.moveTo(x + radius, y);
    path.quadraticCurveTo(x, y, x, y + radius);
    path.lineTo(x, y + h - radius);
    path.quadraticCurveTo(x, y + h, x + radius, y + h);
    path.lineTo(x + w - radius, y + h);
    path.quadraticCurveTo(x + w, y + h, x + w, y + h - radius);
    path.lineTo(x + w, y + radius);
    path.quadraticCurveTo(x + w, y, x + w - radius, y);
    path.lineTo(x + radius, y);
  }
  path.closePath();
}

export function roundedRectShape(w: number, h: number, r: number, cx = 0, cy = 0) {
  const shape = new THREE.Shape();
  traceRoundedRect(shape, w, h, r, cx, cy, false);
  return shape;
}

export function roundedRectPath(w: number, h: number, r: number, cx = 0, cy = 0) {
  const path = new THREE.Path();
  traceRoundedRect(path, w, h, r, cx, cy, true);
  return path;
}

/** Extruded frame (rounded outer rect with rounded lens opening) */
export function makeFrameGeometry(
  outerW: number,
  outerH: number,
  outerR: number,
  innerW: number,
  innerH: number,
  innerR: number,
  depth: number,
  bevel = 0.045,
) {
  const shape = roundedRectShape(outerW, outerH, outerR);
  shape.holes.push(roundedRectPath(innerW, innerH, innerR));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 5,
    bevelSize: bevel,
    bevelThickness: bevel * 0.85,
    curveSegments: 14,
    steps: 1,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Extruded solid rounded rectangle, centred on Z */
export function makeRoundedSlabGeometry(
  w: number,
  h: number,
  r: number,
  depth: number,
  bevel = 0.03,
) {
  const shape = roundedRectShape(w, h, r);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: bevel,
    bevelThickness: bevel * 0.8,
    curveSegments: 12,
    steps: 1,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/** A thin rounded-rectangle outline, useful for lens seals and inlays */
export function makeRoundedOutlineGeometry(
  w: number,
  h: number,
  r: number,
  strokeRadius: number,
  depth = 0.05,
) {
  const shape = roundedRectShape(w, h, r);
  shape.holes.push(roundedRectPath(w - strokeRadius * 2, h - strokeRadius * 2, Math.max(0.01, r - strokeRadius)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: strokeRadius * 0.35,
    bevelThickness: strokeRadius * 0.35,
    curveSegments: 12,
    steps: 1,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Flat ribbon sweep lying in the XY plane. Half-width is measured in-plane,
 * half-thickness along Z — used for the polyimide cable of the implant.
 */
export function makeFlatRibbonGeometry(
  points: [number, number, number][],
  halfWidth: number,
  halfThickness: number,
  tubularSegments = 44,
  radialSegments = 10,
  lateralOffset = 0,
) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const zAxis = new THREE.Vector3(0, 0, 1);
  const positions: number[] = [];
  const indices: number[] = [];
  const rings = tubularSegments + 1;
  const cols = radialSegments + 1;

  for (let i = 0; i < rings; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const normal = new THREE.Vector3().crossVectors(tangent, zAxis).normalize();
    for (let j = 0; j < cols; j++) {
      const a = (j / radialSegments) * Math.PI * 2;
      const cx = lateralOffset + Math.cos(a) * halfWidth;
      const cz = Math.sin(a) * halfThickness;
      positions.push(
        p.x + normal.x * cx,
        p.y + normal.y * cx,
        p.z + cz,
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

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function makeCurveTube(points: [number, number, number][], radius: number, segments = 48, radial = 10) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, segments, radius, radial, false);
}

/* ------------------------------------------------------------------ */
/*  Canvas textures                                                    */
/* ------------------------------------------------------------------ */

export function makeGlowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(125, 190, 255, 0.95)');
  g.addColorStop(0.18, 'rgba(59, 130, 246, 0.52)');
  g.addColorStop(0.45, 'rgba(37, 99, 235, 0.2)');
  g.addColorStop(1, 'rgba(37, 99, 235, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft feathered halo used on the electrode glow layer (alpha carries the falloff). */
export function makeElectrodeGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.32, 'rgba(255, 255, 255, 0.82)');
  g.addColorStop(0.6, 'rgba(255, 255, 255, 0.45)');
  g.addColorStop(0.84, 'rgba(255, 255, 255, 0.14)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** A single punched speaker perforation: deep bore, machined lip on the lit
 *  lower-right edge, an inner shadow on the upper-left and a soft seat halo. */
export function makeSpeakerHoleTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  // seat halo around the bore
  const halo = ctx.createRadialGradient(c, c, c * 0.5, c, c, c);
  halo.addColorStop(0, 'rgba(1, 4, 8, 0.9)');
  halo.addColorStop(0.62, 'rgba(1, 4, 8, 0.6)');
  halo.addColorStop(1, 'rgba(1, 4, 8, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();

  // deep bore
  const bore = ctx.createRadialGradient(c * 0.92, c * 0.9, 0, c, c, c * 0.66);
  bore.addColorStop(0, 'rgba(0, 0, 0, 1)');
  bore.addColorStop(0.66, 'rgba(2, 5, 9, 1)');
  bore.addColorStop(0.84, 'rgba(8, 13, 20, 1)');
  bore.addColorStop(0.95, 'rgba(36, 52, 72, 1)');
  bore.addColorStop(1, 'rgba(86, 110, 140, 0.92)');
  ctx.fillStyle = bore;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.66, 0, Math.PI * 2);
  ctx.fill();

  // machined lip catching light on the lower right
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(186, 208, 236, 0.72)';
  ctx.lineWidth = size * 0.048;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.63, Math.PI * 0.12, Math.PI * 0.54);
  ctx.stroke();

  // inner shade on the upper left
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.lineWidth = size * 0.052;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.62, Math.PI * 1.06, Math.PI * 1.5);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const DISPLAY_FONT = '"Manrope Variable", "Manrope", "Segoe UI", sans-serif';
const MONO_FONT = '"IBM Plex Mono", "Consolas", monospace';

export function makeVpuLabelTexture() {
  // 2× supersampled artwork: the label is viewed large on the tech chapter
  // plate, so the wordmark and microtype are drawn at 2048 × 1280 and filtered
  // down with anisotropic sampling.
  const w = 2048;
  const h = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  ctx.scale(2, 2);
  ctx.textBaseline = 'alphabetic';

  const ls = (px: string) => {
    if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = px;
  };

  // emblem: cobalt reticle mark
  ctx.strokeStyle = 'rgba(120, 176, 255, 0.92)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(58, 54, 10.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(120, 176, 255, 0.96)';
  ctx.beginPath();
  ctx.arc(58, 54, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // top micro line
  ctx.fillStyle = 'rgba(164, 186, 212, 0.72)';
  ctx.font = `500 23px ${MONO_FONT}`;
  ls('5px');
  ctx.fillText('SECOND SIGHT MEDICAL PRODUCTS', 84, 62);

  // wordmark
  ctx.fillStyle = '#f6f9fd';
  ctx.font = `700 136px ${DISPLAY_FONT}`;
  ls('9px');
  ctx.fillText('ARGUS II', 44, 202);

  // cobalt accent bar + soft gloss tick
  ctx.fillStyle = 'rgba(104, 170, 255, 0.98)';
  ctx.fillRect(50, 228, 132, 7);
  ctx.fillStyle = 'rgba(246, 249, 253, 0.5)';
  ctx.fillRect(194, 228, 22, 7);

  ctx.fillStyle = 'rgba(212, 226, 242, 0.95)';
  ctx.font = `500 35px ${MONO_FONT}`;
  ls('8px');
  ctx.fillText('VISUAL PROCESSING UNIT', 50, 284);

  // hairline divider with bright lead-in
  ctx.fillStyle = 'rgba(170, 194, 220, 0.2)';
  ctx.fillRect(48, 326, 928, 2);
  ctx.fillStyle = 'rgba(150, 190, 240, 0.5)';
  ctx.fillRect(48, 326, 64, 2);

  // left technical block
  ctx.fillStyle = 'rgba(178, 198, 222, 0.82)';
  ctx.font = `500 27px ${MONO_FONT}`;
  ls('5px');
  ctx.fillText('EXTERNAL UNIT  /  REV. II', 48, 386);
  ctx.fillStyle = 'rgba(148, 170, 196, 0.62)';
  ctx.font = `400 24px ${MONO_FONT}`;
  ctx.fillText('WEARABLE VISUAL PROCESSOR', 48, 428);

  // right technical block
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(178, 198, 222, 0.76)';
  ctx.font = `500 25px ${MONO_FONT}`;
  ctx.fillText('MODULE 02 / VPU', 976, 386);
  ctx.fillStyle = 'rgba(148, 170, 196, 0.52)';
  ctx.font = `400 22px ${MONO_FONT}`;
  ctx.fillText('REV. II  ·  0202', 976, 428);
  ctx.textAlign = 'left';

  // micro detail rules
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = `rgba(170, 194, 220, ${0.18 - i * 0.035})`;
    ctx.fillRect(48, 472 + i * 22, 268 - i * 62, 4);
  }
  // tiny calibration ticks next to the rules
  ctx.fillStyle = 'rgba(140, 168, 200, 0.28)';
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(48 + i * 22, 478 + 44, 2, i % 3 === 0 ? 12 : 7);
  }

  // serial barcode block, lower right
  const bars = [3, 7, 4, 9, 2, 6, 8, 3, 5, 10, 4, 7, 2, 8, 5, 3];
  let bx = 976;
  for (let i = bars.length - 1; i >= 0; i--) {
    const bw = bars[i] >= 7 ? 6 : 3;
    ctx.fillStyle = `rgba(190, 212, 236, ${i % 3 === 0 ? 0.5 : 0.34})`;
    ctx.fillRect(bx - bw, 502, bw, 54);
    bx -= bw + (bars[i] % 3 === 0 ? 7 : 4);
  }
  ctx.fillStyle = 'rgba(158, 182, 208, 0.5)';
  ctx.font = `400 20px ${MONO_FONT}`;
  ctx.textAlign = 'right';
  ls('4px');
  ctx.fillText('S/N  02 / VPU-II', 976, 584);
  ctx.textAlign = 'left';

  // footer
  ctx.fillStyle = 'rgba(148, 170, 196, 0.55)';
  ctx.font = `400 22px ${MONO_FONT}`;
  ls('4px');
  ctx.fillText('BODY-WORN VISUAL PROCESSING UNIT', 48, 618);

  // fine inner rule framing the printed area
  ctx.strokeStyle = 'rgba(170, 200, 236, 0.14)';
  ctx.lineWidth = 1.4;
  const r = 22;
  const x0 = 26;
  const y0 = 22;
  const x1 = 998;
  const y1 = 634;
  ctx.beginPath();
  ctx.moveTo(x0 + r, y0);
  ctx.arcTo(x1, y0, x1, y1, r);
  ctx.arcTo(x1, y1, x0, y1, r);
  ctx.arcTo(x0, y1, x0, y0, r);
  ctx.arcTo(x0, y0, x1, y0, r);
  ctx.closePath();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

/** Small identification plate printed on the rear housing above the belt clip. */
export function makeVpuRearLabelTexture() {
  const w = 1024;
  const h = 232;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  ctx.textBaseline = 'alphabetic';
  const ls = (px: string) => {
    if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = px;
  };

  ctx.fillStyle = 'rgba(206, 220, 236, 0.86)';
  ctx.font = `700 84px ${DISPLAY_FONT}`;
  ls('6px');
  ctx.fillText('ARGUS II', 30, 100);

  ctx.fillStyle = 'rgba(104, 170, 255, 0.9)';
  ctx.fillRect(34, 118, 62, 5);

  ctx.fillStyle = 'rgba(170, 190, 214, 0.72)';
  ctx.font = `500 34px ${MONO_FONT}`;
  ls('5px');
  ctx.fillText('VISUAL PROCESSING UNIT', 330, 96);

  ctx.fillStyle = 'rgba(148, 170, 196, 0.56)';
  ctx.font = `400 29px ${MONO_FONT}`;
  ctx.fillText('SECOND SIGHT MEDICAL PRODUCTS  ·  MODEL VPU-II', 32, 182);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function makeImplantLabelTexture() {
  const w = 768;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = '#e9f0f7';
  ctx.font = `700 92px ${DISPLAY_FONT}`;
  if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = '4px';
  ctx.fillText('ARGUS II', 28, 118);

  ctx.fillStyle = 'rgba(104, 170, 255, 0.92)';
  ctx.fillRect(30, 146, 70, 4);

  ctx.fillStyle = 'rgba(199, 214, 230, 0.78)';
  ctx.font = `500 29px ${MONO_FONT}`;
  if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = '5px';
  ctx.fillText('EPIRETINAL IMPLANT', 116, 158);

  ctx.fillStyle = 'rgba(160, 178, 198, 0.55)';
  ctx.font = `400 24px ${MONO_FONT}`;
  ctx.fillText('60 ELECTRODES  ·  6 × 10 ARRAY', 30, 228);
  ctx.fillText('HERMETIC ELECTRONICS CASE', 30, 266);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Gold micro-trace artwork under the 60 electrode contacts. Every contact gets
 * an annular landing ring plus a fine trace routed to its own lane and fanned
 * into the ribbon entry at the left edge, matching the array geometry.
 */
export function makeArrayTraceTexture(cols = 10, rows = 6) {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Geometry in world units matches the array plane (1.66 × 1.03) and the
  // instanced contact grid in RetinalImplant.tsx.
  const planeW = 1.66;
  const planeH = 1.03;
  const sx = w / planeW;
  const sy = h / planeH;
  const stepX = 0.136 * sx;
  const stepY = 0.145 * sy;
  const x0 = w / 2 - ((cols - 1) / 2) * stepX;
  const y0 = h / 2 - ((rows - 1) / 2) * stepY;
  const entryY = h / 2;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const total = cols * rows;

  // Fine perimeter guard ring
  ctx.strokeStyle = 'rgba(206, 168, 100, 0.34)';
  ctx.lineWidth = 3.4;
  const inset = 22;
  const rad = 118;
  ctx.beginPath();
  ctx.moveTo(inset + rad, inset);
  ctx.lineTo(w - inset - rad, inset);
  ctx.arcTo(w - inset, inset, w - inset, inset + rad, rad);
  ctx.lineTo(w - inset, h - inset - rad);
  ctx.arcTo(w - inset, h - inset, w - inset - rad, h - inset, rad);
  ctx.lineTo(inset + rad, h - inset);
  ctx.arcTo(inset, h - inset, inset, h - inset - rad, rad);
  ctx.lineTo(inset, inset + rad);
  ctx.arcTo(inset, inset, inset + rad, inset, rad);
  ctx.closePath();
  ctx.stroke();

  // Fan-out traces, one dedicated lane per electrode so the routing stays legible
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const n = r * cols + c;
      const cx = x0 + c * stepX;
      const cy = y0 + r * stepY;
      const laneX = 30 + n * 2.6;
      const exitY = entryY + (n - (total - 1) / 2) * 1.15;
      const elbow = 7;

      ctx.strokeStyle = (r + c) % 3 === 0 ? 'rgba(236, 198, 126, 0.62)' : 'rgba(206, 160, 90, 0.5)';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(cx - 34, cy);
      ctx.lineTo(laneX + elbow, cy);
      const dir = exitY >= cy ? 1 : -1;
      ctx.quadraticCurveTo(laneX, cy, laneX, cy + dir * elbow);
      ctx.lineTo(laneX, exitY - dir * elbow);
      ctx.quadraticCurveTo(laneX, exitY, laneX - elbow, exitY);
      ctx.lineTo(4, exitY);
      ctx.stroke();

      // landing ring around the platinum contact
      ctx.strokeStyle = 'rgba(232, 194, 122, 0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 31, 0, Math.PI * 2);
      ctx.stroke();

      // inner via shadow
      ctx.strokeStyle = 'rgba(96, 66, 30, 0.5)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 23, 0, Math.PI * 2);
      ctx.stroke();

      // micro via next to each pad
      ctx.fillStyle = 'rgba(240, 208, 142, 0.8)';
      ctx.beginPath();
      ctx.arc(cx - 40, cy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Light fill at the ribbon entry so the fan converges into the cable
  const entry = ctx.createLinearGradient(0, 0, 120, 0);
  entry.addColorStop(0, 'rgba(214, 176, 104, 0.22)');
  entry.addColorStop(1, 'rgba(214, 176, 104, 0)');
  ctx.fillStyle = entry;
  ctx.fillRect(0, entryY - 54, 120, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Fine perforation pattern for VPU speaker grille */
export function makeGrilleTexture() {
  const w = 512;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  for (let y = 14; y < h; y += 22) {
    for (let x = 16; x < w; x += 22) {
      const grd = ctx.createRadialGradient(x - 2, y - 2, 0, x, y, 7.5);
      grd.addColorStop(0, 'rgba(0,0,0,0.95)');
      grd.addColorStop(0.7, 'rgba(4,8,12,0.85)');
      grd.addColorStop(1, 'rgba(60,74,90,0.25)');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(x, y, 7.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ------------------------------------------------------------------ */
/*  Shared materials — created once, reused across every component    */
/* ------------------------------------------------------------------ */

export const materials = {
  // ---- light studio palette: slate graphite, brushed titanium, cobalt accents ----
  frame: new THREE.MeshPhysicalMaterial({
    color: '#2c3b50',
    metalness: 0.68,
    roughness: 0.34,
    clearcoat: 0.5,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.92,
  }),
  frameEdge: new THREE.MeshPhysicalMaterial({
    color: '#455b75',
    metalness: 0.78,
    roughness: 0.26,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.05,
  }),
  titanium: new THREE.MeshPhysicalMaterial({
    color: '#cfd9e4',
    metalness: 1,
    roughness: 0.18,
    clearcoat: 0.35,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.4,
  }),
  titaniumDark: new THREE.MeshPhysicalMaterial({
    color: '#93a5b8',
    metalness: 1,
    roughness: 0.28,
    envMapIntensity: 1.2,
  }),
  gunmetal: new THREE.MeshPhysicalMaterial({
    color: '#516377',
    metalness: 0.94,
    roughness: 0.32,
    clearcoat: 0.25,
    envMapIntensity: 1.1,
  }),
  graphite: new THREE.MeshPhysicalMaterial({
    color: '#2f3e50',
    metalness: 0.88,
    roughness: 0.36,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.0,
  }),
  rubber: new THREE.MeshStandardMaterial({
    color: '#222c39',
    metalness: 0.0,
    roughness: 0.82,
    envMapIntensity: 0.5,
  }),
  cable: new THREE.MeshStandardMaterial({
    color: '#2f3f53',
    metalness: 0.15,
    roughness: 0.48,
    envMapIntensity: 0.8,
  }),
  lens: new THREE.MeshPhysicalMaterial({
    color: '#a9cdf0',
    metalness: 0,
    roughness: 0.035,
    transmission: 0,
    transparent: true,
    opacity: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.4,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
  lensFilm: new THREE.MeshPhysicalMaterial({
    color: '#5f97c9',
    metalness: 0.15,
    roughness: 0.06,
    transparent: true,
    opacity: 0.1,
    clearcoat: 1,
    envMapIntensity: 1.8,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
  cameraLens: new THREE.MeshPhysicalMaterial({
    color: '#12233a',
    metalness: 0.35,
    roughness: 0.03,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.6,
  }),
  copper: new THREE.MeshPhysicalMaterial({
    color: '#b98048',
    metalness: 1,
    roughness: 0.28,
    envMapIntensity: 1.35,
  }),
  polyimide: new THREE.MeshPhysicalMaterial({
    color: '#4a3320',
    metalness: 0.55,
    roughness: 0.34,
    clearcoat: 0.5,
    clearcoatRoughness: 0.25,
    envMapIntensity: 1.1,
  }),
  gold: new THREE.MeshPhysicalMaterial({
    color: '#d6b06d',
    metalness: 1,
    roughness: 0.25,
    envMapIntensity: 1.35,
  }),
  platinum: new THREE.MeshPhysicalMaterial({
    color: '#e4ebf2',
    metalness: 1,
    roughness: 0.17,
    envMapIntensity: 1.5,
  }),
  blueAccent: new THREE.MeshBasicMaterial({
    color: '#2563eb',
    toneMapped: false,
  }),
  darkGlass: new THREE.MeshBasicMaterial({
    color: '#101b2b',
    transparent: true,
    opacity: 0.8,
    toneMapped: false,
  }),

  // ---- VPU / implant / telemetry materials: bead-blasted graphite, satin
  // titanium, glossy optical glass, amber Kapton, wound copper and platinum.
  // Tuned against the bright studio so metals stay crisp instead of washing out ----
  moduleGraphite: new THREE.MeshPhysicalMaterial({
    color: '#1c2531',
    metalness: 0.78,
    roughness: 0.44,
    clearcoat: 0.22,
    clearcoatRoughness: 0.38,
    envMapIntensity: 0.62,
  }),
  moduleGraphiteDeep: new THREE.MeshPhysicalMaterial({
    color: '#0f151e',
    metalness: 0.62,
    roughness: 0.52,
    clearcoat: 0.12,
    clearcoatRoughness: 0.5,
    envMapIntensity: 0.5,
  }),
  moduleGlass: new THREE.MeshPhysicalMaterial({
    color: '#060c16',
    metalness: 0.25,
    roughness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 0.85,
  }),
  moduleTitanium: new THREE.MeshPhysicalMaterial({
    color: '#c3cdd8',
    metalness: 1,
    roughness: 0.28,
    clearcoat: 0.25,
    clearcoatRoughness: 0.25,
    envMapIntensity: 1.05,
  }),
  moduleTitaniumDark: new THREE.MeshPhysicalMaterial({
    color: '#3d4a5c',
    metalness: 1,
    roughness: 0.34,
    clearcoat: 0.2,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.85,
  }),
  moduleSteel: new THREE.MeshPhysicalMaterial({
    color: '#aeb9c5',
    metalness: 1,
    roughness: 0.22,
    envMapIntensity: 1.15,
  }),
  moduleCase: new THREE.MeshPhysicalMaterial({
    color: '#8fa0b3',
    metalness: 1,
    roughness: 0.36,
    clearcoat: 0.15,
    clearcoatRoughness: 0.4,
    envMapIntensity: 0.78,
  }),
  moduleRubber: new THREE.MeshStandardMaterial({
    color: '#141a23',
    metalness: 0,
    roughness: 0.86,
    envMapIntensity: 0.35,
  }),
  moduleCopper: new THREE.MeshPhysicalMaterial({
    color: '#b56c3e',
    metalness: 1,
    roughness: 0.33,
    clearcoat: 0.35,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.95,
  }),
  moduleCopperLight: new THREE.MeshPhysicalMaterial({
    color: '#cf8854',
    metalness: 1,
    roughness: 0.28,
    clearcoat: 0.4,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.0,
  }),
  moduleCopperDark: new THREE.MeshPhysicalMaterial({
    color: '#8b4c27',
    metalness: 1,
    roughness: 0.38,
    envMapIntensity: 0.9,
  }),
  moduleGold: new THREE.MeshPhysicalMaterial({
    color: '#d2aa64',
    metalness: 1,
    roughness: 0.28,
    envMapIntensity: 1.0,
  }),
  moduleFerrite: new THREE.MeshPhysicalMaterial({
    color: '#232830',
    metalness: 0.35,
    roughness: 0.7,
    envMapIntensity: 0.4,
  }),
  modulePolyimide: new THREE.MeshPhysicalMaterial({
    color: '#8f541d',
    metalness: 0.18,
    roughness: 0.3,
    clearcoat: 0.7,
    clearcoatRoughness: 0.16,
    envMapIntensity: 0.85,
  }),
  modulePolyimideEdge: new THREE.MeshPhysicalMaterial({
    color: '#5f3714',
    metalness: 0.2,
    roughness: 0.42,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.65,
  }),
  moduleSilicone: new THREE.MeshPhysicalMaterial({
    color: '#dbe6f0',
    metalness: 0,
    roughness: 0.16,
    transparent: true,
    opacity: 0.42,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    ior: 1.41,
    envMapIntensity: 0.95,
    depthWrite: false,
  }),
  modulePlatinum: new THREE.MeshPhysicalMaterial({
    color: '#d7dfe7',
    metalness: 1,
    roughness: 0.24,
    envMapIntensity: 1.15,
  }),

  // ---- dedicated VPU finish: bead-blasted midnight graphite body, satin
  // titanium bumper, obsidian cover glass and a softer rubberised deck ----
  vpuBody: new THREE.MeshPhysicalMaterial({
    color: '#1a2430',
    metalness: 0.84,
    roughness: 0.38,
    clearcoat: 0.3,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.8,
  }),
  vpuBodyDeep: new THREE.MeshPhysicalMaterial({
    color: '#0b1119',
    metalness: 0.7,
    roughness: 0.44,
    clearcoat: 0.18,
    clearcoatRoughness: 0.4,
    envMapIntensity: 0.66,
  }),
  vpuBezel: new THREE.MeshPhysicalMaterial({
    color: '#c9d4e0',
    metalness: 1,
    roughness: 0.2,
    clearcoat: 0.32,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.3,
  }),
  vpuChamfer: new THREE.MeshPhysicalMaterial({
    color: '#e6eef7',
    metalness: 1,
    roughness: 0.12,
    envMapIntensity: 1.55,
  }),
  vpuDeck: new THREE.MeshPhysicalMaterial({
    color: '#222d3a',
    metalness: 0.82,
    roughness: 0.4,
    clearcoat: 0.24,
    clearcoatRoughness: 0.34,
    envMapIntensity: 0.76,
  }),
  vpuGlass: new THREE.MeshPhysicalMaterial({
    color: '#040a12',
    metalness: 0.32,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.035,
    envMapIntensity: 1.25,
  }),
  vpuKey: new THREE.MeshPhysicalMaterial({
    color: '#4a5a6e',
    metalness: 1,
    roughness: 0.3,
    clearcoat: 0.25,
    clearcoatRoughness: 0.26,
    envMapIntensity: 1.0,
  }),

  // ---- dedicated Argus II eyewear materials: polished obsidian acetate,
  // machined titanium, coated optics and soft silicone, tuned for the light studio ----
  glassesAcetate: new THREE.MeshPhysicalMaterial({
    color: '#06090e',
    metalness: 0,
    roughness: 0.27,
    clearcoat: 0.72,
    clearcoatRoughness: 0.13,
    ior: 1.5,
    specularIntensity: 0.85,
    envMapIntensity: 0.6,
  }),
  glassesMetal: new THREE.MeshPhysicalMaterial({
    color: '#aeb9c5',
    metalness: 1,
    roughness: 0.2,
    clearcoat: 0.3,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.1,
  }),
  glassesMetalDark: new THREE.MeshPhysicalMaterial({
    color: '#1d2631',
    metalness: 0.86,
    roughness: 0.36,
    clearcoat: 0.28,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.78,
  }),
  glassesMetalMid: new THREE.MeshPhysicalMaterial({
    color: '#313f4d',
    metalness: 0.82,
    roughness: 0.3,
    clearcoat: 0.36,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.85,
  }),
  glassesRubber: new THREE.MeshPhysicalMaterial({
    color: '#0a1018',
    metalness: 0,
    roughness: 0.76,
    clearcoat: 0.15,
    clearcoatRoughness: 0.55,
    envMapIntensity: 0.45,
  }),
  glassesLens: new THREE.MeshPhysicalMaterial({
    color: '#d7e8fb',
    metalness: 0,
    roughness: 0.03,
    transparent: true,
    opacity: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.15,
    ior: 1.5,
    specularIntensity: 1,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
  glassesNosePad: new THREE.MeshPhysicalMaterial({
    color: '#2b3746',
    metalness: 0,
    roughness: 0.62,
    transparent: true,
    opacity: 0.92,
    clearcoat: 0.1,
    clearcoatRoughness: 0.5,
    envMapIntensity: 0.3,
    ior: 1.42,
  }),
  glassesCameraGlass: new THREE.MeshPhysicalMaterial({
    color: '#030910',
    metalness: 0.1,
    roughness: 0.02,
    clearcoat: 1,
    clearcoatRoughness: 0.01,
    envMapIntensity: 2.1,
    ior: 1.56,
    specularIntensity: 1,
  }),
  glassesInk: new THREE.MeshPhysicalMaterial({
    color: '#070e17',
    metalness: 0.15,
    roughness: 0.56,
    clearcoat: 0.2,
    clearcoatRoughness: 0.4,
    envMapIntensity: 0.55,
  }),
  glassesCable: new THREE.MeshPhysicalMaterial({
    color: '#131c28',
    metalness: 0.02,
    roughness: 0.58,
    clearcoat: 0.18,
    clearcoatRoughness: 0.4,
    envMapIntensity: 0.6,
  }),
  glassesCoating: new THREE.MeshPhysicalMaterial({
    color: '#3f58d8',
    metalness: 0.85,
    roughness: 0.16,
    clearcoat: 0.55,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.5,
  }),
};
