import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { anchors } from '../lib/sceneAnchors';
import { viewBridge } from '../lib/sceneBridge';
import { bell, clamp, damp, lerp, orbit, overviewOrbit, scene, smoothstep, smootherstep, type Zone } from '../lib/sceneState';
import {
  arcEdgeFade,
  arcPulseStrength,
  arcPulseU,
  makeArcGeometry,
  makeArcMaterial,
} from './energyArcs';
import {
  CAMERA_FOV,
  CLOSING_VIEW,
  COMPACT_BREAKPOINT,
  buildPoseBook,
  getLayout,
  solveCamera,
  techWeights,
  type CameraFrame,
  type CameraSolution,
  type PoseBook,
} from './camera';
import {
  CLOSING_CENTRE,
  CLOSING_NATIVE,
  closingShowcase,
  type ClosingPart,
  type ClosingPlan,
} from './closingShowcase';
import { ArgusGlasses } from './ArgusGlasses';
import { ProcessingUnit } from './ProcessingUnit';
import { RetinalImplant } from './RetinalImplant';
import { TelemetryModule } from './TelemetryModule';
import { makeGlowTexture, materials } from './geometry';

/* ------------------------------------------------------------------ */
/*  Lighting & procedural studio environment                           */
/* ------------------------------------------------------------------ */

