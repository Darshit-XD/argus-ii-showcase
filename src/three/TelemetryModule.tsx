import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { anchors } from '../lib/sceneAnchors';
import { clamp, damp, scene, smoothstep } from '../lib/sceneState';
import {
  arcEdgeFade,
  arcPulseStrength,
  arcPulseU,
  makeArcGeometry,
  makeArcMaterial,
} from './energyArcs';
import { makeGlowTexture, materials } from './geometry';

const ARC_SPEED = 0.4;
const ARC_DENSITY = 2;
const ARC_PHASES = [0.0, 0.36, 0.72];
const ARC_POINTS: [number, number, number][][] = [
  [
    [-0.4, 0.1, 0.22],
    [-0.16, 0.37, 0.31],
    [0.16, 0.37, 0.24],
    [0.4, 0.1, 0.04],
  ],
  [
    [-0.42, 0.08, 0.235],
    [-0.14, 0.2, 0.38],
    [0.14, 0.2, 0.31],
    [0.42, 0.08, 0.03],
  ],
  [
    [-0.4, 0.04, 0.22],
    [-0.16, -0.14, 0.32],
    [0.16, -0.14, 0.25],
    [0.4, 0.04, 0.02],
  ],
];

const TX_WINDINGS = Array.from({ length: 9 }, (_, i) => 0.272 + i * 0.015);
const RX_WINDINGS = Array.from({ length: 8 }, (_, i) => 0.268 + i * 0.014);
const WINDING_MATS = [materials.moduleCopper, materials.moduleCopperLight, materials.moduleCopperDark];

const TX_PIGTAIL: [number, number, number][] = [
  [-0.4, -0.18, -0.04],
  [-0.5, -0.28, -0.12],
  [-0.56, -0.37, -0.24],
  [-0.6, -0.43, -0.38],
];

function makeLinkLabel(text: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 96);
  ctx.fillStyle = 'rgba(32, 52, 78, 0.78)';
  ctx.font = '600 32px "IBM Plex Mono", monospace';
  if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = '8px';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** External transmitter paddle: anodized housing, bash ring, glossy deck and copper windings. */
function TxCoil({ pigtailGeo }: { pigtailGeo: THREE.BufferGeometry }) {
  const bootQuat = useMemo(() => {
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-0.5, -0.42, -0.38).normalize());
    return q;
  }, []);

  return (
    <group>
      {/* bead-blasted housing puck */}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.moduleGraphiteDeep}>
        <cylinderGeometry args={[0.45, 0.45, 0.088, 72]} />
      </mesh>
      {/* machined titanium bash ring */}
      <mesh position={[0, 0, 0.038]} material={materials.moduleTitaniumDark}>
        <torusGeometry args={[0.437, 0.021, 16, 80]} />
      </mesh>
      {/* satin top deck */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.03]} material={materials.moduleGraphite}>
        <cylinderGeometry args={[0.418, 0.436, 0.052, 72]} />
      </mesh>
      {/* glossy inset face */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.059]} material={materials.moduleGlass}>
        <cylinderGeometry args={[0.402, 0.41, 0.016, 72]} />
      </mesh>

      {/* copper coil windings */}
      {TX_WINDINGS.map((r, i) => (
        <mesh key={r} position={[0, 0, 0.069]} material={WINDING_MATS[i % 3]}>
          <torusGeometry args={[r, 0.0102, 10, 80]} />
        </mesh>
      ))}

      {/* ferrite hub + hermetic magnet can */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.056]} material={materials.moduleFerrite}>
        <cylinderGeometry args={[0.24, 0.24, 0.058, 48]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.07]} material={materials.moduleTitanium}>
        <cylinderGeometry args={[0.128, 0.142, 0.08, 40]} />
      </mesh>
      <mesh position={[0, 0, 0.076]} material={materials.moduleTitaniumDark}>
        <torusGeometry args={[0.131, 0.009, 10, 40]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.116]} material={materials.moduleGold}>
        <cylinderGeometry args={[0.058, 0.064, 0.018, 28]} />
      </mesh>
      <mesh position={[0, 0, 0.126]} material={materials.moduleGraphiteDeep}>
        <circleGeometry args={[0.018, 20]} />
      </mesh>

      {/* rim fasteners */}
      {[0.95, 2.4, 3.9, 5.35].map((a, i) => (
        <mesh
          key={i}
          position={[Math.cos(a) * 0.437, Math.sin(a) * 0.437, 0.058]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.moduleSteel}
        >
          <cylinderGeometry args={[0.015, 0.015, 0.012, 12]} />
        </mesh>
      ))}

      {/* pigtail cable + strain relief */}
      <mesh geometry={pigtailGeo} material={materials.moduleRubber} />
      <group position={[-0.415, -0.185, -0.05]} quaternion={bootQuat}>
        <mesh position={[0, 0.025, 0]} material={materials.moduleGraphiteDeep}>
          <cylinderGeometry args={[0.046, 0.056, 0.14, 22]} />
        </mesh>
        <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.moduleRubber}>
          <torusGeometry args={[0.046, 0.007, 8, 24]} />
        </mesh>
      </group>
    </group>
  );
}

