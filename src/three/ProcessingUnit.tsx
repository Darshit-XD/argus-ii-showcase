import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { anchors } from '../lib/sceneAnchors';
import { bell, damp, lerp, scene } from '../lib/sceneState';
import {
  makeElectrodeGlowTexture,
  makeRoundedOutlineGeometry,
  makeSpeakerHoleTexture,
  makeVpuLabelTexture,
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
      <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.moduleGraphiteDeep}>
        <cylinderGeometry args={[radius * 1.22, radius * 1.22, 0.01, 20]} />
      </mesh>
      <mesh position={[0, 0, 0.004]} rotation={[Math.PI / 2, 0, 0]} material={materials.moduleSteel}>
        <cylinderGeometry args={[radius, radius, 0.01, 20]} />
      </mesh>
      <mesh position={[0, 0, 0.008]} rotation={[Math.PI / 2, 0, rotationZ]} material={materials.moduleGraphiteDeep}>
        <cylinderGeometry args={[radius * 0.5, radius * 0.5, 0.006, 6]} />
      </mesh>
    </group>
  );
}

export function ProcessingUnit() {
  const labelTex = useMemo(() => makeVpuLabelTexture(), []);
  const holeTex = useMemo(() => makeSpeakerHoleTexture(), []);
  const haloTex = useMemo(() => makeElectrodeGlowTexture(), []);
  const bandGeo = useMemo(() => makeRoundedOutlineGeometry(1.17, 1.79, 0.205, 0.036, 0.22), []);
  const bezelGeo = useMemo(() => makeRoundedOutlineGeometry(1.115, 1.745, 0.185, 0.032, 0.024), []);
  const deckInlayGeo = useMemo(() => makeRoundedOutlineGeometry(0.862, 0.582, 0.076, 0.007, 0.012), []);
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

  useEffect(() => {
    return () => {
      labelTex.dispose();
      holeTex.dispose();
      haloTex.dispose();
      bandGeo.dispose();
      bezelGeo.dispose();
      deckInlayGeo.dispose();
    };
  }, [labelTex, holeTex, haloTex, bandGeo, bezelGeo, deckInlayGeo]);

  useLayoutEffect(() => {
    if (!holesRef.current) return;
    let i = 0;
    for (let r = 0; r < HOLE_ROWS; r++) {
      for (let c = 0; c < HOLE_COLS; c++) {
        const x = (c - (HOLE_COLS - 1) / 2) * 0.054;
        const y = -0.285 + (r - (HOLE_ROWS - 1) / 2) * 0.05;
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
      {/* ---- chassis: bead-blasted graphite core + satin titanium bumper ---- */}
      <RoundedBox
        args={[1.1, 1.73, 0.36]}
        radius={0.165}
        smoothness={8}
        material={materials.moduleGraphiteDeep}
        position={[0, 0, -0.03]}
      />
      <mesh geometry={bandGeo} material={materials.moduleGraphite} position={[0, 0, -0.03]} />
      <mesh geometry={bezelGeo} material={materials.moduleTitanium} position={[0, 0, 0.14]} />

      {/* ---- flush glossy glass faceplate ---- */}
      <RoundedBox args={[1.06, 1.69, 0.055]} radius={0.15} smoothness={8} material={materials.moduleGlass} position={[0, 0, 0.137]} />

      {/* wordmark + technical microtype */}
      <mesh position={[0, 0.315, 0.166]}>
        <planeGeometry args={[0.85, 0.53125]} />
        <meshBasicMaterial map={labelTex} transparent depthWrite={false} toneMapped={false} opacity={0.96} />
      </mesh>

      {/* status LED in a machined bezel */}
      <group position={[0.365, 0.7, 0.166]}>
        <mesh material={materials.moduleTitaniumDark}>
          <torusGeometry args={[0.052, 0.011, 14, 40]} />
        </mesh>
        <mesh position={[0, 0, -0.005]} rotation={[Math.PI / 2, 0, 0]} material={materials.moduleGraphiteDeep}>
          <cylinderGeometry args={[0.052, 0.052, 0.022, 32]} />
        </mesh>
        <mesh position={[0, 0, 0.006]} material={materials.moduleGlass}>
          <circleGeometry args={[0.042, 28]} />
        </mesh>
        <mesh position={[0, 0, 0.009]} renderOrder={4}>
          <circleGeometry args={[0.034, 28]} />
          <meshBasicMaterial ref={ledMat} color="#6fb9ff" transparent opacity={0.85} toneMapped={false} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0, 0.007]} renderOrder={3}>
          <circleGeometry args={[0.15, 32]} />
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
          position={[sx * 0.435, sy * 0.735, 0.165]}
          radius={0.017}
          rotationZ={sx * 0.4 + sy * 0.2}
        />
      ))}

      {/* ---- lower satin control deck ---- */}
      <RoundedBox
        args={[0.9, 0.62, 0.04]}
        radius={0.09}
        smoothness={7}
        material={materials.moduleGraphite}
        position={[0, -0.4, 0.156]}
      />
      <mesh geometry={deckInlayGeo} material={materials.moduleTitaniumDark} position={[0, -0.4, 0.1765]} />

      {/* punched speaker perforations */}
      <instancedMesh ref={holesRef} args={[undefined, undefined, HOLE_COLS * HOLE_ROWS]} frustumCulled={false} position={[0, 0, 0.1772]}>
        <circleGeometry args={[0.026, 16]} />
        <meshBasicMaterial map={holeTex} transparent depthWrite={false} toneMapped={false} />
      </instancedMesh>

      {/* tactile key with rubber grip + micro LED */}
      <RoundedBox
        args={[0.42, 0.09, 0.045]}
        radius={0.045}
        smoothness={6}
        material={materials.moduleTitaniumDark}
        position={[-0.15, -0.56, 0.184]}
      />
      <RoundedBox
        args={[0.25, 0.026, 0.014]}
        radius={0.013}
        smoothness={4}
        material={materials.moduleRubber}
        position={[-0.205, -0.56, 0.208]}
      />
      <mesh position={[0.01, -0.56, 0.208]} material={materials.blueAccent}>
        <circleGeometry args={[0.011, 16]} />
      </mesh>

      {/* knurled rotary dial */}
      <group position={[0.27, -0.56, 0.176]}>
        <mesh position={[0, 0, -0.006]} rotation={[Math.PI / 2, 0, 0]} material={materials.moduleGraphiteDeep}>
          <cylinderGeometry args={[0.114, 0.114, 0.012, 44]} />
        </mesh>
        <mesh position={[0, 0, 0.002]} material={materials.moduleTitaniumDark}>
          <torusGeometry args={[0.106, 0.008, 12, 48]} />
        </mesh>
        <mesh position={[0, 0, 0.024]} rotation={[Math.PI / 2, 0, 0]} material={materials.moduleTitaniumDark}>
          <cylinderGeometry args={[0.094, 0.1, 0.04, 44]} />
        </mesh>
        {Array.from({ length: 30 }).map((_, i) => {
          const a = (i / 30) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * 0.099, Math.sin(a) * 0.099, 0.026]}
              rotation={[0, 0, a]}
              material={materials.moduleTitanium}
            >
              <boxGeometry args={[0.01, 0.007, 0.032]} />
            </mesh>
          );
        })}
        <mesh position={[0, 0, 0.046]} rotation={[Math.PI / 2, 0, 0]} material={materials.moduleGraphiteDeep}>
          <cylinderGeometry args={[0.076, 0.081, 0.012, 40]} />
        </mesh>
        <mesh position={[0, 0, 0.053]} material={materials.moduleTitanium}>
          <torusGeometry args={[0.058, 0.005, 10, 40]} />
        </mesh>
        <mesh position={[0, 0.058, 0.055]} material={materials.blueAccent}>
          <boxGeometry args={[0.011, 0.028, 0.006]} />
        </mesh>
        <mesh position={[0, 0, 0.054]} rotation={[Math.PI / 2, 0, 0]} material={materials.moduleGlass}>
          <cylinderGeometry args={[0.066, 0.066, 0.006, 36]} />
        </mesh>
      </group>

      {/* ---- side key ---- */}
      <group position={[0.592, 0.22, -0.02]}>
        <RoundedBox args={[0.055, 0.3, 0.13]} radius={0.024} smoothness={5} material={materials.moduleTitaniumDark} />
        <RoundedBox args={[0.018, 0.2, 0.082]} radius={0.009} smoothness={4} material={materials.moduleRubber} position={[0.024, 0, 0]} />
      </group>

      {/* ---- top-left cable connector with ribbed strain relief ---- */}
      <RoundedBox
        args={[0.235, 0.2, 0.27]}
        radius={0.058}
        smoothness={6}
        material={materials.moduleGraphiteDeep}
        position={[-0.42, 0.83, 0]}
      />
      <group position={[-0.46, 0.97, 0.04]} quaternion={bootQuat}>
        <mesh position={[0, -0.035, 0]} material={materials.moduleTitaniumDark}>
          <cylinderGeometry args={[0.074, 0.074, 0.05, 26]} />
        </mesh>
        <mesh position={[0, 0.07, 0]} material={materials.moduleRubber}>
          <cylinderGeometry args={[0.05, 0.068, 0.21, 26]} />
        </mesh>
        {[0.01, 0.06, 0.11].map((y, i) => (
          <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.moduleGraphiteDeep}>
            <torusGeometry args={[0.064 - i * 0.005, 0.0075, 10, 28]} />
          </mesh>
        ))}
      </group>

      {/* ---- top-right lanyard eyelet ---- */}
      <group position={[0.3, 0.885, -0.02]}>
        <RoundedBox args={[0.17, 0.055, 0.09]} radius={0.02} smoothness={4} material={materials.moduleTitaniumDark} />
        <mesh position={[0, 0.018, -0.012]} material={materials.moduleTitanium}>
          <torusGeometry args={[0.058, 0.016, 14, 36, Math.PI]} />
        </mesh>
      </group>

      {/* ---- rear spring belt clip ---- */}
      <RoundedBox
        args={[0.42, 1.16, 0.06]}
        radius={0.07}
        smoothness={5}
        position={[0, 0.06, -0.215]}
        material={materials.moduleGraphiteDeep}
      />
      <RoundedBox
        args={[0.3, 1.02, 0.05]}
        radius={0.045}
        smoothness={5}
        position={[0, 0.05, -0.288]}
        material={materials.moduleTitanium}
      />
      <mesh position={[0, 0.53, -0.262]} rotation={[0, 0, Math.PI / 2]} material={materials.moduleTitaniumDark}>
        <cylinderGeometry args={[0.042, 0.042, 0.34, 24]} />
      </mesh>
      <RoundedBox
        args={[0.24, 0.78, 0.022]}
        radius={0.03}
        smoothness={4}
        position={[0, -0.02, -0.325]}
        material={materials.moduleRubber}
      />
      <RoundedBox
        args={[0.3, 0.07, 0.1]}
        radius={0.03}
        smoothness={4}
        position={[0, -0.475, -0.25]}
        material={materials.moduleTitaniumDark}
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
