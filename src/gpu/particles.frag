uniform vec3  uColorStart;
uniform vec3  uColorEnd;
uniform float uActivity;
uniform float uAlpha; // base opacity multiplier

varying float vAge;

void main() {
  float d      = length(gl_PointCoord - vec2(0.5));
  float circle = smoothstep(0.5, 0.05, d);
  float fade   = smoothstep(0.0, 0.08, vAge) * smoothstep(1.0, 0.4, vAge);
  vec3  color  = mix(uColorStart, uColorEnd, vAge);

  gl_FragColor = vec4(color, circle * fade * uAlpha * uActivity);
}
