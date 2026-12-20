<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import gsap from 'gsap'
import BrushStroke from '@/components/BrushStroke.vue'
import { EASE } from '@/constants/motion'

const props = defineProps<{
  name: string
  /** Drama-episode subtitle. Empty string hides the line. */
  episodeTitle?: string
  /** "a rainy-window letter" — the mood, said softly. */
  moodLabel?: string
  /** Picks the brush shape so not every card is painted the same. */
  variant?: number
  /** Seconds the finished card holds before it leaves. */
  hold?: number
}>()

const emit = defineEmits<{ done: [] }>()

const rootRef = useTemplateRef<HTMLElement>('root')
const kickerRef = useTemplateRef<HTMLElement>('kicker')
const nameRef = useTemplateRef<HTMLElement>('nameEl')
const subRef = useTemplateRef<HTMLElement>('sub')
const brushRef = useTemplateRef<InstanceType<typeof BrushStroke>>('brush')

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

let tl: gsap.core.Timeline | null = null
let settled = false

function finish() {
  if (settled) return
  settled = true
  emit('done')
}

onMounted(() => {
  if (reducedMotion) {
    gsap.set([kickerRef.value, nameRef.value, subRef.value], { opacity: 1 })
    brushRef.value?.paint(0)
    gsap.delayedCall(1.6, () =>
      gsap.to(rootRef.value, { opacity: 0, duration: 0.4, onComplete: finish })
    )
    return
  }

  tl = gsap.timeline({ onComplete: finish })

  tl.fromTo(
    kickerRef.value,
    { opacity: 0, y: 10 },
    { opacity: 1, y: 0, duration: 0.6, ease: EASE.settle },
    // Give the new sky a moment to be brushed in first.
    0.7
  )
    // The brush lays down a swash, and the name is painted in right behind it.
    .add(() => {
      brushRef.value?.paint(0)
    }, 1.0)
    .fromTo(
      nameRef.value,
      { clipPath: 'inset(-20% 110% -20% -10%)', y: 8, rotate: -1.5 },
      { clipPath: 'inset(-20% -10% -20% -10%)', y: 0, rotate: 0, duration: 1.0, ease: 'power2.inOut' },
      1.2
    )

  if (props.episodeTitle) {
    tl.fromTo(
      subRef.value,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.7, ease: EASE.settle },
      '-=0.2'
    )
  }

  tl.to({}, { duration: props.hold ?? 1.9 })
  tl.to(rootRef.value, { opacity: 0, scale: 1.04, duration: 0.8, ease: EASE.travel })
})

/** Impatient people get to skip. */
function skip() {
  if (settled) return
  tl?.kill()
  gsap.to(rootRef.value, { opacity: 0, duration: 0.35, onComplete: finish })
}
</script>

<template>
  <div
    ref="root"
    class="fixed inset-0 z-30 flex cursor-pointer items-center justify-center px-4"
    @click="skip"
  >
    <div class="w-full max-w-xl text-center">
      <p ref="kicker" class="font-hand text-2xl text-(--ink) opacity-0 [text-shadow:0_1px_12px_rgba(0,0,0,0.3)] sm:text-3xl">
        {{ moodLabel ?? 'a letter' }}, for
      </p>
      <div class="relative mx-auto mt-2 w-fit px-6 sm:px-10">
        <BrushStroke
          ref="brush"
          class="absolute inset-x-0 top-1/2 h-[120%] w-full -translate-y-1/2"
          :autoplay="false"
          :variant="variant"
          :duration="0.85"
        />
        <p
          ref="nameEl"
          class="foil relative px-1 pb-2 font-serif text-[clamp(3.25rem,15vw,5.75rem)] leading-[1.1] font-medium italic"
        >
          {{ name }}
        </p>
      </div>
      <p
        v-if="episodeTitle"
        ref="sub"
        class="mx-auto mt-6 max-w-md font-serif text-lg italic text-(--muted) opacity-0 sm:text-xl"
      >
        {{ episodeTitle }}
      </p>
      <p class="mt-10 text-[11px] uppercase tracking-[0.3em] text-(--muted)/70">tap to skip</p>
    </div>
  </div>
</template>
