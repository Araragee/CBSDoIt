/**
 * GLSL for the ambiance behind every page: a painted sky and its weather.
 *
 * Sky — a vertical gradient with a soft sun/moon glow and drifting mist, laid
 * down in visible bristle streaks. Changing mood doesn't crossfade: the new sky
 * is *painted over* the old one in a handful of broad brush strokes, each
 * sweeping in from alternating sides with a ragged, bristly leading edge.
 *
 * Weather — one point cloud whose motion and shape switch on `uKind`
 * (see WeatherKind in src/constants/moods.ts for the order). Everything
 * moves on the GPU from a static random seed per particle, so there's no
 * per-frame JS work no matter how heavy the rain.
 */

const NOISE = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), u.x),
             mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * vnoise(p);
    p = p * 2.03 + vec2(17.1, 9.3);
    a *= 0.5;
  }
  return v;
}
`

export const skyVertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  // Full-screen, pinned to the far plane regardless of camera.
  gl_Position = vec4(position.xy, 0.9999, 1.0);
}
`

export const skyFragmentShader = /* glsl */ `
uniform float uTime;
uniform float uAspect;
uniform float uReveal;
uniform float uSeed;

uniform vec3 uTop;
uniform vec3 uBottom;
uniform vec3 uGlow;
uniform vec2 uGlowPos;
uniform float uMist;

uniform vec3 uPrevTop;
uniform vec3 uPrevBottom;
uniform vec3 uPrevGlow;
uniform vec2 uPrevGlowPos;
uniform float uPrevMist;

varying vec2 vUv;

${NOISE}

vec3 sky(vec2 uv, vec3 top, vec3 bottom, vec3 glow, vec2 glowPos, float mist) {
  // Gradient bent by a slow wave so the horizon isn't ruler-straight.
  float bend = (fbm(vec2(uv.x * 1.5, uTime * 0.02)) - 0.5) * 0.12;
  vec3 col = mix(bottom, top, smoothstep(0.0, 1.0, uv.y + bend));

  vec2 d = (uv - glowPos) * vec2(uAspect, 1.0);
  float r = length(d);
  col += glow * (exp(-r * 5.5) * 0.55 + exp(-r * 1.6) * 0.18);

  // Mist bands drifting sideways.
  vec2 mp = vec2(uv.x * uAspect * 1.2 + uTime * 0.012, uv.y * 3.0);
  float m = fbm(mp + fbm(mp * 0.7 + uTime * 0.01));
  col = mix(col, mix(col, glow, 0.35) + 0.04, smoothstep(0.45, 0.85, m) * mist * 0.45);
  return col;
}

void main() {
  vec2 uv = vUv;

  vec3 next = sky(uv, uTop, uBottom, uGlow, uGlowPos, uMist);
  vec3 prev = sky(uv, uPrevTop, uPrevBottom, uPrevGlow, uPrevGlowPos, uPrevMist);

  // --- Brush paint-over ---
  // Seven broad strokes stacked down the screen, wobbling at their seams.
  const float STROKES = 7.0;
  float y = uv.y * STROKES + (fbm(vec2(uv.x * 2.0, uSeed * 10.0)) - 0.5) * 0.9;
  float band = floor(y);
  float lane = fract(y);
  float h = hash21(vec2(band, floor(uSeed * 97.0)));
  // Each stroke starts a little after the last, alternating direction.
  float delay = band / STROKES * 0.45 + h * 0.12;
  float p = clamp((uReveal * 1.65 - delay) / 0.9, 0.0, 1.0);
  p = 1.0 - pow(1.0 - p, 2.2);
  float along = mod(band, 2.0) < 1.0 ? uv.x : 1.0 - uv.x;
  // Bristles: high-frequency streaks across the stroke make the leading edge ragged.
  float bristle = (vnoise(vec2(along * 4.0, lane * 38.0 + band * 7.0)) - 0.5) * 0.18
                + (vnoise(vec2(along * 1.5, lane * 6.0 + band)) - 0.5) * 0.1;
  // Dry-brush: the very ends of a stroke thin out at its top and bottom.
  float dry = smoothstep(0.0, 0.18, lane) * smoothstep(1.0, 0.82, lane);
  float edge = p * 1.3 - 0.15;
  float painted = smoothstep(edge + 0.02, edge - 0.04, along + bristle * (1.2 - dry));
  painted = uReveal >= 1.0 ? 1.0 : painted;

  vec3 col = mix(prev, next, painted);

  // A thin wet rim right at the leading edge, like fresh paint catching light.
  float rim = smoothstep(0.05, 0.0, abs(along + bristle - edge)) * (1.0 - step(1.0, uReveal)) * p * (1.0 - p) * 4.0;
  col += rim * 0.08;

  // Canvas texture: a faint woven tooth, not stripes.
  vec2 px = uv * vec2(uAspect, 1.0) * 420.0;
  float tooth = (vnoise(px) - 0.5) * 0.6 + (vnoise(px * 0.23 + 7.0) - 0.5);
  col += tooth * 0.012;

  gl_FragColor = vec4(col, 1.0);
}
`

