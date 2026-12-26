import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { anchors } from '../lib/sceneAnchors';
import { bell, clamp, damp, scene, smoothstep } from '../lib/sceneState';
import {
  makeArrayTraceTexture,
  makeElectrodeGlowTexture,
  makeFlatRibbonGeometry,
  makeImplantLabelTexture,
  makeRoundedOutlineGeometry,
  materials,
} from './geometry';

const COLS = 10;
const ROWS = 6;
const COUNT = COLS * ROWS;
const STEP_X = 0.136;
const STEP_Y = 0.145;

const WINDING_RADII = Array.from({ length: 12 }, (_, i) => 0.298 + i * 0.0101);
const WINDING_MATS = [materials.moduleCopper, materials.moduleCopperLight, materials.moduleCopperDark];
const RIBBON_TRACES = [-0.046, -0.015, 0.016, 0.047];

const dummy = new THREE.Object3D();
const tmpColor = new THREE.Color();

export function RetinalImplant() {
  const labelTex = useMemo(() => makeImplantLabelTexture(), []);
  const traceTex = useMemo(() => makeArrayTraceTexture(COLS, ROWS), []);
  const glowTex = useMemo(() => makeElectrodeGlowTexture(), []);
  const seamGeo = useMemo(() => makeRoundedOutlineGeometry(0.556, 0.466, 0.128, 0.009, 0.024), []);
  const wellsRef = useRef<THREE.InstancedMesh>(null);
  const contactsRef = useRef<THREE.InstancedMesh>(null);
  const glowRef = useRef<THREE.InstancedMesh>(null);
  const coilLed = useRef<THREE.MeshBasicMaterial>(null);
  const caseLed = useRef<THREE.MeshBasicMaterial>(null);
  const levels = useRef(new Float32Array(COUNT));
  const weight = useRef({ tech: 0, exploded: 0, closing: 0, phase: 0 });

  const geo = useMemo(() => {
    // Polyimide ribbon: leaves the case bottom, sweeps down and tucks under the
    // array's leading edge so the fan-out traces read as one continuous flex circuit.
    const ribbonPoints: [number, number, number][] = [
      [0.15, 0.085, 0.032],
      [0.205, 0.005, 0.04],
      [0.17, -0.095, 0.041],
      [0.075, -0.165, 0.041],
      [0.115, -0.2, 0.041],
      [0.3, -0.2, 0.039],
    ];
    const ribbon = makeFlatRibbonGeometry(ribbonPoints, 0.064, 0.0075, 56, 10);
    const traces = RIBBON_TRACES.map((lateral) =>
      makeFlatRibbonGeometry(
        ribbonPoints.map(([x, y, z]) => [x, y, z + 0.0085] as [number, number, number]),
        0.0072,
        0.0032,
        56,
        6,
        lateral,
      ),
    );
    return { ribbon, traces };
  }, []);

  useEffect(() => {
    return () => {
      labelTex.dispose();
      traceTex.dispose();
      glowTex.dispose();
      seamGeo.dispose();
      geo.ribbon.dispose();
      geo.traces.forEach((g) => g.dispose());
    };
  }, [labelTex, traceTex, glowTex, seamGeo, geo]);

  useLayoutEffect(() => {
    if (!contactsRef.current || !glowRef.current || !wellsRef.current) return;
    let i = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = (c - (COLS - 1) / 2) * STEP_X;
        const y = (r - (ROWS - 1) / 2) * STEP_Y;

        dummy.position.set(x, y, 0.022);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        wellsRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, y, 0.028);
        dummy.updateMatrix();
        contactsRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, y, 0.039);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        glowRef.current.setMatrixAt(i, dummy.matrix);

        tmpColor.setRGB(0, 0, 0);
        glowRef.current.setColorAt(i, tmpColor);
        i++;
      }
    }
    wellsRef.current.instanceMatrix.needsUpdate = true;
    contactsRef.current.instanceMatrix.needsUpdate = true;
    glowRef.current.instanceMatrix.needsUpdate = true;
    if (glowRef.current.instanceColor) glowRef.current.instanceColor.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const st = weight.current;
    const reduced = scene.reducedMotion;
    if (!reduced) st.phase += dt;
    const t = reduced ? 0 : st.phase;

    const targetTech = scene.zone === 'tech' ? bell(scene.tech * 5 - 0.5, 4, 0.62) : 0;
    const targetExploded = scene.zone === 'exploded' ? 0.42 * smoothstep(0.45, 0.95, scene.explodedEnter) : 0;
    // Closing showcase: a gentler shimmer so the array still reads in the trio.
    const targetClosing =
      scene.zone === 'details' ? 0.86 * smoothstep(0.5, 0.985, scene.finalEnter) : 0;
    st.tech = damp(st.tech, targetTech, 3.0, dt);
    st.exploded = damp(st.exploded, targetExploded, 3.0, dt);
    st.closing = damp(st.closing, targetClosing, 3.0, dt);

    const glow = glowRef.current;
    if (glow) {
      const lv = levels.current;
      const sweepPos = ((t * 0.16) % 1.6) - 0.3;
      let i = 0;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          let target: number;
          const swell = 0.5 + 0.5 * Math.sin(t * 1.15 - 0.32 * c - 0.18 * r + 0.7);
          if (reduced) {
            const radial = 0.5 + 0.5 * Math.cos((c - 4.5) * 0.42 + (r - 2.5) * 0.3);
            target = st.tech * (0.18 + 0.3 * radial) + st.exploded * 0.24 + st.closing * (0.2 + 0.34 * radial);
          } else {
            const wave = 0.5 + 0.5 * Math.sin(t * 2.1 - c * 0.62 - r * 0.31);
            const crisp = wave * wave * (3 - 2 * wave);
            const ds = ((c / (COLS - 1)) * 0.78 + (r / (ROWS - 1)) * 0.22 - sweepPos) / 0.3;
            const sweep = Math.exp(-ds * ds) * 0.26;
            target =
              st.tech * (0.15 + 0.68 * crisp * crisp + 0.2 * swell + sweep) +
              st.exploded * (0.18 + 0.26 * swell) +
              st.closing * (0.16 + 0.52 * crisp * crisp + 0.14 * swell + sweep * 0.7) +
              0.02 * crisp;
          }
          target = clamp(target, 0, 1.05);
          const level = damp(lv[i], target, 9, dt);
          lv[i] = level;
          const v = Math.min(1, level) * 0.95;
          tmpColor.setRGB(v * (0.22 + 0.28 * v), v * (0.58 + 0.16 * v), v * (0.95 + 0.05 * v));
          glow.setColorAt(i, tmpColor);
          i++;
        }
      }
      if (glow.instanceColor) glow.instanceColor.needsUpdate = true;
    }

    const bias = Math.max(st.tech, st.exploded, st.closing);
    const pulse = reduced ? 0.82 : 0.76 + 0.24 * (0.5 + 0.5 * Math.sin(t * 2.0));
    if (caseLed.current) {
      caseLed.current.opacity = (0.42 + 0.5 * bias) * pulse + 0.12;
    }
    if (coilLed.current) {
      coilLed.current.opacity = (0.38 + 0.5 * bias) * pulse + 0.12;
    }
  });

  return (
    <group name="retinal-implant">
      {/* ---- receiver coil: clear silicone overmold, ferrite core, fine copper windings ---- */}
      <group position={[-0.78, 0.26, 0.01]}>
        <mesh material={materials.moduleSilicone}>
          <torusGeometry args={[0.465, 0.072, 22, 96]} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.002]} material={materials.moduleFerrite}>
          <cylinderGeometry args={[0.438, 0.438, 0.07, 72]} />
        </mesh>
        <mesh position={[0, 0, 0.024]} material={materials.moduleTitaniumDark}>
          <torusGeometry args={[0.43, 0.016, 16, 80]} />
        </mesh>
        {WINDING_RADII.map((radius, idx) => (
          <mesh key={radius} position={[0, 0, 0.033]} material={WINDING_MATS[idx % 3]}>
            <torusGeometry args={[radius, 0.0078, 8, 72]} />
          </mesh>
        ))}

        {/* inner former + gold ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.014]} material={materials.moduleGraphiteDeep}>
          <cylinderGeometry args={[0.286, 0.286, 0.07, 64]} />
        </mesh>
        <mesh position={[0, 0, 0.05]} material={materials.moduleGold}>
          <torusGeometry args={[0.282, 0.0055, 8, 64]} />
        </mesh>

        {/* hermetic magnet can */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.024]} material={materials.moduleTitanium}>
          <cylinderGeometry args={[0.152, 0.162, 0.1, 40]} />
        </mesh>
        <mesh position={[0, 0, 0.032]} material={materials.moduleTitaniumDark}>
          <torusGeometry args={[0.157, 0.008, 10, 48]} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.08]} material={materials.moduleTitaniumDark}>
          <cylinderGeometry args={[0.104, 0.11, 0.02, 32]} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.094]} material={materials.moduleGold}>
          <cylinderGeometry args={[0.034, 0.034, 0.012, 24]} />
        </mesh>
        <mesh position={[0, 0, 0.1005]} material={materials.moduleGraphiteDeep}>
          <circleGeometry args={[0.012, 16]} />
        </mesh>

        {/* hermetic feed-through pads */}
        {[0.55, 2.2, 4.05, 5.45].map((a, idx) => {
          const px = Math.cos(a) * 0.228;
          const py = Math.sin(a) * 0.228;
          return (
            <group key={idx} position={[px, py, 0.05]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.moduleGold}>
                <cylinderGeometry args={[0.026, 0.028, 0.018, 20]} />
              </mesh>
              <mesh position={[0, 0, 0.011]} material={materials.moduleGraphiteDeep}>
                <circleGeometry args={[0.009, 14]} />
              </mesh>
            </group>
          );
        })}

        {/* tiny telemetry indicator */}
        <group position={[0.226, -0.058, 0.05]}>
          <mesh material={materials.moduleTitanium}>
            <torusGeometry args={[0.023, 0.006, 8, 24]} />
          </mesh>
          <mesh position={[0, 0, 0.004]}>
            <circleGeometry args={[0.015, 18]} />
            <meshBasicMaterial ref={coilLed} color="#7cc8ff" transparent opacity={0.7} toneMapped={false} depthWrite={false} />
          </mesh>
        </group>
        <object3D ref={(o) => { anchors.implantCoil = o; }} position={[0, 0, 0.16]} />
      </group>

      {/* ---- hermetic electronics case ---- */}
      <group position={[-0.02, 0.3, 0.015]}>
        <RoundedBox args={[0.54, 0.45, 0.17]} radius={0.12} smoothness={7} material={materials.moduleCase} />
        <mesh geometry={seamGeo} material={materials.moduleTitaniumDark} />
        <RoundedBox
          args={[0.42, 0.325, 0.03]}
          radius={0.082}
          smoothness={6}
          position={[0, 0, 0.078]}
          material={materials.moduleGlass}
        />
        <mesh position={[0, 0.005, 0.0945]}>
          <planeGeometry args={[0.37, 0.15417]} />
          <meshBasicMaterial map={labelTex} transparent depthWrite={false} toneMapped={false} opacity={0.95} />
        </mesh>
        {([[-1, 1], [1, 1], [-1, -1], [1, -1]] as const).map(([sx, sy]) => (
          <group key={`${sx}-${sy}`} position={[sx * 0.17, sy * 0.118, 0.0935]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.moduleSteel}>
              <cylinderGeometry args={[0.013, 0.013, 0.01, 16]} />
            </mesh>
            <mesh position={[0, 0, 0.006]} rotation={[Math.PI / 2, 0, 0]} material={materials.moduleGraphiteDeep}>
              <cylinderGeometry args={[0.006, 0.006, 0.005, 6]} />
            </mesh>
          </group>
        ))}
        {/* status LED on the case edge */}
        <group position={[0.195, -0.165, 0.058]}>
          <mesh material={materials.moduleTitaniumDark}>
            <torusGeometry args={[0.02, 0.006, 8, 20]} />
          </mesh>
          <mesh position={[0, 0, 0.004]}>
            <circleGeometry args={[0.013, 16]} />
            <meshBasicMaterial ref={caseLed} color="#7cc8ff" transparent opacity={0.7} toneMapped={false} depthWrite={false} />
          </mesh>
        </group>
        <object3D ref={(o) => { anchors.implantCase = o; }} position={[0, 0, 0.2]} />
      </group>

      {/* ---- polyimide ribbon cable + four gold conductors ---- */}
      <mesh geometry={geo.ribbon} material={materials.modulePolyimide} />
      {geo.traces.map((g, i) => (
        <mesh key={i} geometry={g} material={materials.moduleGold} />
      ))}

      {/* molded strain reliefs at the case exit and array entry */}
      <RoundedBox
        args={[0.13, 0.08, 0.064]}
        radius={0.026}
        smoothness={5}
        position={[0.188, 0.042, 0.036]}
        rotation={[0, 0, -0.55]}
        material={materials.moduleGraphiteDeep}
      />
      <RoundedBox
        args={[0.085, 0.175, 0.058]}
        radius={0.028}
        smoothness={5}
        position={[0.095, -0.2, 0.047]}
        material={materials.moduleGraphiteDeep}
      />
      {[0.078, 0.108].map((x, i) => (
        <RoundedBox
          key={i}
          args={[0.016, 0.186, 0.066]}
          radius={0.007}
          smoothness={4}
          position={[x, -0.2, 0.047]}
          material={materials.moduleRubber}
        />
      ))}

      {/* ---- 6 × 10 epiretinal electrode array ---- */}
      <group position={[0.93, -0.2, 0.075]}>
        {/* amber Kapton carrier film + darker edge */}
        <RoundedBox
          args={[1.72, 1.08, 0.034]}
          radius={0.205}
          smoothness={6}
          position={[0, 0, 0.002]}
          material={materials.modulePolyimide}
        />
        <RoundedBox
          args={[1.76, 1.12, 0.018]}
          radius={0.22}
          smoothness={5}
          position={[0, 0, -0.01]}
          material={materials.modulePolyimideEdge}
        />
        {/* gold micro-trace fan-out */}
        <mesh position={[0, 0, 0.0205]}>
          <planeGeometry args={[1.66, 1.03]} />
          <meshBasicMaterial map={traceTex} transparent depthWrite={false} toneMapped={false} opacity={0.92} />
        </mesh>

        {/* recessed wells */}
        <instancedMesh
          ref={wellsRef}
          args={[undefined, undefined, COUNT]}
          material={materials.modulePolyimideEdge}
          frustumCulled={false}
        >
          <cylinderGeometry args={[0.057, 0.06, 0.01, 24]} />
        </instancedMesh>

        {/* 60 platinum contacts */}
        <instancedMesh
          ref={contactsRef}
          args={[undefined, undefined, COUNT]}
          material={materials.modulePlatinum}
          frustumCulled={false}
        >
          <cylinderGeometry args={[0.042, 0.046, 0.018, 24]} />
        </instancedMesh>

        {/* feathered glow overlay driven smoothly in useFrame */}
        <instancedMesh ref={glowRef} args={[undefined, undefined, COUNT]} frustumCulled={false} renderOrder={4}>
          <circleGeometry args={[0.082, 20]} />
          <meshBasicMaterial
            map={glowTex}
            color="#ffffff"
            transparent
            opacity={0.92}
            blending={THREE.NormalBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </instancedMesh>

        {/* corner registration marks */}
        {[-1, 1].map((sx) =>
          [-1, 1].map((sy) => (
            <mesh key={`${sx}-${sy}`} position={[sx * 0.795, sy * 0.505, 0.0235]} material={materials.moduleGold}>
              <ringGeometry args={[0.017, 0.03, 20]} />
            </mesh>
          )),
        )}

        {/* retinal tack near the corner */}
        <group position={[0.76, 0.455, 0.02]}>
          <mesh material={materials.moduleGold}>
            <torusGeometry args={[0.03, 0.008, 10, 24]} />
          </mesh>
          <mesh position={[0, 0, 0.018]} rotation={[Math.PI / 2, 0, 0]} material={materials.moduleSteel}>
            <cylinderGeometry args={[0.013, 0.016, 0.022, 14]} />
          </mesh>
          <mesh position={[0, 0, 0.036]} scale={[1, 1, 0.55]} material={materials.moduleSteel}>
            <sphereGeometry args={[0.027, 18, 12]} />
          </mesh>
        </group>

        <object3D ref={(o) => { anchors.implantArray = o; }} position={[0.05, 0, 0.16]} />
      </group>

      <object3D ref={(o) => { anchors.implantCenter = o; }} position={[-0.1, 0.1, 0.15]} />
    </group>
  );
}
