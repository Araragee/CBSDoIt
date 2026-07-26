<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import gsap from 'gsap'
import CodeGate from '@/components/CodeGate.vue'
import DoodleStickers from '@/components/DoodleStickers.vue'
import EpisodeCard from '@/components/EpisodeCard.vue'
import HandwrittenLine from '@/components/HandwrittenLine.vue'
import LetterScroll from '@/components/LetterScroll.vue'
import ParticleStage from '@/components/ParticleStage.vue'
import { EASE } from '@/constants/motion'
import type { Stage } from '@/types/letter'
import { useLetter } from '@/composables/useLetter'

const { letter, loading, error, unlock } = useLetter()

/**
 * Ambient drift behind a resting photo, thinned right down while there are
 * words to read, wide open at the finale.
 */
const PETALS_AMBIENT = 0.3
const PETALS_READING = 0.1
const PETALS_BLOOM = 1

const stage = ref<Stage>('gate')
const busy = ref(false)
const groupOk = ref(true)
const soloOk = ref(true)
const closingVisible = ref(false)

const particles = useTemplateRef<InstanceType<typeof ParticleStage>>('particles')
const stickers = useTemplateRef<InstanceType<typeof DoodleStickers>>('stickers')
const groupImg = useTemplateRef<HTMLImageElement>('groupImg')
const soloImg = useTemplateRef<HTMLImageElement>('soloImg')

/** Particles carry the scene when a photo is missing, so keep them up in that case. */
function settle(photoOk: boolean) {
  return particles.value!.fade(photoOk ? 0 : 1, 0.8)
}

async function onUnlock(code: string) {
  if (!(await unlock(code))) return
  stage.value = 'intro'
}

/** Title card is done — bring the group photo up behind it. */
async function onIntroDone() {
  stage.value = 'group'
  await nextTick()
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
  closingVisible.value = true
  busy.value = false
}
</script>

<template>
  <main class="relative min-h-dvh bg-zinc-950 text-zinc-100">
    <CodeGate v-if="stage === 'gate'" :loading="loading" :error="error" @submit="onUnlock" />

    <template v-else-if="letter">
      <ParticleStage ref="particles" />
      <DoodleStickers ref="stickers" />

      <EpisodeCard
        v-if="stage === 'intro'"
        :name="letter.name"
        :episode-title="letter.episodeTitle"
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
          class="h-[46vh] max-w-[70vw] rounded-2xl object-contain opacity-0"
          @error="soloOk = false"
        />
      </div>

      <LetterScroll
        v-if="stage === 'letter'"
        :name="letter.name"
        :parts="letter.parts"
        :photos="letter.photos"
        @finish="finish"
      />

      <div
        v-if="stage === 'group' || stage === 'solo'"
        class="fixed inset-x-0 bottom-[6vh] z-10 flex justify-center"
      >
        <button
          :disabled="busy"
          class="rounded-full border border-amber-400/50 bg-zinc-950/60 px-8 py-3 text-sm font-semibold text-amber-300 backdrop-blur transition hover:scale-105 hover:bg-amber-400 hover:text-zinc-950 disabled:opacity-40"
          @click="stage === 'group' ? open() : read()"
        >
          {{ stage === 'group' ? 'Open your letter' : `Read what I wrote, ${letter.name}` }}
        </button>
      </div>

      <div v-if="closingVisible" class="fixed inset-x-0 bottom-[7vh] z-10 text-center">
        <HandwrittenLine :text="letter.closing" />
      </div>
    </template>
  </main>
</template>