export const weatherVertexShader = /* glsl */ `
attribute vec4 aRand;

uniform float uTime;
uniform int uKind;
uniform vec3 uBox;
uniform float uFall;
uniform float uWind;
uniform float uSway;
uniform float uSize;
uniform float uPixelRatio;

varying float vAlpha;
varying float vAngle;
varying float vMix;
varying float vKindStretch;

float hash11(float p) {
  return fract(sin(p * 127.1 + 311.7) * 43758.5453123);
}

void main() {
  vec4 r = aRand;
  float t = uTime;
  float speed = 0.6 + r.w * 0.8;

  vec3 pos = vec3((r.x - 0.5) * uBox.x, (r.y - 0.5) * uBox.y, mix(-6.0, 1.5, r.z));
  float alpha = 1.0;
  float size = uSize;
  vAngle = hash11(r.w * 91.7) * 6.28318;
  vKindStretch = 0.0;

  if (uKind == 2) {
    // Stars: fixed, twinkling, pushed to the back.
    pos.z = mix(-6.0, -3.0, r.z);
    pos.x += t * uWind;
    float tw = sin(t * (0.8 + r.w * 2.5) + r.x * 40.0);
    alpha = 0.35 + 0.65 * smoothstep(-0.6, 1.0, tw);
    size *= 0.5 + pow(hash11(r.y * 13.1), 6.0) * 2.4;
  } else if (uKind == 5) {
    // Fireflies: wander on lazy loops and pulse.
    pos.x += sin(t * 0.21 * speed + r.y * 31.0) * 1.1 + sin(t * 0.47 + r.z * 9.0) * 0.35;
    pos.y += cos(t * 0.17 * speed + r.x * 23.0) * 0.7 + t * 0.03 * (r.w - 0.5);
    float pulse = sin(t * (0.9 + r.w * 1.4) + r.x * 50.0);
    alpha = smoothstep(-0.2, 0.9, pulse);
    size *= 0.8 + r.w * 0.8;
  } else {
    // Everything that falls (or rises): drift + sway, wrapped inside the box.
    pos.y -= uFall * t * speed;
    pos.x += uWind * t * speed + sin(t * (0.5 + r.w) + r.x * 20.0) * uSway;
    if (uKind == 1) {
      // Rain: long streaks, lean with the wind.
      vKindStretch = 1.0;
      vAngle = atan(uWind, uFall);
      size *= 3.2;
      alpha = 0.35 + r.w * 0.35;
    } else if (uKind == 4) {
      vAngle += t * (0.5 + r.w * 1.5) * sign(r.y - 0.5);
      size *= 0.9 + r.w * 0.6;
    } else if (uKind == 3) {
      vAngle += t * (0.6 + r.w * 1.2) * sign(r.x - 0.5);
    } else if (uKind == 0) {
      alpha = 0.4 + 0.6 * smoothstep(-1.0, 1.0, sin(t * 0.7 + r.y * 30.0));
      size *= 0.5 + r.w;
    } else if (uKind == 7) {
      size *= 0.6 + r.w * 1.2;
    }
    pos.y = mod(pos.y + uBox.y * 0.5, uBox.y) - uBox.y * 0.5;
    pos.x = mod(pos.x + uBox.x * 0.5, uBox.x) - uBox.x * 0.5;
    // Fade near the wrap seams so nothing pops in.
    float edgeY = 1.0 - smoothstep(0.38, 0.5, abs(pos.y) / uBox.y);
    alpha *= edgeY;
  }

  vAlpha = alpha;
  vMix = hash11(r.x * 57.3 + r.y);

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = size * uPixelRatio * (34.0 / -mv.z);
}
`

