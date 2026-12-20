/**
 * The look of each ambiance — all of them Christmas scenes now. Ids MUST match
 * MOOD_IDS in server/constants/moods.ts: the server decides which one a letter
 * gets from what it says, this file decides what it looks like. The ids kept
 * their original names so the detector didn't have to change; what each one
 * *is* now:
 *
 *   sunrise   → Christmas Morning     (hope, new starts)
 *   rain      → Silent Night          (hard seasons, missing someone)
 *   starlight → Starry Noche Buena    (dreams, wishes)
 *   blossom   → Peppermint & Sugarplum (sweetness, kindness)
 *   autumn    → Fireside              (memories, old stories)
 *   fireflies → Fairy Lights          (calm, steadiness)
 *   snow      → Cozy Cabin            (warmth, home, thank you)
 *   ocean     → Northern Lights       (adventure, fun)
 *
 * Colours are hex; the sky shader and the CSS both read from here, so the page
 * and the scene always agree.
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

/** What falls, rises, or glows in front of the sky. */
export type WeatherKind =
  | 'motes' // warm glints drifting up through window light
  | 'snow' // soft round flakes
  | 'stars' // fixed twinkles high in the sky
  | 'glitter' // four-point sparkles drifting down
  | 'embers' // flickering sparks rising off a fire
  | 'bokeh' // out-of-focus fairy lights

export interface Mood {
  id: MoodId
  /** Shown softly on the title card — "a silent-night letter". */
  label: string
  sky: {
    top: string
    bottom: string
    /** Sun / moon / hearth glow. */
    glow: string
    /** 0–1 where the glow sits vertically (0 = bottom). */
    glowY: number
    /** How much drifting mist the sky carries. */
    mist: number
    /** Pine tree-line silhouette colour. */
    trees: string
    /** Snow on the ground in front of the trees. */
    ground: string
    /** 0–1 northern-lights curtains. */
    aurora: number
    /** 0–1 four-point flare on the glow — a guiding star. */
    star: number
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
    colors: [string, string, string]
    /** Bloom strength — lights want more, snow wants almost none. */
    bloom: number
  }
  ui: {
    /** Buttons, stamps, kicker text. */
    accent: string
    /** Text on top of accent (button labels). */
    onAccent: string
    /** Text straight on the sky. */
    ink: string
    /** Secondary text on the sky. */
    muted: string
    /** Brush swash behind the name — deep, so gold foil reads on it. */
    brush: string
    /** Wax seal and stamp colour. */
    seal: string
    /** Washi tape stripes on the photos. */
    tape: [string, string]
  }
  /** Tint for the portrait's falling flakes so they belong to the scene. */
  petalTint: [string, string]
}

