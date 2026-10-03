import type { MoodId } from './constants/moods.js';

export interface LetterResponse {
  name: string;
  /** The shot the particles resolve into — same as `photos[0]`. */
  soloPhoto: string;
  /** One per letter slide, alternating sides down the page. */
  photos: string[];
  groupPhoto: string;
  /** Their face in the group photo, normalized 0–1 from the top-left. */
  face: [number, number];
  /** Title-card subtitle. Empty string when none is set. */
  episodeTitle: string;
  /** One entry per scroll slide. */
  parts: string[];
  closing: string;
  /** Weather/ambiance for their page, picked from what the letter says. */
  ambiance: {
    mood: MoodId;
    /** 0–1, stable per person — varies hue, wind, light inside the mood. */
    seed: number;
  };
}

export interface ApiStatusResponse {
  status: 'online' | 'degraded' | 'offline';
  serverTime: string;
  version: string;
  memoryUsageMb: number;
}
