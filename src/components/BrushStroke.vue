<script setup lang="ts">
import { onMounted, useId, useTemplateRef } from 'vue'
import gsap from 'gsap'

/**
 * One loaded-brush swash, painted on left to right. A thick main stroke, a
 * lighter second pass slightly offset, and a few thin bristle trails — then an
 * SVG turbulence displacement roughs every edge up so it reads as paint, not a
 * vector line.
 *
 * Sits absolutely behind whatever it decorates; size it from the parent.
 */

const props = withDefaults(
  defineProps<{
    /** Defaults to the mood's brush colour. */
    color?: string
    /** Seconds before the brush touches down. */
    delay?: number
    duration?: number
    /** Which of the stroke shapes to use; pass a seed-derived number for variety. */
    variant?: number
    /** Start automatically on mount. Otherwise call `paint()`. */
    autoplay?: boolean
  }>(),
  { delay: 0, duration: 0.9, variant: 0, autoplay: true }
)

const SHAPES = [
  {
    main: 'M14 70 C 90 40, 190 92, 290 58 S 370 46, 388 60',
    second: 'M24 78 C 120 58, 210 98, 300 70 S 360 62, 380 70',
    trails: ['M30 44 C 140 34, 240 70, 372 40', 'M40 100 C 150 92, 260 104, 360 88'],
  },
  {
    main: 'M12 62 C 120 76, 220 44, 300 60 S 372 74, 390 56',
    second: 'M28 52 C 120 62, 230 38, 310 50 S 360 58, 384 48',
    trails: ['M26 88 C 140 96, 250 74, 370 86', 'M60 36 C 170 28, 250 46, 340 30'],
  },
  {
    main: 'M16 58 C 80 74, 160 74, 220 62 S 330 42, 388 66',
    second: 'M30 70 C 100 84, 170 82, 230 72 S 320 56, 378 76',
    trails: ['M20 40 C 120 52, 260 30, 380 44', 'M50 96 C 160 104, 270 84, 370 98'],
  },
] as const

const shape = SHAPES[Math.abs(Math.round(props.variant)) % SHAPES.length]
const uid = useId()
const filterId = `brush-${uid}`
const rootRef = useTemplateRef<SVGSVGElement>('root')

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function strokes() {
  return rootRef.value?.querySelectorAll<SVGPathElement>('[data-stroke]') ?? []
}

/** Paint it on. Resolves when the last bristle lifts. */
function paint(delay = props.delay) {
  const paths = strokes()
  if (reducedMotion) {
    gsap.set(paths, { strokeDashoffset: 0, opacity: 1 })
    return Promise.resolve()
  }
  const tl = gsap.timeline({ delay })
  paths.forEach((p, i) => {
    tl.fromTo(
      p,
      { strokeDashoffset: 1, opacity: 1 },
      // Heavy at the start, flicks off at the end — like a real wrist.
      { strokeDashoffset: 0, duration: props.duration * (i === 0 ? 1 : 0.8), ease: 'power2.inOut' },
      i === 0 ? 0 : 0.08 + i * 0.06
    )
  })
  return tl.then()
}

function reset() {
  gsap.set(strokes(), { strokeDashoffset: 1, opacity: 0 })
}

onMounted(() => {
  reset()
  if (props.autoplay) paint()
})

defineExpose({ paint, reset })
</script>

<template>
  <svg
    ref="root"
    viewBox="0 0 400 130"
    preserveAspectRatio="none"
    class="pointer-events-none"
    aria-hidden="true"
    :style="{ color: color ?? 'var(--brush)' }"
  >
    <defs>
      <filter :id="filterId" x="-10%" y="-30%" width="120%" height="160%">
        <!-- Stretched noise: streaky along the stroke, like bristles. -->
        <feTurbulence type="fractalNoise" baseFrequency="0.018 0.22" numOctaves="3" :seed="variant + 3" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
    <g :filter="`url(#${filterId})`" fill="none" stroke="currentColor" stroke-linecap="round">
      <path data-stroke :d="shape.main" stroke-width="58" pathLength="1" stroke-dasharray="1 2" />
      <path data-stroke :d="shape.second" stroke-width="30" pathLength="1" stroke-dasharray="1 2" opacity="0.55" />
      <path
        v-for="(d, i) in shape.trails"
        :key="i"
        data-stroke
        :d="d"
        stroke-width="5"
        pathLength="1"
        stroke-dasharray="1 2"
        opacity="0.6"
      />
    </g>
  </svg>
</template>
