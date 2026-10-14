import { Beat } from '../lib';

/**
 * The beats of "No idea what to post", without their graphics, so a scene preview can
 * resolve the whole timeline while bundling only its own scene. edit.tsx adds the graphics.
 * Each beat starts on the phrase named in `from`; the camera moves (16 frames) wherever the
 * layout changes. A graphic changes about every two seconds (Mustafa, 2026-10-12: "very simple,
 * but cinematic … it changes every two seconds, the graphics is moving").
 *
 * His A-roll (2026-10-12, 48.1 s), word for word:
 *
 *   hook        full   "If you're a content creator and you have no idea what to post right now,"
 *   show        split  "let me show you something."
 *   open        split  "Open Claude with Mysocial connected and say,"
 *   find        split  "find creators in my niche"
 *   outliers    split  "and show me the videos that performed above their usual views."
 *   pick        split  "Pick one that fits your audience"
 *   ask         split  "and then ask, read the transcript and the comments,"
 *   responding  split  "what are people responding to"
 *   questions   split  "and what questions are they still asking?"
 *   start       zoom   "Now you have a starting point."
 *   script      split  "Ask Claude to turn it into your own script"
 *   voice       split  "using your experience and your voice"
 *   save        split  "and save the idea in Mysocial."
 *   record      full   "Next time you sit down to record,"
 *   apps        split  "open your saved ideas directly from the mobile phone or the web app."
 *   cta         split  "Try it through the link in our bio." + the end card
 */
export type TimelineBeat = Omit<Beat, 'graphic'>;

export const TIMELINE: TimelineBeat[] = [
  { id: 'hook', from: "If you're a content", layout: 'full' },
  { id: 'show', from: 'let me show you' },
  { id: 'open', from: 'Open Claude with' },
  { id: 'find', from: 'find creators in' },
  { id: 'outliers', from: 'and show me the videos' },
  { id: 'pick', from: 'Pick one that fits' },
  { id: 'ask', from: 'and then ask' },
  { id: 'responding', from: 'what are people responding' },
  { id: 'questions', from: 'and what questions' },
  { id: 'start', from: 'Now you have a starting', layout: 'zoom' },
  { id: 'script', from: 'Ask Claude to turn' },
  { id: 'voice', from: 'using your experience' },
  { id: 'save', from: 'and save the idea' },
  { id: 'record', from: 'Next time you sit', layout: 'full' },
  { id: 'apps', from: 'open your saved ideas' },
  { id: 'cta', from: 'Try it through' },
];