export const weatherFragmentShader = /* glsl */ `
uniform int uKind;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uOpacity;
uniform float uGlow;

varying float vAlpha;
varying float vAngle;
varying float vMix;
varying float vKindStretch;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float cs = cos(vAngle);
  float sn = sin(vAngle);
  vec2 rc = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs);
  float r = length(c);
  float shape;
  vec3 col = mix(uColorA, uColorB, vMix);

  if (uKind == 1) {
    // Rain streak: hair-thin, tapering at both ends.
    float w = 1.0 - smoothstep(0.012, 0.04, abs(rc.x));
    float l = 1.0 - smoothstep(0.25, 0.5, abs(rc.y));
    shape = w * l;
  } else if (uKind == 3) {
    // Petal: tumbling ellipse with a notch at the tip.
    vec2 p = rc / vec2(0.5, 1.0);
    shape = 1.0 - smoothstep(0.28, 0.42, length(p));
    shape *= 1.0 - smoothstep(0.06, 0.0, abs(rc.x)) * step(0.3, rc.y) * 0.9;
    col *= 0.85 + 0.25 * (0.5 - rc.y);
  } else if (uKind == 4) {
    // Leaf: pointed vesica with a darker vein.
    vec2 p = rc;
    float d = abs(p.x) / 0.22 + pow(abs(p.y) / 0.46, 1.6);
    shape = 1.0 - smoothstep(0.85, 1.0, d);
    col *= 1.0 - (1.0 - smoothstep(0.0, 0.025, abs(p.x))) * 0.35;
  } else if (uKind == 7) {
    // Bubble: a thin ring with a highlight.
    shape = smoothstep(0.32, 0.4, r) * (1.0 - smoothstep(0.42, 0.48, r)) * 0.9;
    shape += (1.0 - smoothstep(0.0, 0.08, length(c - vec2(-0.14, -0.14)))) * 0.9;
    shape += (1.0 - smoothstep(0.0, 0.42, r)) * 0.08;
  } else if (uKind == 2) {
    // Star: tight core plus a faint cross flare.
    shape = exp(-r * r * 90.0) + (exp(-abs(c.x) * 60.0) * exp(-abs(c.y) * 9.0)
          + exp(-abs(c.y) * 60.0) * exp(-abs(c.x) * 9.0)) * 0.35;
  } else {
    // Motes, fireflies, snow: soft round glows.
    float soft = uKind == 6 ? 0.12 : 0.3;
    shape = 1.0 - smoothstep(0.5 - soft - 0.12, 0.5, r);
    shape = uKind == 6 ? shape : pow(shape, 1.6);
  }

  // Values above 1.0 are what the bloom pass picks up.
  vec3 hdr = col * (1.0 + uGlow);
  gl_FragColor = vec4(hdr, shape * vAlpha * uOpacity);
}
`

/** Order matters — mirrors the `uKind` branches above. */
export const WEATHER_KIND_INDEX = {
  motes: 0,
  rain: 1,
  stars: 2,
  petals: 3,
  leaves: 4,
  fireflies: 5,
  snow: 6,
  bubbles: 7,
} as const
