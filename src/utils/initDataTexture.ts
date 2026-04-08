import * as THREE from 'three';

// Positions start off-screen with staggered ages so particles trickle
// into view over the first ~2 seconds rather than all spawning at once.
export function initPositionTexture(size: number) {
  const data = new Float32Array(size * size * 4);

  for (let i = 0; i < size * size; i++) {
    const i4 = i * 4;
    data[i4 + 0] = 9999; // x — off-screen until first respawn
    data[i4 + 1] = 9999; // y
    data[i4 + 2] = 0;
    data[i4 + 3] = Math.random(); // age 0–1, staggered so respawns spread over ~2s
  }

  const texture = new THREE.DataTexture(
    data,
    size,
    size,
    THREE.RGBAFormat,
    THREE.FloatType,
  );
  texture.needsUpdate = true;
  return texture;
}

export function initVelocityTexture(size: number) {
  const data = new Float32Array(size * size * 4); // all zeros

  const texture = new THREE.DataTexture(
    data,
    size,
    size,
    THREE.RGBAFormat,
    THREE.FloatType,
  );
  texture.needsUpdate = true;
  return texture;
}
