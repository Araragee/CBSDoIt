<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue'
import gsap from 'gsap'
import BrushStroke from '@/components/BrushStroke.vue'
import { EASE } from '@/constants/motion'

const props = defineProps<{
  loading?: boolean
  error?: string
}>()

const emit = defineEmits<{ submit: [code: string] }>()

const code = ref('')
const cardRef = useTemplateRef<HTMLElement>('card')

function onSubmit() {
  if (props.loading || !code.value.trim()) return
  emit('submit', code.value)
}

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  gsap.from(cardRef.value!.querySelectorAll('[data-in]'), {
    opacity: 0,
    y: 16,
    duration: 0.8,
    stagger: 0.09,
    ease: EASE.settle,
    delay: 0.2,
  })
})
</script>

<template>
  <div class="relative z-10 flex min-h-dvh items-center justify-center px-4 py-10 sm:px-6">
    <div
      ref="card"
      class="w-full max-w-sm space-y-7 rounded-[2rem] border border-(--paper-edge) bg-(--paper) px-6 py-9 text-center shadow-2xl shadow-black/30 backdrop-blur-md sm:px-8"
    >
      <div class="space-y-3">
        <p data-in class="font-hand text-2xl text-(--accent)">hi, you made it ♡</p>
        <div data-in class="relative mx-auto w-fit px-4">
          <BrushStroke class="absolute -inset-x-2 -inset-y-3 h-[calc(100%+1.5rem)] w-[calc(100%+1rem)] opacity-70" :delay="0.5" :variant="1" />
          <h1 class="relative font-serif text-[clamp(2rem,9vw,2.6rem)] leading-tight text-(--ink)">
            Something is here for you
          </h1>
        </div>
        <p data-in class="text-sm leading-relaxed text-(--muted)">
          I wrote you a little letter. Type the code I gave you and it'll open — just yours, nobody else's.
        </p>
      </div>

      <form data-in class="space-y-3" @submit.prevent="onSubmit">
        <label for="code" class="sr-only">Your code</label>
        <input
          id="code"
          v-model="code"
          type="text"
          inputmode="text"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          placeholder="XXXX-XXXX"
          class="w-full rounded-2xl border border-(--paper-edge) bg-white/10 px-4 py-3.5 text-center font-mono text-lg uppercase tracking-[0.2em] text-(--ink) placeholder:text-(--muted)/60 focus:border-(--accent) focus:ring-2 focus:ring-(--accent)/30 focus:outline-none"
        />
        <button
          type="submit"
          :disabled="loading || !code.trim()"
          class="w-full rounded-2xl bg-(--accent) px-4 py-3.5 text-sm font-semibold text-(--on-accent) shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
        >
          {{ loading ? 'Opening it up…' : 'Open my letter' }}
        </button>
      </form>

      <p v-if="error" role="alert" class="text-sm font-medium text-rose-400">{{ error }}</p>
    </div>
  </div>
</template>
