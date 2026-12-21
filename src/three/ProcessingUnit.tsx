import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { anchors } from '../lib/sceneAnchors';
import { bell, scene } from '../lib/sceneState';
import { makeGrilleTexture, makeVpuLabelTexture, materials } from './geometry';

export function ProcessingUnit() {
  const labelTex = useMemo(() => makeVpuLabelTexture(), []);
  const grilleTex = useMemo(() => makeGrilleTexture(), []);
  const ledMat = useRef<THREE.MeshBasicMaterial>(null);
  const ledHalo = useRef<THREE.MeshBasicMaterial>(null);

  useEffect(() => {
    return () => {
      labelTex.dispose();
      grilleTex.dispose();
    };
  }, [labelTex, grilleTex]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const w = scene.zone === 'tech' ? bell(scene.tech * 5 - 0.5, 2, 0.55) : scene.zone === 'exploded' ? 0.5 : 0;
    const blink = 0.72 + 0.2 * Math.sin(t * 2.1) + 0.08 * Math.sin(t * 7.3);
    if (ledMat.current) {
      ledMat.current.color.setRGB(0.35 + 0.35 * w, 0.7 + 0.25 * w, 0.95);
      ledMat.current.opacity = (0.55 + 0.45 * blink) * (0.55 + 0.45 * w);
    }
    if (ledHalo.current) {
      ledHalo.current.opacity = (0.28 + 0.25 * w) * blink;
    }
  });

  return (
    <group name="vpu">
      {/* Titanium perimeter frame + graphite monocoque */}
      <RoundedBox args={[1.17, 1.79, 0.27]} radius={0.18} smoothness={7} material={materials.titaniumDark} position={[0, 0, -0.07]} />
      <RoundedBox args={[1.1, 1.72, 0.35]} radius={0.155} smoothness={7} material={materials.graphite} position={[0, 0, -0.015]} />

      {/* Satin inset face */}
      <RoundedBox args={[0.94, 1.56, 0.05]} radius={0.12} smoothness={6} position={[0, 0, 0.145]}>
        <meshPhysicalMaterial
          color="#1e2a3a"
          metalness={0.82}
          roughness={0.4}
          clearcoat={0.3}
          clearcoatRoughness={0.35}
          envMapIntensity={0.9}
        />
      </RoundedBox>

      {/* Brand + function label */}
      <mesh position={[0, 0.19, 0.172]}>
        <planeGeometry args={[0.86, 0.5375]} />
        <meshBasicMaterial map={labelTex} transparent depthWrite={false} toneMapped={false} opacity={0.94} />
      </mesh>

      {/* Speaker / vent perf */}
      <mesh position={[-0.07, -0.37, 0.172]}>
        <planeGeometry args={[0.66, 0.206]} />
        <meshBasicMaterial map={grilleTex} transparent depthWrite={false} opacity={0.9} toneMapped={false} />
      </mesh>

      {/* Status LED + bezel */}
      <group position={[0.365, 0.585, 0.172]}>
        <mesh material={materials.titaniumDark}>
          <ringGeometry args={[0.043, 0.062, 32]} />
        </mesh>
        <mesh position={[0, 0, 0.004]}>
          <circleGeometry args={[0.036, 28]} />
          <meshBasicMaterial ref={ledMat} color="#65bfff" transparent opacity={0.9} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.002]}>
          <circleGeometry args={[0.09, 28]} />
          <meshBasicMaterial
            ref={ledHalo}
            color="#65bfff"
            transparent
            opacity={0.25}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Rotational control / power key */}
      <group position={[0.27, -0.48, 0.17]}>
        <mesh material={materials.titaniumDark}>
          <torusGeometry args={[0.1, 0.019, 16, 48]} />
        </mesh>
        <mesh position={[0, 0, -0.008]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.092, 0.092, 0.03, 36]} />
          <meshPhysicalMaterial color="#141d2a" metalness={0.7} roughness={0.34} clearcoat={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.012]} material={materials.blueAccent}>
          <circleGeometry args={[0.018, 20]} />
        </mesh>
      </group>

      {/* Small tactile key on lower left of the face */}
      <RoundedBox args={[0.26, 0.075, 0.035]} radius={0.035} smoothness={5} position={[-0.27, -0.58, 0.17]} material={materials.titaniumDark} />

      {/* Corner fasteners */}
      {[
        [-0.43, 0.73],
        [0.43, 0.73],
        [-0.43, -0.73],
        [0.43, -0.73],
      ].map(([x, y]) => (
        <mesh key={`${x}-${y}`} position={[x, y, 0.172]} rotation={[Math.PI / 2, 0, 0]} material={materials.titaniumDark}>
          <cylinderGeometry args={[0.027, 0.027, 0.018, 16]} />
        </mesh>
      ))}

      {/* Side key */}
      <RoundedBox args={[0.055, 0.3, 0.14]} radius={0.026} smoothness={5} position={[0.565, 0.24, -0.02]} material={materials.titaniumDark} />

      {/* Dock / cable connector */}
      <group position={[-0.455, 0.83, 0.02]}>
        <RoundedBox args={[0.2, 0.2, 0.26]} radius={0.055} smoothness={5} material={materials.rubber} />
        <mesh position={[0.01, 0.08, 0.02]} rotation={[Math.PI / 2, 0, 0]} material={materials.titaniumDark}>
          <cylinderGeometry args={[0.065, 0.075, 0.1, 24]} />
        </mesh>
      </group>

      {/* Rear belt clip */}
      <RoundedBox args={[0.38, 1.12, 0.085]} radius={0.06} smoothness={5} position={[0, 0.08, -0.255]} material={materials.titaniumDark} />
      <RoundedBox args={[0.34, 1.04, 0.035]} radius={0.05} smoothness={5} position={[0, 0.08, -0.298]} material={materials.rubber} />

      {/* Breaks up the silhouette on top: lanyard eyelet */}
      <mesh position={[0.32, 0.885, -0.03]} rotation={[0, 0, 0]} material={materials.titaniumDark}>
        <torusGeometry args={[0.075, 0.022, 14, 32, Math.PI]} />
      </mesh>

      {/* Anchor objects */}
      <object3D ref={(o) => { anchors.vpuCenter = o; }} position={[0, 0, 0.2]} />
      <object3D ref={(o) => { anchors.vpuPort = o; }} position={[-0.46, 0.94, 0.04]} />
    </group>
  );
}