export const MOODS: Record<MoodId, Mood> = {
  sunrise: {
    id: 'sunrise',
    label: 'a Christmas-morning letter',
    sky: {
      top: '#f2c2a0',
      bottom: '#fff4e2',
      glow: '#fff4cf',
      glowY: 0.64,
      mist: 0.3,
      trees: '#7f9488',
      ground: '#fffaf2',
      aurora: 0,
      star: 0,
    },
    weather: {
      kind: 'motes',
      count: 700,
      size: 1.1,
      fall: -0.06,
      wind: 0.06,
      sway: 0.25,
      colors: ['#fff1c1', '#ffd27a', '#ffffff'],
      bloom: 1.2,
    },
    ui: {
      accent: '#b3262f',
      onAccent: '#fff8ef',
      ink: '#4a2716',
      muted: '#86553a',
      brush: '#b3262f',
      seal: '#9e1b28',
      tape: ['#c8323b', '#fff6ea'],
    },
    petalTint: ['#fff4d6', '#ffd27a'],
  },
  rain: {
    id: 'rain',
    label: 'a silent-night letter',
    sky: {
      top: '#050a1c',
      bottom: '#1d2f52',
      glow: '#dfe8ff',
      glowY: 0.8,
      mist: 0.18,
      trees: '#040915',
      ground: '#8a9cbd',
      aurora: 0,
      star: 0,
    },
    weather: {
      kind: 'snow',
      count: 900,
      size: 1.5,
      fall: 0.32,
      wind: 0.1,
      sway: 0.4,
      colors: ['#ffffff', '#e3ebff', '#f6f8ff'],
      bloom: 0.5,
    },
    ui: {
      accent: '#e9c46a',
      onAccent: '#1a1407',
      ink: '#eef2ff',
      muted: '#aab7d6',
      brush: '#1f3a6b',
      seal: '#8e1c2a',
      tape: ['#e9c46a', '#fdf8ea'],
    },
    petalTint: ['#ffffff', '#dfe8ff'],
  },
  starlight: {
    id: 'starlight',
    label: 'a starry Noche Buena letter',
    sky: {
      top: '#090624',
      bottom: '#382363',
      glow: '#ffe9a8',
      glowY: 0.86,
      mist: 0.18,
      trees: '#0a0820',
      ground: '#5a4d86',
      aurora: 0,
      star: 1,
    },
    weather: {
      kind: 'stars',
      count: 1400,
      size: 1,
      fall: 0,
      wind: 0.01,
      sway: 0,
      colors: ['#ffffff', '#ffe9a8', '#cfc2ff'],
      bloom: 1.6,
    },
    ui: {
      accent: '#f3d77a',
      onAccent: '#14102e',
      ink: '#f2eeff',
      muted: '#b5addb',
      brush: '#4b2a8a',
      seal: '#7a1f3d',
      tape: ['#f3d77a', '#efe9ff'],
    },
    petalTint: ['#ffe9a8', '#ffffff'],
  },
  blossom: {
    id: 'blossom',
    label: 'a peppermint & sugarplum letter',
    sky: {
      top: '#f3b3c3',
      bottom: '#fff2ef',
      glow: '#ffffff',
      glowY: 0.7,
      mist: 0.35,
      trees: '#a8566f',
      ground: '#fff7f7',
      aurora: 0,
      star: 0,
    },
    weather: {
      kind: 'glitter',
      count: 420,
      size: 1.4,
      fall: 0.22,
      wind: 0.12,
      sway: 0.35,
      colors: ['#ffffff', '#e2394f', '#ffd1dc'],
      bloom: 0.9,
    },
    ui: {
      accent: '#c8243f',
      onAccent: '#ffffff',
      ink: '#4b1f2f',
      muted: '#8f5068',
      brush: '#c8243f',
      seal: '#a51c35',
      tape: ['#d8283f', '#ffffff'],
    },
    petalTint: ['#ffffff', '#ff9fb2'],
  },
  autumn: {
    id: 'autumn',
    label: 'a fireside letter',
    sky: {
      top: '#170805',
      bottom: '#5f2410',
      glow: '#ffae45',
      glowY: 0.08,
      mist: 0.25,
      trees: '#110503',
      ground: '#3a1a0c',
      aurora: 0,
      star: 0,
    },
    weather: {
      kind: 'embers',
      count: 260,
      size: 1.1,
      fall: -0.45,
      wind: 0.08,
      sway: 0.3,
      colors: ['#ffb347', '#ff6a2b', '#ffe08a'],
      bloom: 2,
    },
    ui: {
      accent: '#ffc46b',
      onAccent: '#2a1206',
      ink: '#fff0dc',
      muted: '#e8b98a',
      brush: '#7a1d12',
      seal: '#8a1a1a',
      tape: ['#ffc46b', '#7a1d12'],
    },
    petalTint: ['#ffc46b', '#ff8a3d'],
  },
  fireflies: {
    id: 'fireflies',
    label: 'a fairy-lights letter',
    sky: {
      top: '#03120b',
      bottom: '#123524',
      glow: '#ffe7a3',
      glowY: 0.22,
      mist: 0.3,
      trees: '#020906',
      ground: '#25463a',
      aurora: 0,
      star: 0,
    },
    weather: {
      kind: 'bokeh',
      count: 110,
      size: 1,
      fall: 0.02,
      wind: 0.03,
      sway: 0.5,
      colors: ['#ffd36b', '#ff5a5a', '#7ee08a'],
      bloom: 1.6,
    },
    ui: {
      accent: '#ffd36b',
      onAccent: '#0b1f15',
      ink: '#eef7ea',
      muted: '#a9c8ad',
      brush: '#1f5a3a',
      seal: '#9e1b28',
      tape: ['#c8323b', '#2f7a4f'],
    },
    petalTint: ['#ffd36b', '#ffffff'],
  },
  snow: {
    id: 'snow',
    label: 'a cozy-cabin letter',
    sky: {
      top: '#6f82a8',
      bottom: '#e4eaf5',
      glow: '#ffd9a8',
      glowY: 0.3,
      mist: 0.5,
      trees: '#1e2a3f',
      ground: '#f6f9fd',
      aurora: 0,
      star: 0,
    },
    weather: {
      kind: 'snow',
      count: 1100,
      size: 1.15,
      fall: 0.5,
      wind: 0.2,
      sway: 0.35,
      colors: ['#ffffff', '#eef3ff', '#ffffff'],
      bloom: 0.4,
    },
    ui: {
      accent: '#b3262f',
      onAccent: '#fff8ef',
      ink: '#1f2b44',
      muted: '#4f5a78',
      brush: '#2f4a6d',
      seal: '#9e1b28',
      tape: ['#b3262f', '#ffffff'],
    },
    petalTint: ['#ffffff', '#ffe3c4'],
  },
  ocean: {
    id: 'ocean',
    label: 'a northern-lights letter',
    sky: {
      top: '#020818',
      bottom: '#0b2a3a',
      glow: '#7dffd1',
      glowY: 0.92,
      mist: 0.12,
      trees: '#01050c',
      ground: '#6d8ea3',
      aurora: 1,
      star: 0,
    },
    weather: {
      kind: 'snow',
      count: 380,
      size: 0.9,
      fall: 0.22,
      wind: 0.12,
      sway: 0.3,
      colors: ['#ffffff', '#dffff6', '#ffffff'],
      bloom: 0.6,
    },
    ui: {
      accent: '#7dffd1',
      onAccent: '#032a22',
      ink: '#e9fffa',
      muted: '#9fd6c8',
      brush: '#0f4f5c',
      seal: '#7a1f3d',
      tape: ['#7dffd1', '#0f4f5c'],
    },
    petalTint: ['#ffffff', '#7dffd1'],
  },
}

/** Before a code is entered: a silent, snowy night that suits any letter. */
export const GATE_MOOD: MoodId = 'rain'

export function moodOf(id: string | undefined): Mood {
  return id && id in MOODS ? MOODS[id as MoodId] : MOODS[GATE_MOOD]
}

/** Push the UI palette into CSS custom properties on <html>. */
export function applyMoodVars(mood: Mood) {
  const root = document.documentElement.style
  root.setProperty('--accent', mood.ui.accent)
  root.setProperty('--on-accent', mood.ui.onAccent)
  root.setProperty('--ink', mood.ui.ink)
  root.setProperty('--muted', mood.ui.muted)
  root.setProperty('--brush', mood.ui.brush)
  root.setProperty('--seal', mood.ui.seal)
  root.setProperty('--tape-a', mood.ui.tape[0])
  root.setProperty('--tape-b', mood.ui.tape[1])
  root.setProperty('--sky-top', mood.sky.top)
  root.setProperty('--sky-bottom', mood.sky.bottom)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mood.sky.top)
}
