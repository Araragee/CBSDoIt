<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  HalfFloatType,
  Mesh,
  NormalBlending,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import {
  BlendFunction,
  BloomEffect,
  EffectComposer,
  EffectPass,
  NoiseEffect,
  RenderPass,
  VignetteEffect,
} from 'postprocessing'
import gsap from 'gsap'
import { EASE } from '@/constants/motion'
import type { Mood } from '@/constants/moods'
import {
  WEATHER_KIND_INDEX,
  skyFragmentShader,
  skyVertexShader,
  weatherFragmentShader,
  weatherVertexShader,
} from '@/shaders/ambiance'

/**
 * The world behind every page: a painted sky, its weather, and a camera that
 * leans gently toward the pointer (or the phone's tilt). Bloom, vignette and a
 * touch of film grain from pmndrs/postprocessing make it feel lit rather than
 * drawn.
 */

const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const small = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 640
/** Phones get roughly half the weather; nobody needs 2,200 raindrops on a 6" screen. */
const DENSITY = small ? 0.5 : 1
const MAX_COUNT = 2400
const CAMERA_Z = 5
const FOV = 45

/** One scene's worth of sky uniforms; the shader paints `uNext` over `uPrev`. */
function makeScene() {
  return {
    top: new Color(),
    bottom: new Color(),
    glow: new Color(),
    glowPos: new Vector2(0.5, 0.5),
    mist: 0,
    trees: new Color(),
    ground: new Color(),
    aurora: 0,
    star: 0,
  }
}
type SceneUniform = ReturnType<typeof makeScene>

const sky = {
  uTime: { value: 0 },
  uAspect: { value: 1 },
  uReveal: { value: 1 },
  uSeed: { value: 0 },
  uLean: { value: new Vector2() },
  uNext: { value: makeScene() },
  uPrev: { value: makeScene() },
}

const weather = {
  uTime: { value: 0 },
  uKind: { value: 0 },
  uBox: { value: new Vector3(14, 10, 8) },
  uFall: { value: 0 },
  uWind: { value: 0 },
  uSway: { value: 0 },
  uSize: { value: 1 },
  uPixelRatio: { value: 1 },
  uColorA: { value: new Color() },
  uColorB: { value: new Color() },
  uColorC: { value: new Color() },
  uOpacity: { value: 0 },
  uGlow: { value: 0 },
}

const skyMaterial = new ShaderMaterial({
  vertexShader: skyVertexShader,
  fragmentShader: skyFragmentShader,
  uniforms: sky,
  depthTest: false,
  depthWrite: false,
})
const weatherMaterial = new ShaderMaterial({
  vertexShader: weatherVertexShader,
  fragmentShader: weatherFragmentShader,
  uniforms: weather,
  transparent: true,
  depthWrite: false,
})

const skyMesh = new Mesh(new PlaneGeometry(2, 2), skyMaterial)
skyMesh.frustumCulled = false
skyMesh.renderOrder = -1

const weatherGeometry = new BufferGeometry()
const weatherPoints = new Points(weatherGeometry, weatherMaterial)
weatherPoints.frustumCulled = false

const scene = new Scene()
scene.add(skyMesh, weatherPoints)
const camera = new PerspectiveCamera(FOV, 1, 0.1, 100)

let renderer: WebGLRenderer | null = null
let composer: EffectComposer | null = null
let bloom: BloomEffect | null = null
let frame = 0
const clockStart = performance.now()
const pointer = new Vector2()
const lean = new Vector2()
let current: Mood | null = null
/** Lets the letter thin the weather out while there are words to read. */
let intensity = 1
let baseOpacity = 0

function initWeather() {
  const rand = new Float32Array(MAX_COUNT * 4)
  for (let i = 0; i < rand.length; i++) rand[i] = Math.random()
  weatherGeometry.setAttribute('aRand', new BufferAttribute(rand, 4))
  // Positions are computed in the shader; three still wants the attribute.
  weatherGeometry.setAttribute('position', new BufferAttribute(new Float32Array(MAX_COUNT * 3), 3))
  weatherGeometry.setDrawRange(0, 0)
}

/** Nudge the palette per person so two people in the same mood still differ. */
function vary(hex: string, seed: number) {
  return new Color(hex).offsetHSL((seed - 0.5) * 0.06, (seed - 0.5) * 0.1, (seed - 0.5) * 0.04)
}

function copyScene(to: SceneUniform, from: SceneUniform) {
  to.top.copy(from.top)
  to.bottom.copy(from.bottom)
  to.glow.copy(from.glow)
  to.glowPos.copy(from.glowPos)
  to.mist = from.mist
  to.trees.copy(from.trees)
  to.ground.copy(from.ground)
  to.aurora = from.aurora
  to.star = from.star
}

function applySky(mood: Mood, seed: number) {
  const next = sky.uNext.value
  copyScene(sky.uPrev.value, next)
  next.top.copy(vary(mood.sky.top, seed))
  next.bottom.copy(vary(mood.sky.bottom, 1 - seed))
  next.glow.copy(vary(mood.sky.glow, seed))
  next.glowPos.set(0.2 + seed * 0.6, mood.sky.glowY)
  next.mist = mood.sky.mist
  next.trees.copy(vary(mood.sky.trees, seed))
  next.ground.copy(vary(mood.sky.ground, seed))
  next.aurora = mood.sky.aurora
  next.star = mood.sky.star
  sky.uSeed.value = seed
}

