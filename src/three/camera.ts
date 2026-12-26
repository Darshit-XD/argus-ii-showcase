import * as THREE from 'three';
import { bell, clamp, lerp, smoothstep, type Zone } from '../lib/sceneState';

export type V3 = [number, number, number];
export const CAMERA_FOV = 32;
const TAN_HALF_FOV = Math.tan((CAMERA_FOV * Math.PI) / 360);
export const COMPACT_BREAKPOINT = 960;

/** Resting camera direction (radians) of the closing 360° overview. */
export const CLOSING_VIEW = { az: -0.24, el: -0.02 } as const;

const _pivot = new THREE.Vector3();
const _camOff = new THREE.Vector3();
const _overviewTilt = new THREE.Quaternion();
const _viewDir = new THREE.Vector3();
const _rightAxis = new THREE.Vector3();
const WORLD_UP = new THREE.Vector3(0, 1, 0);

/* ------------------------------------------------------------------ */
/*  Responsive model layout                                            */
/* ------------------------------------------------------------------ */

export interface GroupPose {
  pos: V3;
  rot: V3;
  scale: number;
}

export interface Layout {
  vpuTech: GroupPose;
  implantTech: GroupPose;
  exploded: {
    glasses: GroupPose;
    vpu: GroupPose;
    telemetry: GroupPose;
    implant: GroupPose;
    center: V3;
    liftMobile: number;
  };
}

const DESKTOP_LAYOUT: Layout = {
  vpuTech: { pos: [3.35, -1.3, -0.55], rot: [0.05, -0.34, -0.06], scale: 0.95 },
  implantTech: { pos: [4.02, 1.08, 0.25], rot: [0.12, -0.38, -0.06], scale: 0.95 },
  exploded: {
    glasses: { pos: [-0.95, 1.5, 0.05], rot: [0.04, -0.14, 0.02], scale: 0.8 },
    vpu: { pos: [2.55, 1.42, 0.0], rot: [0.06, -0.36, -0.07], scale: 0.9 },
    telemetry: { pos: [-2.2, -1.28, 0.25], rot: [0.05, -0.22, -0.03], scale: 1.08 },
    implant: { pos: [1.65, -1.32, 0.28], rot: [0.03, -0.16, 0.015], scale: 1.42 },
    center: [0.08, -0.05, 0.0],
    liftMobile: 0,
  },
};

const COMPACT_LAYOUT: Layout = {
  vpuTech: { pos: [2.95, -1.58, -0.15], rot: [0.05, -0.3, -0.04], scale: 0.72 },
  implantTech: { pos: [1.15, 1.62, 0.2], rot: [0.1, -0.3, -0.05], scale: 0.72 },
  exploded: {
    glasses: { pos: [-0.25, 1.7, 0.05], rot: [0.04, -0.14, 0.02], scale: 0.6 },
    vpu: { pos: [1.9, 1.5, 0.0], rot: [0.06, -0.3, -0.06], scale: 0.56 },
    telemetry: { pos: [-1.25, -0.55, 0.18], rot: [0.05, -0.2, -0.02], scale: 0.62 },
    implant: { pos: [1.0, -0.78, 0.22], rot: [0.03, -0.15, 0.015], scale: 1.02 },
    center: [0.3, 0.25, 0.0],
    liftMobile: 0.105,
  },
};

export function getLayout(compact: boolean) {
  return compact ? COMPACT_LAYOUT : DESKTOP_LAYOUT;
}

/* ------------------------------------------------------------------ */
/*  Camera pose description                                            */
/* ------------------------------------------------------------------ */

export interface PoseSpec {
  target: V3;
  az: number;
  el: number;
  /** world width of the subject that should be framed */
  objectWidth: number;
  fillDesktop: number;
  fillMobile: number;
  /** horizontal shift of the optical axis as a fraction of visible width */
  shiftDesktop?: number;
  /** horizontal shift applied in compact layouts (used by DOM-measured model slots) */
  shiftMobile?: number;
  /** vertical shift as a fraction of visible height (positive lifts the subject) */
  liftDesktop?: number;
  liftMobile?: number;
  /** compact landscape-phone overrides (wide, short viewports) */
  landscapeFill?: number;
  landscapeLift?: number;
}

export interface BuiltPose {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  distance: number;
  /** visible world width / height at the target plane */
  visibleWidth: number;
  visibleHeight: number;
}

const tmpOffset = new THREE.Vector3();

