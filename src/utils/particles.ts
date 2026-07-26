/**
 * Sample an image into particle positions + colors.
 * Trimmed from the portfolio's morphTargets sampler — same idea: rasterize
 * small, collect opaque pixels, pick `count` of them at random.
 */

export interface SampleFit {
  /** Max world height of the formation. */
  maxH: number
  /** Max world width — the formation shrinks to fit whichever bites first. */
  maxW: number
}

export interface Sampled {
  positions: Float32Array
  colors: Float32Array
  /** World size the formation ended up at — needed to place the face point. */
  worldW: number
  worldH: number
}

const imageCache = new Map<string, HTMLImageElement>()

/** Deterministic PRNG so a re-sample of the same image lands on the same points. */
function createRng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** Fallback formation when an image is missing — a soft disc, so the app still animates. */
function createDisc(count: number, radius: number): Sampled {
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const rng = createRng(7)
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2
    const r = radius * Math.sqrt(rng())
    positions[i * 3] = Math.cos(a) * r
    positions[i * 3 + 1] = Math.sin(a) * r
    positions[i * 3 + 2] = (rng() - 0.5) * 0.2
    const tint = 0.55 + rng() * 0.45
    colors[i * 3] = tint
    colors[i * 3 + 1] = tint * 0.92
    colors[i * 3 + 2] = tint * 0.8
  }
  return { positions, colors, worldW: radius * 2, worldH: radius * 2 }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src)
  if (cached) return Promise.resolve(cached)
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      imageCache.set(src, img)
      resolve(img)
    }
    img.onerror = () => reject(new Error(`Image failed: ${src}`))
    img.src = src
  })
}

export async function sampleImage(
  src: string,
  count: number,
  fit: SampleFit,
  maxDim = 150
): Promise<Sampled> {
  let img: HTMLImageElement
  try {
    img = await loadImage(src)
  } catch {
    return createDisc(count, Math.min(fit.maxH, fit.maxW) * 0.5)
  }

  let w = img.width
  let h = img.height
  if (w > maxDim || h > maxDim) {
    if (w > h) {
      h = Math.round((h * maxDim) / w)
      w = maxDim
    } else {
      w = Math.round((w * maxDim) / h)
      h = maxDim
    }
  }

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return createDisc(count, Math.min(fit.maxH, fit.maxW) * 0.5)
  ctx.drawImage(img, 0, 0, w, h)

  const data = ctx.getImageData(0, 0, w, h).data
  const pts: number[] = [] // flat [x, y, r, g, b, ...]
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (data[i + 3] <= 40) continue
      pts.push(x, y, data[i], data[i + 1], data[i + 2])
    }
  }

  const pointCount = pts.length / 5
  if (pointCount === 0) return createDisc(count, Math.min(fit.maxH, fit.maxW) * 0.5)

  // Same fit rule the DOM <img> uses (object-contain in an h-x / max-w-y box),
  // so the crisp photo lands exactly on the particle formation.
  const aspect = w / h
  const worldH = Math.min(fit.maxH, fit.maxW / aspect)
  const worldW = worldH * aspect

  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const rng = createRng(1337)

  for (let i = 0; i < count; i++) {
    const p = Math.floor(rng() * pointCount) * 5
    positions[i * 3] = (pts[p] / w - 0.5) * worldW + (rng() - 0.5) * 0.01
    positions[i * 3 + 1] = (0.5 - pts[p + 1] / h) * worldH + (rng() - 0.5) * 0.01
    positions[i * 3 + 2] = (rng() - 0.5) * 0.06
    colors[i * 3] = pts[p + 2] / 255
    colors[i * 3 + 1] = pts[p + 3] / 255
    colors[i * 3 + 2] = pts[p + 4] / 255
  }

  return { positions, colors, worldW, worldH }
}
