<script setup lang="ts">
import { useId } from 'vue'

/**
 * A wrapped present as a button: dotted wrapping paper, a gold satin ribbon
 * and bow, and a lid that lifts a little on hover to let some light out.
 * Attributes (@click, data-*, aria-*) fall through to the <button>.
 */
withDefaults(
  defineProps<{
    type?: 'button' | 'submit'
    disabled?: boolean
    /** Stretch to the container's width. */
    block?: boolean
    /** The lid hops every few seconds, for the button that's waiting on you. */
    nudge?: boolean
  }>(),
  { type: 'button', disabled: false, block: false, nudge: false }
)

const gid = `bow-${useId()}`
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    class="gift"
    :class="{ 'gift--block': block, 'gift--nudge': nudge }"
  >
    <span class="gift__glow" aria-hidden="true" />
    <span class="gift__body">
      <span class="gift__ribbon" aria-hidden="true" />
      <span class="gift__label"><slot /></span>
    </span>
    <span class="gift__lid" aria-hidden="true">
      <span class="gift__ribbon" />
      <svg class="gift__bow" viewBox="0 0 48 30">
        <defs>
          <linearGradient :id="gid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#fdeeb8" />
            <stop offset="0.55" stop-color="#dcad4a" />
            <stop offset="1" stop-color="#a8792a" />
          </linearGradient>
        </defs>
        <path d="M22.5 22 15 30h4.2l5-6.5z" fill="#b98a30" />
        <path d="M25.5 22 33 30h-4.2l-5-6.5z" fill="#a8792a" />
        <path
          d="M24 20C16.5 6.5 2.5 5.5 4 15.5c1 7 12 8 20 4.5z"
          :fill="`url(#${gid})`"
          stroke="#7d5a1c"
          stroke-width="0.8"
        />
        <path
          d="M24 20c7.5-13.5 21.5-14.5 20-4.5-1 7-12 8-20 4.5z"
          :fill="`url(#${gid})`"
          stroke="#7d5a1c"
          stroke-width="0.8"
        />
        <path d="M21.5 18.5c-4.5-5.5-11-6.5-12.5-3" fill="none" stroke="#7d5a1c" stroke-opacity="0.45" />
        <path d="M26.5 18.5c4.5-5.5 11-6.5 12.5-3" fill="none" stroke="#7d5a1c" stroke-opacity="0.45" />
        <rect x="20.5" y="15.5" width="7" height="8" rx="2.6" :fill="`url(#${gid})`" stroke="#7d5a1c" stroke-width="0.8" />
      </svg>
    </span>
  </button>
</template>

<style scoped>
.gift {
  --ribbon-x: 1.35rem;
  --ribbon-w: 1rem;
  --lid-h: 0.95rem;
  --paper-a: var(--seal);
  position: relative;
  display: inline-block;
  min-width: 13rem;
  padding-top: var(--lid-h);
  border-radius: 0.5rem;
  color: #fff6e2;
  -webkit-tap-highlight-color: transparent;
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.3s ease;
  filter: drop-shadow(0 10px 14px rgba(0, 0, 0, 0.35)) drop-shadow(0 2px 3px rgba(0, 0, 0, 0.2));
}
.gift--block {
  display: block;
  width: 100%;
}

/* Wrapping paper: the mood's deep red with small gold dots, lit from above. */
.gift__body,
.gift__lid {
  background-color: var(--paper-a);
  background-image:
    linear-gradient(180deg, rgba(255, 255, 255, 0.14), rgba(0, 0, 0, 0.2)),
    radial-gradient(circle, rgba(246, 222, 150, 0.55) 0 1.1px, transparent 1.5px),
    radial-gradient(circle, rgba(246, 222, 150, 0.3) 0 0.8px, transparent 1.2px);
  background-size: 100% 100%, 14px 14px, 14px 14px;
  background-position: 0 0, 0 0, 7px 7px;
}