function resolveFraming(spec: PoseSpec, aspect: number, compact: boolean, liftOverride?: number) {
  // Portrait-shaped compact poses fill the screen width, which overwhelms a
  // short landscape phone. Ease them back on wide compact viewports, except
  // for DOM-measured model slots (marked with shiftMobile) that frame themselves.
  const wideCompact = compact && spec.shiftMobile === undefined;
  const landscapePhone = wideCompact && aspect >= 1.7;
  const hasLandscapeFrame = landscapePhone && spec.landscapeFill !== undefined;
  const aspectFit = wideCompact && !hasLandscapeFrame
    ? Math.min(1, Math.pow(clamp(0.75 / aspect, 0.3, 1.25), 0.35))
    : 1;
  const fill = compact
    ? (hasLandscapeFrame ? spec.landscapeFill! : spec.fillMobile * aspectFit)
    : spec.fillDesktop;
  const shiftFrac = compact ? (spec.shiftMobile ?? 0) : (spec.shiftDesktop ?? 0);
  const liftFrac = liftOverride ?? (compact
    ? (hasLandscapeFrame && spec.landscapeLift !== undefined ? spec.landscapeLift : (spec.liftMobile ?? 0.07))
    : (spec.liftDesktop ?? 0));

  const desiredWidth = spec.objectWidth / fill;
  const distance = desiredWidth / (2 * TAN_HALF_FOV * aspect);
  const visibleHeight = 2 * TAN_HALF_FOV * distance;
  const visibleWidth = visibleHeight * aspect;

  const axisTarget = new THREE.Vector3(
    spec.target[0] - shiftFrac * visibleWidth,
    spec.target[1] - liftFrac * visibleHeight,
    spec.target[2],
  );
  return { distance, visibleWidth, visibleHeight, axisTarget };
}

export function buildPose(
  spec: PoseSpec,
  aspect: number,
  compact: boolean,
  liftOverride?: number,
): BuiltPose {
  const { distance, visibleWidth, visibleHeight, axisTarget } = resolveFraming(spec, aspect, compact, liftOverride);
  const cosEl = Math.cos(spec.el);
  tmpOffset.set(Math.sin(spec.az) * cosEl * distance, Math.sin(spec.el) * distance, Math.cos(spec.az) * cosEl * distance);

  return {
    pos: axisTarget.clone().add(tmpOffset),
    target: axisTarget,
    distance,
    visibleWidth,
    visibleHeight,
  };
}

let frameKey = '';
let frameVal = { visibleWidth: 0, distance: 0 };

function closingFrame(compact: boolean, aspect: number) {
  const key = `${compact ? 'c' : 'd'}|${aspect.toFixed(4)}`;
  if (key !== frameKey) {
    frameKey = key;
    const pose = buildPose(buildPoseBook(compact).final, aspect, compact);
    frameVal = { visibleWidth: pose.visibleWidth, distance: pose.distance };
  }
  return frameVal;
}

/** Visible world width of the closing resting frame (maps the showcase layout from px). */
export function closingVisibleWidth(compact: boolean, aspect: number) {
  return closingFrame(compact, aspect).visibleWidth;
}

/** Resting camera distance of the closing frame (for the showcase plane at the pivot). */
export function closingDistance(compact: boolean, aspect: number) {
  return closingFrame(compact, aspect).distance;
}

/* ------------------------------------------------------------------ */
/*  Shot list                                                          */
/* ------------------------------------------------------------------ */

export interface PoseBook {
  hero: PoseSpec;
  tech: PoseSpec[];
  exploded: PoseSpec;
  how: PoseSpec;
  specs: PoseSpec;
  details: PoseSpec[];
  final: PoseSpec;
}

/** Screen-space framing override measured from a DOM slot (for the live 3D model plates). */
export interface CameraFrame {
  /** desired horizontal offset of the subject from screen centre, as a fraction of visible width */
  shift: number;
  /** desired upward offset of the subject from screen centre, as a fraction of visible height */
  lift: number;
  /** fraction of the visible width the framing objectWidth should span */
  fill: number;
}