function StudioLighting() {
  // A bright, paper-white studio: luminous reflections keep the graphite
  // hardware crisp and readable against the light editorial backdrop.
  return (
    <>
      <ambientLight intensity={0.64} color="#eef4fb" />
      <directionalLight position={[4.5, 6, 7]} intensity={2.5} color="#ffffff" />
      <directionalLight position={[-6, 2.5, 4]} intensity={1.3} color="#cfe4ff" />
      <directionalLight position={[1, -4, -5]} intensity={1.15} color="#9fc0e6" />
      <pointLight position={[-2.5, 1.8, 3]} intensity={14} distance={11} decay={2} color="#3b82f6" />
      <pointLight position={[4, 2.5, 2.5]} intensity={10} distance={9} decay={2} color="#ffffff" />

      <Environment resolution={512} frames={1} environmentIntensity={1.06}>
        <color attach="background" args={['#dde8f4']} />
        {/* large overhead softbox */}
        <Lightformer form="rect" intensity={5.5} color="#ffffff" position={[0, 5.5, 3]} scale={[11, 2.2, 1]} target={[0, 0, 0]} />
        {/* long vertical strip on the left for crisp rim highlights */}
        <Lightformer form="rect" intensity={6} color="#cfe3f8" position={[-7, 1.5, 2]} scale={[1.6, 9, 1]} target={[0, 0, 0]} />
        {/* cool key from camera right */}
        <Lightformer form="rect" intensity={6.5} color="#ffffff" position={[5.5, 2, 4]} scale={[2.6, 1.2, 1]} target={[0, 0, 0]} />
        {/* narrow bright strip – creates the long specular line across the lenses */}
        <Lightformer form="rect" intensity={9} color="#f2f9ff" position={[-2.5, 3.6, 5]} scale={[0.5, 5.5, 1]} target={[0, 0, 0]} rotation={[0, 0, 0.5]} />
        {/* electric blue accent underneath */}
        <Lightformer form="ring" intensity={3.6} color="#60a5fa" position={[0, -3.5, 2]} scale={4.2} target={[0, 0, 0]} />
        {/* warm-neutral kicker from behind right */}
        <Lightformer form="circle" intensity={4} color="#dbe7f5" position={[5, 1.5, -4]} scale={2.2} target={[0, 0, 0]} />
        {/* soft blue fill at the rear */}
        <Lightformer form="rect" intensity={2.4} color="#8fb4dc" position={[0, 0.5, -7]} scale={[12, 6, 1]} target={[0, 0, 0]} />
        {/* small bright dot for eye-light / lens reflections */}
        <Lightformer form="circle" intensity={12} color="#ffffff" position={[-1.1, 1.1, 6]} scale={0.5} target={[0, 0, 0]} />
      </Environment>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Camera director                                                    */
/* ------------------------------------------------------------------ */

const makeSolution = (): CameraSolution => ({
  pos: new THREE.Vector3(0, 0.6, 9),
  target: new THREE.Vector3(0, 0.1, 0),
  orbit: false,
  orbitRadius: 12,
  orbitBaseTarget: new THREE.Vector3(0, 0, 0),
  orbitBaseElevation: 0.1,
});

/**
 * Shared, throttled closing-showcase plan: the rig and the model assembly read
 * the same measured layout, and the DOM lock-up is only re-measured a few
 * times a second instead of on every frame.
 */
let planCache: ClosingPlan | null = null;
let planKey = '';
let planAt = -Infinity;

function closingPlanFor(vw: number, vh: number, time: number) {
  const key = `${vw}|${vh}`;
  if (!planCache || planKey !== key || time - planAt > 0.2 || time < planAt) {
    planCache = closingShowcase(vw, vh);
    planKey = key;
    planAt = time;
  }
  return planCache;
}

function dampVec(current: THREE.Vector3, target: THREE.Vector3, lambda: number, dt: number) {
  const k = 1 - Math.exp(-lambda * dt);
  current.lerp(target, k);
}

function SceneRig() {
  const { camera, size } = useThree();
  const bookRef = useRef<{ compact: boolean; book: PoseBook } | null>(null);
  const solution = useMemo(makeSolution, []);
  const smoothPos = useRef(new THREE.Vector3(0, 0.6, 9));
  const smoothTarget = useRef(new THREE.Vector3(0, 0.1, 0));
  const prevZone = useRef<Zone | null>(null);
  const prevCompact = useRef<boolean | null>(null);

  useFrame((state, delta) => {
    const compact = size.width < COMPACT_BREAKPOINT;
    if (!bookRef.current || bookRef.current.compact !== compact) {
      bookRef.current = { compact, book: buildPoseBook(compact) };
    }
    const book = bookRef.current.book;
    const aspect = Math.max(0.35, size.width / Math.max(1, size.height));
    const dt = Math.min(delta, 0.05);
    const cameraObj = camera as THREE.PerspectiveCamera;

    if (scene.zone === 'exploded' && scene.orbit && orbit.reset) {
      orbit.azimuth = 0;
      orbit.elevation = 0.12;
      orbit.radiusScale = 1;
      orbit.lastInteraction = 0;
      orbit.reset = false;
    }

    // Closing 360° overview: snap back to the front whenever the section is
    // (re)entered until the visitor interacts, then turn slowly like a
    // turntable once the lock-up is pinned. The accumulated yaw spins each
    // showcased component around its own vertical axis (see ModelAssembly).
    if (scene.zone === 'details') {
      if (overviewOrbit.reset) {
        overviewOrbit.azimuth = 0;
        overviewOrbit.elevation = 0;
        overviewOrbit.dragging = false;
        overviewOrbit.lastInteraction = 0;
        overviewOrbit.reset = false;
      }
      if (
        scene.finalEnter >= 0.995 &&
        !scene.reducedMotion &&
        overviewOrbit.lastInteraction === 0 &&
        !overviewOrbit.dragging
      ) {
        overviewOrbit.azimuth += dt * 0.15;
      }
    }

    const idleOrbit = orbit.lastInteraction === 0;

    // How It Works / Specifications carry the glasses in dedicated DOM slots;
    // measure the active slot so the model stays centred and sized to it at
    // every breakpoint.
    let frame: CameraFrame | undefined;
    if (scene.zone === 'how' || scene.zone === 'specs') {
      const slot = document.querySelector<HTMLElement>(
        scene.zone === 'how' ? '.how__model' : '.specs__model',
      );
      if (slot) {
        const r = slot.getBoundingClientRect();
        if (r.width > 60 && r.height > 40 && r.bottom > 0 && r.top < size.height) {
          const shift = (r.left + r.width / 2) / size.width - 0.5;
          const lift = 0.5 - (r.top + r.height / 2) / size.height;
          // The rendered glasses are ~0.93x the framing width and ~2.45:1 wide.
          const pxWidth = Math.min(r.width * 0.95, r.height * 2.45 * 0.93);
          frame = { shift, lift, fill: clamp(pxWidth / size.width / 0.93, 0.2, 0.98) };
        }
      }
    }

    solveCamera(
      scene.zone,
      book,
      aspect,
      compact,
      {
        heroExit: scene.heroExit,
        tech: scene.tech,
        explodedEnter: scene.explodedEnter,
        explodedP: scene.explodedP,
        details: scene.details,
        finalEnter: scene.finalEnter,
        orbitAz: orbit.azimuth,
        orbitEl: orbit.elevation,
        orbitRadiusScale: orbit.radiusScale,
        overviewAz: overviewOrbit.azimuth,
        overviewEl: overviewOrbit.elevation,
        closingLift:
          scene.zone === 'details'
            ? closingPlanFor(size.width, size.height, state.clock.elapsedTime).lift
            : undefined,
        time: state.clock.elapsedTime,
        idleOrbit,
        reducedMotion: scene.reducedMotion,
        frame,
      },
      solution,
    );

    const zoneChanged = prevZone.current !== scene.zone || prevCompact.current !== compact;
    if (zoneChanged || !scene.ready) {
      smoothPos.current.copy(solution.pos);
      smoothTarget.current.copy(solution.target);
      prevZone.current = scene.zone;
      prevCompact.current = compact;
    } else if (!solution.orbit) {
      dampVec(smoothPos.current, solution.pos, 4.6, dt);
      dampVec(smoothTarget.current, solution.target, 4.6, dt);
    }

    if (solution.orbit) {
      cameraObj.position.copy(solution.pos);
      cameraObj.lookAt(solution.target);
      smoothPos.current.copy(solution.pos);
      smoothTarget.current.copy(solution.target);
    } else {
      cameraObj.position.copy(smoothPos.current);
      if (scene.ready && !scene.reducedMotion) {
        const t = state.clock.elapsedTime;
        const px = scene.pointerX;
        const py = scene.pointerY;
        cameraObj.position.x += px * 0.13 + Math.sin(t * 0.24) * 0.03;
        cameraObj.position.y += -py * 0.07 + Math.sin(t * 0.36) * 0.026;
      }
      cameraObj.lookAt(smoothTarget.current);
    }

    if (cameraObj.fov !== CAMERA_FOV) {
      cameraObj.fov = CAMERA_FOV;
      cameraObj.updateProjectionMatrix();
    }
    viewBridge.camera = cameraObj;
    viewBridge.width = size.width;
    viewBridge.height = size.height;
  });

  return null;
}

/* ------------------------------------------------------------------ */
/*  Product assembly + scroll choreography                             */
/* ------------------------------------------------------------------ */

function buildCableGeometry(compact: boolean) {
  const layout = getLayout(compact).vpuTech;
  const portLocal = new THREE.Vector3(-0.46, 0.97, 0.04);
  const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(...layout.rot));
  const port = portLocal
    .clone()
    .multiplyScalar(layout.scale)
    .applyQuaternion(quat)
    .add(new THREE.Vector3(...layout.pos));

  const p0 = new THREE.Vector3(2.5, 0.055, -3.04);
  const p1 = p0.clone().add(new THREE.Vector3(0.12, -0.42, -0.08));
  const p2 = p0.clone().lerp(port, 0.42).add(new THREE.Vector3(0.28, -0.62, -0.65));
  const p3 = p0.clone().lerp(port, 0.78).add(new THREE.Vector3(0.2, -0.32, -0.32));
  const p4 = port.clone().add(new THREE.Vector3(-0.34, 0.14, -0.32));

  const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3, p4, port]);
  return new THREE.TubeGeometry(curve, 84, 0.034, 9, false);
}

