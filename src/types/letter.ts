export interface Letter {
  name: string
  /** The shot the particles resolve into — same as `photos[0]`. */
  soloPhoto: string
  /** One per letter slide, alternating sides down the page. */
  photos: string[]
  groupPhoto: string
  /** Their face in the group photo, normalized 0–1 from the top-left. */
  face: [number, number]
  /** Title-card subtitle. Empty string when none is set. */
  episodeTitle: string
  /** One entry per scroll slide. */
  parts: string[]
  closing: string
}

export type Stage = 'gate' | 'intro' | 'group' | 'solo' | 'letter' | 'finale'
