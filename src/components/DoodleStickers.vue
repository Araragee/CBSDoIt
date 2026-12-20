<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import gsap from 'gsap'
import { EASE } from '@/constants/motion'

/**
 * Hand-drawn Christmas doodles that stroke themselves on around the portrait, wobble, then
 * pop off. They ring the centre of the screen — where the face lands after the
 * zoom — so they frame the person, not the layout.
 *
 * Placement is Tailwind (literal strings, so the scanner sees them); rotation
 * and scale are GSAP's, since GSAP owns the transform on these elements.
 */
const STICKERS = [
  // star
  { d: 'M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6.1L12 16.8 6.7 19.7l1.1-6.1L3.4 9.4l6-.8z', at: 'left-[-32vmin] top-[-20vmin]', r: -14, s: 1 },
  // snowflake
  { d: 'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 5l-2-2M12 5l2-2M12 19l-2 2M12 19l2 2M6 8.7L3.3 7M18 15.3l2.7 1.7M6 15.3L3.3 17M18 8.7L20.7 7', at: 'left-[30vmin] top-[-26vmin]', r: 8, s: 0.85 },
  // holly: two leaves and berries
  { d: 'M12 13C10 9 6 8 3 9c1 3 4 6 9 4zM12 13c2-4 6-5 9-4-1 3-4 6-9 4zM10.5 15.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0', at: 'left-[34vmin] top-[16vmin]', r: 12, s: 0.95 },
  // candy cane
  { d: 'M9 21V9a4 4 0 0 1 8 0v1M9 17l2.5-1.5M9 13l2.5-1.5M12.5 7.5l1.6 1.8', at: 'left-[-34vmin] top-[14vmin]', r: -12, s: 0.9 },
  // gift with a bow
  { d: 'M4 11h16v9H4zM3 8h18v3H3zM12 8v12M12 8C10 4 6 4.5 7 7c.8 1.4 5 1 5 1zM12 8c2-4 6-3.5 5-1-.8 1.4-5 1-5 1z', at: 'left-[0vmin] top-[-34vmin]', r: 4, s: 1 },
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
        class="absolute h-[9vmin] w-[9vmin] text-(--accent) opacity-0 drop-shadow-[0_0_12px_var(--accent)]"
        :class="s.at"
      >
        <path :d="s.d" pathLength="1" stroke-dasharray="1" />
      </svg>
    </div>
  </div>
</template>
