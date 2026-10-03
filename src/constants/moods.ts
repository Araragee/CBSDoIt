/**
 * The look of each ambiance. Ids MUST match MOOD_IDS in
 * server/constants/moods.ts — the server decides which one a letter gets,
 * this file decides what it looks like.
 *
 * Colours are hex; the sky shader and the CSS both read from here, so the
 * page and the weather always agree.
 */

export type MoodId =
  | 'sunrise'
  | 'rain'
  | 'starlight'
  | 'blossom'
  | 'autumn'
  | 'fireflies'
  | 'snow'
  | 'ocean'

/** What falls, floats, or glows in front of the sky. */
export type WeatherKind =
  | 'motes' // warm dust in sunlight
  | 'rain' // thin streaks
  | 'stars' // fixed twinkles + the odd shooting star
  | 'petals' // tumbling ellipses
  | 'leaves' // bigger, slower, spinning
  | 'fireflies' // wandering glows that pulse
  | 'snow' // soft round flakes
  | 'bubbles' // rising rings

export interface Mood {
  id: MoodId
  /** Shown softly on the title card — "a rainy-day letter". */
  label: string
  sky: {
    top: string
    bottom: string
    /** Sun / moon / lamp glow. */
    glow: string
    /** 0–1 where the glow sits vertically (0 = bottom). */
    glowY: number
    /** How much drifting mist/cloud the sky carries. */
    mist: number
  }
  weather: {
    kind: WeatherKind
    /** Particles on desktop; phones get about half. */
    count: number
    size: number
    /** World units per second, downward (negative = rises). */
    fall: number
    /** Sideways drift. Sign flips per person via seed. */
    wind: number
    /** Sway amplitude. */
    sway: number
    colors: [string, string]
    /** Bloom strength — glows want more, rain wants almost none. */
    bloom: number
  }
  ui: {
    /** Buttons, rules, kicker text. */
    accent: string
    /** Text on top of accent (button labels). */
    onAccent: string
    /** Body text on the paper card. */
    ink: string
    /** Secondary text. */
    muted: string
    /** The letter card behind the words. */
    paper: string
    paperEdge: string
    /** Brush swash behind the name. */
    brush: string
  }
  /** Tint for the portrait's falling petals so they belong to the weather. */
  petalTint: [string, string]
}