/** Implanted receiver: polyimide carrier, silicone overmold, windings and fixation tabs. */
function RxCoil() {
  return (
    <group>
      {/* amber polyimide carrier */}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.modulePolyimideEdge}>
        <cylinderGeometry args={[0.405, 0.405, 0.06, 64]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.03]} material={materials.modulePolyimide}>
        <cylinderGeometry args={[0.385, 0.398, 0.03, 64]} />
      </mesh>
      {/* ferrite backing */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.045]} material={materials.moduleFerrite}>
        <cylinderGeometry args={[0.262, 0.262, 0.036, 48]} />
      </mesh>

      {/* copper coil windings */}
      {RX_WINDINGS.map((r, i) => (
        <mesh key={r} position={[0, 0, 0.059]} material={WINDING_MATS[i % 3]}>
          <torusGeometry args={[r, 0.0094, 10, 80]} />
        </mesh>
      ))}

      {/* hermetic magnet can */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.055]} material={materials.moduleTitanium}>
        <cylinderGeometry args={[0.104, 0.118, 0.07, 36]} />
      </mesh>
      <mesh position={[0, 0, 0.062]} material={materials.moduleTitaniumDark}>
        <torusGeometry args={[0.108, 0.007, 10, 36]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.094]} material={materials.moduleGold}>
        <cylinderGeometry args={[0.04, 0.046, 0.014, 24]} />
      </mesh>

      {/* feed-through pads */}
      {[0.7, 2.3, 3.9, 5.5].map((a, i) => (
        <mesh
          key={i}
          position={[Math.cos(a) * 0.228, Math.sin(a) * 0.228, 0.069]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.moduleGold}
        >
          <cylinderGeometry args={[0.024, 0.026, 0.014, 16]} />
        </mesh>
      ))}

      {/* clear silicone overmold */}
      <mesh position={[0, 0, 0.014]} material={materials.moduleSilicone}>
        <torusGeometry args={[0.398, 0.066, 20, 96]} />
      </mesh>

      {/* fixation tabs with eyelets */}
      {[1, -1].map((s) => (
        <group key={s} position={[0, s * 0.445, 0.012]}>
          <RoundedBox args={[0.16, 0.145, 0.044]} radius={0.046} smoothness={5} material={materials.moduleSilicone} />
          <mesh position={[0, s * 0.03, 0.026]} material={materials.moduleSilicone}>
            <torusGeometry args={[0.034, 0.014, 10, 24]} />
          </mesh>
          <mesh position={[0, s * 0.03, 0.025]} material={materials.moduleGraphiteDeep}>
            <circleGeometry args={[0.024, 20]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function TelemetryModule() {
  const txLabel = useMemo(() => makeLinkLabel('TRANSMITTER'), []);
  const rxLabel = useMemo(() => makeLinkLabel('RECEIVER'), []);
  const glowTex = useMemo(() => makeGlowTexture(), []);
  const pigtailGeo = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(TX_PIGTAIL.map((p) => new THREE.Vector3(...p))), 28, 0.023, 8, false),
    [],
  );

  const pulseRefs = useRef<(THREE.Sprite | null)[]>([]);
  const txLabelMat = useRef<THREE.MeshBasicMaterial>(null);
  const rxLabelMat = useRef<THREE.MeshBasicMaterial>(null);
  const linkWeight = useRef(0);
  const timeRef = useRef(0);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  const data = useMemo(() => {
    const arcs = ARC_POINTS.map((pts, i) => makeArcGeometry(pts, 0.0088 - i * 0.0008, ARC_PHASES[i], 56, 6));
    const arcMat = makeArcMaterial({ color: '#2f6fec', hotColor: '#9cc8ff', speed: ARC_SPEED, pulseDensity: ARC_DENSITY });
    const pulseMats = Array.from(
      { length: ARC_POINTS.length * ARC_DENSITY },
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
    );
    return { arcs, arcMat, pulseMats };
  }, [glowTex]);

  useEffect(() => {
    return () => {
      txLabel.dispose();
      rxLabel.dispose();
      glowTex.dispose();
      pigtailGeo.dispose();
      data.arcs.forEach((a) => a.geo.dispose());
      data.arcMat.dispose();
      data.pulseMats.forEach((m) => m.dispose());
    };
  }, [txLabel, rxLabel, glowTex, pigtailGeo, data]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const reduced = scene.reducedMotion;

    // Only animate the wireless link while the exploded view is actually in place.
    const target = scene.zone === 'exploded' ? smoothstep(0.5, 0.92, scene.explodedEnter) : 0;
    linkWeight.current = damp(linkWeight.current, target, 4.0, dt);
    if (!reduced) timeRef.current += dt;
    const t = timeRef.current;
    const w = linkWeight.current;

    data.arcMat.uniforms.uTime.value = t;
    data.arcMat.uniforms.uOpacity.value = 0.92 * w;
    data.arcMat.uniforms.uPulse.value = reduced ? 0 : 1;
    data.arcMat.visible = w > 0.004;

    if (txLabelMat.current) txLabelMat.current.opacity = 0.86 * clamp(w, 0, 1);
    if (rxLabelMat.current) rxLabelMat.current.opacity = 0.86 * clamp(w, 0, 1);

    for (let i = 0; i < data.arcs.length; i++) {
      const arc = data.arcs[i];
      for (let k = 0; k < ARC_DENSITY; k++) {
        const sprite = pulseRefs.current[i * ARC_DENSITY + k];
        if (!sprite) continue;
        const mat = data.pulseMats[i * ARC_DENSITY + k];
        const u = arcPulseU(k, ARC_PHASES[i], t, ARC_SPEED, ARC_DENSITY);
        const edge = arcEdgeFade(u);
        const strength = arcPulseStrength(u, ARC_PHASES[i], t, ARC_SPEED, ARC_DENSITY);
        const op = reduced ? 0 : w * edge * 0.85;
        mat.opacity = op;
        sprite.visible = op > 0.012;
        if (sprite.visible) {
          arc.curve.getPointAt(clamp(u, 0, 1), tmp);
          sprite.position.copy(tmp);
          sprite.scale.setScalar(0.19 + 0.12 * strength);
        }
      }
    }
  });

  return (
    <group name="telemetry-module">
      {/* external transmitter coil, angled toward the implanted receiver */}
      <group position={[-0.68, 0.08, 0.16]} rotation={[0.06, 0.6, 0.02]}>
        <TxCoil pigtailGeo={pigtailGeo} />
      </group>
      {/* implanted receiver coil */}
      <group position={[0.68, 0.08, -0.12]} rotation={[0.04, -0.6, -0.02]}>
        <RxCoil />
      </group>

      {/* RF telemetry arcs */}
      {data.arcs.map((arc, i) => (
        <mesh key={i} geometry={arc.geo} material={data.arcMat} renderOrder={5} frustumCulled={false} />
      ))}
      {data.pulseMats.map((mat, i) => (
        <sprite
          key={i}
          ref={(s) => { pulseRefs.current[i] = s; }}
          material={mat}
          renderOrder={6}
          visible={false}
        />
      ))}

      {/* engraved identifiers */}
      <mesh position={[-0.68, -0.64, 0.32]}>
        <planeGeometry args={[0.6, 0.1125]} />
        <meshBasicMaterial ref={txLabelMat} map={txLabel} transparent depthWrite={false} toneMapped={false} opacity={0} />
      </mesh>
      <mesh position={[0.68, -0.64, 0.1]}>
        <planeGeometry args={[0.6, 0.1125]} />
        <meshBasicMaterial ref={rxLabelMat} map={rxLabel} transparent depthWrite={false} toneMapped={false} opacity={0} />
      </mesh>

      <object3D ref={(o) => { anchors.explodedLink = o; }} position={[0, 0.22, 0.3]} />
    </group>
  );
}
