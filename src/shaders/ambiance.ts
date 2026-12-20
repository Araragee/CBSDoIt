/**
 * GLSL for the winter scene behind every page: a painted sky, two layers of
 * snow-dusted pines, and the weather in front.
 *
 * Sky — a vertical gradient with a soft moon/sun/hearth glow, drifting mist,
 * optional northern-lights curtains and an optional guiding-star flare. Below
 * it, a far tree line on a snowy rise and a nearer, darker one on the snow in
 * front, each leaning a little with the camera for depth.
 *
 * Changing mood doesn't crossfade: the new scene is *painted over* the old one
 * in broad brush strokes, each sweeping in from alternating sides with a
 * ragged, bristly leading edge.
 *
 * Weather — one point cloud whose motion and shape switch on `uKind`
 * (WEATHER_KIND_INDEX below). Everything moves on the GPU from a static random
 * seed per particle, so there's no per-frame JS work however heavy the snow.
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
uniform vec2 uLean;

struct Scene {
  vec3 top;
  vec3 bottom;
  vec3 glow;
  vec2 glowPos;
  float mist;
  vec3 trees;
  vec3 ground;
  float aurora;
  float star;
};

uniform Scene uNext;
uniform Scene uPrev;

varying vec2 vUv;

${NOISE}

/**
 * 1 inside a pine, 0 outside. Trees stand on \`base\`, are up to \`height\` tall
 * and \`width\` apart (all in screen-height units). Their outline is a stack of
 * tiers, each flaring out at its lower edge, so they read as fir branches.
 * \`cap\` comes back 1 along the top of each tier — where snow settles.
 */
float pines(vec2 p, float base, float height, float width, float seed, out float cap) {
  float cx = p.x / width + seed * 17.0;
  float id = floor(cx);
  float f = fract(cx);
  float h = height * (0.55 + 0.45 * hash21(vec2(id, seed)));
  float c = 0.5 + (hash21(vec2(id, seed + 3.1)) - 0.5) * 0.3;
  float yrel = (p.y - base) / h;
  cap = 0.0;
  if (yrel < -0.05 || yrel > 1.0) return 0.0;
  float tiers = 4.0 + floor(hash21(vec2(id, seed + 7.7)) * 2.0);
  float t = fract(yrel * tiers);
  // Half-width shrinks toward the tip; each tier flares out at its bottom.
  float hw = 0.44 * (1.0 - yrel) * (0.62 + 0.38 * (1.0 - t));
  hw = max(hw, yrel < 0.02 ? 0.05 : 0.0);
  float edge = 0.02 * width / max(h, 0.001);
  float inside = smoothstep(hw + edge, hw - edge, abs(f - c));
  cap = inside * smoothstep(0.72, 0.95, t) * smoothstep(0.0, 0.25, 1.0 - yrel);
  return inside;
}

