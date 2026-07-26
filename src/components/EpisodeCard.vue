<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import gsap from 'gsap'
import { EASE } from '@/constants/motion'

const props = defineProps<{
  name: string
  /** Drama-episode subtitle. Empty string hides the line. */
  episodeTitle?: string
  /** Seconds the finished card holds before it leaves. */
  hold?: number
}>()

const emit = defineEmits<{ done: [] }>()

const rootRef = useTemplateRef<HTMLElement>('root')
const boxRef = useTemplateRef<HTMLElement>('box')
const kickerRef = useTemplateRef<HTMLElement>('kicker')
const nameRef = useTemplateRef<HTMLElement>('nameEl')
const subRef = useTemplateRef<HTMLElement>('sub')
const ruleRef = useTemplateRef<HTMLElement>('rule')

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
    gsap.set([boxRef.value, kickerRef.value, nameRef.value, subRef.value], { opacity: 1 })
    gsap.set(ruleRef.value, { scaleX: 1 })
    gsap.delayedCall(1.2, () =>
      gsap.to(rootRef.value, { opacity: 0, duration: 0.4, onComplete: finish })
    )
    return
  }

  tl = gsap.timeline({ onComplete: finish })

  // Card snaps in, overshoots, settles.
  tl.fromTo(
    boxRef.value,
    { opacity: 0, scale: 0.86, rotate: -2.5 },
    { opacity: 1, scale: 1, rotate: 0, duration: 0.75, ease: EASE.snap }
  )
    .fromTo(
      kickerRef.value,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.4, ease: EASE.pop },
      '-=0.35'
    )
    // Name wipes on left to right, like a title being painted in.
    .fromTo(
      nameRef.value,
      { clipPath: 'inset(0 100% 0 0)', y: 14 },
      { clipPath: 'inset(0 0% 0 0)', y: 0, duration: 0.85, ease: EASE.settle },
      '-=0.2'
    )
    .fromTo(ruleRef.value, { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: EASE.pop }, '-=0.5')

  if (props.episodeTitle) {
    tl.fromTo(
      subRef.value,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.6, ease: EASE.pop },
      '-=0.3'
    )
  }

  tl.to({}, { duration: props.hold ?? 1.7 })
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
    class="fixed inset-0 z-30 flex items-center justify-center bg-zinc-950 px-6"
    @click="skip"
  >
    <div ref="box" class="w-full max-w-lg border border-zinc-700/70 px-8 py-10 text-center opacity-0">
      <p ref="kicker" class="text-[10px] uppercase tracking-[0.5em] text-amber-300/70 opacity-0">
        CBSD
      </p>
      <p ref="nameEl" class="mt-4 font-serif text-6xl text-zinc-50 sm:text-7xl">{{ name }}</p>
      <div ref="rule" class="mx-auto mt-5 h-px w-24 origin-center bg-amber-300/60"></div>
      <p
        v-if="episodeTitle"
        ref="sub"
        class="mt-5 font-serif text-lg italic text-zinc-400 opacity-0 sm:text-xl"
      >
        {{ episodeTitle }}
      </p>
    </div>
  </div>
</template>
