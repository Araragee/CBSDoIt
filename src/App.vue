<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef } from 'vue'
import gsap from 'gsap'
import AmbianceStage from '@/components/AmbianceStage.vue'
import CodeGate from '@/components/CodeGate.vue'
import DoodleStickers from '@/components/DoodleStickers.vue'
import EpisodeCard from '@/components/EpisodeCard.vue'
import HangingOrnaments from '@/components/HangingOrnaments.vue'
import HandwrittenLine from '@/components/HandwrittenLine.vue'
import LetterScroll from '@/components/LetterScroll.vue'
import ParticleStage from '@/components/ParticleStage.vue'
import { EASE } from '@/constants/motion'
import { GATE_MOOD, MOODS, applyMoodVars, moodOf } from '@/constants/moods'
import type { Stage } from '@/types/letter'
import { useLetter } from '@/composables/useLetter'

const { letter, loading, error, unlock } = useLetter()

/**
 * Ambient drift behind a resting photo, thinned right down while there are
 * words to read, wide open at the finale.
 */
const PETALS_AMBIENT = 0.15
// The mood's own weather carries the reading view now.
const PETALS_READING = 0
const PETALS_BLOOM = 0.5

const stage = ref<Stage>('gate')
const busy = ref(false)
const groupOk = ref(true)
const soloOk = ref(true)
const closingVisible = ref(false)
/** Baubles hang over the envelope, the title card and the finale. */
const ornamentsUp = ref(true)

const ambiance = useTemplateRef<InstanceType<typeof AmbianceStage>>('ambiance')
const gate = useTemplateRef<InstanceType<typeof CodeGate>>('gate')
const ornaments = useTemplateRef<InstanceType<typeof HangingOrnaments>>('ornaments')
const particles = useTemplateRef<InstanceType<typeof ParticleStage>>('particles')
const stickers = useTemplateRef<InstanceType<typeof DoodleStickers>>('stickers')
const groupImg = useTemplateRef<HTMLImageElement>('groupImg')
const soloImg = useTemplateRef<HTMLImageElement>('soloImg')

/**
 * `?mood=rain` previews any ambiance with any letter — handy for testing.
 * Visual only; it can't open a letter.
 */
const previewMood = new URLSearchParams(window.location.search).get('mood') ?? undefined

const mood = computed(() =>
  moodOf(previewMood && previewMood in MOODS ? previewMood : letter.value?.ambiance.mood)
)
const seed = computed(() => letter.value?.ambiance.seed ?? 0.5)
/** Small integer for picking brush shapes, so painted marks differ per person. */
const variant = computed(() => Math.floor(seed.value * 1000))

onMounted(() => {
  const gate = MOODS[GATE_MOOD]
  applyMoodVars(gate)
  ambiance.value!.setMood(gate, 0.42, { instant: true })
})

/** Particles carry the scene when a photo is missing, so keep them up in that case. */
function settle(photoOk: boolean) {
  return particles.value!.fade(photoOk ? 0 : 1, 0.8)
}

async function onUnlock(code: string) {
  if (!(await unlock(code))) return
  // The seal breaks and the letter slides out before anything else changes.
  await gate.value!.open()
  // Their scene is brushed over the silent night while the title card plays.
  applyMoodVars(mood.value)
  ambiance.value!.setMood(mood.value, seed.value)
  stage.value = 'intro'
}

/** Title card is done — bring the group photo up behind it. */
async function onIntroDone() {
  ornaments.value?.leave().then(() => (ornamentsUp.value = false))
  stage.value = 'group'
  await nextTick()
  particles.value!.tint(...mood.value.petalTint)
  gsap.set([groupImg.value, soloImg.value], { opacity: 0 })
  await particles.value!.prime({ src: letter.value!.groupPhoto, kind: 'group' })
  particles.value!.petals(PETALS_AMBIENT, 3)
  gsap.fromTo(
    groupImg.value,
    { opacity: 0, scale: 0.94 },
    { opacity: 1, scale: 1, duration: 1.1, ease: EASE.pop }
  )
}

/** The shot finds their face, pushes in, shatters, reforms as their solo photo. */
async function open() {
  if (busy.value) return
  busy.value = true

  await particles.value!.fade(1, 0.8)
  gsap.to(groupImg.value, { opacity: 0, duration: 0.6 })

  // Out of all of us, you.
  await particles.value!.focusFace(
    { src: letter.value!.groupPhoto, kind: 'group' },
    letter.value!.face
  )

  // Doodles land on the face, hold a beat, then get blown apart with it.
  stickers.value!.show()
  await gsap.to({}, { duration: 1.1 })
  stickers.value!.hide()

  await particles.value!.morph(
    { src: letter.value!.groupPhoto, kind: 'group' },
    { src: letter.value!.soloPhoto, kind: 'solo' }
  )

  gsap.fromTo(
    soloImg.value,
    { opacity: 0, scale: 0.9 },
    { opacity: 1, scale: 1, duration: 0.8, ease: EASE.snap }
  )
  await settle(soloOk.value)
  stage.value = 'solo'
  busy.value = false
}