vec3 scene(vec2 uv, Scene s) {
  // Gradient bent by a slow wave so the horizon isn't ruler-straight.
  float bend = (fbm(vec2(uv.x * 1.5, uTime * 0.02)) - 0.5) * 0.12;
  vec3 col = mix(s.bottom, s.top, smoothstep(0.0, 1.0, uv.y + bend));

  vec2 d = (uv - s.glowPos) * vec2(uAspect, 1.0);
  float r = length(d);
  col += s.glow * (exp(-r * 5.5) * 0.55 + exp(-r * 1.6) * 0.18);

  // Guiding star: a bright core with a long four-point flare.
  float flare = exp(-abs(d.x) * 70.0) * exp(-abs(d.y) * 5.0)
              + exp(-abs(d.y) * 70.0) * exp(-abs(d.x) * 5.0)
              + exp(-r * 40.0) * 2.0;
  col += s.glow * flare * s.star * (0.85 + 0.15 * sin(uTime * 1.3));

  // Northern lights: wavering curtains with fine vertical rays.
  if (s.aurora > 0.0) {
    float x = uv.x * uAspect;
    for (int i = 0; i < 2; i++) {
      float fi = float(i);
      float wave = fbm(vec2(x * 0.9 + uTime * 0.025 + fi * 3.0, uTime * 0.04 + fi));
      float centre = 0.66 + fi * 0.1 + (wave - 0.5) * 0.3;
      float band = exp(-pow((uv.y - centre) * (7.0 + fi * 3.0), 2.0));
      float rays = 0.55 + 0.45 * vnoise(vec2(x * 38.0 + fi * 9.0, uTime * 0.25));
      float lift = smoothstep(centre - 0.12, centre + 0.18, uv.y);
      vec3 hue = mix(vec3(0.28, 1.0, 0.68), vec3(0.62, 0.42, 1.0), lift * 0.8 + fi * 0.2);
      col += hue * band * rays * s.aurora * (0.5 - fi * 0.15);
    }
  }

  // Mist bands drifting sideways.
  vec2 mp = vec2(uv.x * uAspect * 1.2 + uTime * 0.012, uv.y * 3.0);
  float m = fbm(mp + fbm(mp * 0.7 + uTime * 0.01));
  col = mix(col, mix(col, s.glow, 0.22) + 0.015, smoothstep(0.45, 0.85, m) * s.mist * 0.4);

  // --- Winter ground: a far tree line on a snowy rise, a near one in front ---
  vec2 p = vec2(uv.x * uAspect, uv.y);
  float cap;
  // Tall phone screens get a lower, smaller tree line so it doesn't eat the page.
  float k = clamp(uAspect * 1.35, 0.62, 1.0);

  vec2 pf = p + vec2(uLean.x * 0.012, 0.0);
  float farHill = (0.17 + (fbm(vec2(pf.x * 1.3, 4.0)) - 0.5) * 0.05) * k;
  vec3 farTree = mix(s.trees, col, 0.5);
  vec3 farSnow = mix(s.ground, col, 0.45);
  float farT = pines(pf, farHill - 0.01, 0.13 * k, 0.065 * k, 1.0, cap);
  col = mix(col, mix(farTree, farSnow, cap * 0.7), farT);
  col = mix(col, farSnow, smoothstep(farHill + 0.003, farHill - 0.003, pf.y));

  vec2 pn = p + vec2(uLean.x * 0.035, 0.0);
  float nearHill = (0.075 + (fbm(vec2(pn.x * 0.9, 9.0)) - 0.5) * 0.05) * k;
  float nearT = pines(pn, nearHill - 0.012, 0.23 * k, 0.12 * k, 2.0, cap);
  col = mix(col, mix(s.trees, s.ground, cap * 0.8), nearT);
  float onGround = smoothstep(nearHill + 0.003, nearHill - 0.003, pn.y);
  // Soft drifts in the snow, catching a little of the glow.
  float drift = fbm(vec2(pn.x * 3.0, pn.y * 14.0)) - 0.5;
  vec3 snow = s.ground * (0.92 + drift * 0.12) + s.glow * 0.05;
  col = mix(col, snow, onGround);

  return col;
}

