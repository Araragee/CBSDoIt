<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import gsap from 'gsap'
import { EASE } from '@/constants/motion'

/**
 * Hand-drawn marks that stroke themselves on around the portrait, wobble, then
 * pop off. They ring the centre of the screen — where the face lands after the
 * zoom — so they frame the person, not the layout.
 *
 * Placement is Tailwind (literal strings, so the scanner sees them); rotation
 * and scale are GSAP's, since GSAP owns the transform on these elements.
 */
const STICKERS = [
  // heart
  { d: 'M12 21s-7-4.6-9.3-9C1 8.6 2.6 5 6 5c2.2 0 3.4 1.2 4 2.2C10.6 6.2 11.8 5 14 5c3.4 0 5 3.6 3.3 7-2.3 4.4-9.3 9-9.3 9z', at: 'left-[-32vmin] top-[-20vmin]', r: -14, s: 1 },
  // sparkle
  { d: 'M12 2v6M12 16v6M2 12h6M16 12h6M5 5l3.5 3.5M15.5 15.5 19 19M19 5l-3.5 3.5M8.5 15.5 5 19', at: 'left-[30vmin] top-[-26vmin]', r: 8, s: 0.8 },
  // star
  { d: 'M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6.1L12 16.8 6.7 19.7l1.1-6.1L3.4 9.4l6-.8z', at: 'left-[34vmin] top-[16vmin]', r: 12, s: 0.85 },
  // double bang
  { d: 'M8 3v11M8 18v2M16 3v11M16 18v2', at: 'left-[-34vmin] top-[14vmin]', r: -8, s: 0.9 },
  // squiggle
  { d: 'M3 16c4-1 5-9 9-9s4 6 7 5', at: 'left-[0vmin] top-[-34vmin]', r: 4, s: 1.1 },
  // small heart
  { d: 'M12 21s-7-4.6-9.3-9C1 8.6 2.6 5 6 5c2.2 0 3.4 1.2 4 2.2C10.6 6.2 11.8 5 14 5c3.4 0 5 3.6 3.3 7-2.3 4.4-9.3 9-9.3 9z', at: 'left-[20vmin] top-[32vmin]', r: 18, s: 0.7 },
] as const

const rootRef = useTemplateRef<HTMLElement>('root')

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

let idle: gsap.core.Tween | null = null

function wraps() {
  return rootRef.value?.querySelectorAll<HTMLElement>('[data-sticker]') ?? []
}

onMounted(() => {
  // Resting pose. GSAP owns transform from here on, so the tilt lives here.
  wraps().forEach((el, i) => {
    gsap.set(el, { xPercent: -50, yPercent: -50, rotate: STICKERS[i].r, scale: STICKERS[i].s })
  })
})

/** Draw the marks on, then leave them breathing. */
function show() {
  const els = wraps()
  const paths = rootRef.value?.querySelectorAll<SVGPathElement>('path') ?? []
  if (!els.length) return

  if (reducedMotion) {
    gsap.set(els, { opacity: 1 })
    gsap.set(paths, { strokeDashoffset: 0 })
    return
  }

  const tl = gsap.timeline()
  els.forEach((el, i) => {
    tl.fromTo(
      el,
      { opacity: 0, scale: STICKERS[i].s * 0.3, rotate: STICKERS[i].r - 25 },
      { opacity: 1, scale: STICKERS[i].s, rotate: STICKERS[i].r, duration: 0.5, ease: EASE.snap },
      i * 0.07
    )
  })
  // pathLength="1" normalizes the dash units, so 1 → 0 is the whole stroke.
  tl.fromTo(
    paths,
    { strokeDashoffset: 1 },
    { strokeDashoffset: 0, duration: 0.5, stagger: 0.07, ease: EASE.settle },
    0.05
  )

  // Never fully still — stickers are alive or they look pasted on.
  idle = gsap.to(els, {
    y: '+=6',
    duration: 1.4,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
    stagger: { each: 0.12, from: 'random' },
  })
  return tl
}

/** Pop them off as the photo shatters. */
function hide() {
  idle?.kill()
  return gsap.to(wraps(), {
    opacity: 0,
    scale: 0,
    rotate: '+=40',
    duration: 0.35,
    stagger: 0.04,
    ease: 'back.in(2)',
  })
}

defineExpose({ show, hide })
</script>

<template>
  <div ref="root" class="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
    <div class="relative h-0 w-0">
      <svg
        v-for="(s, i) in STICKERS"
        :key="i"
        data-sticker
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="absolute h-[9vmin] w-[9vmin] text-amber-300 opacity-0 drop-shadow-[0_0_12px_rgba(251,191,36,0.35)]"
        :class="s.at"
      >
        <path :d="s.d" pathLength="1" stroke-dasharray="1" />
      </svg>
    </div>
  </div>
</template>
