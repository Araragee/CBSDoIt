<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import gsap from 'gsap'
import { EASE } from '@/constants/motion'
import { toWords } from '@/utils/markdown'

const props = defineProps<{
  name: string
  parts: string[]
  /** One photo per slide; wraps if there are more parts than photos. */
  photos?: string[]
}>()

defineEmits<{ finish: [] }>()

const rootRef = useTemplateRef<HTMLElement>('root')

const slides = props.parts.map((part) => toWords(part))

/**
 * Photos sit in the slide's own layout rather than floating over it, so they
 * can never collide with the text. They swap sides down the page — left, right,
 * left — and stack above the words once there's no room beside them.
 */
function photoFor(index: number) {
  const list = props.photos ?? []
  return list.length ? list[index % list.length] : null
}

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

let observer: IntersectionObserver | null = null

onMounted(() => {
  const sections = rootRef.value?.querySelectorAll<HTMLElement>('[data-slide]') ?? []
  const words = rootRef.value?.querySelectorAll<HTMLElement>('[data-reveal]') ?? []
  const photos = rootRef.value?.querySelectorAll<HTMLElement>('[data-photo]') ?? []

  // Tilt lives in GSAP, not a class — GSAP owns transform on these elements.
  photos.forEach((el, i) => gsap.set(el, { rotate: i % 2 ? 3.5 : -3.5 }))

  if (reducedMotion) return
  gsap.set(words, { opacity: 0, y: 14 })
  gsap.set(photos, { opacity: 0, scale: 0.85 })

  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        const photo = entry.target.querySelector<HTMLElement>('[data-photo]')
        if (photo) {
          gsap.to(photo, {
            opacity: 1,
            scale: 1,
            duration: 0.7,
            ease: EASE.snap,
          })
        }
        // Word by word, at about reading pace.
        gsap.to(entry.target.querySelectorAll('[data-reveal]'), {
          opacity: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.028,
          ease: EASE.settle,
          delay: photo ? 0.25 : 0,
        })
        observer?.unobserve(entry.target)
      })
    },
    // Slides are full-height, so ~fully visible ≈ locked in the center.
    { threshold: 0.9 }
  )

  sections.forEach((section) => observer!.observe(section))
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div ref="root" class="fixed inset-0 z-20 overflow-y-auto overscroll-contain">
    <!-- Extra 50vh of track under each slide; the sticky child holds it in the
         center for exactly that much scroll before the next one takes over. -->
    <section v-for="(paragraphs, index) in slides" :key="index" class="h-[150dvh]">
      <div data-slide class="sticky top-0 flex h-dvh items-center justify-center px-6">
        <div
          class="flex max-w-5xl flex-col items-center gap-8 lg:gap-16"
          :class="index % 2 ? 'lg:flex-row-reverse' : 'lg:flex-row'"
        >
          <img
            v-if="photoFor(index)"
            data-photo
            :src="photoFor(index)!"
            :alt="name"
            class="w-36 shrink-0 rounded-xl object-cover shadow-2xl shadow-black/50 ring-1 ring-white/10 sm:w-48 lg:w-64"
          />

          <article class="max-w-xl space-y-6">
            <p
              v-if="index === 0"
              data-reveal
              class="text-xs uppercase tracking-[0.35em] text-amber-300/80"
            >
              For {{ name }}
            </p>
            <p
              v-for="(words, i) in paragraphs"
              :key="i"
              class="font-serif text-2xl leading-relaxed text-zinc-200 sm:text-3xl sm:leading-relaxed"
            >
              <span v-for="(word, w) in words" :key="w" data-reveal class="inline-block">
                <span
                  v-for="(seg, s) in word"
                  :key="s"
                  :class="{ 'font-semibold text-white': seg.bold, italic: seg.italic }"
                  >{{ seg.text }}</span
                >&nbsp;</span
              >
            </p>
          </article>
        </div>
      </div>
    </section>

    <section data-slide class="flex min-h-dvh items-center justify-center px-6">
      <button
        data-reveal
        class="rounded-full border border-amber-400/50 px-8 py-3 text-sm font-semibold text-amber-300 transition hover:scale-105 hover:bg-amber-400 hover:text-zinc-950"
        @click="$emit('finish')"
      >
        Back to us
      </button>
    </section>
  </div>
</template>
