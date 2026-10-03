/**
 * GLSL for the portrait particle field.
 *
 * Three beats live in here:
 *  - focus  — push in on one face, everyone else dims and drifts out of frame
 *  - morph  — scatter one photo into a cloud, gather it into the next
 *  - petals — a slice of the field breaks off and falls, swaying, forever
 */

export const portraitVertexShader = /* glsl */ `
attribute vec3 aTo;
attribute vec3 aColorFrom;
attribute vec3 aColorTo;
attribute float aSeed;

uniform float uTime;
uniform float uProgress;
uniform float uBurst;
uniform float uPointSize;
uniform float uFocus;
uniform vec2 uFace;
uniform float uFaceRadius;
uniform float uZoom;
uniform float uPetals;

varying vec3 vColor;
varying float vDim;
varying float vPetal;
varying float vAngle;
varying float vTint;

float easeInOutCubic(float t) {
  return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
}

// Decorrelated per-particle randomness. fract(seed * k) is NOT good enough here:
// two values built that way stay linearly related, and petals end up falling in
// diagonal stripes instead of scattering.
float hash11(float p) {
  return fract(sin(p * 127.1 + 311.7) * 43758.5453123);
}

void main() {
  // --- Focus: push in on one face, let everyone else drift out of frame ---
  float distToFace = length(position.xy - uFace);
  float keep = 1.0 - smoothstep(uFaceRadius * 0.7, uFaceRadius, distToFace);

  vec3 from = position;
  vec2 zoomed = (position.xy - uFace) * uZoom;
  from.xy = mix(from.xy, zoomed, uFocus);
  // The ones who aren't them slide outward as they fade.
  from.xy += normalize(position.xy - uFace + vec2(0.0001)) * (1.0 - keep) * uFocus * 1.4;

  // --- Morph: scatter peaks mid-tween, then gathers into the next photo ---
  float t = easeInOutCubic(uProgress);
  vec3 pos = mix(from, aTo, t);
  vColor = mix(aColorFrom, aColorTo, t);

  float scatter = sin(uProgress * 3.14159265) * uBurst;
  float a = hash11(aSeed * 1.7) * 6.28318;
  float b = hash11(aSeed * 3.3) * 3.14159265;
  vec3 dir = vec3(sin(b) * cos(a), sin(b) * sin(a), cos(b));
  pos += dir * scatter * (0.35 + 1.55 * hash11(aSeed * 5.9));

  // Idle drift so a resting formation still breathes.
  pos.x += sin(uTime * 0.30 + aSeed * 6.28318) * 0.018;
  pos.y += cos(uTime * 0.25 + aSeed * 6.28318) * 0.018;

  // --- Petals: a slice of the field breaks off and falls, swaying ---
  // The slice widens with intensity, so ambient drift and a full bloom are the
  // same code path.
  vPetal = step(aSeed, 0.03 + 0.13 * uPetals) * step(0.01, uPetals);
  vAngle = hash11(aSeed * 2.1) * 6.28318;
  vTint = hash11(aSeed * 37.3);
  if (vPetal > 0.0) {
    float speed = 0.028 + hash11(aSeed * 7.3) * 0.03;
    float fall = fract(uTime * speed + hash11(aSeed * 11.9));
    float sway = sin(uTime * 0.55 + hash11(aSeed * 13.7) * 6.28318) * 0.55
               + sin(uTime * 0.23 + hash11(aSeed * 17.1) * 6.28318) * 0.35;
    vec3 petal = vec3(
      (hash11(aSeed * 19.3) - 0.5) * 10.0 + sway,
      3.1 - fall * 6.4,
      -1.4 + hash11(aSeed * 23.9) * 1.0
    );
    pos = mix(pos, petal, vPetal);
    // Tumble, and fade in at the top / out at the bottom so nothing pops.
    vAngle += uTime * (0.6 + hash11(aSeed * 29.7) * 1.4) * sign(hash11(aSeed * 31.1) - 0.5);
    vPetal *= smoothstep(0.0, 0.14, fall) * (1.0 - smoothstep(0.80, 1.0, fall));
  }

  // Everyone but them is dimmed while focused; they all come back for the morph.
  vDim = mix(1.0, keep, uFocus * (1.0 - uProgress));

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  // Petals are far bigger than a photo dot — they need to read as shapes.
  gl_PointSize = uPointSize * mix(1.0, 4.2, vPetal) * (8.0 / -mv.z);
}
`

export const portraitFragmentShader = /* glsl */ `
uniform float uOpacity;
uniform vec3 uPetalA;
uniform vec3 uPetalB;

varying vec3 vColor;
varying float vDim;
varying float vPetal;
varying float vAngle;
varying float vTint;

void main() {
  vec2 coord = gl_PointCoord - 0.5;

  // Photo particles are soft dots; petals are narrow tumbling ellipses.
  float circle = 1.0 - smoothstep(0.32, 0.5, length(coord));

  float c = cos(vAngle);
  float s = sin(vAngle);
  vec2 rot = vec2(coord.x * c - coord.y * s, coord.x * s + coord.y * c);
  rot.x /= 0.52;
  float petalShape = 1.0 - smoothstep(0.30, 0.5, length(rot));

  float shape = mix(circle, petalShape, step(0.001, vPetal));
  vec3 tint = mix(uPetalA, uPetalB, vTint);
  vec3 color = mix(vColor, tint, step(0.001, vPetal));

  // Petals keep drifting after the photo field itself has faded out.
  float alpha = max(uOpacity * vDim, vPetal * 0.75);
  gl_FragColor = vec4(color, alpha * shape);
}
`
