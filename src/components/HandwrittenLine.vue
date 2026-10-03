<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import gsap from 'gsap'
import BrushStroke from '@/components/BrushStroke.vue'
import { EASE } from '@/constants/motion'

const props = defineProps<{
  text: string
  /** Seconds before the pen starts. */
  delay?: number
  variant?: number
}>()

const lineRef = useTemplateRef<HTMLElement>('line')
const inkRef = useTemplateRef<HTMLElement>('ink')
const brushRef = useTemplateRef<InstanceType<typeof BrushStroke>>('brush')

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

onMounted(() => {
  if (reducedMotion) {
    gsap.set([lineRef.value, inkRef.value], { opacity: 1, clipPath: 'none' })
    brushRef.value?.paint(0)
    return
  }

  const tl = gsap.timeline({ delay: props.delay ?? 0.4 })
  // Left-to-right wipe reads as a hand writing it, and works for any string —
  // no per-phrase SVG path to hand-draw. A brush swash underlines it after.
  tl.set(lineRef.value, { opacity: 1 })
    .fromTo(
      inkRef.value,
      // Negative side insets: script glyphs overhang their box and would get shaved.
      { clipPath: 'inset(-20% 110% -20% -10%)' },
      { clipPath: 'inset(-20% -10% -20% -10%)', duration: 2.1, ease: 'power1.inOut' }
    )
    .fromTo(
      lineRef.value,
      { rotate: -1.5, scale: 0.98 },
      { rotate: 0, scale: 1, duration: 0.9, ease: EASE.pop },
      '-=1.2'
    )
    .add(() => {
      brushRef.value?.paint(0)
    }, '-=0.9')
})
</script>

<template>
  <p ref="line" class="relative mx-auto w-fit px-4 opacity-0">
    <BrushStroke
      ref="brush"
      class="absolute inset-x-0 -bottom-2 h-8 w-full opacity-80 sm:h-10"
      :autoplay="false"
      :variant="variant"
      :duration="1.1"
    />
    <span
      ref="ink"
      class="relative inline-block font-hand text-[clamp(2.5rem,11vw,4rem)] leading-tight text-(--ink) [text-shadow:0_2px_18px_rgba(0,0,0,0.2)]"
    >
      {{ text }}
    </span>
  </p>
</template>
