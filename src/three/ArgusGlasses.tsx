import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { anchors } from '../lib/sceneAnchors';
import { materials } from './geometry';
import {
  EYE_WRAP,
  EYE_X,
  EYE_Y,
  LENS_OVERLAY_Z,
  LENS_Z,
  makeLensOverlayTexture,
  makePodEtchTexture,
  makeTempleWordmarkTexture,
  useGlassesGeometry,
} from './glassesModel';

const EYES = [
  { x: -EYE_X, ry: -EYE_WRAP, side: 'left' as const },
  { x: EYE_X, ry: EYE_WRAP, side: 'right' as const },
];

const POD_Y = 0.64;
const POD_Z = 0.125;

export function ArgusGlasses() {
  const geo = useGlassesGeometry();
  const lensTex = useMemo(() => makeLensOverlayTexture(), []);
  const wordmarkTex = useMemo(() => makeTempleWordmarkTexture(), []);
  const podEtchTex = useMemo(() => makePodEtchTexture(), []);
  const ledMat = useRef<THREE.MeshBasicMaterial>(null);

  useEffect(
    () => () => {
      lensTex.dispose();
      wordmarkTex.dispose();
      podEtchTex.dispose();
    },
    [lensTex, wordmarkTex, podEtchTex],
  );

  useFrame(({ clock }) => {
    if (!ledMat.current) return;
    const t = clock.elapsedTime;
    ledMat.current.opacity = 0.72 + 0.2 * Math.sin(t * 2.2) + 0.08 * Math.sin(t * 7.1);
  });

  return (
    <group name="argus-glasses">
      {/* Wrapped optical rims, gaskets, curved lenses and coating reflections */}
      {EYES.map(({ x, ry, side }) => (
        <group key={side} position={[x, EYE_Y, 0]} rotation={[0.012, ry, 0]}>
          <mesh geometry={geo.rim} material={materials.glassesAcetate} castShadow receiveShadow />
          <mesh geometry={geo.lensGasket} material={materials.glassesInk} />
          <mesh
            geometry={geo.lens}
            material={materials.glassesLens}
            position={[0, 0, LENS_Z]}
            renderOrder={3}
          />
          <mesh geometry={geo.lensOverlay} position={[0, 0, LENS_OVERLAY_Z]} renderOrder={4}>
            <meshBasicMaterial
              map={lensTex}
              transparent
              opacity={0.96}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Keyhole bridge yoke: a sculpted brow flowing into the nose arch */}
      <mesh geometry={geo.bridge} material={materials.glassesAcetate} castShadow receiveShadow />

      {/* Silicone nose pads on fine titanium arms, tucked behind the arch */}
      {([-1, 1] as const).map((s) => (
        <group key={s}>
          <mesh
            geometry={s > 0 ? geo.noseArmR : geo.noseArmL}
            material={materials.glassesMetalDark}
          />
          <mesh
            position={[s * 0.174, 0.13, -0.108]}
            rotation={[0.05, s * 0.42, s * 0.1]}
            scale={[0.027, 0.08, 0.035]}
            material={materials.glassesNosePad}
          >
            <sphereGeometry args={[1, 28, 20]} />
          </mesh>
          <mesh
            position={[s * 0.176, 0.172, -0.103]}
            rotation={[0, 0, s * 0.16]}
            material={materials.glassesMetalDark}
          >
            <boxGeometry args={[0.013, 0.026, 0.02]} />
          </mesh>
          <mesh position={[s * 0.176, 0.19, -0.104]} material={materials.glassesMetalDark}>
            <sphereGeometry args={[0.0085, 14, 10]} />
          </mesh>
        </group>
      ))}

      {/* Compact machined barrel hinges */}
      {([-1, 1] as const).map((s) => (
        <group key={s}>
          <RoundedBox
            args={[0.08, 0.185, 0.16]}
            radius={0.034}
            smoothness={6}
            position={[s * 2.198, 0.421, -0.085]}
            material={materials.glassesMetalDark}
            castShadow
          />
          <group position={[s * 2.236, 0.421, -0.136]}>
            <mesh material={materials.glassesMetal} castShadow>
              <cylinderGeometry args={[0.034, 0.034, 0.21, 32]} />
            </mesh>
            {[-0.06, 0.06].map((y) => (
              <mesh
                key={y}
                position={[0, y, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                material={materials.glassesInk}
              >
                <torusGeometry args={[0.0345, 0.0035, 8, 36]} />
              </mesh>
            ))}
            {[-0.108, 0.108].map((y) => (
              <group key={y} position={[0, y, 0]}>
                <mesh material={materials.glassesMetal}>
                  <cylinderGeometry args={[0.021, 0.025, 0.016, 24]} />
                </mesh>
                <mesh
                  position={[0, y > 0 ? 0.0092 : -0.0092, 0]}
                  rotation={[0, 0.45, 0]}
                  material={materials.glassesInk}
                >
                  <boxGeometry args={[0.024, 0.0026, 0.006]} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      ))}

      {/* Tapered acetate temples, titanium collars and soft ear socks */}
      <mesh geometry={geo.templeR} material={materials.glassesAcetate} castShadow receiveShadow />
      <mesh geometry={geo.templeL} material={materials.glassesAcetate} castShadow receiveShadow />
      <mesh geometry={geo.collarR} material={materials.glassesMetalDark} castShadow />
      <mesh geometry={geo.collarL} material={materials.glassesMetalDark} castShadow />
      <mesh geometry={geo.tipR} material={materials.glassesRubber} castShadow />
      <mesh geometry={geo.tipL} material={materials.glassesRubber} castShadow />

      {/* Etched wordmark on the outer face of the right temple */}
      <mesh position={geo.wordmark.position} rotation={[0, geo.wordmark.rotationY, 0]}>
        <planeGeometry args={[0.3, 0.075]} />
        <meshBasicMaterial
          map={wordmarkTex}
          transparent
          opacity={0.86}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Bridge-mounted camera module */}
      <group position={[0, POD_Y, POD_Z]}>
        {/* Mounting neck tucked behind the bridge */}
        <RoundedBox
          args={[0.12, 0.11, 0.12]}
          radius={0.03}
          smoothness={6}
          position={[0, -0.135, -0.055]}
          material={materials.glassesMetalDark}
          castShadow
        />

        {/* Pillowed gunmetal housing */}
        <RoundedBox
          args={[0.49, 0.26, 0.155]}
          radius={0.095}
          smoothness={8}
          material={materials.glassesMetalDark}
          castShadow
          receiveShadow
        />
        {/* Gloss-black inset faceplate */}
        <RoundedBox
          args={[0.455, 0.225, 0.022]}
          radius={0.072}
          smoothness={8}
          position={[0, 0, 0.084]}
          material={materials.glassesInk}
          castShadow
        />

        {/* Coaxial lens barrel */}
        <group position={[0, 0.005, 0]}>
          <mesh
            position={[0, 0, 0.1]}
            rotation={[Math.PI / 2, 0, 0]}
            material={materials.glassesMetalMid}
            castShadow
          >
            <cylinderGeometry args={[0.114, 0.12, 0.03, 56]} />
          </mesh>
          <mesh
            position={[0, 0, 0.122]}
            rotation={[Math.PI / 2, 0, 0]}
            material={materials.glassesMetalMid}
            castShadow
          >
            <cylinderGeometry args={[0.101, 0.104, 0.032, 40]} />
          </mesh>
          {/* fine knurl flutes around the focusing ring */}
          {Array.from({ length: 24 }).map((_, i) => {
            const a = (i / 24) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * 0.103, Math.sin(a) * 0.103, 0.122]}
                rotation={[0, 0, a]}
                material={materials.glassesInk}
              >
                <boxGeometry args={[0.0055, 0.01, 0.024]} />
              </mesh>
            );
          })}
          <mesh position={[0, 0, 0.141]} material={materials.glassesMetal}>
            <torusGeometry args={[0.098, 0.007, 14, 64]} />
          </mesh>
          <mesh
            position={[0, 0, 0.137]}
            rotation={[Math.PI / 2, 0, 0]}
            material={materials.glassesInk}
          >
            <cylinderGeometry args={[0.085, 0.091, 0.028, 48]} />
          </mesh>

          {/* convex coated front element */}
          <mesh position={[0, 0, 0.15]} scale={[1, 1, 0.5]} material={materials.glassesCameraGlass}>
            <sphereGeometry args={[0.084, 48, 32]} />
          </mesh>
          <mesh position={[0, 0, 0.173]} material={materials.glassesCoating}>
            <torusGeometry args={[0.07, 0.004, 12, 72]} />
          </mesh>
          <mesh position={[0, 0, 0.185]} material={materials.glassesCoating}>
            <torusGeometry args={[0.045, 0.0023, 10, 56]} />
          </mesh>
          {/* catchlights on the convex front element */}
          <mesh position={[-0.028, 0.034, 0.196]} renderOrder={6}>
            <circleGeometry args={[0.0085, 24]} />
            <meshBasicMaterial
              color="#ffffff"
              transparent
              opacity={0.82}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[-0.015, 0.046, 0.194]} renderOrder={6}>
            <circleGeometry args={[0.0036, 18]} />
            <meshBasicMaterial
              color="#ffffff"
              transparent
              opacity={0.62}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0.028, -0.032, 0.193]} renderOrder={6}>
            <circleGeometry args={[0.026, 24]} />
            <meshBasicMaterial
              color="#77b6ff"
              transparent
              opacity={0.12}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>

          {/* Anchor used for camera callouts */}
          <object3D ref={(o) => { anchors.cameraLens = o; }} position={[0, 0, 0.2]} />
        </group>

        {/* Status LED */}
        <group position={[0.168, 0.055, 0.098]}>
          <mesh material={materials.glassesMetal}>
            <torusGeometry args={[0.015, 0.004, 12, 32]} />
          </mesh>
          <mesh position={[0, 0, 0.0012]}>
            <circleGeometry args={[0.0092, 24]} />
            <meshBasicMaterial
              ref={ledMat}
              color="#8bd6ff"
              transparent
              opacity={0.9}
              toneMapped={false}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0, 0.0002]}>
            <circleGeometry args={[0.027, 24]} />
            <meshBasicMaterial
              color="#60b8ff"
              transparent
              opacity={0.14}
              toneMapped={false}
              depthWrite={false}
            />
          </mesh>
        </group>

        {/* Microphone pinhole */}
        <mesh position={[-0.168, 0.055, 0.098]} material={materials.glassesMetal}>
          <torusGeometry args={[0.012, 0.0035, 12, 28]} />
        </mesh>
        <mesh position={[-0.168, 0.055, 0.099]}>
          <circleGeometry args={[0.0065, 20]} />
          <meshBasicMaterial color="#060c14" toneMapped={false} />
        </mesh>

        {/* Faceplate fasteners */}
        {([-1, 1] as const).map((s) => (
          <group key={s} position={[s * 0.188, -0.078, 0.097]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.glassesMetal}>
              <cylinderGeometry args={[0.0062, 0.007, 0.006, 18]} />
            </mesh>
            <mesh position={[0, 0, 0.0034]} rotation={[0, 0, s * 0.5]} material={materials.glassesInk}>
              <boxGeometry args={[0.01, 0.0018, 0.0016]} />
            </mesh>
          </group>
        ))}

        {/* Etched identifier */}
        <mesh position={[0, -0.088, 0.0975]}>
          <planeGeometry args={[0.22, 0.027]} />
          <meshBasicMaterial
            map={podEtchTex}
            transparent
            opacity={0.82}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Routed camera flex cable hidden along the back of the brow */}
      <mesh geometry={geo.cameraCable} material={materials.glassesCable} castShadow />
      <mesh geometry={geo.cameraBoot} material={materials.glassesRubber} castShadow />

      {/* Anchor objects for telemetry arcs and callouts */}
      <object3D ref={(o) => { anchors.glassesTelemetry = o; }} position={[2.4, 0.46, -0.66]} />
      <object3D ref={(o) => { anchors.rightTemple = o; }} position={[2.58, 0.42, -1.95]} />
      <object3D ref={(o) => { anchors.rightHinge = o; }} position={[2.25, 0.48, -0.12]} />
    </group>
  );
}
