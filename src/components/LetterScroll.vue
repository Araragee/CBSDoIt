<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import gsap from 'gsap'
import BrushStroke from '@/components/BrushStroke.vue'
import WaxSeal from '@/components/WaxSeal.vue'
import { EASE } from '@/constants/motion'
import { toWords } from '@/utils/markdown'
import { useSlideSnap } from '@/composables/useSlideSnap'

const props = defineProps<{
  name: string
  parts: string[]
  /** One photo per slide; wraps if there are more parts than photos. */
  photos?: string[]
  /** Seed-derived, so brush shapes and photo tilts differ per person. */
  variant?: number
}>()

defineEmits<{ finish: [] }>()

const rootRef = useTemplateRef<HTMLElement>('root')
const contentRef = useTemplateRef<HTMLElement>('content')
type Brush = InstanceType<typeof BrushStroke>
// Sits inside the v-for, so Vue hands back an array.
const greetBrushes = useTemplateRef<Brush[]>('greetBrush')
const greetBrush = () => greetBrushes.value?.[0]

const slides = props.parts.map((part) => toWords(part))
const v = props.variant ?? 0
const year = new Date().getFullYear()

/**
 * Photos sit in the slide's own layout rather than floating over it, so they
 * can never collide with the text. They swap sides down the page — left, right,
 * left — and stack above the words once there's no room beside them.
 */
function photoFor(index: number) {
  const list = props.photos ?? []
  return list.length ? list[index % list.length] : null
}

/** Hide a photo that failed to load rather than show a broken frame. */
function onPhotoError(e: Event) {
  ;(e.target as HTMLElement).closest('[data-photo]')?.classList.add('hidden')
}

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

let observer: IntersectionObserver | null = null
const snap = useSlideSnap()

