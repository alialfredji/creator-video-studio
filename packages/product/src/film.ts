import type React from 'react';
import { S02Reveal } from './scenes/S02Reveal';
import { S03Remember } from './scenes/S03Remember';
import { CONNECT_LEN, S04Connect } from './scenes/S04Connect';
import { S05Scan, SCAN_LEN } from './scenes/S05Scan';
import { FOUND_LEN, S05bFound } from './scenes/S05bFound';
import { ANALYZING_LEN, S05cAnalyzing } from './scenes/S05cAnalyzing';
import { S06TopicMap, TOPIC_LEN } from './scenes/S06TopicMap';
import { S06bWords, WORDS_LEN } from './scenes/S06bWords';
import { S07ContentWorld, WORLD_LEN } from './scenes/S07ContentWorld';
import { ASK_LEN, S07bAsk } from './scenes/S07bAsk';
import { GAP_LEN, S07cGap } from './scenes/S07cGap';
import { POWER_LEN, S08PowerUp } from './scenes/S08PowerUp';
import { S09Understand } from './scenes/S09Understand';
import { DNA_LEN, S10HitDna } from './scenes/S10HitDna';
import { PATTERNS_LEN, S10bPatterns } from './scenes/S10bPatterns';
import { S11Create } from './scenes/S11Create';
import { CHAT_LEN, S12Chat } from './scenes/S12Chat';
import { ANSWER_LEN, S12bAnswer } from './scenes/S12bAnswer';
import { DRAFT_LEN, S12cDraft } from './scenes/S12cDraft';
import { PROMPTS_DURATION, S13Prompts } from './scenes/S13Prompts';
import { S14Recap } from './scenes/S14Recap';
import { GROW_LEN, S16Grow } from './scenes/S16Grow';
import { END_LEN, S15EndCard } from './scenes/S15EndCard';
import { AVAILABLE_LEN, S17Available } from './scenes/S17Available';

/**
 * The launch film's scenes, in order, with their lengths: the one list both
 * the film (MySocialLaunch.tsx) and Studio (Root.tsx) read, so the total can
 * never drift from the sum. `id` is the scene's own composition in Studio.
 */
export type FilmScene = { id: string; name: string; component: React.FC; frames: number };

export const FILM: FilmScene[] = [
  { id: 'MySocial-02-Reveal', name: '2 Reveal', component: S02Reveal, frames: 45 },
  { id: 'MySocial-03-Remember', name: '3 Remember.', component: S03Remember, frames: 26 },
  { id: 'MySocial-04-Connect', name: '4 Sources → memory → AI', component: S04Connect, frames: CONNECT_LEN },
  { id: 'MySocial-05-Scan', name: '5 Scan', component: S05Scan, frames: SCAN_LEN },
  { id: 'MySocial-05b-Found', name: '5b Found', component: S05bFound, frames: FOUND_LEN },
  { id: 'MySocial-05c-Analyzing', name: '5c Analyzing', component: S05cAnalyzing, frames: ANALYZING_LEN },
  { id: 'MySocial-06-TopicMap', name: '6 Topic map', component: S06TopicMap, frames: TOPIC_LEN },
  { id: 'MySocial-06b-Words', name: '6b 17× words', component: S06bWords, frames: WORDS_LEN },
  { id: 'MySocial-07-ContentWorld', name: '7 Content World', component: S07ContentWorld, frames: WORLD_LEN },
  { id: 'MySocial-07b-Ask', name: '7b The question', component: S07bAsk, frames: ASK_LEN },
  { id: 'MySocial-07c-Gap', name: '7c The gap', component: S07cGap, frames: GAP_LEN },
  { id: 'MySocial-08-PowerUp', name: '8 Power up', component: S08PowerUp, frames: POWER_LEN },
  { id: 'MySocial-09-Understand', name: '9 Understand.', component: S09Understand, frames: 26 },
  { id: 'MySocial-10-HitDna', name: '10 Hit DNA', component: S10HitDna, frames: DNA_LEN },
  { id: 'MySocial-10b-Patterns', name: '10b Three patterns', component: S10bPatterns, frames: PATTERNS_LEN },
  { id: 'MySocial-11-Create', name: '11 Create.', component: S11Create, frames: 26 },
  { id: 'MySocial-12-Chat', name: '12 Chat', component: S12Chat, frames: CHAT_LEN },
  { id: 'MySocial-12b-Answer', name: '12b The answer', component: S12bAnswer, frames: ANSWER_LEN },
  { id: 'MySocial-12c-Draft', name: '12c Post this next', component: S12cDraft, frames: DRAFT_LEN },
  { id: 'MySocial-13-Prompts', name: '13 Prompts', component: S13Prompts, frames: PROMPTS_DURATION },
  { id: 'MySocial-16-Grow', name: '16 Make more of what wins', component: S16Grow, frames: GROW_LEN },
  { id: 'MySocial-14-Recap', name: '14 Recap', component: S14Recap, frames: 56 },
  { id: 'MySocial-15-EndCard', name: '15 End card', component: S15EndCard, frames: END_LEN },
  { id: 'MySocial-17-Available', name: '17 Available on the web and iOS', component: S17Available, frames: AVAILABLE_LEN },
];

export const FILM_LEN = FILM.reduce((sum, s) => sum + s.frames, 0);

/** Where each scene starts in the film: for mapping a review timestamp to a scene. */
export const sceneStart = (id: string) => {
  let at = 0;
  for (const s of FILM) {
    if (s.id === id) return at;
    at += s.frames;
  }
  throw new Error(`No scene ${id}`);
};