void main() {
  vec2 uv = vUv;

  vec3 next = scene(uv, uNext);
  vec3 prev = uReveal >= 1.0 ? next : scene(uv, uPrev);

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
varying float vPick;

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
  vPick = hash11(r.x * 57.3 + r.y);

  if (uKind == 2) {
    // Stars: fixed and twinkling, kept up in the sky — never in front of the trees.
    pos.z = mix(-6.0, -3.0, r.z);
    pos.y = mix(-0.12, 0.5, r.y) * uBox.y;
    pos.x += t * uWind;
    float tw = sin(t * (0.8 + r.w * 2.5) + r.x * 40.0);
    alpha = 0.35 + 0.65 * smoothstep(-0.6, 1.0, tw);
    size *= 0.5 + pow(hash11(r.y * 13.1), 6.0) * 2.4;
  } else if (uKind == 5) {
    // Fairy lights: big, soft, out of focus, drifting and breathing.
    pos.z = mix(-1.0, 2.6, r.z);
    pos.x += sin(t * 0.11 * speed + r.y * 31.0) * 0.6;
    pos.y += cos(t * 0.09 * speed + r.x * 23.0) * 0.35 - uFall * t * speed;
    pos.y = mod(pos.y + uBox.y * 0.5, uBox.y) - uBox.y * 0.5;
    alpha = 0.45 + 0.55 * smoothstep(-1.0, 1.0, sin(t * (0.4 + r.w * 0.6) + r.x * 50.0));
    size *= 3.0 + r.w * 4.0;
  } else {
    // Everything that falls or rises: drift + sway, wrapped inside the box.
    pos.y -= uFall * t * speed;
    pos.x += uWind * t * speed + sin(t * (0.5 + r.w) + r.x * 20.0) * uSway;
    if (uKind == 3) {
      // Glitter: tumbling and catching the light as it turns.
      vAngle += t * (0.4 + r.w) * sign(r.x - 0.5);
      alpha = 0.25 + 0.75 * pow(0.5 + 0.5 * sin(t * (1.5 + r.w * 2.0) + r.y * 40.0), 3.0);
      size *= 0.8 + r.w * 0.9;
    } else if (uKind == 4) {
      // Embers: flicker hard, wobble, and burn out as they climb.
      pos.x += sin(t * 2.3 + r.y * 60.0) * 0.06;
      alpha = 0.55 + 0.45 * sin(t * (6.0 + r.w * 8.0) + r.x * 90.0);
      size *= 0.5 + r.w * 0.8;
    } else if (uKind == 0) {
      alpha = 0.4 + 0.6 * smoothstep(-1.0, 1.0, sin(t * 0.7 + r.y * 30.0));
      size *= 0.5 + r.w;
    } else {
      // Snow: a range of flake sizes, nearer ones larger.
      size *= 0.6 + r.w * 0.9;
    }
    pos.y = mod(pos.y + uBox.y * 0.5, uBox.y) - uBox.y * 0.5;
    pos.x = mod(pos.x + uBox.x * 0.5, uBox.x) - uBox.x * 0.5;
    // Fade near the wrap seams so nothing pops in.
    float edgeY = 1.0 - smoothstep(0.38, 0.5, abs(pos.y) / uBox.y);
    alpha *= edgeY;
    // Embers die out on their way up.
    if (uKind == 4) alpha *= 1.0 - smoothstep(-0.1, 0.45, pos.y / uBox.y);
  }

  vAlpha = alpha;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = size * uPixelRatio * (34.0 / -mv.z);
}
`

export const weatherFragmentShader = /* glsl */ `
uniform int uKind;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform float uOpacity;
uniform float uGlow;

varying float vAlpha;
varying float vAngle;
varying float vPick;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float cs = cos(vAngle);
  float sn = sin(vAngle);
  vec2 rc = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs);
  float r = length(c);
  float shape;
  vec3 col = vPick < 0.34 ? uColorA : vPick < 0.67 ? uColorB : uColorC;

  if (uKind == 2 || uKind == 3) {
    // Star / glitter: tight core plus a four-point flare (rotating for glitter).
    vec2 q = uKind == 3 ? rc : c;
    shape = exp(-r * r * 90.0) + (exp(-abs(q.x) * 60.0) * exp(-abs(q.y) * 9.0)
          + exp(-abs(q.y) * 60.0) * exp(-abs(q.x) * 9.0)) * (uKind == 3 ? 0.9 : 0.35);
  } else if (uKind == 5) {
    // Bokeh: a flat disc with a slightly brighter rim, like a lens sees a bulb.
    float disc = 1.0 - smoothstep(0.42, 0.5, r);
    float rim = smoothstep(0.3, 0.46, r) * disc;
    shape = disc * 0.35 + rim * 0.25;
  } else if (uKind == 4) {
    // Ember: a hot core with a soft halo.
    shape = exp(-r * r * 60.0) + exp(-r * r * 12.0) * 0.35;
  } else {
    // Motes and snow: soft round glows; snow a little crisper.
    float soft = uKind == 1 ? 0.12 : 0.3;
    shape = 1.0 - smoothstep(0.5 - soft - 0.12, 0.5, r);
    shape = uKind == 1 ? shape : pow(shape, 1.6);
  }

  // Values above 1.0 are what the bloom pass picks up.
  vec3 hdr = col * (1.0 + uGlow);
  gl_FragColor = vec4(hdr, shape * vAlpha * uOpacity);
}
`

/** Order matters — mirrors the `uKind` branches above. */
export const WEATHER_KIND_INDEX = {
  motes: 0,
  snow: 1,
  stars: 2,
  glitter: 3,
  embers: 4,
  bokeh: 5,
} as const