function applyWeather(mood: Mood, seed: number) {
  const w = mood.weather
  const kind = WEATHER_KIND_INDEX[w.kind]
  weather.uKind.value = kind
  weather.uFall.value = w.fall
  // Wind blows the other way for half the people.
  weather.uWind.value = w.wind * (seed > 0.5 ? 1 : -1)
  weather.uSway.value = w.sway
  weather.uSize.value = w.size
  weather.uColorA.value.set(w.colors[0])
  weather.uColorB.value.set(w.colors[1])
  weather.uColorC.value.set(w.colors[2])
  weather.uGlow.value = w.bloom
  weatherGeometry.setDrawRange(0, Math.min(MAX_COUNT, Math.round(w.count * DENSITY)))
  const glows = w.kind !== 'snow'
  weatherMaterial.blending = glows ? AdditiveBlending : NormalBlending
  weatherMaterial.needsUpdate = true
  if (bloom) bloom.intensity = 0.4 + w.bloom * 0.6
}

/**
 * Switch to a mood. The new sky is brushed over the old one in broad strokes;
 * the weather fades out, swaps, and fades back in underneath.
 */
async function setMood(mood: Mood, seed: number, { instant = false } = {}) {
  const first = current === null
  current = mood
  applySky(mood, seed)
  if (first || instant || reducedMotion) {
    sky.uReveal.value = 1
    applyWeather(mood, seed)
    baseOpacity = 1
    weather.uOpacity.value = intensity
    return
  }

  sky.uReveal.value = 0
  const paint = gsap.to(sky.uReveal, { value: 1, duration: 2.6, ease: 'power1.inOut' })
  await gsap.to(weather.uOpacity, { value: 0, duration: 0.6, ease: EASE.settle })
  applyWeather(mood, seed)
  baseOpacity = 1
  gsap.to(weather.uOpacity, { value: intensity, duration: 1.8, ease: EASE.settle, delay: 0.6 })
  await paint
}

/** 0–1. Thins the weather (e.g. while reading) without changing the mood. */
function setIntensity(value: number, duration = 1.2) {
  intensity = value
  return gsap.to(weather.uOpacity, { value: baseOpacity * value, duration, ease: EASE.settle })
}

function resize() {
  if (!renderer || !composer) return
  const { innerWidth: w, innerHeight: h } = window
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h, false)
  composer.setSize(w, h, false)
  sky.uAspect.value = w / h
  // Box sized to the frustum at the far end of the weather volume.
  const far = CAMERA_Z + 6
  const visH = 2 * far * Math.tan((FOV * Math.PI) / 360)
  weather.uBox.value.set(visH * (w / h) * 1.15 + 1, visH * 1.1, 8)
}

function onPointer(e: PointerEvent) {
  pointer.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
}

function onTilt(e: DeviceOrientationEvent) {
  if (e.gamma == null || e.beta == null) return
  pointer.set(Math.max(-1, Math.min(1, e.gamma / 30)), Math.max(-1, Math.min(1, (e.beta - 45) / 30)))
}

onMounted(() => {
  initWeather()
  camera.position.z = CAMERA_Z

  renderer = new WebGLRenderer({
    canvas: canvasRef.value!,
    antialias: false,
    stencil: false,
    depth: false,
    powerPreference: 'high-performance',
  })
  const dpr = Math.min(window.devicePixelRatio, small ? 1.5 : 2)
  renderer.setPixelRatio(dpr)
  weather.uPixelRatio.value = dpr

  composer = new EffectComposer(renderer, { frameBufferType: HalfFloatType })
  composer.addPass(new RenderPass(scene, camera))
  bloom = new BloomEffect({
    luminanceThreshold: 1,
    luminanceSmoothing: 0.25,
    mipmapBlur: true,
    intensity: 0.8,
    radius: 0.7,
    resolutionScale: small ? 0.5 : 0.75,
  })
  const vignette = new VignetteEffect({ offset: 0.3, darkness: 0.45 })
  const grain = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY, premultiply: false })
  grain.blendMode.opacity.value = 0.12
  composer.addPass(new EffectPass(camera, bloom, vignette, grain))

  resize()
  window.addEventListener('resize', resize)
  window.addEventListener('pointermove', onPointer, { passive: true })
  window.addEventListener('deviceorientation', onTilt, { passive: true })

  const loop = () => {
    frame = requestAnimationFrame(loop)
    if (document.hidden) return
    const t = (performance.now() - clockStart) / 1000
    sky.uTime.value = t
    weather.uTime.value = reducedMotion ? t * 0.25 : t
    // The camera leans a little toward the pointer — depth without asking for it.
    lean.lerp(pointer, 0.04)
    camera.position.x = lean.x * 0.35
    camera.position.y = -lean.y * 0.22
    camera.lookAt(0, 0, -2)
    // The painted tree lines lean with it, near ones more than far.
    sky.uLean.value.copy(lean)
    composer!.render()
  }
  loop()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('resize', resize)
  window.removeEventListener('pointermove', onPointer)
  window.removeEventListener('deviceorientation', onTilt)
  composer?.dispose()
  weatherGeometry.dispose()
  weatherMaterial.dispose()
  skyMaterial.dispose()
  skyMesh.geometry.dispose()
  renderer?.dispose()
})

defineExpose({ setMood, setIntensity })
</script>

<template>
  <canvas ref="canvas" class="pointer-events-none fixed inset-0 h-full w-full" aria-hidden="true"></canvas>
</template>
