// 'uv' is a Three.js built-in attribute — do NOT redeclare it.
uniform sampler2D uPositions;
uniform float     uSizeStart;  // point size at age 0
uniform float     uSizeGrowth; // additional size added by age 1

varying float vAge;

void main() {
  vec4 pos = texture2D(uPositions, uv);

  vAge = pos.w;

  gl_Position  = projectionMatrix * modelViewMatrix * vec4(pos.xy, 0.0, 1.0);
  gl_PointSize = uSizeStart + vAge * uSizeGrowth;
}
