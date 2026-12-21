import type * as THREE from 'three';

/**
 * Live object references placed inside the 3D model. DOM overlays read their
 * projected screen positions to anchor labels and connector lines.
 */
export const anchors: Record<string, THREE.Object3D | null> = {
  cameraLens: null,
  glassesTelemetry: null,
  rightTemple: null,
  rightHinge: null,
  vpuCenter: null,
  vpuPort: null,
  implantCenter: null,
  implantCoil: null,
  implantCase: null,
  implantArray: null,
  explodedCamera: null,
  explodedVpu: null,
  explodedLink: null,
  explodedArray: null,
};
