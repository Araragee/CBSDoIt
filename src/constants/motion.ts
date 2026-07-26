/**
 * One place for the motion personality. Everything overshoots a little — nothing
 * eases politely to a stop. Change these and the whole thing changes mood.
 */
export const EASE = {
  /** Entrances: overshoot, settle back. */
  pop: 'back.out(1.7)',
  /** Stickers and small things: snappier overshoot. */
  snap: 'back.out(2.6)',
  /** Rubber. Use sparingly or it reads as broken. */
  wobble: 'elastic.out(1, 0.5)',
  /** Exits and camera moves — still needs to feel deliberate. */
  settle: 'power3.out',
  /** Long transits (photo to corner, focus push-in). */
  travel: 'power3.inOut',
} as const
