import type { TrackScene } from '../../lib/SceneTrack';
import { S03Remember } from '../../scenes/S03Remember';
import { S05Scan, SCAN_LEN } from '../../scenes/S05Scan';
import { MEMORY_READY_LEN, S05cMemoryReady } from '../../scenes/S05cAnalyzing';
import { S06TopicMap, TOPIC_LEN } from '../../scenes/S06TopicMap';
import { S06bWords, WORDS_LEN } from '../../scenes/S06bWords';
import { IMAGES_LEN, S06cImages } from '../../scenes/S06cImages';
import { S06dWhy, WHY_LEN } from '../../scenes/S06dWhy';
import { ASKING_LEN, S06eAsking } from '../../scenes/S06eAsking';
import { ACROSS_LEN, S06fAcross } from '../../scenes/S06fAcross';
import { POWER_LEN, S08PowerUp } from '../../scenes/S08PowerUp';
import { S09Understand } from '../../scenes/S09Understand';
import { DNA_LEN } from '../../scenes/S10HitDna';
import { S11Create } from '../../scenes/S11Create';
import { PROMPTS_DURATION, S13Prompts } from '../../scenes/S13Prompts';
import { END_LEN } from '../../scenes/S15EndCard';
import { AVAILABLE_LEN, S17Available } from '../../scenes/S17Available';
import { R02Reveal } from './scenes/R02Reveal';
import { CONNECT_LEN, R04Connect } from './scenes/R04Connect';
import { R10HitDna } from './scenes/R10HitDna';
import { R14Recap } from './scenes/R14Recap';
import { GROW_LEN, R16Grow } from './scenes/R16Grow';
import { R15EndCard } from './scenes/R15EndCard';

/**
 * The short reel (Mustafa, 2026-09-25): the reel cut to its spine. Meet
 * Mysocial, Remember, connect (now with YouTube and Substack), the scan,
 * straight to "Your memory is ready" (no findings, no analysis rows), the topic
 * map and the 17× line, straight to the power-up (no Content World, no
 * Instagram-vs-TikTok question), Understand and what the hits have in common
 * (no patterns), Create and the prompts (no answer, no draft), what it's all
 * for (views, likes, followers: R16Grow), and the finisher. Every scene is
 * the reel's own, so a fix there lands here too.
 */
export const REEL_SHORT_FILM: TrackScene[] = [
  { id: 'Short-02-Reveal', name: '2 Reveal', component: R02Reveal, frames: 45 },
  { id: 'Short-03-Remember', name: '3 Remember.', component: S03Remember, frames: 26 },
  { id: 'Short-04-Connect', name: '4 Channels + sources → memory → AI', component: R04Connect, frames: CONNECT_LEN },
  { id: 'Short-05-Scan', name: '5 Scan', component: S05Scan, frames: SCAN_LEN },
  { id: 'Short-05c-Ready', name: '5c Your memory is ready', component: S05cMemoryReady, frames: MEMORY_READY_LEN },
  { id: 'Short-06-TopicMap', name: '6 Topic map', component: S06TopicMap, frames: TOPIC_LEN },
  { id: 'Short-06b-Words', name: '6b 17× words', component: S06bWords, frames: WORDS_LEN },
  { id: 'Short-06c-Images', name: '6c Images that travel', component: S06cImages, frames: IMAGES_LEN },
  { id: 'Short-06d-Why', name: '6d Why people respond', component: S06dWhy, frames: WHY_LEN },
  { id: 'Short-06e-Asking', name: '6e What they ask for', component: S06eAsking, frames: ASKING_LEN },
  { id: 'Short-06f-Across', name: '6f Gaps between channels', component: S06fAcross, frames: ACROSS_LEN },
  { id: 'Short-08-PowerUp', name: '8 Power up', component: S08PowerUp, frames: POWER_LEN },
  { id: 'Short-09-Understand', name: '9 Understand.', component: S09Understand, frames: 26 },
  { id: 'Short-10-HitDna', name: '10 Hit DNA', component: R10HitDna, frames: DNA_LEN },
  { id: 'Short-11-Create', name: '11 Create.', component: S11Create, frames: 26 },
  { id: 'Short-13-Prompts', name: '13 Prompts', component: S13Prompts, frames: PROMPTS_DURATION },
  { id: 'Short-16-Grow', name: '16 Make more of what wins', component: R16Grow, frames: GROW_LEN },
  { id: 'Short-14-Recap', name: '14 Recap', component: R14Recap, frames: 56 },
  { id: 'Short-15-EndCard', name: '15 End card', component: R15EndCard, frames: END_LEN },
  { id: 'Short-17-Available', name: '17 Available on the web and iOS', component: S17Available, frames: AVAILABLE_LEN },
];

export const REEL_SHORT_LEN = REEL_SHORT_FILM.reduce((n, s) => n + s.frames, 0);
