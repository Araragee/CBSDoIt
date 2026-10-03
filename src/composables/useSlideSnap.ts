import { onBeforeUnmount, ref } from 'vue'
import Lenis from 'lenis'

/**
 * Turns a scrolling column of slides into something that feels pinned:
 *
 * - Arrow keys / PageUp / PageDown / Space glide exactly one slide and lock
 *   there. Home/End jump to the first/last.
 * - A fast flick (a mouse-wheel notch, a quick trackpad swipe, a phone swipe)
 *   is treated as "next slide" instead of a distance — one gesture, one slide,
 *   and the trailing momentum is swallowed so it can't overshoot.
 * - Slow, deliberate scrolling stays free (people read at their own pace), and
 *   when it comes to rest between two slides it eases onto the nearer one.
 *
 * A slide taller than the screen (a long part on a phone) is read through
 * first: keys and flicks scroll within it before moving on to the next.
 */

/** px per wheel event that counts as a flick. A mouse notch is ~100, trackpad crawl is <20. */
const WHEEL_FLICK = 55
/** px per touchmove that counts as a swipe rather than a drag. */
const TOUCH_FLICK = 28
/** Momentum has ended once the events go quiet for this long. */
const QUIET_MS = 180
/** Wait this long after the last scroll *and* the last input before easing onto a slide. */
const SETTLE_MS = 220
/** Within a tall slide, one step moves this much of the screen. */
const PAGE = 0.72