export const MOODS: Record<MoodId, Mood> = {
  sunrise: {
    id: 'sunrise',
    label: 'a golden-morning letter',
    sky: { top: '#f7b58a', bottom: '#ffe9c7', glow: '#fff1b8', glowY: 0.32, mist: 0.35 },
    weather: {
      kind: 'motes',
      count: 900,
      size: 1.1,
      fall: -0.05,
      wind: 0.08,
      sway: 0.25,
      colors: ['#fff4cf', '#ffc86b'],
      bloom: 1.1,
    },
    ui: {
      accent: '#d9622b',
      onAccent: '#fffaf2',
      ink: '#4a2a17',
      muted: '#8a5a3c',
      paper: 'rgba(255, 248, 236, 0.82)',
      paperEdge: 'rgba(217, 98, 43, 0.22)',
      brush: '#ffb36b',
    },
    petalTint: ['#ffd29a', '#fff3dc'],
  },
  rain: {
    id: 'rain',
    label: 'a rainy-window letter',
    sky: { top: '#1d2a3a', bottom: '#41566e', glow: '#9fb8cf', glowY: 0.78, mist: 0.8 },
    weather: {
      kind: 'rain',
      count: 2200,
      size: 1,
      fall: 5.5,
      wind: 0.6,
      sway: 0,
      colors: ['#b9d0e6', '#e3eef8'],
      bloom: 0.25,
    },
    ui: {
      accent: '#8fc1e8',
      onAccent: '#0f1b28',
      ink: '#e6eef6',
      muted: '#9fb2c6',
      paper: 'rgba(18, 28, 40, 0.62)',
      paperEdge: 'rgba(143, 193, 232, 0.22)',
      brush: '#355575',
    },
    petalTint: ['#a9c6e0', '#e6f0fa'],
  },
  starlight: {
    id: 'starlight',
    label: 'a starry-night letter',
    sky: { top: '#070a24', bottom: '#2a1e5c', glow: '#c9b8ff', glowY: 0.86, mist: 0.25 },
    weather: {
      kind: 'stars',
      count: 1600,
      size: 1,
      fall: 0,
      wind: 0.01,
      sway: 0,
      colors: ['#ffffff', '#cfc2ff'],
      bloom: 1.6,
    },
    ui: {
      accent: '#f3d77a',
      onAccent: '#14102e',
      ink: '#eeeaff',
      muted: '#aaa3d6',
      paper: 'rgba(14, 12, 40, 0.6)',
      paperEdge: 'rgba(243, 215, 122, 0.22)',
      brush: '#4b3a99',
    },
    petalTint: ['#f3d77a', '#e8e2ff'],
  },
  blossom: {
    id: 'blossom',
    label: 'a spring-blossom letter',
    sky: { top: '#f9c6d6', bottom: '#fff1ec', glow: '#ffffff', glowY: 0.7, mist: 0.4 },
    weather: {
      kind: 'petals',
      count: 420,
      size: 1.4,
      fall: 0.35,
      wind: 0.25,
      sway: 0.7,
      colors: ['#ff9fbd', '#ffe1ea'],
      bloom: 0.5,
    },
    ui: {
      accent: '#d64f7d',
      onAccent: '#fff7fa',
      ink: '#4b1f2f',
      muted: '#93596f',
      paper: 'rgba(255, 247, 250, 0.84)',
      paperEdge: 'rgba(214, 79, 125, 0.2)',
      brush: '#ffb3c9',
    },
    petalTint: ['#ff9fbd', '#ffe8ef'],
  },
  autumn: {
    id: 'autumn',
    label: 'an autumn-afternoon letter',
    sky: { top: '#7a3b1f', bottom: '#e8a25c', glow: '#ffd38a', glowY: 0.22, mist: 0.5 },
    weather: {
      kind: 'leaves',
      count: 220,
      size: 1.7,
      fall: 0.45,
      wind: 0.45,
      sway: 0.9,
      colors: ['#e0662b', '#f2b84b'],
      bloom: 0.45,
    },
    ui: {
      accent: '#ffcf7a',
      onAccent: '#3a1a0b',
      ink: '#fff2e0',
      muted: '#f0c9a0',
      paper: 'rgba(60, 26, 12, 0.6)',
      paperEdge: 'rgba(255, 207, 122, 0.25)',
      brush: '#b4521f',
    },
    petalTint: ['#e98a3a', '#f6cf73'],
  },
  fireflies: {
    id: 'fireflies',
    label: 'a firefly-dusk letter',
    sky: { top: '#06140f', bottom: '#1f3a2b', glow: '#b8e07a', glowY: 0.12, mist: 0.55 },
    weather: {
      kind: 'fireflies',
      count: 260,
      size: 1.3,
      fall: 0,
      wind: 0.04,
      sway: 0.6,
      colors: ['#e9ff8a', '#ffd86b'],
      bloom: 2.2,
    },
    ui: {
      accent: '#d9f27a',
      onAccent: '#0b1f15',
      ink: '#eaf5e6',
      muted: '#a6c4a8',
      paper: 'rgba(8, 26, 18, 0.6)',
      paperEdge: 'rgba(217, 242, 122, 0.2)',
      brush: '#2f5a3b',
    },
    petalTint: ['#e9ff8a', '#fff2b0'],
  },
  snow: {
    id: 'snow',
    label: 'a cozy-snowfall letter',
    sky: { top: '#3b4a6b', bottom: '#c9d3e6', glow: '#ffd9a8', glowY: 0.18, mist: 0.6 },
    weather: {
      kind: 'snow',
      count: 1100,
      size: 1.2,
      fall: 0.55,
      wind: 0.2,
      sway: 0.35,
      colors: ['#ffffff', '#e6eeff'],
      bloom: 0.55,
    },
    ui: {
      accent: '#ffb877',
      onAccent: '#2a1c12',
      ink: '#2b3247',
      muted: '#5e6782',
      paper: 'rgba(250, 251, 255, 0.84)',
      paperEdge: 'rgba(255, 184, 119, 0.35)',
      brush: '#ffd2a6',
    },
    petalTint: ['#ffffff', '#ffe3c4'],
  },
  ocean: {
    id: 'ocean',
    label: 'a sea-breeze letter',
    sky: { top: '#0b4f6c', bottom: '#5ed1c6', glow: '#e9fffb', glowY: 0.9, mist: 0.3 },
    weather: {
      kind: 'bubbles',
      count: 360,
      size: 1.5,
      fall: -0.4,
      wind: 0.15,
      sway: 0.4,
      colors: ['#e9fffb', '#9df2e6'],
      bloom: 0.8,
    },
    ui: {
      accent: '#ffe066',
      onAccent: '#073246',
      ink: '#effffd',
      muted: '#b4ebe5',
      paper: 'rgba(5, 52, 72, 0.55)',
      paperEdge: 'rgba(255, 224, 102, 0.28)',
      brush: '#138a9c',
    },
    petalTint: ['#ffe066', '#e9fffb'],
  },
}

/** Before a code is entered: a soft, neutral evening that suits any letter. */
export const GATE_MOOD: MoodId = 'fireflies'

export function moodOf(id: string | undefined): Mood {
  return (id && id in MOODS ? MOODS[id as MoodId] : MOODS[GATE_MOOD])
}

/** Push the UI palette into CSS custom properties on <html>. */
export function applyMoodVars(mood: Mood) {
  const root = document.documentElement.style
  root.setProperty('--accent', mood.ui.accent)
  root.setProperty('--on-accent', mood.ui.onAccent)
  root.setProperty('--ink', mood.ui.ink)
  root.setProperty('--muted', mood.ui.muted)
  root.setProperty('--paper', mood.ui.paper)
  root.setProperty('--paper-edge', mood.ui.paperEdge)
  root.setProperty('--brush', mood.ui.brush)
  root.setProperty('--sky-top', mood.sky.top)
  root.setProperty('--sky-bottom', mood.sky.bottom)
}
