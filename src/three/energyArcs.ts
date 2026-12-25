import * as THREE from 'three';

/**
 * Shared energy-arc helpers for the wireless telemetry visuals.
 *
 * Arcs are rendered with a small custom shader rather than animated sprites:
 * travelling activation bands are evaluated on the GPU from a single `uTime`
 * uniform, so there is no per-frame geometry allocation and the motion is
 * frame-rate independent. `aPhase` staggers the bands between arcs while
 * `vUv.x` (0 → 1 along the tube) feathers both ends so nothing pops in or out.
 */

export interface ArcMaterialOptions {
  color?: string;
  hotColor?: string;
  /** cycles per second */
  speed?: number;
  /** number of travelling bands along each arc */
  pulseDensity?: number;
}

export function makeArcMaterial({
  color = '#2f6fec',
  hotColor = '#9cc8ff',
  speed = 0.42,
  pulseDensity = 2,
}: ArcMaterialOptions = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPulse: { value: 1 },
      uColor: { value: new THREE.Color(color) },
      uHot: { value: new THREE.Color(hotColor) },
      uSpeed: { value: speed },
      uDensity: { value: pulseDensity },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      varying vec2 vUv;
      varying float vPhase;
      void main() {
        vUv = uv;
        vPhase = aPhase;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uPulse;
      uniform vec3 uColor;
      uniform vec3 uHot;
      uniform float uSpeed;
      uniform float uDensity;
      varying vec2 vUv;
      varying float vPhase;
      void main() {
        float edge = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
        float q = fract(vUv.x * uDensity - uTime * uSpeed + vPhase);
        float d = (q - 0.5) / 0.17;
        float pulse = exp(-d * d);
        float td = (fract(q + 0.2) - 0.5) / 0.26;
        float tail = exp(-td * td) * 0.32;
        float glow = clamp(pulse * 0.85 + tail, 0.0, 1.0) * uPulse;
        vec3 col = mix(uColor, uHot, glow);
        float alpha = edge * uOpacity * (0.42 + 0.58 * glow);
        if (alpha < 0.002) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/** Build a tube along `points`, tagged with a phase offset for the arc shader. */
export function makeArcGeometry(
  points: [number, number, number][] | THREE.Vector3[],
  radius: number,
  phase: number,
  tubularSegments = 48,
  radialSegments = 6,
) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => (p instanceof THREE.Vector3 ? p.clone() : new THREE.Vector3(...p))),
  );
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
  const count = geo.attributes.position.count;
  const phases = new Float32Array(count).fill(phase);
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  return { geo, curve };
}

/** Smooth 0 → 1 → 0 feather matching the shader's end fade. */
export function arcEdgeFade(u: number) {
  const a = Math.min(1, Math.max(0, u / 0.16));
  const b = Math.min(1, Math.max(0, (1 - u) / 0.16));
  return a * a * (3 - 2 * a) * (b * b * (3 - 2 * b));
}

/**
 * Position (0 → 1 along the arc) of the k-th travelling band at time `t`.
 * Mirrors the fragment shader's `q = fract(u * density - t * speed + phase)`.
 */
export function arcPulseU(k: number, phase: number, t: number, speed: number, density: number) {
  const s = (((0.5 + t * speed - phase) % 1) + 1) % 1;
  return (s + k) / density;
}

/** Strength of the travelling band at position `u` (matches the shader's gaussian). */
export function arcPulseStrength(u: number, phase: number, t: number, speed: number, density: number) {
  const q = (((u * density - t * speed + phase) % 1) + 1) % 1;
  const d = (q - 0.5) / 0.17;
  return Math.exp(-d * d);
}
