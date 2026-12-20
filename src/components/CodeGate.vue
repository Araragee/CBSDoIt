<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import gsap from 'gsap'
import GiftButton from '@/components/GiftButton.vue'
import WaxSeal from '@/components/WaxSeal.vue'
import { EASE } from '@/constants/motion'

const props = defineProps<{
  loading?: boolean
  error?: string
}>()

const emit = defineEmits<{ submit: [code: string] }>()

const code = ref('')
// Typing again clears the red "wrong code" state until the next try.
const edited = ref(false)
const rootRef = useTemplateRef<HTMLElement>('root')
const envRef = useTemplateRef<HTMLElement>('env')
const flapRef = useTemplateRef<HTMLElement>('flap')
const letterRef = useTemplateRef<HTMLElement>('letter')
const sealRef = useTemplateRef<HTMLElement>('seal')
const formRef = useTemplateRef<HTMLElement>('form')

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

let float: gsap.core.Tween | null = null

// Codes are XXXX-XXXX: keep letters and digits, uppercase, and put the
// hyphen in for them. The server ignores it either way.
function onType(e: Event) {
  const el = e.target as HTMLInputElement
  const clean = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '')
  // Keep the caret after the same character when editing mid-code.
  const before = clean(el.value.slice(0, el.selectionStart ?? el.value.length)).length
  const raw = clean(el.value).slice(0, 8)
  code.value = raw.length > 4 ? `${raw.slice(0, 4)}-${raw.slice(4)}` : raw
  el.value = code.value
  const caret = Math.min(before, 8) + (before > 4 ? 1 : 0)
  el.setSelectionRange(caret, caret)
  edited.value = true
}

function onSubmit() {
  if (props.loading || !code.value.trim()) return
  edited.value = false
  emit('submit', code.value)
}

onMounted(() => {
  if (reducedMotion) return
  gsap.from(rootRef.value!.querySelectorAll('[data-in]'), {
    opacity: 0,
    y: 18,
    duration: 0.9,
    stagger: 0.1,
    ease: EASE.settle,
    delay: 0.15,
  })
  gsap.from(envRef.value, { y: 40, rotate: -4, opacity: 0, duration: 1.2, ease: EASE.pop, delay: 0.3 })
  // Resting on the air a little, so it doesn't look pasted on.
  float = gsap.to(envRef.value, {
    y: '-=7',
    rotate: 0.8,
    duration: 3.2,
    ease: 'sine.inOut',
    repeat: -1,
    yoyo: true,
    delay: 1.5,
  })
})

onBeforeUnmount(() => float?.kill())

// Wrong code: the envelope gives a little "nope" shake.
watch(
  () => props.error,
  (err) => {
    if (!err || reducedMotion) return
    gsap.fromTo(
      envRef.value,
      { x: 0 },
      { x: 0, duration: 0.5, ease: 'none', keyframes: { x: [0, -12, 10, -7, 5, 0] } }
    )
  }
)

/**
 * The right code: the seal cracks and falls away, the flap swings open, and
 * the letter slides up out of the envelope. Resolves once the gate has faded,
 * so the caller can hand over to the next scene.
 */
async function open() {
  float?.kill()
  if (reducedMotion) {
    await gsap.to(rootRef.value, { opacity: 0, duration: 0.4 })
    return
  }
  const halves = sealRef.value!.querySelectorAll<SVGElement>('[data-half]')
  const tl = gsap.timeline()
  tl.to(formRef.value, { opacity: 0, y: 12, duration: 0.4, ease: EASE.settle }, 0)
    .to(envRef.value, { y: 0, rotate: 0, scale: 1.04, duration: 0.5, ease: EASE.settle }, 0)
    // A press, then the wax splits and the halves tumble away.
    .to(sealRef.value, { scale: 1.12, duration: 0.14, ease: 'power2.out' }, 0.25)
    .to(sealRef.value, { scale: 1, duration: 0.12, ease: 'power2.in' }, 0.39)
    .to(halves[0], { x: -16, y: 46, rotate: -28, opacity: 0, duration: 0.7, ease: 'power2.in' }, 0.5)
    .to(halves[1], { x: 16, y: 52, rotate: 24, opacity: 0, duration: 0.7, ease: 'power2.in' }, 0.5)
    .to(flapRef.value, {
      rotateX: 180,
      duration: 0.75,
      ease: 'power2.inOut',
      // Once past upright, the flap is behind the letter, not over it.
      onUpdate() {
        if (this.progress() > 0.5) flapRef.value!.style.zIndex = '1'
      },
    }, 0.75)
    .to(letterRef.value, { yPercent: -58, duration: 1.0, ease: 'power3.out' }, 1.25)
    .to(rootRef.value, { opacity: 0, scale: 1.06, duration: 0.7, ease: EASE.travel }, 2.25)
  await tl
}

defineExpose({ open })
</script>

