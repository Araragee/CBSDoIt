<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  loading?: boolean
  error?: string
}>()

const emit = defineEmits<{ submit: [code: string] }>()

const code = ref('')

function onSubmit() {
  if (props.loading || !code.value.trim()) return
  emit('submit', code.value)
}
</script>

<template>
  <div class="flex min-h-dvh items-center justify-center px-6">
    <div class="w-full max-w-sm space-y-6 text-center">
      <div class="space-y-2">
        <p class="text-xs uppercase tracking-[0.35em] text-zinc-500">CBSD</p>
        <h1 class="text-2xl font-semibold text-zinc-100">Something is here for you</h1>
        <p class="text-sm leading-relaxed text-zinc-400">
          Enter the code I gave you. It only opens your letter — nobody else's.
        </p>
      </div>

      <form class="space-y-3" @submit.prevent="onSubmit">
        <input
          v-model="code"
          type="text"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          placeholder="XXXX-XXXX"
          class="w-full rounded-2xl border border-zinc-700 bg-zinc-900/70 px-4 py-3 text-center font-mono text-lg uppercase tracking-[0.2em] text-zinc-100 placeholder:text-zinc-600 focus:border-amber-400/60 focus:outline-none"
        />
        <button
          type="submit"
          :disabled="loading || !code.trim()"
          class="w-full rounded-2xl bg-amber-400 px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {{ loading ? 'Opening…' : 'Open' }}
        </button>
      </form>

      <p v-if="error" class="text-sm text-rose-400">{{ error }}</p>
    </div>
  </div>
</template>
