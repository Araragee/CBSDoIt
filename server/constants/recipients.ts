/**
 * Recipient registry. Lives server-side ONLY — codes and letters must never be
 * bundled into the client, otherwise anyone could read everyone's letter.
 *
 * To add someone: give them a unique random `code`, add a matching
 * `server/constants/letters/<slug>.md`, and drop `public/images/solo/<slug>.jpg`.
 */

import type { MoodId } from './moods.js';

export interface Recipient {
  /** Unique unlock code. Compared case-insensitively, dashes/spaces ignored. */
  code: string;
  /** Letter file name + solo photo file name. */
  slug: string;
  /** Shown in the intro and at the top of their letter. */
  name: string;
  /**
   * Where their face sits in the group photo, normalized 0–1 from the top-left.
   * The shot pushes in on this point before it shatters. Get the numbers by
   * running the dev server and opening /tools/face-picker.html.
   */
  face?: [number, number];
  /**
   * Subtitle on the title card, drama-episode style — "The one who always
   * brings pasalubong". Leave it out and the card shows just their name.
   */
  episodeTitle?: string;
  /** Optional per-person override for the final one-liner. */
  closing?: string;
  /**
   * Force a weather/ambiance instead of letting the letter decide. One of
   * sunrise, rain, starlight, blossom, autumn, fireflies, snow, ocean
   * (see server/constants/moods.ts).
   */
  mood?: MoodId;
}

/** Group shot everyone starts and ends on. Built with tools/collage.html. */
export const GROUP_PHOTO = '/images/group.png';

/** Final one-liner under the group photo. */
export const CLOSING_LINE = 'Keep moving forward';

/** Used until a `face` is filled in — slightly above center, where faces live. */
export const DEFAULT_FACE: [number, number] = [0.5, 0.42];

export const RECIPIENTS: Recipient[] = [
  { code: 'P4JY-6GWN', slug: 'joan', name: 'Joan' },
  { code: '4Q9Q-9DJG', slug: 'phong', name: 'Phong' },
  { code: 'TJ9K-XJPF', slug: 'diana', name: 'Diana' },
  { code: 'PR6X-TJPY', slug: 'dodie', name: 'Dodie' },
  { code: 'YNMG-9336', slug: 'sha', name: 'Sha' },
  { code: 'R9EG-T3YN', slug: 'barron', name: 'Barron' },
  { code: 'FNEG-ACHY', slug: 'aila', name: 'Aila' },
  { code: '46VM-QVLL', slug: 'jasmin', name: 'Jasmin' },
  { code: 'XC7X-94WT', slug: 'lea', name: 'Lea' },
  { code: 'TXGY-4VVM', slug: 'arlyn', name: 'Arlyn' },
  { code: '3W3T-MRNH', slug: 'keziah', name: 'Keziah' },
  { code: 'CRPW-4GKL', slug: 'raven', name: 'Raven' },
  { code: 'R3HY-RU4L', slug: 'riza', name: 'Riza' },
  { code: 'FPWQ-WWVP', slug: 'czar', name: 'Czar' },
  { code: 'MX3Q-X6RT', slug: 'joanna', name: 'Joanna' },
  { code: 'JYFW-RLJR', slug: 'annelyn', name: 'Annelyn' },
  { code: 'RPCP-LUXH', slug: 'lawton', name: 'Lawton' },
  { code: 'HG7F-ULAC', slug: 'mark', name: 'Mark' },
  { code: 'YL3W-7DXE', slug: 'bhas', name: 'Bhas' },
  { code: 'DHCN-MJFG', slug: 'roy', name: 'Roy' },
  { code: 'H7AJ-A64R', slug: 'nerie', name: 'Nerie' },
  { code: 'YEDN-YNA4', slug: 'evette', name: 'Evette' },
  { code: 'G3LT-JEKW', slug: 'franz', name: 'Franz' },
  { code: 'L7RT-AGKX', slug: 'jet', name: 'Jet' },
  { code: 'D76D-EAVX', slug: 'ella', name: 'Ella' },
  { code: 'FTU6-KKLK', slug: 'fritz', name: 'Fritz' },
  { code: 'KEF4-HQ37', slug: 'charles', name: 'Charles' },
  { code: 'XACP-4QWA', slug: 'josh', name: 'Josh' },
  { code: 'LMWU-RH3P', slug: 'jano', name: 'Jano' },
  { code: '34LH-7ULJ', slug: 'alles', name: 'Alles' },
  { code: 'F9FK-YN9R', slug: 'pat', name: 'Pat' },
];

/** Normalize so "p4jy 6gwn" and "P4JY-6GWN" both unlock. */
export function normalizeCode(raw: string): string {
  return raw.replace(/[\s-]/g, '').toUpperCase();
}

export function findByCode(raw: string): Recipient | undefined {
  const key = normalizeCode(raw);
  return RECIPIENTS.find((r) => normalizeCode(r.code) === key);
}