interface Range {
  /** Scroll position where the slide is fully in view (or its top, if tall). */
  start: number
  /** Same as start, unless the slide is taller than the screen. */
  end: number
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

export function useSlideSnap() {
  /** Which slide is in view — drives the progress dots. */
  const active = ref(0)
  const count = ref(0)

  let lenis: Lenis | null = null
  let wrapper: HTMLElement | null = null
  let slides: HTMLElement[] = []
  let raf = 0
  let animating = false
  /** The current glide is only a resting nudge — any new input may cancel it. */
  let settling = false
  /** Bumped per glide so a cancelled one's onComplete is ignored. */
  let glideId = 0
  let swallowing = false
  let lastInputAt = 0
  let settleTimer = 0
  let reduced = false

  function ranges(): Range[] {
    const vh = wrapper!.clientHeight
    const limit = lenis!.limit
    const clamp = (v: number) => Math.max(0, Math.min(limit, v))
    return slides.map((el) => {
      const top = el.offsetTop
      const h = el.offsetHeight
      if (h <= vh) {
        const centred = clamp(top - (vh - h) / 2)
        return { start: centred, end: centred }
      }
      return { start: clamp(top), end: clamp(top + h - vh) }
    })
  }

  /** The slide whose range is nearest the current scroll position. */
  function nearest(y = lenis!.scroll) {
    const rs = ranges()
    let best = 0
    let bestD = Infinity
    rs.forEach((r, i) => {
      const d = y < r.start ? r.start - y : y > r.end ? y - r.end : 0
      if (d < bestD) {
        bestD = d
        best = i
      }
    })
    return { index: best, range: rs[best], ranges: rs }
  }

  /**
   * `fromGesture`: this glide answers a wheel/touch flick, so the rest of that
   * flick's momentum should be ignored once it lands.
   */
  function glide(
    target: number,
    duration: number,
    easing = easeInOut,
    fromGesture = false,
    isSettle = false
  ) {
    animating = true
    settling = isSettle
    const id = ++glideId
    clearTimeout(settleTimer)
    lenis!.scrollTo(target, {
      duration: reduced ? 0 : duration,
      immediate: reduced,
      easing,
      lock: true,
      force: true,
      onComplete: () => {
        if (id !== glideId) return
        animating = false
        settling = false
        // Whatever momentum is still arriving belongs to the gesture we just
        // answered — drop it until the input goes quiet.
        swallowing = fromGesture
        active.value = nearest().index
      },
    })
  }

  function goTo(index: number, dir: 1 | -1 = 1, fromGesture = false) {
    const rs = ranges()
    const i = Math.max(0, Math.min(rs.length - 1, index))
    // Coming back up into a long slide, land on its end — where you left it.
    const target = dir < 0 ? rs[i].end : rs[i].start
    active.value = i
    glide(target, 1.05, easeInOut, fromGesture)
  }

  /** One step: within a tall slide first, then on to the neighbour. */
  function step(dir: 1 | -1, fromGesture = false) {
    if (animating) return
    const { index, range } = nearest()
    const y = lenis!.scroll
    const page = wrapper!.clientHeight * PAGE
    if (dir > 0 && y < range.end - 4) {
      return glide(Math.min(range.end, y + page), 0.8, easeOut, fromGesture)
    }
    if (dir < 0 && y > range.start + 4) {
      return glide(Math.max(range.start, y - page), 0.8, easeOut, fromGesture)
    }
    goTo(index + dir, dir, fromGesture)
  }

  function onKey(e: KeyboardEvent) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
    const el = document.activeElement
    const onControl = el instanceof HTMLButtonElement || el instanceof HTMLInputElement
    let dir: 1 | -1 | 0 = 0
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowRight':
      case 'PageDown':
        dir = 1
        break
      case 'ArrowUp':
      case 'ArrowLeft':
      case 'PageUp':
        dir = -1
        break
      case ' ':
        // Space on a focused button presses it; leave that alone.
        if (onControl) return
        dir = e.shiftKey ? -1 : 1
        break
      case 'Home':
        e.preventDefault()
        if (!animating) goTo(0, -1)
        return
      case 'End':
        e.preventDefault()
        if (!animating) goTo(slides.length - 1, 1)
        return
      default:
        return
    }
    e.preventDefault()
    // Holding a key down shouldn't queue up a run of slides.
    if (e.repeat && animating) return
    step(dir)
  }

  /** Lenis hands us every wheel/touch delta first; returning false eats it. */
  /**
   * Lenis bails out before preventDefault when we return false, so the browser
   * would still scroll natively underneath the glide. Cancel it ourselves.
   */
  function eat(event: Event) {
    if (event.cancelable) event.preventDefault()
    return false
  }

  function onVirtualScroll({ deltaY, event }: { deltaY: number; event: WheelEvent | TouchEvent }) {
    const now = performance.now()
    const gap = now - lastInputAt
    lastInputAt = now

    if (animating && settling) {
      // They're scrolling again — let go of the resting nudge, right where it is.
      glideId++
      animating = false
      settling = false
      lenis!.scrollTo(lenis!.scroll, { immediate: true, force: true })
    }
    if (animating) return eat(event)
    if (swallowing) {
      if (gap < QUIET_MS) return eat(event)
      swallowing = false
    }

    const isTouch = event.type.startsWith('touch')
    // touchend/touchstart carry no meaningful delta.
    if (isTouch && event.type !== 'touchmove') return true

    const flick = isTouch ? TOUCH_FLICK : WHEEL_FLICK
    if (Math.abs(deltaY) >= flick) {
      step(deltaY > 0 ? 1 : -1, true)
      return eat(event)
    }
    return true
  }

  /** Slow scroll came to rest between slides — ease onto the nearer one. */
  function onScroll() {
    active.value = nearest().index
    if (animating) return
    clearTimeout(settleTimer)
    settleTimer = window.setTimeout(function settle() {
      if (animating || !lenis) return
      // Still touching/wheeling, just slowly — check again shortly.
      const idle = performance.now() - lastInputAt
      if (idle < SETTLE_MS) {
        settleTimer = window.setTimeout(settle, SETTLE_MS - idle)
        return
      }
      const { range } = nearest()
      const y = lenis.scroll
      const target = y < range.start ? range.start : y > range.end ? range.end : y
      if (Math.abs(target - y) > 2) glide(target, 0.7, easeOut, false, true)
    }, SETTLE_MS)
  }

  function mount(root: HTMLElement, content: HTMLElement, slideEls: HTMLElement[]) {
    wrapper = root
    slides = slideEls
    count.value = slides.length
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    lenis = new Lenis({
      wrapper: root,
      content,
      lerp: reduced ? 1 : 0.085,
      smoothWheel: !reduced,
      // Lets a phone swipe go through the same flick logic as a wheel.
      syncTouch: !reduced,
      syncTouchLerp: 0.09,
      virtualScroll: onVirtualScroll,
    })
    lenis.on('scroll', onScroll)
    window.addEventListener('keydown', onKey)

    const tick = (time: number) => {
      lenis?.raf(time)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
  }

  function destroy() {
    cancelAnimationFrame(raf)
    clearTimeout(settleTimer)
    window.removeEventListener('keydown', onKey)
    lenis?.destroy()
    lenis = null
  }

  onBeforeUnmount(destroy)

  return { mount, goTo, active, count }
}
