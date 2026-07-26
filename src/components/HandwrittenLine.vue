<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import gsap from 'gsap'
import { EASE } from '@/constants/motion'

const props = defineProps<{
  text: string
  /** Seconds before the pen starts. */
  delay?: number
}>()

const lineRef = useTemplateRef<HTMLElement>('line')
const inkRef = useTemplateRef<HTMLElement>('ink')

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

onMounted(() => {
  if (reducedMotion) {
    gsap.set([lineRef.value, inkRef.value], { opacity: 1, clipPath: 'inset(0 0% 0 0)' })
    return
  }

  const tl = gsap.timeline({ delay: props.delay ?? 0.4 })
  // Left-to-right wipe reads as a hand writing it, and works for any string —
  // no per-phrase SVG path to hand-draw.
  tl.set(lineRef.value, { opacity: 1 })
    .fromTo(
      inkRef.value,
      { clipPath: 'inset(0 100% -20% 0)' },
      { clipPath: 'inset(0 0% -20% 0)', duration: 2.1, ease: 'power1.inOut' }
    )
    .fromTo(
      lineRef.value,
      { rotate: -1.5, scale: 0.98 },
      { rotate: 0, scale: 1, duration: 0.9, ease: EASE.pop },
      '-=1.2'
    )
})
</script>

<template>
  <p ref="line" class="opacity-0">
    <span ref="ink" class="inline-block font-hand text-5xl text-amber-300 sm:text-6xl">
      {{ text }}
    </span>
  </p>
</template>
