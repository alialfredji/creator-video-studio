import type { TrackScene } from '../../lib/SceneTrack';
import { S03Remember } from '../../scenes/S03Remember';
import { S05Scan, SCAN_LEN } from '../../scenes/S05Scan';
import { ANALYZING_LEN, S05cAnalyzing } from '../../scenes/S05cAnalyzing';
import { S06TopicMap, TOPIC_LEN } from '../../scenes/S06TopicMap';
import { S06bWords, WORDS_LEN } from '../../scenes/S06bWords';
import { S07ContentWorld, WORLD_LEN } from '../../scenes/S07ContentWorld';
import { ASK_LEN, S07bAsk } from '../../scenes/S07bAsk';
import { POWER_LEN, S08PowerUp } from '../../scenes/S08PowerUp';
import { S09Understand } from '../../scenes/S09Understand';
import { DNA_LEN } from '../../scenes/S10HitDna';
import { S11Create } from '../../scenes/S11Create';
import { CHAT_LEN } from '../../scenes/S12Chat';
import { ANSWER_LEN, S12bAnswer } from '../../scenes/S12bAnswer';
import { DRAFT_LEN, S12cDraft } from '../../scenes/S12cDraft';
import { PROMPTS_DURATION, S13Prompts } from '../../scenes/S13Prompts';
import { END_LEN } from '../../scenes/S15EndCard';
import { AVAILABLE_LEN, S17Available } from '../../scenes/S17Available';
import { FOUND_LEN } from '../../scenes/S05bFound';
import { R02Reveal } from './scenes/R02Reveal';
import { CONNECT_LEN, R04Connect } from './scenes/R04Connect';
import { R05bFound } from './scenes/R05bFound';
import { GAP_LEN, R07cGap } from './scenes/R07cGap';
import { R10HitDna } from './scenes/R10HitDna';
import { R10bPatterns, R_PATTERNS_LEN } from './scenes/R10bPatterns';
import { R12Chat } from './scenes/R12Chat';
import { R14Recap } from './scenes/R14Recap';
import { GROW_LEN, R16Grow } from './scenes/R16Grow';
import { R15EndCard } from './scenes/R15EndCard';

/**
 * The reel: the launch film's story, scene for scene, on a 1080×1920 canvas.
 * Scenes that only needed resizing are the film's own scenes, which adapt
 * with useTall() (lib/canvas.ts); scenes whose layout had to change are the
 * R* scenes here. Lengths are the film's, except the patterns, which get one
 * frame each on a phone.
 */
export const REEL_FILM: TrackScene[] = [
  { id: 'Reel-02-Reveal', name: '2 Reveal', component: R02Reveal, frames: 45 },
  { id: 'Reel-03-Remember', name: '3 Remember.', component: S03Remember, frames: 26 },
  { id: 'Reel-04-Connect', name: '4 Sources → memory → AI', component: R04Connect, frames: CONNECT_LEN },
  { id: 'Reel-05-Scan', name: '5 Scan', component: S05Scan, frames: SCAN_LEN },
  { id: 'Reel-05b-Found', name: '5b Found', component: R05bFound, frames: FOUND_LEN },
  { id: 'Reel-05c-Analyzing', name: '5c Analyzing', component: S05cAnalyzing, frames: ANALYZING_LEN },
  { id: 'Reel-06-TopicMap', name: '6 Topic map', component: S06TopicMap, frames: TOPIC_LEN },
  { id: 'Reel-06b-Words', name: '6b 17× words', component: S06bWords, frames: WORDS_LEN },
  { id: 'Reel-07-ContentWorld', name: '7 Content World', component: S07ContentWorld, frames: WORLD_LEN },
  { id: 'Reel-07b-Ask', name: '7b The question', component: S07bAsk, frames: ASK_LEN },
  { id: 'Reel-07c-Gap', name: '7c The gap', component: R07cGap, frames: GAP_LEN },
  { id: 'Reel-08-PowerUp', name: '8 Power up', component: S08PowerUp, frames: POWER_LEN },
  { id: 'Reel-09-Understand', name: '9 Understand.', component: S09Understand, frames: 26 },
  { id: 'Reel-10-HitDna', name: '10 Hit DNA', component: R10HitDna, frames: DNA_LEN },
  { id: 'Reel-10b-Patterns', name: '10b Three patterns', component: R10bPatterns, frames: R_PATTERNS_LEN },
  { id: 'Reel-11-Create', name: '11 Create.', component: S11Create, frames: 26 },
  { id: 'Reel-12-Chat', name: '12 Chat', component: R12Chat, frames: CHAT_LEN },
  { id: 'Reel-12b-Answer', name: '12b The answer', component: S12bAnswer, frames: ANSWER_LEN },
  { id: 'Reel-12c-Draft', name: '12c Post this next', component: S12cDraft, frames: DRAFT_LEN },
  { id: 'Reel-13-Prompts', name: '13 Prompts', component: S13Prompts, frames: PROMPTS_DURATION },
  { id: 'Reel-16-Grow', name: '16 Make more of what wins', component: R16Grow, frames: GROW_LEN },
  { id: 'Reel-14-Recap', name: '14 Recap', component: R14Recap, frames: 56 },
  { id: 'Reel-15-EndCard', name: '15 End card', component: R15EndCard, frames: END_LEN },
  { id: 'Reel-17-Available', name: '17 Available on the web and iOS', component: S17Available, frames: AVAILABLE_LEN },
];

export const REEL_LEN = REEL_FILM.reduce((n, s) => n + s.frames, 0);
