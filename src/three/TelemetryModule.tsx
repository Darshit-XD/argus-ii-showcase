import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { anchors } from '../lib/sceneAnchors';
import { makeGlowTexture, materials } from './geometry';

function makeLinkLabel(text: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 96);
  ctx.fillStyle = 'rgba(199, 208, 216, 0.8)';
  ctx.font = '500 34px "IBM Plex Mono", monospace';
  if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = '8px';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function CoilPuck({ variant }: { variant: 'tx' | 'rx' }) {
  return (
    <group>
      {/* carrier puck */}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.graphite}>
        <cylinderGeometry args={[0.44, 0.44, 0.075, 64]} />
      </mesh>
      <mesh material={materials.titaniumDark} position={[0, 0, 0.04]}>
        <torusGeometry args={[0.445, 0.018, 16, 72]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.gunmetal} position={[0, 0, 0.018]}>
        <cylinderGeometry args={[0.405, 0.42, 0.05, 64]} />
      </mesh>
      {/* windings */}
      {[0.335, 0.352, 0.369, 0.386].map((r, i) => (
        <mesh key={r} material={i % 2 === 0 ? materials.copper : materials.gold} position={[0, 0, 0.05 + (i % 2) * 0.006]}>
          <torusGeometry args={[r, 0.0125, 12, 72]} />
        </mesh>
      ))}
      {/* central magnet */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.05]} material={materials.titanium}>
        <cylinderGeometry args={[0.095, 0.105, 0.075, 32]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.094]} material={variant === 'tx' ? materials.gold : materials.titaniumDark}>
        <cylinderGeometry args={[0.046, 0.05, 0.016, 24]} />
      </mesh>
      {/* mounting tabs */}
      {[Math.PI * 0.5, Math.PI * 1.5].map((a) => (
        <mesh key={a} position={[Math.cos(a) * 0.465, Math.sin(a) * 0.465, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.titaniumDark}>
          <cylinderGeometry args={[0.055, 0.055, 0.085, 20]} />
        </mesh>
      ))}
    </group>
  );
}

export function TelemetryModule() {
  const txLabel = useMemo(() => makeLinkLabel('TRANSMITTER'), []);
  const rxLabel = useMemo(() => makeLinkLabel('RECEIVER'), []);
  const glowTex = useMemo(() => makeGlowTexture(), []);
  const pulseRefs = useRef<(THREE.Sprite | null)[]>([]);
  const arcsRef = useRef<THREE.Mesh[]>([]);

  const data = useMemo(() => {
    const makeArc = (pts: [number, number, number][]) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
      const geo = new THREE.TubeGeometry(curve, 40, 0.013, 6, false);
      return { geo, curve };
    };
    const arcs = [
      makeArc([
        [-0.34, 0.12, 0.12],
        [-0.12, 0.34, 0.27],
        [0.12, 0.34, 0.23],
        [0.34, 0.12, 0.06],
      ]),
      makeArc([
        [-0.35, 0.0, 0.14],
        [-0.12, 0.12, 0.33],
        [0.12, 0.12, 0.29],
        [0.35, 0.0, 0.08],
      ]),
      makeArc([
        [-0.34, -0.12, 0.12],
        [-0.12, -0.16, 0.29],
        [0.12, -0.16, 0.25],
        [0.34, -0.12, 0.06],
      ]),
    ];
    const arcMat = new THREE.MeshBasicMaterial({
      color: '#65bfff',
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const spriteMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: '#bfe6ff',
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    return { arcs, arcMat, spriteMat };
  }, [glowTex]);

  useEffect(() => {
    return () => {
      txLabel.dispose();
      rxLabel.dispose();
      glowTex.dispose();
      data.arcs.forEach((a) => a.geo.dispose());
      data.arcMat.dispose();
      data.spriteMat.dispose();
    };
  }, [txLabel, rxLabel, glowTex, data]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    data.arcMat.opacity = 0.42 + 0.2 * Math.sin(t * 2.2);
    data.arcs.forEach((arc, i) => {
      for (let p = 0; p < 2; p++) {
        const sprite = pulseRefs.current[i * 2 + p];
        if (!sprite) continue;
        const u = (t * 0.55 + i * 0.27 + p * 0.5) % 1;
        const pt = arc.curve.getPointAt(u);
        sprite.position.copy(pt);
        const fade = Math.sin(u * Math.PI);
        sprite.scale.setScalar(0.16 + 0.13 * fade);
        (sprite.material as THREE.SpriteMaterial).opacity = 0.35 + 0.65 * fade;
      }
    });
  });

  return (
    <group name="telemetry-module">
      {/* External transmitter coil, angled toward the implanted receiver */}
      <group position={[-0.68, 0.08, 0.16]} rotation={[0.06, 0.6, 0.02]}>
        <CoilPuck variant="tx" />
      </group>
      {/* Implanted receiver coil */}
      <group position={[0.68, 0.08, -0.12]} rotation={[0.04, -0.6, -0.02]}>
        <CoilPuck variant="rx" />
      </group>

      {/* RF telemetry arcs */}
      {data.arcs.map((arc, i) => (
        <mesh
          key={i}
          ref={(m) => { if (m) arcsRef.current[i] = m; }}
          geometry={arc.geo}
          material={data.arcMat}
          renderOrder={5}
        />
      ))}
      {data.arcs.flatMap((_, i) =>
        [0, 1].map((p) => (
          <sprite
            key={`${i}-${p}`}
            ref={(s) => { pulseRefs.current[i * 2 + p] = s; }}
            material={data.spriteMat}
            scale={0.2}
          />
        )),
      )}

      {/* Subtle mounting rail below the coils */}
      <mesh position={[0, -0.52, 0.04]}>
        <boxGeometry args={[2.2, 0.025, 0.5]} />
        <meshStandardMaterial color="#2a3644" metalness={0.9} roughness={0.4} transparent opacity={0.65} />
      </mesh>

      {/* Tiny engraved identifiers */}
      <mesh position={[-0.68, -0.65, 0.32]}>
        <planeGeometry args={[0.56, 0.105]} />
        <meshBasicMaterial map={txLabel} transparent depthWrite={false} toneMapped={false} opacity={0.82} />
      </mesh>
      <mesh position={[0.68, -0.65, 0.02]}>
        <planeGeometry args={[0.56, 0.105]} />
        <meshBasicMaterial map={rxLabel} transparent depthWrite={false} toneMapped={false} opacity={0.82} />
      </mesh>

      <object3D ref={(o) => { anchors.explodedLink = o; }} position={[0, 0.22, 0.3]} />
    </group>
  );
}