export function buildPoseBook(compact: boolean): PoseBook {
  const L = getLayout(compact);

  const hero: PoseSpec = {
    target: [0, 0.06, 0],
    az: 0.04,
    el: 0.07,
    objectWidth: compact ? 5.5 : 5.75,
    fillDesktop: 0.67,
    fillMobile: 0.72,
    shiftDesktop: 0,
    liftDesktop: 0.005,
    liftMobile: 0.026,
  };

  const overview: PoseSpec = compact
    ? {
        target: [0.25, -0.42, -0.1],
        az: 0.03,
        el: 0.08,
        objectWidth: 7.0,
        fillDesktop: 0.62,
        fillMobile: 0.97,
        shiftDesktop: 0.14,
        liftMobile: 0.07,
      }
    : {
        target: [0.86, -0.46, -0.2],
        az: 0.04,
        el: 0.08,
        objectWidth: 8.7,
        fillDesktop: 0.62,
        fillMobile: 0.97,
        shiftDesktop: 0.145,
      };

  const cameraPose: PoseSpec = {
    target: [0.1, 0.49, 0.36],
    az: 0.4,
    el: 0.14,
    objectWidth: compact ? 2.7 : 2.55,
    fillDesktop: 0.5,
    fillMobile: 0.94,
    shiftDesktop: 0.145,
    liftMobile: 0.075,
  };

  const vpuPose: PoseSpec = compact
    ? {
        target: [L.vpuTech.pos[0], L.vpuTech.pos[1] + 0.03, L.vpuTech.pos[2] + 0.2],
        az: -0.26,
        el: 0.12,
        objectWidth: 2.7,
        fillDesktop: 0.45,
        fillMobile: 0.86,
        shiftDesktop: 0.145,
        liftMobile: 0.08,
      }
    : {
        target: [L.vpuTech.pos[0], L.vpuTech.pos[1] + 0.03, L.vpuTech.pos[2] + 0.22],
        az: -0.26,
        el: 0.1,
        objectWidth: 2.1,
        fillDesktop: 0.455,
        fillMobile: 0.86,
        shiftDesktop: 0.145,
      };

  const telemetryPose: PoseSpec = compact
    ? {
        target: [1.55, 0.95, -0.05],
        az: -0.04,
        el: 0.12,
        objectWidth: 6.5,
        fillDesktop: 0.52,
        fillMobile: 0.98,
        shiftDesktop: 0.145,
        liftMobile: 0.075,
      }
    : {
        target: [3.08, 0.78, -0.1],
        az: -0.05,
        el: 0.13,
        objectWidth: 5.0,
        fillDesktop: 0.54,
        fillMobile: 0.98,
        shiftDesktop: 0.145,
      };

  const arrayPose: PoseSpec = compact
    ? {
        target: [
          L.implantTech.pos[0] + 0.86 * L.implantTech.scale,
          L.implantTech.pos[1] - 0.2 * L.implantTech.scale,
          L.implantTech.pos[2] + 0.22,
        ],
        az: -0.08,
        el: 0.1,
        objectWidth: 3.3,
        fillDesktop: 0.5,
        fillMobile: 0.92,
        shiftDesktop: 0.145,
        liftMobile: 0.08,
      }
    : {
        target: [
          L.implantTech.pos[0] + 0.9 * L.implantTech.scale,
          L.implantTech.pos[1] - 0.2 * L.implantTech.scale,
          L.implantTech.pos[2] + 0.24,
        ],
        az: -0.06,
        el: 0.1,
        objectWidth: 3.35,
        fillDesktop: 0.505,
        fillMobile: 0.92,
        shiftDesktop: 0.145,
      };

  const exploded: PoseSpec = {
    target: [...L.exploded.center],
    az: 0,
    el: 0.115,
    objectWidth: compact ? 5.7 : 8.25,
    fillDesktop: 0.48,
    fillMobile: 0.985,
    shiftDesktop: 0.0,
    liftDesktop: 0,
    liftMobile: L.exploded.liftMobile,
  };

  const details: PoseSpec[] = [
    {
      target: [0, 0.06, 0],
      az: 0.03,
      el: 0.055,
      objectWidth: compact ? 5.5 : 5.45,
      fillDesktop: 0.585,
      fillMobile: 0.94,
      shiftDesktop: 0.145,
      liftMobile: 0.065,
    },
    {
      target: compact ? [0.0, 0.02, -0.85] : [0.2, 0.04, -0.95],
      az: 1.05,
      el: 0.075,
      objectWidth: compact ? 6.0 : 5.4,
      fillDesktop: 0.55,
      fillMobile: 0.92,
      shiftDesktop: 0.145,
      liftMobile: 0.05,
    },
    {
      target: [0.08, 0.48, 0.34],
      az: 0.43,
      el: 0.15,
      objectWidth: compact ? 2.5 : 2.35,
      fillDesktop: 0.36,
      fillMobile: 0.82,
      shiftDesktop: 0.2,
      liftMobile: 0.07,
    },
    {
      target: compact ? [1.7, 0.3, -0.45] : [2.3, 0.36, -0.52],
      az: 0.68,
      el: 0.02,
      objectWidth: compact ? 3.1 : 2.8,
      fillDesktop: 0.3,
      fillMobile: 0.8,
      shiftDesktop: 0.235,
      liftDesktop: 0.06,
      liftMobile: 0.065,
    },
  ];

  // The glasses stay on stage through the How It Works and Specifications
  // chapters. Their exact on-screen slot is measured from the DOM each frame,
  // so these specs only define the camera angle and fallback framing.
  const how: PoseSpec = {
    target: [0, 0.06, 0],
    az: 0.07,
    el: 0.07,
    objectWidth: compact ? 5.5 : 5.75,
    fillDesktop: 0.4,
    fillMobile: 0.8,
    shiftDesktop: 0.12,
    liftDesktop: 0.1,
    liftMobile: 0.04,
  };

  const specs: PoseSpec = {
    target: [0, 0.06, 0],
    az: 0.05,
    el: 0.065,
    objectWidth: compact ? 5.5 : 5.75,
    fillDesktop: 0.34,
    fillMobile: 0.8,
    shiftDesktop: 0.11,
    liftDesktop: 0.12,
    liftMobile: 0.04,
  };

  // Closing showcase resting frame. The eye-level target sits at the orbit
  // pivot (world origin); lift values are fallbacks — the live band centre is
  // measured by `closingShowcase` and passed through `state.closingLift`.
  const final: PoseSpec = {
    target: [0, 0, 0],
    az: CLOSING_VIEW.az,
    el: CLOSING_VIEW.el,
    objectWidth: compact ? 5.5 : 5.75,
    fillDesktop: 0.6,
    // Slightly tighter than the other plates so the full 360° spin keeps the
    // trio inside narrow portrait screens.
    fillMobile: 0.9,
    shiftDesktop: 0,
    liftDesktop: 0.16,
    liftMobile: 0.125,
    landscapeFill: 0.44,
    landscapeLift: 0.115,
  };

  return { hero, tech: [overview, cameraPose, vpuPose, telemetryPose, arrayPose], exploded, how, specs, details, final };
}