/* ---- closing 360° showcase placement ---------------------------------- */

const _clRootPos = new THREE.Vector3();
const _clRootInv = new THREE.Quaternion();
const _clRootQuat = new THREE.Quaternion();
const _clSpinAxis = new THREE.Vector3(0, 1, 0);
const _clCentre = new THREE.Vector3();
const _clQuat = new THREE.Quaternion();
const _clPos = new THREE.Vector3();
const _clTargetQuat = new THREE.Quaternion();
const _clIdentity = new THREE.Quaternion();

/**
 * Write a closing-showcase pose for `part` onto its group. The slot comes from
 * the DOM-measured plan (world units around the orbit pivot), `appear` drives
 * the staggered rise/scale-in, and the result is converted into the parent
 * root's local frame so the hand-off from the detail shots stays continuous.
 * With `fromIdentity` the pose blends in from the group's resting local
 * transform (used by the glasses, which are already on stage).
 */
function placeClosingPart(
  group: THREE.Object3D,
  part: ClosingPart,
  slot: { xW: number; yW: number; zW: number; wW: number; hW: number },
  appear: number,
  spin: number,
  bob: number,
  fromIdentity: boolean,
) {
  const native = CLOSING_NATIVE[part];
  const centre = CLOSING_CENTRE[part];
  const scale = (slot.hW / native.h) * (fromIdentity ? 1 : 0.84 + 0.16 * appear);
  _clQuat.setFromAxisAngle(_clSpinAxis, spin);
  _clCentre.set(centre[0], centre[1], centre[2]).multiplyScalar(scale).applyQuaternion(_clQuat);
  _clPos.set(slot.xW, slot.yW, slot.zW).sub(_clCentre);
  _clPos.y += bob - (fromIdentity ? 0 : (1 - appear) * 0.26);
  _clPos.sub(_clRootPos).applyQuaternion(_clRootInv);
  _clTargetQuat.copy(_clRootInv).multiply(_clQuat);

  if (fromIdentity) {
    group.position.copy(_clPos).multiplyScalar(appear);
    group.quaternion.copy(_clIdentity).slerp(_clTargetQuat, appear);
    group.scale.setScalar(lerp(1, scale, appear));
  } else {
    group.position.copy(_clPos);
    group.quaternion.copy(_clTargetQuat);
    group.scale.setScalar(scale);
  }
}