.gift__body {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 2.9rem;
  padding: 0.7rem 1.4rem 0.7rem calc(var(--ribbon-x) + var(--ribbon-w) + 1rem);
  border-radius: 0 0 0.5rem 0.5rem;
  overflow: hidden;
  box-shadow: inset 0 -2px 0 rgba(0, 0, 0, 0.18);
}

/* The lid overhangs the box a little, with its own shadow underneath. */
.gift__lid {
  position: absolute;
  top: 0;
  left: -3px;
  right: -3px;
  height: calc(var(--lid-h) + 2px);
  border-radius: 0.35rem;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.25),
    0 3px 4px -1px rgba(0, 0, 0, 0.35);
  /* Hinged on the ribbon side, like lifting one edge to peek. */
  transform-origin: 0% 100%;
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}

/* Satin ribbon: gold with a soft sheen down the middle. */
.gift__ribbon {
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--ribbon-x);
  width: var(--ribbon-w);
  background: linear-gradient(
    90deg,
    #a8792a 0%,
    #e9c46a 30%,
    #fdf0bf 50%,
    #e9c46a 70%,
    #a8792a 100%
  );
  box-shadow: 0 0 0 0.5px rgba(90, 60, 15, 0.5);
}
.gift__lid .gift__ribbon {
  left: calc(var(--ribbon-x) + 3px);
}

.gift__bow {
  position: absolute;
  bottom: calc(100% - 0.7rem);
  left: calc(var(--ribbon-x) + 3px + var(--ribbon-w) / 2);
  width: 3.3rem;
  translate: -50% 0;
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.3));
  transform-origin: 50% 80%;
}

.gift__label {
  position: relative;
  font-family: var(--font-serif);
  font-variation-settings: 'SOFT' 60;
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1.2;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
}

/* Warm light that spills out when the lid lifts. */
.gift__glow {
  position: absolute;
  left: 8%;
  right: 8%;
  top: calc(var(--lid-h) - 2px);
  height: 6px;
  border-radius: 50%;
  background: #ffe7a3;
  filter: blur(5px);
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
}

.gift:hover:not(:disabled) {
  transform: translateY(-2px) rotate(-0.6deg);
}
.gift:hover:not(:disabled) .gift__lid {
  transform: translateY(-4px) rotate(-1.4deg);
}
.gift:hover:not(:disabled) .gift__glow {
  opacity: 0.9;
}
.gift:hover:not(:disabled) .gift__bow {
  animation: bow-wiggle 0.6s ease-in-out;
}
.gift:active:not(:disabled) {
  transform: translateY(1px) scale(0.98, 0.96);
  transition-duration: 0.08s;
}
.gift:focus-visible {
  outline: 2px solid var(--gold-b);
  outline-offset: 5px;
}
.gift:disabled {
  cursor: not-allowed;
  filter: saturate(0.45) brightness(0.85) drop-shadow(0 6px 10px rgba(0, 0, 0, 0.25));
}

/* Waiting on you: the lid hops now and then. */
.gift--nudge:not(:disabled):not(:hover) .gift__lid {
  animation: lid-hop 4.5s ease-in-out 1.5s infinite;
}
.gift--nudge:not(:disabled):not(:hover) .gift__glow {
  animation: glow-hop 4.5s ease-in-out 1.5s infinite;
}

@keyframes bow-wiggle {
  0%, 100% { rotate: 0deg; }
  30% { rotate: -9deg; }
  60% { rotate: 6deg; }
}
@keyframes lid-hop {
  0%, 14%, 100% { transform: none; }
  5% { transform: translateY(-5px) rotate(-1.8deg); }
  9% { transform: translateY(-1px) rotate(0.4deg); }
}
@keyframes glow-hop {
  0%, 14%, 100% { opacity: 0; }
  5% { opacity: 0.9; }
}

@media (prefers-reduced-motion: reduce) {
  .gift,
  .gift__lid {
    transition: none;
  }
  .gift__lid,
  .gift__glow,
  .gift__bow {
    animation: none !important;
  }
}
</style>
