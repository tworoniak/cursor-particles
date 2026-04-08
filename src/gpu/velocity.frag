// texturePosition and textureVelocity are auto-injected by GPUComputationRenderer.
// resolution is injected as a #define. UV computed from gl_FragCoord — no vUv varying.
uniform float uTime;
uniform vec2  uDrift;     // per-frame velocity nudge (xy) — e.g. (0, 0.00015) rises
uniform float uWobble;    // horizontal turbulence strength
uniform float uDamping;   // velocity multiplier per frame (e.g. 0.988)
uniform float uSpeedMin;  // minimum spawn speed
uniform float uSpeedMax;  // maximum spawn speed

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 pos = texture2D(texturePosition, uv);
  vec4 vel = texture2D(textureVelocity, uv);

  if (pos.w >= 1.0) {
    // Assign a fresh random velocity on respawn.
    vec2 seed = uv + fract(uTime * vec2(0.1, 0.073));
    float angle = hash(seed) * 6.2831853;
    float speed = hash(seed + 0.5) * (uSpeedMax - uSpeedMin) + uSpeedMin;
    vel.xy = vec2(cos(angle), sin(angle)) * speed;
  } else {
    vel.xy += uDrift;
    vel.x  += (hash(uv + pos.xy * 0.05) - 0.5) * uWobble;
    vel.xy *= uDamping;
  }

  gl_FragColor = vel;
}