/**
 * The centre photo hands off to the letter — each slide carries its own shot,
 * laid out beside the words, so nothing floats over the text.
 */
async function read() {
  if (busy.value) return
  busy.value = true

  particles.value!.petals(PETALS_READING, 1.5)
  // Thin the weather so the words get the stage, and let go of the portrait —
  // with no photo it's a particle disc that would sit behind the card.
  ambiance.value!.setIntensity(0.45)
  particles.value!.fade(0, 0.7)
  await gsap.to(soloImg.value, {
    opacity: 0,
    scale: 0.86,
    duration: 0.7,
    ease: EASE.travel,
  })

  stage.value = 'letter'
  busy.value = false
}

/** The field is still holding their portrait — bring it back, then dissolve to the group. */
async function finish() {
  if (busy.value) return
  busy.value = true
  stage.value = 'finale'
  ambiance.value!.setIntensity(1, 2)

  await particles.value!.fade(1, 0.8)

  await particles.value!.morph(
    { src: letter.value!.soloPhoto, kind: 'solo' },
    { src: letter.value!.groupPhoto, kind: 'group' }
  )

  gsap.fromTo(
    groupImg.value,
    { opacity: 0, scale: 0.94 },
    { opacity: 1, scale: 1, duration: 0.9, ease: EASE.pop }
  )
  await settle(groupOk.value)
  // Petals open all the way up and never stop.
  particles.value!.petals(PETALS_BLOOM, 2.5)
  ornamentsUp.value = true
  closingVisible.value = true
  busy.value = false
}
</script>

<template>
  <main class="relative min-h-dvh text-(--ink)">
    <AmbianceStage ref="ambiance" />
    <HangingOrnaments v-if="ornamentsUp" ref="ornaments" />

    <CodeGate
      v-if="stage === 'gate'"
      ref="gate"
      :loading="loading"
      :error="error"
      @submit="onUnlock"
    />

    <template v-else-if="letter">
      <ParticleStage ref="particles" />
      <DoodleStickers ref="stickers" />

      <EpisodeCard
        v-if="stage === 'intro'"
        :name="letter.name"
        :episode-title="letter.episodeTitle"
        :mood-label="mood.label"
        :variant="variant"
        @done="onIntroDone"
      />

      <!-- Sizes here must match FIT in ParticleStage.vue -->
      <div class="pointer-events-none fixed inset-0 flex items-center justify-center">
        <img
          ref="groupImg"
          :src="letter.groupPhoto"
          alt="All of us"
          class="h-[72vh] max-w-[86vw] object-contain opacity-0"
          @error="groupOk = false"
        />
      </div>

      <div class="pointer-events-none fixed inset-0 flex items-center justify-center">
        <img
          ref="soloImg"
          :src="letter.soloPhoto"
          :alt="letter.name"
          class="h-[46vh] max-w-[70vw] rounded-2xl object-contain opacity-0 shadow-2xl shadow-black/40"
          @error="soloOk = false"
        />
      </div>

      <LetterScroll
        v-if="stage === 'letter'"
        :name="letter.name"
        :parts="letter.parts"
        :photos="letter.photos"
        :variant="variant"
        @finish="finish"
      />

      <div
        v-if="stage === 'group' || stage === 'solo'"
        class="fixed inset-x-0 bottom-[max(6vh,env(safe-area-inset-bottom))] z-10 flex justify-center px-4"
      >
        <button
          :disabled="busy"
          class="rounded-full bg-(--accent) px-8 py-3.5 text-sm font-semibold text-(--on-accent) shadow-xl shadow-black/25 transition hover:-translate-y-0.5 hover:shadow-2xl disabled:opacity-40"
          @click="stage === 'group' ? open() : read()"
        >
          {{ stage === 'group' ? 'Unwrap your letter ✦' : `Read what I wrote, ${letter.name}` }}
        </button>
      </div>

      <div
        v-if="closingVisible"
        class="fixed inset-x-0 bottom-[max(5vh,env(safe-area-inset-bottom))] z-10 space-y-1 px-4 text-center"
      >
        <p class="foil-in foil font-serif text-[clamp(1.5rem,5.5vw,2.4rem)] italic">Merry Christmas</p>
        <HandwrittenLine :text="letter.closing" :variant="variant + 1" :delay="1.1" />
      </div>
    </template>
  </main>
</template>

<style scoped>
/* The finale's foil line rises in a beat before the handwriting starts. */
.foil-in {
  animation: rise-in 1.2s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
@keyframes rise-in {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
}
</style>