<template>
  <div
    ref="root"
    class="relative z-10 flex min-h-dvh flex-col items-center justify-center gap-[clamp(1rem,3.5vh,2rem)] px-4 pt-[max(4.5rem,7vh)] pb-[max(2.5rem,16vh)] text-center"
  >
    <div class="space-y-2">
      <p data-in class="font-hand text-[clamp(1.5rem,5.5vw,2rem)] leading-none text-(--accent) [text-shadow:0_1px_10px_rgba(0,0,0,0.45)]">
        Merry Christmas ✦
      </p>
      <h1
        data-in
        class="font-serif text-[clamp(1.9rem,7.5vw,3rem)] leading-[1.05] font-light tracking-tight text-(--ink) [text-shadow:0_2px_20px_rgba(0,0,0,0.35)]"
      >
        A letter is waiting <em class="italic">for you</em>
      </h1>
    </div>

    <!-- The envelope -->
    <div>
      <div
        ref="env"
        class="relative aspect-[1.55] w-[min(82vw,360px,34vh*1.55)] [perspective:1400px]"
      >
        <!-- Back + gold-lined inside -->
        <div
          class="absolute inset-0 rounded-md bg-[linear-gradient(160deg,#8f2333,#5e1220)] shadow-[0_24px_50px_rgba(0,0,0,0.45)]"
        >
          <div
            class="absolute inset-x-[4%] top-[3%] h-[60%] rounded-sm bg-[repeating-linear-gradient(45deg,#c99a3d_0_6px,#e8c97a_6px_12px)] opacity-80"
          ></div>
        </div>

        <!-- The letter inside -->
        <div
          ref="letter"
          class="paper absolute inset-x-[7%] top-[7%] z-[2] flex h-[86%] flex-col items-center justify-start rounded-sm pt-[9%] shadow-md"
        >
          <p class="font-hand text-[clamp(1.1rem,4.5vw,1.5rem)] text-(--paper-muted)">just for you ♡</p>
        </div>

        <!-- Front pocket: side and bottom folds -->
        <div
          class="absolute inset-0 z-[3] rounded-md bg-[linear-gradient(170deg,#9c2738,#6d1625)] [clip-path:polygon(0_0,50%_56%,100%_0,100%_100%,0_100%)]"
        >
          <div
            class="absolute inset-0 bg-[linear-gradient(118deg,rgba(0,0,0,0.18)_0_49.6%,transparent_50%),linear-gradient(-118deg,rgba(0,0,0,0.18)_0_49.6%,transparent_50%)] opacity-60"
          ></div>
        </div>

        <!-- Flap: cranberry outside, gold liner on its back -->
        <div
          ref="flap"
          class="absolute inset-x-0 top-0 z-[4] h-[62%] origin-top [transform-style:preserve-3d]"
        >
          <div
            class="absolute inset-0 bg-[linear-gradient(180deg,#a52b3d,#7c1a2a)] [clip-path:polygon(0_0,100%_0,50%_100%)] [backface-visibility:hidden]"
          ></div>
          <div
            class="absolute inset-0 bg-[repeating-linear-gradient(45deg,#c99a3d_0_6px,#e8c97a_6px_12px)] [clip-path:polygon(0_0,100%_0,50%_100%)] [backface-visibility:hidden] [transform:rotateX(180deg)]"
          ></div>
        </div>

        <!-- Seal on the flap's tip -->
        <div
          ref="seal"
          class="absolute top-[62%] left-1/2 z-[5] w-[22%] -translate-x-1/2 -translate-y-1/2"
        >
          <WaxSeal mark="✦" color="#b38a2e" />
        </div>
      </div>
    </div>

    <div ref="form" class="w-full max-w-xs space-y-3">
      <form data-in class="space-y-3" @submit.prevent="onSubmit">
        <label for="code" class="sr-only">Your code</label>
        <div class="tag-field">
          <input
            id="code"
            :value="code"
            type="text"
            inputmode="text"
            autocomplete="off"
            autocapitalize="characters"
            spellcheck="false"
            maxlength="9"
            placeholder="XXXX-XXXX"
            :aria-invalid="error && !edited ? 'true' : undefined"
            aria-describedby="code-hint"
            class="tag-input"
            @input="onType"
          />
        </div>
        <GiftButton type="submit" block class="mt-6" :disabled="loading || !code.trim()">
          {{ loading ? 'Breaking the seal…' : 'Break the seal' }}
        </GiftButton>
      </form>
      <p id="code-hint" data-in class="text-xs leading-relaxed text-(--muted)">
        Type the code I gave you. It opens your letter and only yours.
      </p>
      <p
        v-if="error && !edited"
        role="alert"
        class="mx-auto w-fit rounded-full bg-[#5a0f1c]/70 px-4 py-1.5 text-sm font-medium text-[#ffd9dc] ring-1 ring-[#ff9aa6]/30 backdrop-blur-sm"
      >
        {{ error }}
      </p>
    </div>
  </div>
</template>
