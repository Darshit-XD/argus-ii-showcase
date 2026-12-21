import type * as THREE from 'three';

/** Read-only bridge from the WebGL render loop to DOM overlays. */
export const viewBridge = {
  camera: null as THREE.PerspectiveCamera | null,
  width: 0,
  height: 0,
};
