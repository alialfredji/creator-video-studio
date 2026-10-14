import { Take, Word } from '../lib';
import brandDealTake from '../brand-deal/take.json';

/**
 * "Stay consistent" (MS-818): the script Mustafa sent on 2026-10-11, before
 * recording it. Until his take is ingested, the film runs on a stand-in take:
 * these words with estimated timings, over the brand-deal recording (muted) so
 * the window has a face in it. When the real take lands, `npm run take` writes
 * take.json and Film.tsx switches to it; every beat re-times to his words.
 */
export const SCRIPT = [
  'You can be good at creating content and still hate what it takes to stay consistent.',
  'You find an idea, film it, post it, reply to everyone, check the numbers — and tomorrow you start all over again.',
  "That's why I built Mysocial.",
  'Connect your social accounts, and it helps you understand what worked, what your audience actually cares about, and what to make next.',
  'Search Mysocial: Social Intelligence on the App Store, connect your accounts, and stop starting from zero every morning.',
].join(' ');

/**
 * Estimated word timings for a script: each word takes 110 ms plus 52 ms per
 * letter (about 180 wpm while speaking, his brand-deal take ran 143 wpm with
 * pauses), a comma adds 160 ms, a full stop, colon or dash 360 ms. A dash
 * standing alone is a pause, not a word. Times are a guess; the real take
 * replaces them.
 */
export const estimateWords = (script: string, { leadMs = 250, pace = 1 } = {}): Word[] => {
  const out: Word[] = [];
  let t = leadMs;
  for (const raw of script.split(/\s+/).filter(Boolean)) {
    if (raw === '—' || raw === '-') {
      t += 360 * pace;
      continue;
    }
    const letters = raw.replace(/[^A-Za-z0-9']/g, '').length;
    const ms = (110 + 52 * letters) * pace;
    out.push({ text: raw, startMs: Math.round(t), endMs: Math.round(t + ms) });
    t += ms;
    if (/[.?!:]$/.test(raw)) t += 360 * pace;
    else if (/,$/.test(raw)) t += 160 * pace;
  }
  return out;
};

/** The end card's hold after the last word. */
const TAIL_MS = 1800;

const words = estimateWords(SCRIPT);

/** The stand-in take: the script's estimated words over the brand-deal recording, muted. */
export const standInTake: Take = {
  slug: 'consistent-standin',
  source: 'takes/brand-deal/source.mp4',
  width: (brandDealTake as Take).width,
  height: (brandDealTake as Take).height,
  fps: 30,
  durationMs: words[words.length - 1].endMs + TAIL_MS,
  faces: (brandDealTake as Take).faces,
  captions: words,
  muted: true,
};
