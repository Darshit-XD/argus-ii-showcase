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
      const cx = Math.cos(a) * halfWidth;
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

const DISPLAY_FONT = '"Manrope Variable", "Manrope", "Segoe UI", sans-serif';
const MONO_FONT = '"IBM Plex Mono", "Consolas", monospace';

export function makeVpuLabelTexture() {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = '#e8eef4';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 128px ${DISPLAY_FONT}`;
  if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = '8px';
  ctx.fillText('ARGUS II', 28, 190);

  ctx.fillStyle = 'rgba(101, 191, 255, 0.95)';
  ctx.fillRect(32, 232, 92, 5);

  ctx.fillStyle = 'rgba(199, 208, 216, 0.78)';
  ctx.font = `500 37px ${MONO_FONT}`;
  if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = '7px';
  ctx.fillText('VISUAL PROCESSING UNIT', 148, 248);

  ctx.fillStyle = 'rgba(160, 176, 192, 0.55)';
  ctx.font = `400 29px ${MONO_FONT}`;
  ctx.fillText('SECOND SIGHT MEDICAL PRODUCTS', 32, 320);

  // micro technical detail lines
  ctx.fillStyle = 'rgba(199, 208, 216, 0.22)';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(32, 380 + i * 26, 360 - i * 54, 4);
  }

  ctx.fillStyle = 'rgba(199, 208, 216, 0.38)';
  ctx.font = `400 25px ${MONO_FONT}`;
  ctx.fillText('EXTERNAL UNIT  /  REV. II', 32, 592);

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

  ctx.fillStyle = '#dfe7ee';
  ctx.font = `700 92px ${DISPLAY_FONT}`;
  if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = '4px';
  ctx.fillText('ARGUS II', 28, 120);

  ctx.fillStyle = 'rgba(101, 191, 255, 0.9)';
  ctx.fillRect(30, 148, 64, 4);

  ctx.fillStyle = 'rgba(199, 208, 216, 0.72)';
  ctx.font = `500 30px ${MONO_FONT}`;
  if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = '5px';
  ctx.fillText('EPIRETINAL IMPLANT', 112, 160);

  ctx.fillStyle = 'rgba(160, 176, 192, 0.45)';
  ctx.font = `400 24px ${MONO_FONT}`;
  ctx.fillText('60 ELECTRODES  ·  6 × 10 ARRAY', 30, 232);
  ctx.fillText('HERMETIC ELECTRONICS CASE', 30, 270);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Gold micro-trace pattern placed under the 60 electrode contacts */
export function makeArrayTraceTexture(cols = 10, rows = 6) {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const padX = 88;
  const padY = 82;
  const stepX = (w - padX * 2) / (cols - 1);
  const stepY = (h - padY * 2) / (rows - 1);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = padX + c * stepX;
      const y = padY + r * stepY;
      // each electrode gets three fine routing traces fanning out to the edges
      const toTop = r < rows / 2;
      const endY = toTop ? 12 : h - 12;
      const lanes = [-9, 0, 9];
      lanes.forEach((offset, idx) => {
        const laneX = x + offset * (1 + idx * 0.3);
        ctx.strokeStyle = idx === 1 ? 'rgba(219, 178, 104, 0.62)' : 'rgba(186, 142, 74, 0.36)';
        ctx.lineWidth = idx === 1 ? 2.2 : 1.4;
        ctx.beginPath();
        ctx.moveTo(x + offset * 0.5, y + (toTop ? -22 : 22));
        ctx.bezierCurveTo(
          x + offset * 0.6,
          y + (toTop ? -52 : 52),
          laneX,
          toTop ? y - 76 : y + 76,
          laneX,
          toTop ? y - 108 : y + 108,
        );
        ctx.lineTo(laneX + (laneX - x) * 0.15, endY);
        ctx.stroke();
      });
      // little contact pad halo
      ctx.strokeStyle = 'rgba(219, 178, 104, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 25, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // edge buses
  ctx.strokeStyle = 'rgba(219, 178, 104, 0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(36, 36);
  ctx.lineTo(36, h - 36);
  ctx.stroke();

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