/* ------------------------------------------------------------------ */
/*  Per-frame camera composition                                       */
/* ------------------------------------------------------------------ */

export interface CameraSolution {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  /** true when the solution is the interactive exploded orbit camera */
  orbit: boolean;
  /** distance used by exploded orbit */
  orbitRadius: number;
  orbitBaseTarget: THREE.Vector3;
  orbitBaseElevation: number;
}

const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _t0 = new THREE.Vector3();
const _t1 = new THREE.Vector3();

function mixPose(out: CameraSolution, a: BuiltPose, b: BuiltPose, t: number) {
  out.pos.copy(a.pos).lerp(b.pos, t);
  out.target.copy(a.target).lerp(b.target, t);
}

export function solveCamera(
  zone: Zone,
  book: PoseBook,
  aspect: number,
  compact: boolean,
  state: {
    heroExit: number;
    tech: number;
    explodedEnter: number;
    explodedP: number;
    details: number;
    finalEnter: number;
    orbitAz: number;
    orbitEl: number;
    orbitRadiusScale: number;
    /** closing overview yaw (spins each showcased component around its own axis) */
    overviewAz: number;
    /** closing overview tilt (orbits the camera around the pivot on its right axis) */
    overviewEl: number;
    /** measured closing band centre override for the resting frame's lift */
    closingLift?: number;
    time: number;
    idleOrbit: boolean;
    reducedMotion: boolean;
    /** live framing override for the DOM-measured model plates (how / specs) */
    frame?: CameraFrame;
  },
  out: CameraSolution,
): CameraSolution {
  out.orbit = false;

  if (zone === 'hero') {
    const hero = buildPose(book.hero, aspect, compact);
    const tech0 = buildPose(book.tech[0], aspect, compact);
    mixPose(out, hero, tech0, smoothstep(0.05, 0.95, state.heroExit));
    return out;
  }

  if (zone === 'tech') {
    const f = clamp(state.tech * 5 - 0.5, 0, 4);
    const i = Math.min(3, Math.floor(f));
    const t = smoothstep(0, 1, f - i);
    const a = buildPose(book.tech[i], aspect, compact);
    const b = buildPose(book.tech[i + 1], aspect, compact);
    mixPose(out, a, b, t);
    return out;
  }

  if (zone === 'exploded') {
    const orbitBase = buildPose(book.exploded, aspect, compact);
    const orbitAz = state.idleOrbit && !state.reducedMotion ? Math.sin(state.time * 0.22) * 0.15 : state.orbitAz;
    const orbitEl = Math.max(-0.12, Math.min(0.55, state.orbitEl));
    const radius = orbitBase.distance * state.orbitRadiusScale;

    const cosEl = Math.cos(orbitEl);
    _p0.set(Math.sin(orbitAz) * cosEl * radius, Math.sin(orbitEl) * radius, Math.cos(orbitAz) * cosEl * radius);
    _p1.copy(orbitBase.target).add(_p0); // orbit camera position around axis target

    // orbitBase.target is already the axis (target minus lift); orbit around it
    out.orbitBaseTarget.copy(orbitBase.target);
    out.orbitRadius = orbitBase.distance;
    out.orbitBaseElevation = book.exploded.el;

    // The spread/morph begins the moment the exploded zone takes over
    // (explodedEnter 0.55 → 0.99) so the flip from the last tech shot is seamless.
    const enter = smoothstep(0.55, 0.99, state.explodedEnter);
    const tech4 = buildPose(book.tech[4], aspect, compact);
    const orbitPose: BuiltPose = {
      pos: _p1,
      target: orbitBase.target,
      distance: radius,
      visibleWidth: orbitBase.visibleWidth,
      visibleHeight: orbitBase.visibleHeight,
    };
    mixPose(out, tech4, orbitPose, enter);

    if (state.explodedEnter >= 0.995) {
      // pinned: fully interactive orbit camera
      out.pos.copy(_p1);
      out.target.copy(orbitBase.target);
      out.orbit = true;
    }
    return out;
  }

  if (zone === 'details') {
    const fin = buildPose(book.final, aspect, compact, state.closingLift);

    if (state.finalEnter >= 0.995) {
      // ---- closing 360° overview ------------------------------------------
      // The components spin themselves around their own axes (overviewAz in
      // Scene.tsx); the camera only tilts here. It orbits the resting optical
      // axis point (the pivot the constellation is built around) on its right
      // axis so the elevation drag lifts / lowers the viewpoint while the
      // band-centred composition stays put.
      _pivot.copy(fin.target);
      _camOff.copy(fin.pos).sub(_pivot);
      _viewDir.copy(_camOff).negate().normalize();
      _rightAxis.crossVectors(_viewDir, WORLD_UP);
      if (_rightAxis.lengthSq() > 1e-6) {
        _rightAxis.normalize();
        _overviewTilt.setFromAxisAngle(_rightAxis, -state.overviewEl);
        _camOff.applyQuaternion(_overviewTilt);
      }
      out.pos.copy(_pivot).add(_camOff);
      out.target.copy(_pivot);
      out.orbit = true;
      return out;
    }

    const f = clamp(state.details * 4 - 0.5, 0, 3);
    const i = Math.min(2, Math.floor(f));
    const t = smoothstep(0, 1, f - i);
    const a = buildPose(book.details[i], aspect, compact);
    const b = buildPose(book.details[i + 1], aspect, compact);
    _t0.copy(a.pos).lerp(b.pos, t);
    _t1.copy(a.target).lerp(b.target, t);

    const fe = smoothstep(0, 1, state.finalEnter);
    out.pos.copy(_t0).lerp(fin.pos, fe);
    out.target.copy(_t1).lerp(fin.target, fe);
    return out;
  }

  if (zone === 'how' || zone === 'specs') {
    const base = zone === 'how' ? book.how : book.specs;
    const frame = state.frame;
    const spec: PoseSpec = frame
      ? {
          ...base,
          fillDesktop: frame.fill,
          fillMobile: frame.fill,
          shiftDesktop: frame.shift,
          shiftMobile: frame.shift,
          liftDesktop: frame.lift,
          liftMobile: frame.lift,
        }
      : base;
    const pose = buildPose(spec, aspect, compact);
    out.pos.copy(pose.pos);
    out.target.copy(pose.target);
    return out;
  }

  // fallback: keep the closing composition
  const fin = buildPose(book.final, aspect, compact);
  out.pos.copy(fin.pos);
  out.target.copy(fin.target);
  return out;
}

/** Camera-space weights used by glow / annotation helpers */
export function techWeights(progress: number) {
  const f = progress * 5 - 0.5;
  return {
    f,
    overview: bell(f, 0, 0.6),
    camera: bell(f, 1, 0.52),
    vpu: bell(f, 2, 0.52),
    telemetry: bell(f, 3, 0.52),
    array: bell(f, 4, 0.58),
  };
}

export { lerp };
