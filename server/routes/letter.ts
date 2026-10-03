import { Router, Request, Response } from 'express';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  CLOSING_LINE,
  DEFAULT_FACE,
  GROUP_PHOTO,
  RECIPIENTS,
  findByCode,
} from '../constants/recipients.js';
import { assignMoods, type MoodPick } from '../constants/moods.js';
import { LetterResponse } from '../types.js';

const router = Router();

// Resolved from cwd because tsc doesn't copy .md into dist-server.
// ponytail: run the server from the repo root; move to an asset copy step if that changes.
const LETTERS_DIR = path.join(process.cwd(), 'server', 'constants', 'letters');

/** Brute-force guard: codes are short, so cap attempts per IP. */
const WINDOW_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 15;
const attempts = new Map<string, { count: number; resetAt: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now > entry.resetAt) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}

function readRaw(slug: string): string {
  return readFileSync(path.join(LETTERS_DIR, `${slug}.md`), 'utf8');
}

/** Split on `---` lines into slides. */
function readParts(slug: string): string[] {
  return readRaw(slug)
    .split(/^\s*---\s*$/m)
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * Decided across everyone at once so the fallback can keep pages distinct.
 * Re-read per unlock — 30-odd small files — so edited letters take effect
 * without a restart.
 */
function moodFor(slug: string): MoodPick {
  const picks = assignMoods(
    RECIPIENTS.map((r) => {
      let text = '';
      try {
        text = readRaw(r.slug);
      } catch {
        // Missing letter: falls through to the balanced pick.
      }
      return { slug: r.slug, override: r.mood, text };
    })
  );
  return picks.get(slug)!;
}

// POST /api/letter/unlock  { code }
router.post('/unlock', (req: Request, res: Response) => {
  const ip = req.ip ?? 'unknown';
  if (rateLimited(ip)) {
    res.status(429).json({ success: false, error: 'Too many tries. Wait a few minutes.' });
    return;
  }

  const { code } = req.body ?? {};
  if (typeof code !== 'string' || !code.trim()) {
    res.status(400).json({ success: false, error: 'Enter your code.' });
    return;
  }

  const recipient = findByCode(code);
  if (!recipient) {
    res.status(404).json({ success: false, error: "That code doesn't open anything." });
    return;
  }

  let parts: string[];
  try {
    parts = readParts(recipient.slug);
  } catch {
    res.status(500).json({ success: false, error: 'Letter is missing. Tell Dave.' });
    return;
  }

  // Three shots per person: -1 is what the particles reform into, then one per
  // letter slide. Slides wrap around if a letter has more parts than photos.
  const photos = [1, 2, 3].map((n) => `/images/solo/${recipient.slug}-${n}.jpg`);

  const { mood, seed } = moodFor(recipient.slug);

  const letter: LetterResponse = {
    name: recipient.name,
    soloPhoto: photos[0],
    photos,
    groupPhoto: GROUP_PHOTO,
    face: recipient.face ?? DEFAULT_FACE,
    episodeTitle: recipient.episodeTitle ?? '',
    parts,
    closing: recipient.closing ?? CLOSING_LINE,
    ambiance: { mood, seed },
  };

  res.json({ success: true, letter });
});

export default router;
