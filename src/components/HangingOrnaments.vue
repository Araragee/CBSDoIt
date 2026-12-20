<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import gsap from 'gsap'

/**
 * Glass baubles hanging from the top edge on thin gold threads, each swinging
 * on its own slow pendulum. They drop in on a spring when mounted and lift
 * away with `leave()`.
 */
const props = withDefaults(defineProps<{ count?: number }>(), { count: 5 })

/** Spread across the top; lengths vary so they don't line up like a fence. */
const LAYOUT = [
  { x: 7, len: 13, size: 40, tone: 'seal' },
  { x: 21, len: 7, size: 26, tone: 'gold' },
  { x: 79, len: 10, size: 34, tone: 'accent' },
  { x: 92, len: 17, size: 44, tone: 'seal' },
  { x: 66, len: 5, size: 22, tone: 'gold' },
  { x: 34, len: 4, size: 20, tone: 'accent' },
] as const

const items = LAYOUT.slice(0, props.count)

const TONES = {
  seal: 'var(--seal)',
  accent: 'var(--accent)',
  gold: '#d4a73f',
} as const

const rootRef = useTemplateRef<HTMLElement>('root')
const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

let swings: gsap.core.Tween[] = []

onMounted(() => {
  const els = rootRef.value!.querySelectorAll<HTMLElement>('[data-ornament]')
  if (reducedMotion) return
  gsap.from(els, {
    yPercent: -120,
    duration: 1.4,
    ease: 'elastic.out(1, 0.55)',
    stagger: 0.08,
    delay: 0.2,
  })
  swings = Array.from(els).map((el, i) =>
    gsap.fromTo(
      el,
      { rotate: i % 2 ? 3 : -3 },
      {
        rotate: i % 2 ? -3 : 3,
        duration: 2.6 + i * 0.37,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      }
    )
  )
})

onBeforeUnmount(() => swings.forEach((t) => t.kill()))

function leave() {
  swings.forEach((t) => t.kill())
  return gsap.to(rootRef.value!.querySelectorAll('[data-ornament]'), {
    yPercent: -130,
    duration: 0.7,
    ease: 'back.in(1.6)',
    stagger: 0.04,
  })
}

defineExpose({ leave })
</script>

<template>
  <div ref="root" class="pointer-events-none fixed inset-x-0 top-0 z-[5] h-0" aria-hidden="true">
    <div
      v-for="(o, i) in items"
      :key="i"
      data-ornament
      class="absolute top-0 flex origin-top flex-col items-center"
      :class="i >= 4 ? 'max-sm:hidden' : ''"
      :style="{ left: `${o.x}%` }"
    >
      <span class="block w-px bg-gradient-to-b from-[#d4a73f]/20 to-[#d4a73f]" :style="{ height: `${o.len}vh` }"></span>
      <!-- Cap -->
      <span class="-mb-0.5 block h-2 w-3 rounded-sm bg-gradient-to-b from-[#f6e3a3] to-[#a8792a]"></span>
      <!-- Glass ball: colour, a soft inner shade and a window-shaped highlight -->
      <span
        class="relative block rounded-full shadow-[0_10px_25px_rgba(0,0,0,0.35)]"
        :style="{
          width: `clamp(${o.size * 0.6}px, ${o.size / 10}vmin, ${o.size}px)`,
          aspectRatio: '1',
          background: `radial-gradient(circle at 32% 30%, rgba(255,255,255,0.85) 0 6%, transparent 18%), radial-gradient(circle at 50% 55%, ${TONES[o.tone]} 45%, color-mix(in srgb, ${TONES[o.tone]} 55%, black) 100%)`,
        }"
      >
        <span class="absolute inset-[18%] rounded-full border border-white/15"></span>
      </span>
    </div>
  </div>
</template>
