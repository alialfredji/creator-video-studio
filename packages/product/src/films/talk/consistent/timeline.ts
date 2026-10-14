import { Beat } from '../lib';

/**
 * The beats of "Stay consistent", without their graphics, so a scene preview
 * can resolve the whole timeline while bundling only its own scene. edit.tsx
 * adds the graphics. Each beat starts on the phrase named in `from`; the camera
 * moves (16 frames) wherever the layout changes.
 *
 * His take (2026-10-11, 32.7 s), word for word:
 *
 *   hook      full   "You can be great at creating content and still"
 *   month     split  "hate what it takes to stay consistent."
 *   grind     split  "You find an idea, you film it, you post it, you reply to everyone, you check your numbers"
 *   again     split  "and tomorrow you have to do the same thing again."
 *   built     zoom   "That's why I built Mysocial."
 *   connect   split  "You can connect your social media accounts,"
 *   worked    split  "it helps you understand what worked,"
 *   audience  split  "what your audience actually cares about"
 *   next      split  "and what to make next."
 *   store     split  "Search Mysocial on the App Store, connect your social media accounts"
 *   close     split  "and stop starting from zero every morning." + the end card
 */
export type TimelineBeat = Omit<Beat, 'graphic'>;

export const TIMELINE: TimelineBeat[] = [
  { id: 'hook', from: 'You can be great', layout: 'full' },
  // Cut 6: the camera pulls back on "hate" so the calendar gets the panel (he wanted the days back, as a month).
  { id: 'month', from: 'hate what it takes' },
  { id: 'grind', from: 'You find an idea' },
  { id: 'again', from: 'and tomorrow' },
  { id: 'built', from: "That's why I built", layout: 'zoom' },
  { id: 'connect', from: 'You can connect' },
  { id: 'worked', from: 'it helps you' },
  { id: 'audience', from: 'what your audience' },
  { id: 'next', from: 'and what to make next' },
  { id: 'store', from: 'Search Mysocial' },
  { id: 'close', from: 'and stop starting' },
];
