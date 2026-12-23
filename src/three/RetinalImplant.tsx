import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { anchors } from '../lib/sceneAnchors';
import { bell, scene, smoothstep } from '../lib/sceneState';
import {
  makeArrayTraceTexture,
  makeFlatRibbonGeometry,
  makeImplantLabelTexture,
  materials,
} from './geometry';

const COLS = 10;
const ROWS = 6;
const COUNT = COLS * ROWS;
const STEP_X = 0.136;
const STEP_Y = 0.145;

const dummy = new THREE.Object3D();
const tmpColor = new THREE.Color();

export function RetinalImplant() {
  const labelTex = useMemo(() => makeImplantLabelTexture(), []);
  const traceTex = useMemo(() => makeArrayTraceTexture(COLS, ROWS), []);
  const contactsRef = useRef<THREE.InstancedMesh>(null);
  const glowRef = useRef<THREE.InstancedMesh>(null);
  const caseLed = useRef<THREE.MeshBasicMaterial>(null);

  const geo = useMemo(() => {
    const ribbonPoints: [number, number, number][] = [
      [0.23, 0.28, 0.03],
      [0.37, 0.27, 0.045],
      [0.48, 0.13, 0.05],
      [0.47, -0.08, 0.05],
      [0.34, -0.21, 0.05],
      [0.15, -0.2, 0.05],
    ];
    const ribbon = makeFlatRibbonGeometry(ribbonPoints, 0.062, 0.015, 44, 10);
    const ribbonCore = makeFlatRibbonGeometry(
      ribbonPoints.map(([x, y, z]) => [x, y, z + 0.014] as [number, number, number]),
      0.044,
      0.005,
      44,
      8,
    );
    return { ribbon, ribbonCore };
  }, []);

  useEffect(() => {
    return () => {
      labelTex.dispose();
      traceTex.dispose();
      geo.ribbon.dispose();
      geo.ribbonCore.dispose();
    };
  }, [labelTex, traceTex, geo]);

  useLayoutEffect(() => {
    if (!contactsRef.current || !glowRef.current) return;
    let i = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = (c - (COLS - 1) / 2) * STEP_X;
        const y = (r - (ROWS - 1) / 2) * STEP_Y;

        dummy.position.set(x, y, 0.036);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        contactsRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, y, 0.06);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        glowRef.current.setMatrixAt(i, dummy.matrix);

        tmpColor.setRGB(0, 0, 0);
        glowRef.current.setColorAt(i, tmpColor);
        i++;
      }
    }
    contactsRef.current.instanceMatrix.needsUpdate = true;
    glowRef.current.instanceMatrix.needsUpdate = true;
    if (glowRef.current.instanceColor) glowRef.current.instanceColor.needsUpdate = true;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const f = scene.zone === 'tech' ? scene.tech * 5 - 0.5 : 4;
    const techWeight = scene.zone === 'tech' ? bell(f, 4, 0.62) : 0;
    const explodeMix = scene.zone === 'exploded' ? smoothstep(0.0, 0.85, scene.explodedEnter) : 0;
    const explodedWeight = explodeMix * 0.36;

    if (glowRef.current) {
      let i = 0;
      const scan = (t * 0.55) % 1;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const wave = 0.5 + 0.5 * Math.sin(t * 2.8 - c * 0.72 - r * 0.34);
          const flicker = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 0.47);
          const crisp = Math.pow(wave, 5);
          const sweep = Math.exp(-Math.pow((c / (COLS - 1) - scan) * 7, 2)) * 0.35;
          const intensity =
            techWeight * (0.2 + 0.9 * crisp + sweep) +
            explodedWeight * (0.24 + 0.45 * flicker) +
            0.06;
          tmpColor.setRGB(
            Math.min(1, 0.3 * intensity),
            Math.min(1, 0.68 * intensity),
            Math.min(1, 1.0 * intensity),
          );
          glowRef.current.setColorAt(i, tmpColor);
          i++;
        }
      }
      if (glowRef.current.instanceColor) glowRef.current.instanceColor.needsUpdate = true;
    }

    if (caseLed.current) {
      const pulse = 0.55 + 0.35 * Math.sin(t * 2.4);
      caseLed.current.opacity = (0.45 + 0.5 * techWeight) * pulse + 0.25;
    }
  });

  return (
    <group name="retinal-implant">
      {/* Receiver coil with concentric windings */}
      <group position={[-0.78, 0.26, 0.01]}>
        <mesh material={materials.graphite}>
          <torusGeometry args={[0.52, 0.072, 20, 72]} />
        </mesh>
        {[0.478, 0.498, 0.518, 0.538, 0.558].map((radius, idx) => (
          <mesh key={radius} material={idx % 2 === 0 ? materials.copper : materials.gold}>
            <torusGeometry args={[radius, 0.0125, 12, 80]} />
          </mesh>
        ))}
        <mesh material={materials.titaniumDark} position={[0, 0, 0.012]}>
          <torusGeometry args={[0.4, 0.018, 12, 64]} />
        </mesh>
        {/* central magnet / alignment disc */}
        <mesh position={[0, 0, 0.0]} rotation={[Math.PI / 2, 0, 0]} material={materials.titanium}>
          <cylinderGeometry args={[0.115, 0.125, 0.09, 36]} />
        </mesh>
        <mesh position={[0, 0, 0.052]} rotation={[Math.PI / 2, 0, 0]} material={materials.graphite}>
          <cylinderGeometry args={[0.064, 0.07, 0.018, 28]} />
        </mesh>
        {/* four radial feed-through pads */}
        {[0.25, 2.35, 4.5, 5.4].map((a, idx) => (
          <mesh
            key={idx}
            position={[Math.cos(a) * 0.49, Math.sin(a) * 0.49, 0.07]}
            rotation={[Math.PI / 2, 0, 0]}
            material={materials.gold}
          >
            <cylinderGeometry args={[0.028, 0.028, 0.022, 16]} />
          </mesh>
        ))}
        {/* tiny telemetry indicator */}
        <mesh position={[0.26, -0.27, 0.092]}>
          <circleGeometry args={[0.022, 16]} />
          <meshBasicMaterial ref={caseLed} color="#65bfff" transparent opacity={0.7} toneMapped={false} />
        </mesh>
        <object3D ref={(o) => { anchors.implantCoil = o; }} position={[0, 0, 0.16]} />
      </group>

      {/* Hermetic electronics case */}
      <group position={[-0.02, 0.3, 0.015]}>
        <RoundedBox args={[0.54, 0.45, 0.17]} radius={0.125} smoothness={6} material={materials.titaniumDark} />
        <RoundedBox args={[0.46, 0.37, 0.06]} radius={0.095} smoothness={6} position={[0, 0, 0.08]} material={materials.graphite} />
        <mesh position={[0, 0.005, 0.113]}>
          <planeGeometry args={[0.375, 0.15625]} />
          <meshBasicMaterial map={labelTex} transparent depthWrite={false} toneMapped={false} opacity={0.93} />
        </mesh>
        {/* micro fastener */}
        <mesh position={[0.17, -0.12, 0.114]} rotation={[Math.PI / 2, 0, 0]} material={materials.titanium}>
          <cylinderGeometry args={[0.017, 0.017, 0.012, 14]} />
        </mesh>
        <object3D ref={(o) => { anchors.implantCase = o; }} position={[0, 0, 0.2]} />
      </group>

      {/* Polyimide ribbon cable + gold conductor layer */}
      <mesh geometry={geo.ribbon} material={materials.polyimide} />
      <mesh geometry={geo.ribbonCore} material={materials.gold} />

      {/* Strain relief where ribbon meets the array */}
      <RoundedBox args={[0.095, 0.21, 0.07]} radius={0.03} smoothness={5} position={[0.155, -0.2, 0.06]} material={materials.graphite} />

      {/* 6 × 10 epiretinal electrode array */}
      <group position={[0.93, -0.2, 0.075]}>
        {/* amber carrier film */}
        <RoundedBox args={[1.74, 1.1, 0.045]} radius={0.22} smoothness={6} material={materials.polyimide} />
        {/* titanium perimeter rim, slightly behind */}
        <RoundedBox args={[1.8, 1.16, 0.028]} radius={0.235} smoothness={6} position={[0, 0, -0.018]} material={materials.titaniumDark} />
        {/* gold micro-trace artwork */}
        <mesh position={[0, 0, 0.025]}>
          <planeGeometry args={[1.66, 1.03]} />
          <meshBasicMaterial map={traceTex} transparent depthWrite={false} toneMapped={false} opacity={0.86} />
        </mesh>

        {/* 60 platinum contacts */}
        <instancedMesh ref={contactsRef} args={[undefined, undefined, COUNT]} material={materials.platinum} frustumCulled={false}>
          <cylinderGeometry args={[0.049, 0.05, 0.022, 20]} />
        </instancedMesh>

        {/* 60 soft glow discs — normal blending so they read on the light backdrop */}
        <instancedMesh ref={glowRef} args={[undefined, undefined, COUNT]} frustumCulled={false}>
          <circleGeometry args={[0.1, 20]} />
          <meshBasicMaterial
            color="#ffffff"
            transparent
            opacity={0.85}
            blending={THREE.NormalBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </instancedMesh>

        {/* corner registration marks for an engineered finish */}
        {[-1, 1].map((sx) =>
          [-1, 1].map((sy) => (
            <mesh key={`${sx}-${sy}`} position={[sx * 0.795, sy * 0.505, 0.026]} material={materials.gold}>
              <ringGeometry args={[0.018, 0.03, 18]} />
            </mesh>
          )),
        )}
        <object3D ref={(o) => { anchors.implantArray = o; }} position={[0.05, 0, 0.16]} />
      </group>

      <object3D ref={(o) => { anchors.implantCenter = o; }} position={[-0.1, 0.1, 0.15]} />
    </group>
  );
}
