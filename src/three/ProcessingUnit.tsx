import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { anchors } from '../lib/sceneAnchors';
import { bell, damp, lerp, scene, smoothstep } from '../lib/sceneState';
import {
  makeElectrodeGlowTexture,
  makeRoundedOutlineGeometry,
  makeSpeakerHoleTexture,
  makeVpuLabelTexture,
  makeVpuRearLabelTexture,
  materials,
} from './geometry';

const HOLE_COLS = 12;
const HOLE_ROWS = 5;
const holeDummy = new THREE.Object3D();

/** Counterbored Torx-style fastener, shared by the glass corners and rear plate. */
function SocketScrew({
  position,
  radius = 0.018,
  rotationZ = 0,
  flip = false,
}: {
  position: [number, number, number];
  radius?: number;
  rotationZ?: number;
  flip?: boolean;
}) {
  return (
    <group position={position} rotation={[0, flip ? Math.PI : 0, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.vpuBodyDeep}>
        <cylinderGeometry args={[radius * 1.3, radius * 1.3, 0.01, 24]} />
      </mesh>
      <mesh position={[0, 0, 0.004]} rotation={[Math.PI / 2, 0, 0]} material={materials.vpuBezel}>
        <cylinderGeometry args={[radius, radius * 1.04, 0.011, 24]} />
      </mesh>
      <mesh position={[0, 0, 0.008]} rotation={[Math.PI / 2, 0, rotationZ]} material={materials.moduleGraphite}>
        <cylinderGeometry args={[radius * 0.5, radius * 0.5, 0.006, 6]} />
      </mesh>
    </group>
  );
}

export function ProcessingUnit() {
  const labelTex = useMemo(() => makeVpuLabelTexture(), []);
  const rearLabelTex = useMemo(() => makeVpuRearLabelTexture(), []);
  const holeTex = useMemo(() => makeSpeakerHoleTexture(), []);
  const haloTex = useMemo(() => makeElectrodeGlowTexture(), []);

  const bandGeo = useMemo(() => makeRoundedOutlineGeometry(1.138, 1.768, 0.192, 0.027, 0.2), []);
  const bezelGeo = useMemo(() => makeRoundedOutlineGeometry(1.108, 1.738, 0.178, 0.029, 0.05), []);
  const chamferGeo = useMemo(() => makeRoundedOutlineGeometry(1.072, 1.702, 0.166, 0.011, 0.02), []);
  const deckInlayGeo = useMemo(() => makeRoundedOutlineGeometry(0.862, 0.582, 0.076, 0.007, 0.012), []);
  const deckRearGeo = useMemo(() => makeRoundedOutlineGeometry(0.5, 1.24, 0.15, 0.012, 0.016), []);

  const holesRef = useRef<THREE.InstancedMesh>(null);
  const ledMat = useRef<THREE.MeshBasicMaterial>(null);
  const ledHalo = useRef<THREE.MeshBasicMaterial>(null);
  const glowWeight = useRef(0);
  const phase = useRef(0);

  // Outward direction of the cable's final approach, used to aim the overmolded boot.
  const bootQuat = useMemo(() => {
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-0.7, 0.29, -0.66).normalize());
    return q;
  }, []);

  // Dial graduation marks sweeping around the rotary control (radians, 0 = +x).
  // The scale wraps the top of the dial; the lowest arc is left clear.
  const dialTicks = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * Math.PI * 2;
        return { a, major: i % 7 === 3 };
      }).filter((tick) => Math.sin(tick.a) >= -0.58),
    [],
  );

  useEffect(() => {
    return () => {
      labelTex.dispose();
      rearLabelTex.dispose();
      holeTex.dispose();
      haloTex.dispose();
      bandGeo.dispose();
      bezelGeo.dispose();
      chamferGeo.dispose();
      deckInlayGeo.dispose();
      deckRearGeo.dispose();
    };
  }, [labelTex, rearLabelTex, holeTex, haloTex, bandGeo, bezelGeo, chamferGeo, deckInlayGeo, deckRearGeo]);

  useLayoutEffect(() => {
    if (!holesRef.current) return;
    let i = 0;
    for (let r = 0; r < HOLE_ROWS; r++) {
      for (let c = 0; c < HOLE_COLS; c++) {
        const x = (c - (HOLE_COLS - 1) / 2) * 0.0515;
        const y = -0.288 + (r - (HOLE_ROWS - 1) / 2) * 0.0465;
        holeDummy.position.set(x, y, 0);
        holeDummy.updateMatrix();
        holesRef.current.setMatrixAt(i, holeDummy.matrix);
        i++;
      }
    }
    holesRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const target =
      scene.zone === 'tech'
        ? bell(scene.tech * 5 - 0.5, 2, 0.6)
        : scene.zone === 'exploded'
          ? 0.55
          : scene.zone === 'details'
            ? smoothstep(0.55, 0.98, scene.finalEnter) * 0.6
            : scene.zone === 'hero'
              ? 0.35
              : 0;
    glowWeight.current = damp(glowWeight.current, target, 3.2, dt);
    if (!scene.reducedMotion) phase.current += dt;
    const t = phase.current;
    const w = glowWeight.current;

    // Smooth breathing with two incommensurate harmonics — no abrupt ticks.
    const breath = scene.reducedMotion
      ? 0.78
      : 0.58 + 0.24 * (0.5 + 0.5 * Math.sin(t * 1.9)) + 0.14 * (0.5 + 0.5 * Math.sin(t * 5.3));

    if (ledMat.current) {
      const f = 0.3 + 0.7 * w;
      ledMat.current.color.setRGB(lerp(0.24, 0.52, f), lerp(0.52, 0.82, f), 1);
      ledMat.current.opacity = (0.34 + 0.66 * breath) * (0.4 + 0.6 * w) + 0.1;
    }
    if (ledHalo.current) {
      ledHalo.current.opacity = (0.2 + 0.5 * w) * breath;
    }
  });

  return (
    <group name="vpu">
      {/* ---- chassis: bead-blasted midnight graphite core + layered bumper ---- */}
      <RoundedBox
        args={[1.1, 1.73, 0.36]}
        radius={0.16}
        smoothness={10}
        material={materials.vpuBodyDeep}
        position={[0, 0, -0.03]}
      />
      {/* satin graphite side band */}
      <mesh geometry={bandGeo} material={materials.vpuBody} position={[0, 0, -0.03]} />
      {/* brushed titanium front bezel */}
      <mesh geometry={bezelGeo} material={materials.vpuBezel} position={[0, 0, 0.118]} />
      {/* bright polished chamfer framing the cover glass */}
      <mesh geometry={chamferGeo} material={materials.vpuChamfer} position={[0, 0, 0.148]} />

      {/* ---- flush obsidian glass faceplate ---- */}
      <RoundedBox args={[1.06, 1.69, 0.055]} radius={0.15} smoothness={10} material={materials.vpuGlass} position={[0, 0, 0.137]} />

      {/* wordmark + technical microtype */}
      <mesh position={[0, 0.315, 0.166]}>
        <planeGeometry args={[0.85, 0.53125]} />
        <meshBasicMaterial map={labelTex} transparent depthWrite={false} toneMapped={false} opacity={0.97} />
      </mesh>

      {/* status LED in a machined bezel */}
      <group position={[0.365, 0.698, 0.165]}>
        <mesh position={[0, 0, 0.004]} material={materials.vpuBezel}>
          <torusGeometry args={[0.051, 0.0095, 16, 44]} />
        </mesh>
        <mesh position={[0, 0, -0.006]} rotation={[Math.PI / 2, 0, 0]} material={materials.vpuBodyDeep}>
          <cylinderGeometry args={[0.053, 0.053, 0.024, 36]} />
        </mesh>
        <mesh position={[0, 0, 0.0045]} rotation={[Math.PI / 2, 0, 0]} material={materials.vpuChamfer}>
          <cylinderGeometry args={[0.0415, 0.0435, 0.006, 32]} />
        </mesh>
        <mesh position={[0, 0, 0.0075]} material={materials.vpuGlass}>
          <circleGeometry args={[0.039, 30]} />
        </mesh>
        <mesh position={[0, 0, 0.0095]} renderOrder={4}>
          <circleGeometry args={[0.031, 30]} />
          <meshBasicMaterial ref={ledMat} color="#6fb9ff" transparent opacity={0.85} toneMapped={false} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0, 0.0145]} renderOrder={3}>
          <circleGeometry args={[0.16, 32]} />
          <meshBasicMaterial
            ref={ledHalo}
            map={haloTex}
            color="#4b91f7"
            transparent
            opacity={0.2}
            blending={THREE.NormalBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* corner fasteners on the glass */}
      {([[-1, 1], [1, 1], [-1, -1], [1, -1]] as const).map(([sx, sy]) => (
        <SocketScrew
          key={`${sx}-${sy}`}
          position={[sx * 0.438, sy * 0.738, 0.165]}
          radius={0.016}
          rotationZ={sx * 0.4 + sy * 0.2}
        />
      ))}

      {/* ---- lower control deck ---- */}
      <RoundedBox
        args={[0.92, 0.64, 0.05]}
        radius={0.095}
        smoothness={8}
        material={materials.vpuDeck}
        position={[0, -0.4, 0.154]}
      />
      <mesh geometry={deckInlayGeo} material={materials.vpuChamfer} position={[0, -0.4, 0.1765]} />

      {/* recessed acoustic grille panel */}
      <RoundedBox
        args={[0.66, 0.25, 0.02]}
        radius={0.06}
        smoothness={7}
        material={materials.vpuBodyDeep}
        position={[0, -0.3, 0.181]}
      />

      {/* punched speaker perforations */}
      <instancedMesh ref={holesRef} args={[undefined, undefined, HOLE_COLS * HOLE_ROWS]} frustumCulled={false} position={[0, 0, 0.1925]}>
        <circleGeometry args={[0.0252, 24]} />
        <meshBasicMaterial map={holeTex} transparent depthWrite={false} toneMapped={false} />
      </instancedMesh>

      {/* tactile key with rubber grip + micro LED */}
      <RoundedBox
        args={[0.43, 0.092, 0.048]}
        radius={0.045}
        smoothness={7}
        material={materials.vpuKey}
        position={[-0.15, -0.558, 0.188]}
      />
      <RoundedBox
        args={[0.255, 0.028, 0.014]}
        radius={0.014}
        smoothness={5}
        material={materials.moduleRubber}
        position={[-0.202, -0.558, 0.214]}
      />
      <mesh position={[0.008, -0.558, 0.213]} material={materials.blueAccent}>
        <circleGeometry args={[0.0115, 18]} />
      </mesh>
      {/* recessed seat under the key */}
      <RoundedBox
        args={[0.47, 0.125, 0.018]}
        radius={0.03}
        smoothness={6}
        material={materials.vpuBodyDeep}
        position={[-0.15, -0.558, 0.182]}
      />

      {/* knurled rotary dial with graduated scale */}
      <group position={[0.272, -0.56, 0.178]}>
        {/* dial scale ticks printed on the deck */}
        {dialTicks.map((tick, i) => (
          <mesh
            key={i}
            position={[Math.cos(tick.a) * 0.128, Math.sin(tick.a) * 0.128, 0.004]}
            rotation={[0, 0, tick.a]}
            material={tick.major ? materials.vpuChamfer : materials.moduleTitaniumDark}
          >
            <boxGeometry args={[tick.major ? 0.018 : 0.011, tick.major ? 0.006 : 0.004, 0.004]} />
          </mesh>
        ))}
        <mesh position={[0, 0, -0.004]} rotation={[Math.PI / 2, 0, 0]} material={materials.vpuBodyDeep}>
          <cylinderGeometry args={[0.115, 0.115, 0.014, 48]} />
        </mesh>
        <mesh position={[0, 0, 0.005]} material={materials.vpuBezel}>
          <torusGeometry args={[0.106, 0.0075, 14, 52]} />
        </mesh>
        <mesh position={[0, 0, 0.028]} rotation={[Math.PI / 2, 0, 0]} material={materials.vpuKey}>
          <cylinderGeometry args={[0.093, 0.099, 0.042, 48]} />
        </mesh>
        {Array.from({ length: 32 }).map((_, i) => {
          const a = (i / 32) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * 0.0975, Math.sin(a) * 0.0975, 0.03]}
              rotation={[0, 0, a]}
              material={materials.vpuChamfer}
            >
              <boxGeometry args={[0.009, 0.0065, 0.034]} />
            </mesh>
          );
        })}
        <mesh position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={materials.vpuBodyDeep}>
          <cylinderGeometry args={[0.076, 0.081, 0.012, 44]} />
        </mesh>
        <mesh position={[0, 0, 0.056]} rotation={[Math.PI / 2, 0, 0]} material={materials.vpuGlass}>
          <cylinderGeometry args={[0.066, 0.066, 0.006, 40]} />
        </mesh>
        <mesh position={[0, 0, 0.0595]} material={materials.vpuChamfer}>
          <torusGeometry args={[0.057, 0.0048, 10, 44]} />
        </mesh>
        <mesh position={[0, 0.058, 0.061]} material={materials.blueAccent}>
          <boxGeometry args={[0.012, 0.03, 0.006]} />
        </mesh>
      </group>

      {/* ---- right side key ---- */}
      <group position={[0.588, 0.22, -0.02]}>
        <RoundedBox args={[0.06, 0.31, 0.13]} radius={0.026} smoothness={6} material={materials.vpuKey} />
        <RoundedBox args={[0.02, 0.205, 0.082]} radius={0.01} smoothness={5} material={materials.moduleRubber} position={[0.026, 0, 0]} />
        {[-0.05, 0, 0.05].map((y) => (
          <mesh key={y} position={[0.038, y, 0]} material={materials.vpuBody} rotation={[Math.PI / 2, 0, 0]}>
            <boxGeometry args={[0.008, 0.1, 0.006]} />
          </mesh>
        ))}
      </group>

      {/* ---- left side rubberised grip rail ---- */}
      <group position={[-0.556, -0.24, -0.03]}>
        <RoundedBox args={[0.036, 0.66, 0.15]} radius={0.016} smoothness={6} material={materials.moduleRubber} />
        {[-0.24, -0.16, -0.08, 0, 0.08, 0.16, 0.24].map((y) => (
          <RoundedBox key={y} args={[0.05, 0.036, 0.12]} radius={0.014} smoothness={5} material={materials.vpuKey} position={[0.002, y, 0]} />
        ))}
      </group>

      {/* ---- top-left cable connector with ribbed strain relief ---- */}
      <RoundedBox
        args={[0.235, 0.2, 0.27]}
        radius={0.058}
        smoothness={7}
        material={materials.vpuBody}
        position={[-0.42, 0.83, 0]}
      />
      <SocketScrew position={[-0.42, 0.835, 0.134]} radius={0.016} rotationZ={0.3} />
      <RoundedBox
        args={[0.15, 0.05, 0.09]}
        radius={0.022}
        smoothness={5}
        material={materials.moduleRubber}
        position={[-0.19, 0.9, -0.02]}
      />
      <group position={[-0.46, 0.97, 0.04]} quaternion={bootQuat}>
        <mesh position={[0, -0.035, 0]} material={materials.vpuBezel}>
          <cylinderGeometry args={[0.075, 0.075, 0.05, 30]} />
        </mesh>
        <mesh position={[0, -0.005, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.vpuBodyDeep}>
          <torusGeometry args={[0.071, 0.01, 12, 32]} />
        </mesh>
        <mesh position={[0, 0.07, 0]} material={materials.moduleRubber}>
          <cylinderGeometry args={[0.05, 0.068, 0.21, 30]} />
        </mesh>
        {[0.01, 0.06, 0.11].map((y, i) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.vpuBezel}>
            <torusGeometry args={[0.064 - i * 0.005, 0.0075, 12, 32]} />
          </mesh>
        ))}
      </group>

      {/* ---- top-right lanyard eyelet ---- */}
      <group position={[0.3, 0.885, -0.02]}>
        <RoundedBox args={[0.17, 0.055, 0.09]} radius={0.02} smoothness={5} material={materials.vpuKey} />
        <mesh position={[0, 0.018, -0.012]} material={materials.vpuChamfer}>
          <torusGeometry args={[0.058, 0.016, 16, 40, Math.PI]} />
        </mesh>
      </group>

      {/* ---- rear spring belt clip + identification plate ---- */}
      <mesh position={[0, 0.74, -0.214]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.5, 0.113]} />
        <meshBasicMaterial map={rearLabelTex} transparent depthWrite={false} toneMapped={false} opacity={0.9} />
      </mesh>
      <mesh geometry={deckRearGeo} material={materials.vpuChamfer} position={[0, 0.06, -0.213]} />
      <RoundedBox
        args={[0.42, 1.16, 0.06]}
        radius={0.07}
        smoothness={7}
        position={[0, 0.06, -0.215]}
        material={materials.vpuBodyDeep}
      />
      <RoundedBox
        args={[0.3, 1.02, 0.05]}
        radius={0.045}
        smoothness={7}
        position={[0, 0.05, -0.288]}
        material={materials.vpuKey}
      />
      <mesh position={[0, 0.53, -0.262]} rotation={[0, 0, Math.PI / 2]} material={materials.vpuBezel}>
        <cylinderGeometry args={[0.042, 0.042, 0.34, 28]} />
      </mesh>
      <RoundedBox
        args={[0.24, 0.78, 0.022]}
        radius={0.03}
        smoothness={5}
        position={[0, -0.02, -0.325]}
        material={materials.moduleRubber}
      />
      <RoundedBox
        args={[0.3, 0.07, 0.1]}
        radius={0.03}
        smoothness={5}
        position={[0, -0.475, -0.25]}
        material={materials.vpuBody}
      />
      {([[-1, 1], [1, 1], [-1, -1], [1, -1]] as const).map(([sx, sy]) => (
        <SocketScrew
          key={`rear-${sx}-${sy}`}
          position={[sx * 0.17, 0.06 + sy * 0.5, -0.245]}
          radius={0.02}
          rotationZ={sx * 0.5}
          flip
        />
      ))}

      {/* Anchor objects */}
      <object3D ref={(o) => { anchors.vpuCenter = o; }} position={[0, 0, 0.2]} />
      <object3D ref={(o) => { anchors.vpuPort = o; }} position={[-0.46, 0.94, 0.04]} />
    </group>
  );
}
