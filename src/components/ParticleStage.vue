<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from 'three'
import gsap from 'gsap'
import { EASE } from '@/constants/motion'
import { portraitFragmentShader, portraitVertexShader } from '@/shaders/portrait'
import { sampleImage, type SampleFit } from '@/utils/particles'

export type ShotKind = 'group' | 'solo'
export interface Shot {
  src: string
  kind: ShotKind
}

/**
 * Fractions of the visible frustum each formation may occupy. These MUST stay
 * in sync with the Tailwind sizes on the crisp <img> in App.vue
 * (group: h-[72vh] max-w-[86vw], solo: h-[46vh] max-w-[70vw]) so the photo
 * lands exactly where the particles resolve.
 */
const FIT: Record<ShotKind, { h: number; w: number }> = {
  group: { h: 0.72, w: 0.86 },
  solo: { h: 0.46, w: 0.7 },
}

/** How far the group shot pushes in on one face, and how wide "their face" is. */
const FOCUS_ZOOM = 2.4
const FACE_RADIUS = 0.55

const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const COUNT = typeof window !== 'undefined' && window.innerWidth < 768 ? 7000 : 16000
const CAMERA_Z = 5
const FOV = 45

const geometry = new BufferGeometry()
const uniforms = {
  uTime: { value: 0 },
  uProgress: { value: 0 },
  uBurst: { value: reducedMotion ? 0 : 1 },
  uPointSize: { value: 2.2 },
  uOpacity: { value: 0 },
  uFocus: { value: 0 },
  uFace: { value: new Vector2(0, 0) },
  uFaceRadius: { value: FACE_RADIUS },
  uZoom: { value: 1 },
  uPetals: { value: 0 },
  // Petals take the mood's colours so they belong to the weather.
  uPetalA: { value: new Color(1.0, 0.74, 0.82) },
  uPetalB: { value: new Color(1.0, 0.93, 0.86) },
}
const material = new ShaderMaterial({
  vertexShader: portraitVertexShader,
  fragmentShader: portraitFragmentShader,
  uniforms,
  transparent: true,
  depthWrite: false,
})

const scene = new Scene()
const camera = new PerspectiveCamera(FOV, 1, 0.1, 100)
let renderer: WebGLRenderer | null = null
let frame = 0
const clockStart = performance.now()

function initGeometry() {
  const zeros = new Float32Array(COUNT * 3)
  const seeds = new Float32Array(COUNT)
  for (let i = 0; i < COUNT; i++) seeds[i] = Math.random()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(zeros), 3))
  geometry.setAttribute('aTo', new BufferAttribute(new Float32Array(zeros), 3))
  geometry.setAttribute('aColorFrom', new BufferAttribute(new Float32Array(zeros), 3))
  geometry.setAttribute('aColorTo', new BufferAttribute(new Float32Array(zeros), 3))
  geometry.setAttribute('aSeed', new BufferAttribute(seeds, 1))
}

/** World-space box a shot is allowed to fill, matching the crisp <img> sizing. */
function fitFor(kind: ShotKind): SampleFit {
  const visibleH = 2 * CAMERA_Z * Math.tan((FOV * Math.PI) / 360)
  const aspect = window.innerWidth / window.innerHeight
  return { maxH: visibleH * FIT[kind].h, maxW: visibleH * aspect * FIT[kind].w }
}

function writeAttr(name: string, data: Float32Array) {
  const attr = geometry.getAttribute(name) as BufferAttribute
  attr.array.set(data)
  attr.needsUpdate = true
}

/** Load a shot into both ends of the morph — a still formation, no tween. */
async function prime(shot: Shot) {
  const s = await sampleImage(shot.src, COUNT, fitFor(shot.kind))
  writeAttr('position', s.positions)
  writeAttr('aTo', s.positions)
  writeAttr('aColorFrom', s.colors)
  writeAttr('aColorTo', s.colors)
  uniforms.uProgress.value = 0
  uniforms.uFocus.value = 0
  uniforms.uZoom.value = 1
  return s
}

/**
 * Push in on one face in the group shot: everyone else dims and drifts off,
 * their face grows to fill the frame. `face` is normalized 0–1 from top-left.
 */
async function focusFace(shot: Shot, face: [number, number], duration = 2.2) {
  const s = await prime(shot)
  uniforms.uFace.value.set((face[0] - 0.5) * s.worldW, (0.5 - face[1]) * s.worldH)
  uniforms.uFaceRadius.value = FACE_RADIUS * Math.min(s.worldW, s.worldH) * 0.5

  const tl = gsap.timeline()
  const d = reducedMotion ? 0.4 : duration
  tl.to(uniforms.uFocus, { value: 1, duration: d, ease: EASE.travel })
  // Overshoots the zoom slightly then settles — a camera operator, not a lerp.
  tl.to(uniforms.uZoom, { value: FOCUS_ZOOM, duration: d, ease: EASE.pop }, 0)
  await tl
}

/** Scatter one photo into particles and gather them into the next. */
async function morph(from: Shot, to: Shot, duration = 2.6) {
  const [a, b] = await Promise.all([
    sampleImage(from.src, COUNT, fitFor(from.kind)),
    sampleImage(to.src, COUNT, fitFor(to.kind)),
  ])
  writeAttr('position', a.positions)
  writeAttr('aTo', b.positions)
  writeAttr('aColorFrom', a.colors)
  writeAttr('aColorTo', b.colors)
  uniforms.uProgress.value = 0
  await gsap.to(uniforms.uProgress, {
    value: 1,
    duration: reducedMotion ? 0.6 : duration,
    ease: EASE.travel,
  })
  // The focus transform belongs to the shot we just left.
  uniforms.uFocus.value = 0
  uniforms.uZoom.value = 1
}

function fade(to: number, duration = 0.6) {
  return gsap.to(uniforms.uOpacity, { value: to, duration, ease: EASE.settle })
}

/**
 * Break a slice of the field off into falling petals. `intensity` 0–1: ~0.3 is
 * ambient drift behind a photo, 1 is a full bloom.
 */
function petals(intensity: number, duration = 2.5) {
  return gsap.to(uniforms.uPetals, { value: intensity, duration, ease: EASE.settle })
}

/** Recolour the petals to match the page's mood. */
function tint(a: string, b: string) {
  uniforms.uPetalA.value.set(a)
  uniforms.uPetalB.value.set(b)
}

function resize() {
  if (!renderer) return
  const { innerWidth: w, innerHeight: h } = window
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h, false)
}

onMounted(() => {
  initGeometry()
  scene.add(new Points(geometry, material))
  camera.position.z = CAMERA_Z

  renderer = new WebGLRenderer({ canvas: canvasRef.value!, alpha: true, antialias: false })
  const dpr = Math.min(window.devicePixelRatio, 2)
  renderer.setPixelRatio(dpr)
  uniforms.uPointSize.value = 2.2 * dpr
  resize()
  window.addEventListener('resize', resize)

  const loop = () => {
    frame = requestAnimationFrame(loop)
    if (uniforms.uOpacity.value < 0.01 && uniforms.uPetals.value < 0.01) return
    uniforms.uTime.value = (performance.now() - clockStart) / 1000
    renderer!.render(scene, camera)
  }
  loop()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('resize', resize)
  geometry.dispose()
  material.dispose()
  renderer?.dispose()
})

defineExpose({ prime, focusFace, morph, fade, petals, tint })
</script>

<template>
  <canvas ref="canvas" class="pointer-events-none fixed inset-0 h-full w-full"></canvas>
</template>