function ModelAssembly() {
  const { size } = useThree();
  const root = useRef<THREE.Group>(null);
  const glassesG = useRef<THREE.Group>(null);
  const vpuG = useRef<THREE.Group>(null);
  const implantG = useRef<THREE.Group>(null);
  const telemetryG = useRef<THREE.Group>(null);
  const cableMesh = useRef<THREE.Mesh>(null);
  const appear = useRef(0);

  const cableGeo = useMemo(
    () => ({
      desktop: buildCableGeometry(false),
      compact: buildCableGeometry(true),
    }),
    [],
  );
  const cableMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#2f3f53',
        metalness: 0.15,
        roughness: 0.46,
        envMapIntensity: 0.8,
        transparent: true,
        opacity: 1,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      cableGeo.desktop.dispose();
      cableGeo.compact.dispose();
      cableMat.dispose();
    };
  }, [cableGeo, cableMat]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const compact = size.width < COMPACT_BREAKPOINT;
    const L = getLayout(compact);
    const zone = scene.zone;
    const motion = !scene.reducedMotion;
    const px = motion ? scene.pointerX : 0;
    const py = motion ? scene.pointerY : 0;
    const idle = motion ? t : 0;

    appear.current = scene.ready ? Math.min(1, appear.current + dt * 1.45) : 0;
    const ap = 1 - Math.pow(1 - appear.current, 3);

    const r = root.current;
    const g = glassesG.current;
    const v = vpuG.current;
    const im = implantG.current;
    const tm = telemetryG.current;
    if (!r || !g || !v || !im || !tm) return;

    let cableOpacity = 0;

    if (zone === 'hero') {
      // ---- hero presentation, flowing into the tech overview as the page scrolls ----
      const k = smoothstep(0.02, 0.98, scene.heroExit);
      const kk = k * k * (3 - 2 * k);
      const ease = 1 - Math.pow(1 - appear.current, 3);
      const bob = Math.sin(idle * 0.8) * 0.034;

      r.position.set(0, lerp(0.075 + bob - (1 - ease) * 0.35, 0.035, kk), 0);
      r.rotation.set(
        lerp(0.032 + py * 0.035 - (1 - ease) * 0.28, 0.02 + py * 0.02, kk),
        lerp(
          0.33 + Math.sin(idle * 0.32) * 0.06 + px * 0.065,
          0.018 + Math.sin(idle * 0.3) * 0.02 + px * 0.028,
          kk,
        ),
        lerp(0.012 + Math.sin(idle * 0.45) * 0.01, 0.004, kk),
      );
      r.scale.setScalar(lerp(0.94 + 0.06 * ease, 1, kk));

      g.visible = true;
      g.position.set(0, lerp(0, 0.02, kk) + Math.sin(idle * 0.75) * 0.01 * kk, 0);
      g.rotation.set(
        lerp(Math.sin(idle * 0.4) * 0.012, 0.018 + Math.sin(idle * 0.42) * 0.007, kk),
        lerp(0.02 + Math.sin(idle * 0.27) * 0.025, 0.02 + Math.sin(idle * 0.3) * 0.02, kk),
        lerp(0, 0.002 + Math.sin(idle * 0.33) * 0.005, kk),
      );
      g.scale.setScalar(1);

      // The VPU joins the composition as the hero hands off to the system overview.
      const vk = smoothstep(0.42, 1, k);
      v.visible = vk > 0.004;
      v.position.set(
        L.vpuTech.pos[0],
        L.vpuTech.pos[1] + (1 - vk) * -0.95 + Math.sin(idle * 0.82 + 1.1) * 0.032,
        L.vpuTech.pos[2],
      );
      v.rotation.set(
        L.vpuTech.rot[0] + Math.sin(idle * 0.55) * 0.016,
        L.vpuTech.rot[1] - (1 - vk) * 0.5 + Math.sin(idle * 0.4) * 0.035,
        L.vpuTech.rot[2],
      );
      v.scale.setScalar(L.vpuTech.scale * (0.55 + 0.45 * vk));

      im.visible = false;
      tm.visible = false;
      cableOpacity = vk;
    } else if (zone === 'how' || zone === 'specs') {
      // ---- light editorial chapters: the glasses stay on a floating 3D plate ----
      r.position.set(0, 0.05 + Math.sin(idle * 0.8) * 0.03, 0);
      r.rotation.set(
        0.028 + py * 0.03 + Math.sin(idle * 0.4) * 0.008,
        0.24 + px * 0.05 + Math.sin(idle * 0.3) * 0.024,
        0.004 + Math.sin(idle * 0.46) * 0.008,
      );
      r.scale.setScalar(1);
      g.visible = true;
      g.position.set(0, 0, 0);
      g.rotation.set(0, 0, 0);
      g.scale.setScalar(1);
      v.visible = false;
      im.visible = false;
      tm.visible = false;
      cableOpacity = 0;
    } else if (zone === 'tech') {
      // ---- five-chapter immersive product story -----------------------------
      const f = clamp(scene.tech * 5 - 0.5, 0, 4.35);
      const weights = techWeights(scene.tech);
      const ri = smootherstep(2.35, 3.0, f);

      r.position.set(0, 0.035 + Math.sin(idle * 0.7) * 0.028, 0);
      r.rotation.set(0.02 + py * 0.026, 0.018 + Math.sin(idle * 0.3) * 0.02 + px * 0.028, 0.004);
      r.scale.setScalar(1);

      g.visible = true;
      g.position.set(0, 0.02 + Math.sin(idle * 0.75) * 0.01, 0);
      g.rotation.set(
        0.018 + Math.sin(idle * 0.42) * 0.007,
        0.02 + weights.camera * 0.02,
        0.002 + Math.sin(idle * 0.33) * 0.005,
      );
      g.scale.setScalar(1);

      // VPU floats into the system overview alongside the glasses
      v.visible = true;
      v.position.set(
        L.vpuTech.pos[0],
        L.vpuTech.pos[1] + Math.sin(idle * 0.82 + 1.1) * 0.032,
        L.vpuTech.pos[2],
      );
      v.rotation.set(
        L.vpuTech.rot[0] + Math.sin(idle * 0.55) * 0.016,
        L.vpuTech.rot[1] + Math.sin(idle * 0.4) * 0.035,
        L.vpuTech.rot[2] + Math.sin(idle * 0.32) * 0.008,
      );
      v.scale.setScalar(L.vpuTech.scale);

      // Implant flies in for the wireless + electrode chapters
      if (ri > 0.002) {
        im.visible = true;
        im.position.set(
          L.implantTech.pos[0] - (1 - ri) * 0.4,
          L.implantTech.pos[1] + (1 - ri) * 2.1 + Math.sin(idle * 0.62 + 2.0) * 0.034 * ri,
          L.implantTech.pos[2] - (1 - ri) * 1.4,
        );
        im.rotation.set(
          L.implantTech.rot[0] + Math.sin(idle * 0.5 + 0.4) * 0.02 * ri,
          L.implantTech.rot[1] + (1 - ri) * 0.25 + Math.sin(idle * 0.36) * 0.028 * ri,
          L.implantTech.rot[2],
        );
        im.scale.setScalar(L.implantTech.scale * (0.74 + 0.26 * ri));
      } else {
        im.visible = false;
      }
      tm.visible = false;
      cableOpacity = 1;
    } else if (zone === 'exploded') {
      // ---- interactive exploded view ----------------------------------------
      const raw = smootherstep(0.55, 0.995, scene.explodedEnter);
      const mix = raw;
      const E = L.exploded;
      const bob = Math.sin(idle * 0.58 + 0.6) * 0.02 * mix;

      // Blend from the resting tech-composition transforms (mix = 0 matches the
      // array chapter) so the zone hand-off at explodedEnter = 0.55 is seamless.
      r.position.set(0, 0.035 + Math.sin(idle * 0.7) * 0.028 * (1 - mix) - mix * 0.045 + bob, 0);
      r.rotation.set(
        lerp(0.02 + py * 0.026, 0.02 - 0.07 + py * 0.02, mix),
        lerp(0.018 + Math.sin(idle * 0.3) * 0.02, Math.sin(idle * 0.26) * 0.012, mix) + px * lerp(0.028, 0.022, mix),
        lerp(0.004, 0, mix),
      );
      r.scale.setScalar(1);

      // Glasses
      g.visible = true;
      g.position.set(
        lerp(0, E.glasses.pos[0], mix),
        lerp(0.02 + Math.sin(idle * 0.75) * 0.01, E.glasses.pos[1], mix) + Math.sin(idle * 0.7 + 1.2) * 0.026 * mix,
        lerp(0, E.glasses.pos[2], mix),
      );
      g.rotation.set(
        lerp(0.018, E.glasses.rot[0], mix) + Math.sin(idle * 0.42) * 0.01 * mix,
        lerp(0.02, E.glasses.rot[1], mix) + Math.sin(idle * 0.31) * 0.022 * mix,
        lerp(0, E.glasses.rot[2], mix),
      );
      g.scale.setScalar(lerp(1, E.glasses.scale, mix));

      // VPU
      v.visible = true;
      v.position.set(
        lerp(L.vpuTech.pos[0], E.vpu.pos[0], mix),
        lerp(L.vpuTech.pos[1], E.vpu.pos[1], mix) + Math.sin(idle * 0.8 + 1.4) * 0.03 * mix,
        lerp(L.vpuTech.pos[2], E.vpu.pos[2], mix),
      );
      v.rotation.set(
        lerp(L.vpuTech.rot[0], E.vpu.rot[0], mix) + Math.sin(idle * 0.5) * 0.022 * mix,
        lerp(L.vpuTech.rot[1], E.vpu.rot[1], mix) + Math.sin(idle * 0.35) * 0.035 * mix,
        lerp(L.vpuTech.rot[2], E.vpu.rot[2], mix),
      );
      v.scale.setScalar(lerp(L.vpuTech.scale, E.vpu.scale, mix));

      // Implant (starts from its final tech-chapter placement)
      im.visible = true;
      im.position.set(
        lerp(L.implantTech.pos[0], E.implant.pos[0], mix),
        lerp(L.implantTech.pos[1], E.implant.pos[1], mix) + Math.sin(idle * 0.62 + 2.0) * 0.028 * mix,
        lerp(L.implantTech.pos[2], E.implant.pos[2], mix),
      );
      im.rotation.set(
        lerp(L.implantTech.rot[0], E.implant.rot[0], mix) + Math.sin(idle * 0.46 + 0.6) * 0.018 * mix,
        lerp(L.implantTech.rot[1], E.implant.rot[1], mix) + Math.sin(idle * 0.34 + 0.2) * 0.022 * mix,
        lerp(L.implantTech.rot[2], E.implant.rot[2], mix),
      );
      im.scale.setScalar(lerp(L.implantTech.scale, E.implant.scale, mix));

      // Wireless telemetry module
      const tmScale = smoothstep(0.2, 1.0, raw);
      if (tmScale > 0.004) {
        tm.visible = true;
        tm.position.set(
          E.telemetry.pos[0],
          lerp(E.telemetry.pos[1] - 1.25, E.telemetry.pos[1], tmScale) + Math.sin(idle * 0.66 + 2.6) * 0.022 * tmScale,
          lerp(E.telemetry.pos[2] - 0.9, E.telemetry.pos[2], tmScale),
        );
        tm.rotation.set(
          E.telemetry.rot[0] + Math.sin(idle * 0.4 + 1.1) * 0.014 * tmScale,
          E.telemetry.rot[1] + Math.sin(idle * 0.32 + 0.7) * 0.022 * tmScale,
          E.telemetry.rot[2],
        );
        tm.scale.setScalar(E.telemetry.scale * tmScale);
      } else {
        tm.visible = false;
      }

      cableOpacity = clamp(1 - mix * 4.2, 0, 1);
    } else if (zone === 'details') {
      // ---- detail gallery + closing 360° showcase --------------------------
      const f = clamp(scene.details * 4 - 0.5, 0, 3);
      const yaws = [0.025, 0.005, 0.03, 0.085];
      const i = Math.min(2, Math.floor(f));
      const yawBase = lerp(yaws[i], yaws[i + 1], smoothstep(0, 1, f - i));
      const fe = smoothstep(0, 0.9, scene.finalEnter);

      // The root settles upright in world space as the closing lock-up
      // arrives; the trio's placement then lives in the measured plan below.
      r.position.set(
        Math.sin(idle * 0.22) * 0.03 * (1 - fe),
        lerp(0.072 + Math.sin(idle * 0.7) * 0.024, 0, fe),
        0,
      );
      r.rotation.set(
        lerp(0.025 + py * 0.032 + Math.sin(idle * 0.36) * 0.008, 0, fe),
        lerp(yawBase + px * 0.05 + Math.sin(idle * 0.28) * 0.018, 0, fe),
        lerp(Math.sin(idle * 0.4) * 0.006, 0, fe),
      );
      r.scale.setScalar(1);

      _clRootPos.copy(r.position);
      _clRootQuat.setFromEuler(r.rotation);
      _clRootInv.copy(_clRootQuat).invert();

      const plan = closingPlanFor(size.width, size.height, t);
      const spinBase = CLOSING_VIEW.az + overviewOrbit.azimuth;

      // Glasses glide from the detail plate into their showcase slot.
      const kg = smoothstep(0.02, 0.8, scene.finalEnter);
      g.visible = true;
      placeClosingPart(
        g,
        'glasses',
        plan.items.glasses,
        kg,
        spinBase,
        Math.sin(idle * 0.6) * 0.012 * kg,
        true,
      );

      // VPU and implant rise and turn into place, staggered behind the glasses.
      const kv = smoothstep(0.24, 0.9, scene.finalEnter);
      v.visible = kv > 0.004;
      placeClosingPart(
        v,
        'vpu',
        plan.items.vpu,
        kv,
        spinBase + (1 - kv) * 0.75,
        Math.sin(idle * 0.62 + 1.4) * 0.014 * kv,
        false,
      );

      const ki = smoothstep(0.36, 0.985, scene.finalEnter);
      im.visible = ki > 0.004;
      placeClosingPart(
        im,
        'implant',
        plan.items.implant,
        ki,
        spinBase - (1 - ki) * 0.6,
        Math.sin(idle * 0.58 + 2.9) * 0.014 * ki,
        false,
      );

      tm.visible = false;
      cableOpacity = 0;
    }

    // ---- cable visibility / opacity ----------------------------------------
    if (cableMesh.current) {
      const mat = cableMesh.current.material as THREE.MeshStandardMaterial;
      cableMesh.current.visible = cableOpacity > 0.025;
      mat.opacity = cableOpacity;
      mat.transparent = cableOpacity < 0.999;
      mat.depthWrite = cableOpacity > 0.5;
      const targetGeo = compact ? cableGeo.compact : cableGeo.desktop;
      if (cableMesh.current.geometry !== targetGeo) cableMesh.current.geometry = targetGeo;
    }
  });

  return (
    <group ref={root}>
      <group ref={glassesG}>
        <ArgusGlasses />
      </group>
      <group ref={vpuG}>
        <ProcessingUnit />
      </group>
      <group ref={implantG}>
        <RetinalImplant />
      </group>
      <group ref={telemetryG}>
        <TelemetryModule />
      </group>
      <mesh ref={cableMesh} material={cableMat} visible={false} frustumCulled={false} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Additive halo sprites that follow the live components              */
/* ------------------------------------------------------------------ */

function GlowLayer() {
  const glowTex = useMemo(() => makeGlowTexture(), []);
  const cameraGlow = useRef<THREE.Sprite>(null);
  const vpuGlow = useRef<THREE.Sprite>(null);
  const linkGlow = useRef<THREE.Sprite>(null);
  const arrayGlow = useRef<THREE.Sprite>(null);
  const weights = useRef({ cam: 0, vpu: 0, link: 0, arr: 0 });
  const v = useMemo(() => new THREE.Vector3(), []);
  const v2 = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => () => glowTex.dispose(), [glowTex]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const zone = scene.zone;
    let camW = 0;
    let vpuW = 0;
    let linkW = 0;
    let arrW = 0;
    let linkTarget: THREE.Object3D | null = anchors.explodedLink;

    if (zone === 'tech') {
      const w = techWeights(scene.tech);
      camW = w.camera * 0.62;
      vpuW = w.vpu * 0.58;
      linkW = w.telemetry * 0.52;
      arrW = w.array * 0.68;
      linkTarget = null;
    } else if (zone === 'exploded') {
      const m = smoothstep(0.45, 1.0, scene.explodedEnter);
      camW = m * 0.16;
      vpuW = m * 0.14;
      linkW = m * 0.25;
      arrW = m * 0.16;
    } else if (zone === 'details') {
      const f = clamp(scene.details * 4 - 0.5, 0, 3);
      const closing = smoothstep(0.45, 0.985, scene.finalEnter);
      camW = bell(f, 2, 0.5) * 0.6 + bell(f, 3, 0.46) * 0.24 + closing * 0.22;
      vpuW = closing * 0.4;
      arrW = closing * 0.52;
      linkTarget = null;
    } else if (zone === 'how' || zone === 'specs') {
      camW = 0.3;
    }
    if (scene.reducedMotion) {
      camW *= 0.85;
      vpuW *= 0.85;
      linkW *= 0.85;
      arrW *= 0.85;
    }
    // Frame-rate independent damping removes the halo pops at zone hand-offs.
    const k = 1 - Math.exp(-4.2 * dt);
    const w = weights.current;
    w.cam += (camW - w.cam) * k;
    w.vpu += (vpuW - w.vpu) * k;
    w.link += (linkW - w.link) * k;
    w.arr += (arrW - w.arr) * k;

    const pulse = scene.reducedMotion ? 0.9 : 0.88 + 0.12 * Math.sin(t * 1.8);

    const place = (sprite: THREE.Sprite | null, anchor: THREE.Object3D | null | undefined, weight: number, size: number) => {
      if (!sprite) return;
      const mat = sprite.material as THREE.SpriteMaterial;
      if (!anchor || weight <= 0.006) {
        sprite.visible = false;
        return;
      }
      anchor.getWorldPosition(v);
      sprite.position.copy(v);
      sprite.visible = true;
      sprite.scale.setScalar(size);
      mat.opacity = Math.min(0.85, weight * pulse);
    };

    place(cameraGlow.current, anchors.cameraLens, w.cam, 1.15);
    place(vpuGlow.current, anchors.vpuCenter, w.vpu, 2.25);

    if (linkTarget) {
      place(linkGlow.current, linkTarget, w.link, 2.4);
    } else if (anchors.glassesTelemetry && anchors.implantCoil) {
      anchors.glassesTelemetry.getWorldPosition(v);
      anchors.implantCoil.getWorldPosition(v2);
      v.lerp(v2, 0.52);
      v.y += 0.35;
      if (linkGlow.current) {
        const mat = linkGlow.current.material as THREE.SpriteMaterial;
        linkGlow.current.position.copy(v);
        linkGlow.current.visible = w.link > 0.006;
        linkGlow.current.scale.setScalar(2.3);
        mat.opacity = Math.min(0.85, w.link * pulse);
      }
    } else if (linkGlow.current) {
      linkGlow.current.visible = false;
    }

    place(arrayGlow.current, anchors.implantArray, w.arr, 2.9);
  });

  const makeMat = () =>
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#bfdfff',
      transparent: true,
      opacity: 0,
      // Normal blending keeps the halo visible on the light paper backdrop.
      blending: THREE.NormalBlending,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    });

  // Sprite materials are cheap; created once for the lifetime of the scene.
  const mats = useMemo(
    () => ({
      camera: makeMat(),
      vpu: makeMat(),
      link: makeMat(),
      array: makeMat(),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [glowTex],
  );

  return (
    <>
      <sprite ref={cameraGlow} material={mats.camera} visible={false} renderOrder={8} />
      <sprite ref={vpuGlow} material={mats.vpu} visible={false} renderOrder={8} />
      <sprite ref={linkGlow} material={mats.link} visible={false} renderOrder={8} />
      <sprite ref={arrayGlow} material={mats.array} visible={false} renderOrder={8} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Wireless telemetry arcs between glasses and implant               */
/* ------------------------------------------------------------------ */

const ARC_COUNT = 3;
const PULSES_PER_ARC = 2;
const LINK_PHASES = [0, 0.36, 0.72];
const LINK_SPEED = 0.36;
const LINK_DENSITY = 2;
// Normalised arcs in a local frame: start = (0,0,0), end = (1,0,0).
const LINK_ARC_DEFS: [number, number, number][][] = [
  [
    [0, 0, 0],
    [0.2, 0.96, 0.42],
    [0.72, 1.04, 0.52],
    [1, 0, 0],
  ],
  [
    [0, 0, 0],
    [0.22, 0.66, 0.34],
    [0.74, 0.74, 0.42],
    [1, 0, 0],
  ],
  [
    [0, 0, 0],
    [0.24, 0.38, 0.22],
    [0.74, 0.44, 0.28],
    [1, 0, 0],
  ],
];

function WirelessLink() {
  const group = useRef<THREE.Group>(null);
  const pulses = useRef<(THREE.Sprite | null)[]>([]);
  const weight = useRef(0);
  const timeRef = useRef(0);
  const glowTex = useMemo(() => makeGlowTexture(), []);
  const arcMat = useMemo(
    () => makeArcMaterial({ color: '#2b6be8', hotColor: '#9cc8ff', speed: LINK_SPEED, pulseDensity: LINK_DENSITY }),
    [],
  );
  const pulseMats = useMemo(
    () =>
      Array.from(
        { length: ARC_COUNT * PULSES_PER_ARC },
        () =>
          new THREE.SpriteMaterial({
            map: glowTex,
            color: '#ffffff',
            transparent: true,
            opacity: 0,
            blending: THREE.NormalBlending,
            depthWrite: false,
            toneMapped: false,
          }),
      ),
    [glowTex],
  );

  // Arcs are built once in a normalised space and re-fitted between the two
  // anchors every frame — no per-frame geometry allocation or disposal churn.
  const arcs = useMemo(
    () => LINK_ARC_DEFS.map((pts, i) => makeArcGeometry(pts, 0.0125 - i * 0.0009, LINK_PHASES[i], 64, 8)),
    [],
  );
  const basis = useMemo(
    () => ({
      x: new THREE.Vector3(),
      y: new THREE.Vector3(),
      z: new THREE.Vector3(),
      m: new THREE.Matrix4(),
      q: new THREE.Quaternion(),
    }),
    [],
  );
  const vStart = useMemo(() => new THREE.Vector3(), []);
  const vEnd = useMemo(() => new THREE.Vector3(), []);
  const vTmp = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    return () => {
      arcs.forEach((a) => a.geo.dispose());
      arcMat.dispose();
      pulseMats.forEach((m) => m.dispose());
      glowTex.dispose();
    };
  }, [arcs, arcMat, pulseMats, glowTex]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const g = group.current;
    if (!g) return;
    const reduced = scene.reducedMotion;

    const target = scene.zone === 'tech' ? techWeights(scene.tech).telemetry : 0;
    weight.current = damp(weight.current, target, 4.2, dt);
    if (!reduced) timeRef.current += dt;
    const t = timeRef.current;
    const w = weight.current;

    const visible = w > 0.012 && !!anchors.glassesTelemetry && !!anchors.implantCoil;
    g.visible = visible;
    arcMat.uniforms.uTime.value = t;
    arcMat.uniforms.uOpacity.value = 0.9 * w;
    arcMat.uniforms.uPulse.value = reduced ? 0.3 : 1;

    if (!visible) {
      for (let i = 0; i < pulses.current.length; i++) {
        const sp = pulses.current[i];
        if (sp) sp.visible = false;
      }
      return;
    }

    anchors.glassesTelemetry!.getWorldPosition(vStart);
    anchors.implantCoil!.getWorldPosition(vEnd);
    basis.x.subVectors(vEnd, vStart);
    const dist = basis.x.length();
    if (dist < 0.0001) return;
    basis.x.multiplyScalar(1 / dist);
    basis.z.set(0, 0, 1);
    basis.y.crossVectors(basis.z, basis.x);
    if (basis.y.lengthSq() < 1e-5) basis.y.set(0, 1, 0);
    basis.y.normalize();
    basis.z.crossVectors(basis.x, basis.y).normalize();
    basis.m.makeBasis(basis.x, basis.y, basis.z);
    basis.q.setFromRotationMatrix(basis.m);

    const height = clamp(dist * 0.3, 0.55, 1.7);
    const depth = Math.min(dist * 0.42, 1.1);
    g.position.copy(vStart);
    g.quaternion.copy(basis.q);
    g.scale.set(dist, height, depth);
    g.updateMatrixWorld(true);

    for (let i = 0; i < arcs.length; i++) {
      for (let k = 0; k < PULSES_PER_ARC; k++) {
        const idx = i * PULSES_PER_ARC + k;
        const sprite = pulses.current[idx];
        if (!sprite) continue;
        const mat = pulseMats[idx];
        const u = arcPulseU(k, LINK_PHASES[i], t, LINK_SPEED, LINK_DENSITY);
        const edge = arcEdgeFade(u);
        const strength = arcPulseStrength(u, LINK_PHASES[i], t, LINK_SPEED, LINK_DENSITY);
        const op = reduced ? 0 : w * edge * 0.9;
        mat.opacity = op;
        sprite.visible = op > 0.012;
        if (sprite.visible) {
          arcs[i].curve.getPointAt(clamp(u, 0, 1), vTmp);
          vTmp.applyMatrix4(g.matrixWorld);
          sprite.position.copy(vTmp);
          sprite.scale.setScalar(0.22 + 0.14 * strength);
        }
      }
    }
  });

  return (
    <>
      <group ref={group} visible={false}>
        {arcs.map((arc, k) => (
          <mesh key={k} geometry={arc.geo} material={arcMat} renderOrder={7} frustumCulled={false} />
        ))}
      </group>
      {pulseMats.map((mat, i) => (
        <sprite
          key={i}
          ref={(s) => { pulses.current[i] = s; }}
          material={mat}
          renderOrder={9}
          visible={false}
        />
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Canvas wrapper                                                     */
/* ------------------------------------------------------------------ */

export function SceneCanvas({ active }: { active: boolean }) {
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      scene.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      scene.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onLeave = () => {
      scene.pointerX = 0;
      scene.pointerY = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div className="scene-layer" aria-hidden="true">
      <Canvas
        frameloop={active ? 'always' : 'never'}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        camera={{ fov: CAMERA_FOV, near: 0.1, far: 150, position: [0, 0.6, 9] }}
        resize={{ scroll: false, debounce: { scroll: 50, resize: 80 } }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.12;
        }}
      >
        <StudioLighting />
        <SceneRig />
        <ModelAssembly />
        <GlowLayer />
        <WirelessLink />
      </Canvas>
    </div>
  );
}

/* re-export for overlays that share the material palette */
export { materials };
