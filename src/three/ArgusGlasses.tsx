import { useMemo } from 'react';
import * as THREE from 'three';
import { anchors } from '../lib/sceneAnchors';
import {
  makeCurveTube,
  makeFrameGeometry,
  makeRoundedOutlineGeometry,
  makeRoundedSlabGeometry,
  materials,
} from './geometry';

/* ------------------------------------------------------------------ */
/*  Swept temple geometry (flat, softly rounded arms)                  */
/* ------------------------------------------------------------------ */

function makeTempleGeometry(
  points: [number, number, number][],
  halfWidth: number,
  halfHeight: number,
  tubularSegments = 72,
  radialSegments = 14,
) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const up = new THREE.Vector3(0, 1, 0);
  const positions: number[] = [];
  const indices: number[] = [];
  const rings = tubularSegments + 1;
  const cols = radialSegments + 1;

  for (let i = 0; i < rings; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tangent, up).normalize();
    const up2 = new THREE.Vector3().crossVectors(side, tangent).normalize();
    for (let j = 0; j < cols; j++) {
      const a = (j / radialSegments) * Math.PI * 2;
      const cx = Math.cos(a) * halfWidth;
      const cy = Math.sin(a) * halfHeight;
      positions.push(
        p.x + side.x * cx + up2.x * cy,
        p.y + side.y * cx + up2.y * cy,
        p.z + side.z * cx + up2.z * cy,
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

/* ------------------------------------------------------------------ */
/*  Micro label for the temple                                         */
/* ------------------------------------------------------------------ */

function makeTempleLabelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 96);
  ctx.fillStyle = 'rgba(230, 238, 246, 0.78)';
  ctx.font = '500 38px "IBM Plex Mono", monospace';
  if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = '10px';
  ctx.textBaseline = 'middle';
  ctx.fillText('ARGUS II', 14, 52);
  ctx.fillStyle = 'rgba(125, 190, 255, 0.9)';
  ctx.fillRect(280, 45, 110, 3);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ------------------------------------------------------------------ */
/*  Geometry builder                                                   */
/* ------------------------------------------------------------------ */

function useGlassesGeometry() {
  return useMemo(() => {
    const rim = makeFrameGeometry(2.16, 1.5, 0.4, 1.65, 1.03, 0.305, 0.15, 0.05);
    const inlay = makeRoundedOutlineGeometry(1.745, 1.125, 0.33, 0.016, 0.03);
    const lens = makeRoundedSlabGeometry(1.69, 1.07, 0.31, 0.026, 0.012);

    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.62, 0.655, 0.085),
      new THREE.Vector3(-0.3, 0.725, 0.095),
      new THREE.Vector3(0.0, 0.748, 0.098),
      new THREE.Vector3(0.3, 0.725, 0.095),
      new THREE.Vector3(0.62, 0.655, 0.085),
    ]);
    const browStrip = new THREE.TubeGeometry(browCurve, 32, 0.019, 8, false);

    const bridgePts: [number, number, number][] = [
      [-0.27, 0.3, 0.015],
      [-0.12, 0.39, 0.075],
      [0, 0.42, 0.105],
      [0.12, 0.39, 0.075],
      [0.27, 0.3, 0.015],
    ];
    const bridge = makeCurveTube(bridgePts, 0.1, 28, 12);

    const noseArmR = makeCurveTube(
      [
        [0.08, 0.3, 0.09],
        [0.17, 0.14, 0.2],
        [0.27, -0.05, 0.27],
        [0.33, -0.16, 0.27],
      ],
      0.026,
      20,
      8,
    );
    const noseArmL = makeCurveTube(
      [
        [-0.08, 0.3, 0.09],
        [-0.17, 0.14, 0.2],
        [-0.27, -0.05, 0.27],
        [-0.33, -0.16, 0.27],
      ],
      0.026,
      20,
      8,
    );

    const templePoints: [number, number, number][] = [
      [2.31, 0.5, -0.1],
      [2.4, 0.5, -0.5],
      [2.52, 0.47, -1.3],
      [2.6, 0.41, -2.2],
      [2.62, 0.22, -2.82],
      [2.57, -0.2, -3.26],
      [2.47, -0.62, -3.47],
      [2.4, -0.82, -3.47],
    ];
    const templeR = makeTempleGeometry(templePoints, 0.094, 0.07);
    const templeL = makeTempleGeometry(
      templePoints.map(([x, y, z]) => [-x, y, z]),
      0.094,
      0.07,
    );

    const tipPoints: [number, number, number][] = [
      [2.61, 0.36, -2.38],
      [2.62, 0.2, -2.84],
      [2.57, -0.2, -3.26],
      [2.47, -0.62, -3.47],
      [2.4, -0.83, -3.47],
    ];
    const tipR = makeTempleGeometry(tipPoints, 0.108, 0.084);
    const tipL = makeTempleGeometry(
      tipPoints.map(([x, y, z]) => [-x, y, z]),
      0.108,
      0.084,
    );

    const hinge = makeRoundedSlabGeometry(0.27, 0.25, 0.07, 0.24, 0.028);
    const cameraPod = makeRoundedSlabGeometry(0.62, 0.37, 0.105, 0.28, 0.055);
    const cameraBracket = makeRoundedSlabGeometry(0.3, 0.14, 0.045, 0.16, 0.03);

    const cameraCable = makeCurveTube(
      [
        [0.275, 0.455, 0.12],
        [0.46, 0.43, 0.15],
        [0.78, 0.52, 0.145],
        [1.15, 0.68, 0.12],
        [1.58, 0.73, 0.075],
        [1.95, 0.64, -0.015],
        [2.21, 0.54, -0.08],
      ],
      0.021,
      46,
      8,
    );

    return {
      rim,
      inlay,
      lens,
      browStrip,
      bridge,
      noseArmR,
      noseArmL,
      templeR,
      templeL,
      tipR,
      tipL,
      hinge,
      cameraPod,
      cameraBracket,
      cameraCable,
    };
  }, []);
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export function ArgusGlasses() {
  const geo = useGlassesGeometry();
  const labelTex = useMemo(() => makeTempleLabelTexture(), []);

  const eyeData = [
    { x: -1.17, ry: -0.115, side: 'left' as const },
    { x: 1.17, ry: 0.115, side: 'right' as const },
  ];

  return (
    <group name="argus-glasses">
      {/* Rims, inlays, lenses and brow accents */}
      {eyeData.map(({ x, ry, side }) => (
        <group key={side} position={[x, 0.06, 0]} rotation={[0, ry, 0]}>
          <mesh geometry={geo.rim} material={materials.frame} castShadow receiveShadow />
          <mesh geometry={geo.inlay} material={materials.titaniumDark} position={[0, 0, 0.088]} />
          <mesh geometry={geo.lens} material={materials.lens} position={[0, 0, 0.012]} renderOrder={3} />
          <mesh geometry={geo.browStrip} material={materials.titanium} />
        </group>
      ))}

      {/* Nose bridge */}
      <mesh geometry={geo.bridge} material={materials.frame} castShadow />
      {/* Titanium bridge pins */}
      {[-0.2, 0.2].map((x) => (
        <mesh
          key={x}
          position={[x, 0.345, 0.09]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.titanium}
        >
          <cylinderGeometry args={[0.036, 0.036, 0.2, 16]} />
        </mesh>
      ))}

      {/* Nose pads */}
      <mesh geometry={geo.noseArmR} material={materials.frame} />
      <mesh geometry={geo.noseArmL} material={materials.frame} />
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[s * 0.345, -0.19, 0.285]}
          rotation={[0.08, s * 0.35, s * -0.12]}
          scale={[0.075, 0.125, 0.034]}
          material={materials.titaniumDark}
        >
          <sphereGeometry args={[1, 20, 16]} />
        </mesh>
      ))}

      {/* Hinges and screws */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 2.305, 0.55, -0.08]} rotation={[0, s * 0.08, 0]}>
          <mesh geometry={geo.hinge} material={materials.titaniumDark} />
          <mesh position={[0, 0.035, 0.135]} rotation={[Math.PI / 2, 0, 0]} material={materials.titanium}>
            <cylinderGeometry args={[0.046, 0.046, 0.035, 20]} />
          </mesh>
          <mesh position={[0, 0.035, 0.153]} rotation={[Math.PI / 2, 0, 0]} material={materials.rubber}>
            <cylinderGeometry args={[0.02, 0.02, 0.012, 6]} />
          </mesh>
          {/* Acetate-to-metal transition collar */}
          <mesh position={[0, -0.015, -0.15]} rotation={[Math.PI / 2, 0, 0]} material={materials.frameEdge}>
            <cylinderGeometry args={[0.105, 0.1, 0.11, 20]} />
          </mesh>
        </group>
      ))}

      {/* Temples */}
      <mesh geometry={geo.templeR} material={materials.frame} castShadow />
      <mesh geometry={geo.templeL} material={materials.frame} castShadow />
      <mesh geometry={geo.tipR} material={materials.rubber} />
      <mesh geometry={geo.tipL} material={materials.rubber} />

      {/* Polished temple inlay on the right arm */}
      <mesh position={[2.585, 0.47, -1.42]} rotation={[0, Math.PI / 2, 0.04]}>
        <planeGeometry args={[0.5, 0.094]} />
        <meshBasicMaterial map={labelTex} transparent opacity={0.7} depthWrite={false} toneMapped={false} />
      </mesh>

      {/* Miniature camera module mounted at the bridge */}
      <group position={[0, 0.46, 0.17]}>
        <mesh geometry={geo.cameraBracket} material={materials.frame} position={[0, -0.135, -0.03]} />
        <mesh geometry={geo.cameraPod} material={materials.frameEdge} castShadow />

        {/* Lens barrel */}
        <mesh position={[0, 0.012, 0.14]} rotation={[Math.PI / 2, 0, 0]} material={materials.gunmetal}>
          <cylinderGeometry args={[0.146, 0.154, 0.09, 48]} />
        </mesh>
        <mesh position={[0, 0.012, 0.196]} rotation={[Math.PI / 2, 0, 0]} material={materials.titaniumDark}>
          <cylinderGeometry args={[0.12, 0.134, 0.04, 48]} />
        </mesh>
        <mesh position={[0, 0.012, 0.22]} rotation={[Math.PI / 2, 0, 0]} material={materials.rubber}>
          <cylinderGeometry args={[0.101, 0.106, 0.035, 48]} />
        </mesh>
        {/* Convex front element */}
        <mesh position={[0, 0.012, 0.238]} scale={[1, 1, 0.42]} material={materials.cameraLens}>
          <sphereGeometry args={[0.085, 40, 28]} />
        </mesh>
        {/* Anti-reflective coating ring */}
        <mesh position={[0, 0.012, 0.242]} material={materials.titaniumDark}>
          <torusGeometry args={[0.085, 0.006, 10, 48]} />
        </mesh>
        {/* Tiny status element */}
        <mesh position={[0.225, 0.1, 0.151]} material={materials.rubber}>
          <cylinderGeometry args={[0.021, 0.021, 0.012, 18]} />
        </mesh>
        <mesh position={[0.225, 0.1, 0.159]} material={materials.titaniumDark}>
          <sphereGeometry args={[0.012, 12, 10]} />
        </mesh>

        {/* subtle top seam of the housing */}
        <mesh position={[0, 0.162, -0.02]}>
          <boxGeometry args={[0.3, 0.012, 0.05]} />
          <meshStandardMaterial color="#8ea2b8" metalness={1} roughness={0.28} />
        </mesh>

        {/* Microphone pinhole */}
        <mesh position={[-0.22, 0.098, 0.151]} rotation={[Math.PI / 2, 0, 0]} material={materials.rubber}>
          <cylinderGeometry args={[0.013, 0.013, 0.01, 16]} />
        </mesh>

        {/* Anchor used for camera callouts */}
        <object3D ref={(o) => { anchors.cameraLens = o; }} position={[0, 0.012, 0.26]} />
      </group>

      {/* Camera flex cable routing into the right temple */}
      <mesh geometry={geo.cameraCable} material={materials.cable} />

      {/* Anchor objects for dynamic cable & telemetry callouts */}
      <object3D ref={(o) => { anchors.glassesTelemetry = o; }} position={[2.1, 0.44, -0.52]} />
      <object3D ref={(o) => { anchors.rightTemple = o; }} position={[2.66, 0.36, -1.9]} />
      <object3D ref={(o) => { anchors.rightHinge = o; }} position={[2.34, 0.6, 0.02]} />
    </group>
  );
}
