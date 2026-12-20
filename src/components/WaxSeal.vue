<script setup lang="ts">
import { useId } from 'vue'

/**
 * A pressed wax seal: an irregular blob with a raised rim and an embossed mark.
 * It's drawn twice, each copy clipped to one side of a jagged crack, so the
 * envelope can break it by pushing `[data-half]` apart.
 */
withDefaults(
  defineProps<{
    /** What's pressed into the wax. */
    mark?: string
    /** Defaults to the mood's seal colour. */
    color?: string
  }>(),
  { mark: '✦' }
)

const uid = useId()
const gradId = `wax-${uid}`
const shadeId = `wax-shade-${uid}`

/** Jagged crack down the middle — the two halves share it, mirrored. */
const LEFT = 'polygon(0 0, 52% 0, 47% 22%, 55% 41%, 46% 60%, 53% 79%, 48% 100%, 0 100%)'
const RIGHT = 'polygon(52% 0, 100% 0, 100% 100%, 48% 100%, 53% 79%, 46% 60%, 55% 41%, 47% 22%)'
</script>

<template>
  <div class="relative aspect-square" :style="{ color: color ?? 'var(--seal)' }" aria-hidden="true">
    <svg
      v-for="(clip, i) in [LEFT, RIGHT]"
      :key="i"
      :data-half="i ? 'r' : 'l'"
      viewBox="0 0 100 100"
      class="absolute inset-0 h-full w-full overflow-visible drop-shadow-[0_6px_10px_rgba(40,0,0,0.45)]"
      :style="{ clipPath: clip }"
    >
      <defs>
        <radialGradient :id="gradId" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stop-color="#fff" stop-opacity="0.35" />
          <stop offset="35%" stop-color="currentColor" />
          <stop offset="100%" stop-color="#000" stop-opacity="0.55" />
        </radialGradient>
        <radialGradient :id="shadeId" cx="50%" cy="50%" r="50%">
          <stop offset="70%" stop-color="#000" stop-opacity="0" />
          <stop offset="100%" stop-color="#000" stop-opacity="0.35" />
        </radialGradient>
      </defs>
      <!-- Poured wax: a lumpy outline -->
      <path
        d="M50 3c8 0 11 5 18 7s13 1 17 8 1 12 5 18 7 9 6 17-7 10-9 17-1 13-8 17-12 1-18 5-9 6-17 5-9-6-16-8-13 0-17-7-1-12-5-18-7-9-6-17 6-10 8-17 0-13 7-17 12-2 18-6 9-6 17-6z"
        fill="currentColor"
      />
      <path
        d="M50 3c8 0 11 5 18 7s13 1 17 8 1 12 5 18 7 9 6 17-7 10-9 17-1 13-8 17-12 1-18 5-9 6-17 5-9-6-16-8-13 0-17-7-1-12-5-18-7-9-6-17 6-10 8-17 0-13 7-17 12-2 18-6 9-6 17-6z"
        :fill="`url(#${gradId})`"
      />
      <!-- Pressed rim -->
      <circle cx="50" cy="50" r="31" fill="currentColor" />
      <circle cx="50" cy="50" r="31" :fill="`url(#${shadeId})`" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="#fff" stroke-opacity="0.22" stroke-width="1.2" />
      <circle cx="50" cy="50" r="25" fill="none" stroke="#000" stroke-opacity="0.25" stroke-width="1" stroke-dasharray="1.5 2.5" />
      <!-- Embossed mark: a highlight under a shadow reads as pressed in -->
      <text x="50" y="51.5" text-anchor="middle" dominant-baseline="central" font-family="Fraunces, Georgia, serif" font-size="30" font-style="italic" fill="#fff" fill-opacity="0.28">{{ mark }}</text>
      <text x="50" y="50" text-anchor="middle" dominant-baseline="central" font-family="Fraunces, Georgia, serif" font-size="30" font-style="italic" fill="#000" fill-opacity="0.35">{{ mark }}</text>
    </svg>
  </div>
</template>