onMounted(() => {
  const root = rootRef.value!
  const sections = root.querySelectorAll<HTMLElement>('[data-slide]')
  const words = root.querySelectorAll<HTMLElement>('[data-reveal]')
  const photos = root.querySelectorAll<HTMLElement>('[data-photo]')

  // Tilt lives in GSAP, not a class — GSAP owns transform on these elements.
  photos.forEach((el, i) => gsap.set(el, { rotate: (i + v) % 2 ? 3.5 : -3.5 }))

  // Each part pins in place; arrows and flicks glide exactly one part.
  snap.mount(root, contentRef.value!, Array.from(sections))

  if (reducedMotion) {
    greetBrush()?.paint(0)
    return
  }
  gsap.set(words, { opacity: 0, y: 14, filter: 'blur(4px)' })
  gsap.set(photos, { opacity: 0, scale: 0.85, y: 30 })
  gsap.set(root.querySelectorAll('[data-card]'), { opacity: 0, y: 40 })

  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        const el = entry.target as HTMLElement
        const card = el.querySelector<HTMLElement>('[data-card]')
        const photo = el.querySelector<HTMLElement>('[data-photo]')
        if (card) gsap.to(card, { opacity: 1, y: 0, duration: 0.9, ease: EASE.settle })
        if (photo) {
          gsap.to(photo, { opacity: 1, scale: 1, y: 0, duration: 0.9, ease: EASE.pop, delay: 0.1 })
        }
        if (el.querySelector('[data-greeting]')) greetBrush()?.paint(0.2)
        // Word by word, at about reading pace — each one comes into focus.
        gsap.to(el.querySelectorAll('[data-reveal]'), {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          duration: 0.7,
          stagger: 0.022,
          ease: EASE.settle,
          delay: 0.3,
        })
        observer?.unobserve(el)
      })
    },
    { threshold: 0.25 }
  )

  sections.forEach((section) => observer!.observe(section))
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div ref="root" class="fixed inset-0 z-20 overflow-y-auto overscroll-contain">
    <!-- Where you are in the letter; tap a dot to jump there. -->
    <nav
      class="fixed top-1/2 right-1 z-30 flex -translate-y-1/2 flex-col gap-2.5 sm:right-5"
      aria-label="Letter parts"
    >
      <button
        v-for="i in snap.count.value"
        :key="i"
        type="button"
        class="group grid h-6 w-6 place-items-center"
        :aria-label="i === snap.count.value ? 'End' : `Part ${i}`"
        :aria-current="snap.active.value === i - 1 ? 'step' : undefined"
        @click="snap.goTo(i - 1)"
      >
        <span
          class="block w-1.5 rounded-full bg-(--ink) transition-all duration-500"
          :class="snap.active.value === i - 1 ? 'h-5 opacity-90' : 'h-1.5 opacity-35 group-hover:opacity-70'"
        ></span>
      </button>
    </nav>

    <!-- First-slide nudge: fades once they've moved on. -->
    <p
      class="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-30 text-center text-[11px] tracking-[0.25em] text-(--muted) uppercase transition-opacity duration-700"
      :class="snap.active.value === 0 ? 'opacity-80' : 'opacity-0'"
      aria-hidden="true"
    >
      scroll or press ↓
    </p>

    <div ref="content">
      <section
        v-for="(paragraphs, index) in slides"
        :key="index"
        data-slide
        class="flex min-h-dvh items-center justify-center py-16 pr-9 pl-3 sm:px-12 sm:py-20"
      >
        <div
          class="flex w-full max-w-5xl flex-col items-center justify-center gap-8 md:gap-12"
          :class="(index + v) % 2 ? 'lg:flex-row-reverse' : 'lg:flex-row'"
        >
          <!-- Polaroid, taped on with candy-cane washi -->
          <figure
            v-if="photoFor(index)"
            data-photo
            class="relative w-40 shrink-0 bg-[#fdfbf6] p-2.5 pb-10 shadow-2xl shadow-black/35 sm:w-52 lg:w-64"
          >
            <span
              class="tape absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-[-4deg] shadow-sm"
              aria-hidden="true"
            ></span>
            <img
              :src="photoFor(index)!"
              :alt="name"
              loading="lazy"
              class="aspect-[4/5] w-full object-cover"
              @error="onPhotoError"
            />
            <figcaption class="absolute inset-x-0 bottom-2 text-center font-hand text-lg text-[#6b5444]">
              {{ name }}, {{ year }}
            </figcaption>
          </figure>

          <!-- Stationery: cream paper, gold inset rule, a stamp in the corner -->
          <article
            data-card
            class="paper relative w-full max-w-xl rounded-[4px] px-7 pt-10 pb-8 shadow-[0_30px_60px_-12px_rgba(0,0,0,0.5),0_2px_0_rgba(255,255,255,0.6)_inset] sm:px-12 sm:pt-14 sm:pb-11"
          >
            <span class="paper-frame" aria-hidden="true"></span>

            <div
              v-if="index === 0"
              class="stamp absolute top-4 right-4 h-[4.4rem] w-14 rotate-[4deg] bg-(--seal) drop-shadow-md sm:top-6 sm:right-6 sm:h-[5.4rem] sm:w-[4.25rem]"
              aria-hidden="true"
            >
              <div class="grid h-full w-full place-items-center border border-white/50 text-center leading-none text-white">
                <span class="text-xl sm:text-2xl">✦</span>
                <span class="font-serif text-[10px] font-semibold tracking-[0.18em] uppercase">Pasko<br />{{ year }}</span>
              </div>
            </div>

            <div v-if="index === 0" data-greeting class="relative mb-6 w-fit pr-14">
              <BrushStroke
                ref="greetBrush"
                class="absolute -inset-x-4 top-1/2 h-[140%] w-[calc(100%+2rem)] -translate-y-1/2 opacity-35"
                color="var(--accent)"
                :autoplay="false"
                :variant="v"
                :duration="0.8"
              />
              <p data-reveal class="relative font-hand text-[2rem] leading-none text-(--paper-ink) sm:text-[2.6rem]">
                Dear {{ name }},
              </p>
            </div>
            <div class="relative space-y-5">
              <p
                v-for="(words, i) in paragraphs"
                :key="i"
                class="font-serif text-[clamp(1.15rem,4.3vw,1.6rem)] leading-[1.6] font-[350] text-(--paper-ink)"
              >
                <span v-for="(word, w) in words" :key="w" data-reveal class="inline-block">
                  <span
                    v-for="(seg, s) in word"
                    :key="s"
                    :class="{ 'font-semibold': seg.bold, italic: seg.italic }"
                    >{{ seg.text }}</span
                  >&nbsp;</span
                >
              </p>
            </div>
            <div class="relative mt-7 flex items-end justify-between gap-4">
              <p class="font-hand text-lg text-(--paper-muted)" aria-hidden="true">
                {{ index + 1 }} of {{ slides.length }}
              </p>
              <!-- Sealed with wax on the last page -->
              <WaxSeal
                v-if="index === slides.length - 1"
                data-reveal
                mark="♡"
                class="-mr-2 -mb-3 w-16 rotate-[-8deg] sm:w-20"
              />
            </div>
          </article>
        </div>
      </section>

      <section data-slide class="flex min-h-[70dvh] flex-col items-center justify-center gap-4 px-6 pb-[env(safe-area-inset-bottom)]">
        <p data-reveal class="font-hand text-[clamp(1.6rem,6vw,2.2rem)] text-(--ink) [text-shadow:0_1px_14px_rgba(0,0,0,0.35)]">
          Merry Christmas ♡
        </p>
        <button
          data-reveal
          class="rounded-full bg-(--accent) px-8 py-3.5 text-sm font-semibold text-(--on-accent) shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:shadow-xl"
          @click="$emit('finish')"
        >
          Back to all of us ✦
        </button>
      </section>
    </div>
  </div>
</template>

