import type { SceneKey } from './grid';

/**
 * "Here's to the creators." The tribute ad's words, every line on screen, in order. FROZEN while scene
 * agents work (a change here is a script change: Mustafa's call).
 *
 * Cut 2 (2026-10-12). Mustafa on cut 1: "This is so boring, so bad. It's not visual. I want it to be
 * faster. I want it to be visual." So the words got shorter and the pictures took over: supers of one
 * to four words over full-bleed images (generated cinematic stills, his real posts, the product's own
 * visuals), with the picture changing every one or two beats.
 *
 *   Here's to the creators.
 *   The artists. The thinkers. The game changers.
 *   Something out of nothing.
 *   Machines can make anything now.
 *   Except one thing. The idea.
 *   Every idea you've posted. Remembered.
 *   Understood. What moved people.
 *   Now give it to your AI.
 *   It works for you. Not instead of you.
 *   Here's to what you make next.
 *   [the mark] Bring your AI. We bring the memory.  mysocial.io
 *
 * `land` is the absolute film beat (grid.ts) the line is cut to; it stays until `until`. A sentence holds
 * its reading time (lib/read.ts) after it has arrived. A `word` line (one or two words, a super cut on
 * the beat, like the launch film's 26-frame word beats) holds at least 30 frames instead: the faster cut
 * Mustafa asked for. The final full stop of a line is the blue dot unless a scene says otherwise.
 */
export type ScriptLine = { scene: SceneKey; text: string; land: number; until: number; word?: boolean };

export const SCRIPT: ScriptLine[] = [
  { scene: 'creators', text: 'Here’s to the creators.', land: 0, until: 4 },
  { scene: 'creators', text: 'The artists.', land: 4, until: 6, word: true },
  { scene: 'creators', text: 'The thinkers.', land: 6, until: 8, word: true },
  { scene: 'creators', text: 'The game changers.', land: 8, until: 12 },
  { scene: 'creators', text: 'Something out of nothing.', land: 12, until: 16 },
  { scene: 'machines', text: 'Machines can make anything now.', land: 16, until: 22 },
  { scene: 'machines', text: 'Except one thing.', land: 22, until: 26 },
  { scene: 'machines', text: 'The idea.', land: 26, until: 28, word: true },
  { scene: 'memory', text: 'Every idea you’ve posted.', land: 28, until: 32 },
  { scene: 'memory', text: 'Remembered.', land: 32, until: 36 },
  { scene: 'understood', text: 'Understood.', land: 36, until: 40 },
  { scene: 'understood', text: 'What moved people.', land: 40, until: 44 },
  { scene: 'foryou', text: 'Now give it to your AI.', land: 48, until: 52 },
  { scene: 'foryou', text: 'It works for you.', land: 56, until: 60 },
  { scene: 'foryou', text: 'Not instead of you.', land: 60, until: 64 },
  { scene: 'next', text: 'Here’s to what you make next.', land: 64, until: 72 },
  { scene: 'end', text: 'Bring your AI. We bring the memory.', land: 72, until: 77.75 },
];

export const linesOf = (scene: SceneKey) => SCRIPT.filter((l) => l.scene === scene);
export const URL_TEXT = 'mysocial.io';

/** Frames a line must stay fully legible: its reading time, or 30 for a word beat. */
export const holdFrames = (l: ScriptLine, readFrames: (t: string) => number) => (l.word ? 30 : readFrames(l.text));
