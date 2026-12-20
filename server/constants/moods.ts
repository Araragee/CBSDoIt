/**
 * Picks a weather/ambiance for each letter from what it actually says.
 *
 * Every mood has a small lexicon (English + Taglish). The letter is scored
 * against each one; a clear winner becomes that person's ambiance. Letters
 * with no clear signal (or still-placeholder letters) are spread across
 * whichever moods are least used, so nobody's page looks like the next
 * person's.
 *
 * The ids here MUST match `MOODS` in src/constants/moods.ts — that file owns
 * the colours and weather, this one only decides which applies.
 */

export const MOOD_IDS = [
  'sunrise',
  'rain',
  'starlight',
  'blossom',
  'autumn',
  'fireflies',
  'snow',
  'ocean',
] as const;

export type MoodId = (typeof MOOD_IDS)[number];

export function isMoodId(value: unknown): value is MoodId {
  return typeof value === 'string' && (MOOD_IDS as readonly string[]).includes(value);
}

/**
 * Stems, matched against the start of each word ("rememb" catches remember,
 * remembering, remembered). Keep them specific enough not to fire on filler.
 */
const LEXICON: Record<MoodId, string[]> = {
  // Hope, fresh starts, rooting for them.
  sunrise: [
    'hope', 'new', 'start', 'begin', 'future', 'grow', 'bright', 'proud', 'luck',
    'believe', 'chase', 'goal', 'next', 'ahead', 'promot', 'success', 'achiev',
    'kaya', 'laban', 'galing', 'go for', 'congrat', 'morning', 'sun',
  ],
  // Hard seasons, apologies, missing someone.
  rain: [
    'sorry', 'miss', 'hard', 'tough', 'cry', 'tear', 'alone', 'lonel', 'difficult',
    'struggl', 'pain', 'sad', 'heavy', 'storm', 'rain', 'hurt', 'regret', 'lost',
    'pasensya', 'patawad', 'lungkot', 'iyak', 'mahirap', 'sakit',
  ],
  // Dreams, wonder, late nights.
  starlight: [
    'dream', 'wish', 'star', 'night', 'sky', 'moon', 'wonder', 'magic', 'shine',
    'universe', 'imagin', 'someday', 'late', 'midnight', 'pangarap', 'bituin',
    'gabi', 'buwan', 'puyat', 'noche buena', 'parol', 'simbang gabi',
  ],
  // Sweetness, kindness, care.
  blossom: [
    'sweet', 'kind', 'care', 'love', 'heart', 'gentle', 'soft', 'smile', 'friend',
    'bloom', 'flower', 'pretty', 'beautiful', 'cute', 'mahal', 'bait', 'ganda',
    'ngiti', 'tamis', 'lambing', 'alaga',
  ],
  // Memories, nostalgia, the old days.
  autumn: [
    'rememb', 'memor', 'nostalg', 'back then', 'laugh', 'old', 'years', 'first',
    'used to', 'those days', 'since', 'ago', 'time flies', 'dati', 'naaalala',
    'alaala', 'noon', 'tawa', 'kwento', 'story', 'stories',
  ],
  // Calm, steadiness, rest.
  fireflies: [
    'calm', 'peace', 'steady', 'quiet', 'patien', 'rest', 'breath', 'slow',
    'safe', 'still', 'gentle', 'grounded', 'reliab', 'always there', 'pahinga',
    'tahimik', 'kalma', 'chill', 'relax',
  ],
  // Warmth, home, gratitude.
  snow: [
    'warm', 'hug', 'cozy', 'home', 'family', 'thank', 'grateful', 'comfort',
    'blanket', 'coffee', 'tea', 'holiday', 'yakap', 'bahay',
    'pamilya', 'salamat', 'init', 'kape', 'hot choco', 'tsokolate', 'regalo', 'gift',
  ],
  // Adventure, fun, chaos, energy.
  ocean: [
    'adventur', 'travel', 'fun', 'crazy', 'wild', 'free', 'energy', 'chaos',
    'trip', 'beach', 'sea', 'ocean', 'wave', 'explore', 'jump', 'loud', 'party',
    'gala', 'kulit', 'lakas', 'ingay', 'saya', 'biyahe', 'dagat',
  ],
};

/** A letter needs at least this many hits, and to beat the runner-up, to count. */
const MIN_SCORE = 2;

function normalize(text: string): string {
  return ` ${text.toLowerCase().replace(/[^a-zÀ-ɏ\s']/g, ' ').replace(/\s+/g, ' ')} `;
}

function score(text: string, stems: string[]): number {
  let total = 0;
  for (const stem of stems) {
    // Word-start match; multi-word stems match as phrases.
    const re = new RegExp(`\\s${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g');
    total += text.match(re)?.length ?? 0;
  }
  return total;
}

/** The strongest mood in `text`, or null when nothing clearly wins. */
export function detectMood(text: string): MoodId | null {
  const clean = normalize(text);
  const ranked = MOOD_IDS.map((id) => ({ id, s: score(clean, LEXICON[id]) })).sort(
    (a, b) => b.s - a.s
  );
  const [top, next] = ranked;
  if (top.s < MIN_SCORE || top.s === next.s) return null;
  return top.id;
}

/** Stable 0–1 from a string. Drives the per-person variation inside a mood. */
export function seedOf(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export type MoodSource = 'override' | 'letter' | 'balanced';

export interface MoodPick {
  mood: MoodId;
  seed: number;
  source: MoodSource;
}

interface Candidate {
  slug: string;
  override?: MoodId;
  text: string;
}

/**
 * Decide everyone at once so the fallback can balance across the whole group.
 * Order: explicit overrides, then letters that clearly say something, then
 * everyone else onto the least-used mood (ties broken by their seed, so the
 * result is stable across restarts).
 */
export function assignMoods(candidates: Candidate[]): Map<string, MoodPick> {
  const picks = new Map<string, MoodPick>();
  const used = new Map<MoodId, number>(MOOD_IDS.map((id) => [id, 0]));
  const take = (slug: string, mood: MoodId, source: MoodSource) => {
    picks.set(slug, { mood, seed: seedOf(slug), source });
    used.set(mood, used.get(mood)! + 1);
  };

  const undecided: Candidate[] = [];
  for (const c of candidates) {
    if (c.override) take(c.slug, c.override, 'override');
  }
  for (const c of candidates) {
    if (c.override) continue;
    const detected = detectMood(c.text);
    if (detected) take(c.slug, detected, 'letter');
    else undecided.push(c);
  }

  undecided.sort((a, b) => seedOf(a.slug) - seedOf(b.slug));
  for (const c of undecided) {
    const seed = seedOf(c.slug);
    // Rotate the starting point by seed so ties don't all land on 'sunrise'.
    const offset = Math.floor(seed * MOOD_IDS.length);
    let best: MoodId = MOOD_IDS[offset];
    for (let i = 0; i < MOOD_IDS.length; i++) {
      const id = MOOD_IDS[(offset + i) % MOOD_IDS.length];
      if (used.get(id)! < used.get(best)!) best = id;
    }
    take(c.slug, best, 'balanced');
  }
  return picks;
}
