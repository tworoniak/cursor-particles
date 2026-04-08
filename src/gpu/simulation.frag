// texturePosition: xy = world pos, w = age (0 = fresh, 1 = dead)
// textureVelocity: xy = velocity
// resolution, texturePosition, textureVelocity auto-injected by GPUComputationRenderer.
uniform vec3  uMouse;
uniform float uAgingRate; // added to age each frame — controls particle lifetime

void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 pos = texture2D(texturePosition, uv);
  vec4 vel = texture2D(textureVelocity, uv);

  if (pos.w >= 1.0) {
    pos.xy = uMouse.xy;
    pos.w  = 0.0;
  } else {
    pos.xy += vel.xy;
    pos.w  += uAgingRate;
  }

  gl_FragColor = pos;
}
