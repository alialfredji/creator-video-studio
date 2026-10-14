import React from 'react';
import { SceneTrack, type TrackScene } from '../lib/SceneTrack';
import { S02Reveal } from '../scenes/S02Reveal';
import { S03Remember } from '../scenes/S03Remember';
import { CONNECT_LEN, S04Connect } from '../scenes/S04Connect';
import { S05Scan, SCAN_LEN } from '../scenes/S05Scan';
import { MEMORY_READY_LEN, S05cMemoryReady } from '../scenes/S05cAnalyzing';
import { S06TopicMap, TOPIC_LEN } from '../scenes/S06TopicMap';
import { S06bWords, WORDS_LEN } from '../scenes/S06bWords';
import { IMAGES_LEN, S06cImages } from '../scenes/S06cImages';
import { S06dWhy, WHY_LEN } from '../scenes/S06dWhy';
import { ASKING_LEN, S06eAsking } from '../scenes/S06eAsking';
import { ACROSS_LEN, S06fAcross } from '../scenes/S06fAcross';
import { POWER_LEN, S08PowerUp } from '../scenes/S08PowerUp';
import { S09Understand } from '../scenes/S09Understand';
import { DNA_LEN, S10HitDna } from '../scenes/S10HitDna';
import { S11Create } from '../scenes/S11Create';
import { PROMPTS_DURATION, S13Prompts } from '../scenes/S13Prompts';
import { GROW_LEN, S16Grow } from '../scenes/S16Grow';
import { S14Recap } from '../scenes/S14Recap';
import { END_LEN, S15EndCard } from '../scenes/S15EndCard';
import { AVAILABLE_LEN, S17Available } from '../scenes/S17Available';

/**
 * The short cut in landscape (Mustafa, 2026-09-25: "I love the short version
 * the most because it's the clearest… a short version that is landscape as
 * well"). The short reel's story, scene for scene (films/reel/short.ts), in
 * the launch film's own 16:9 scenes and lengths: Meet Mysocial, Remember, the
 * sources connecting into the memory and on to Claude and ChatGPT, the scan,
 * "Your memory is ready", the topic map and 17×, the power-up, Understand and
 * what the hits have in common, Create and the prompts, what it's all for,
 * the recap, the end card and where to get it.
 */
export const LAUNCH_SHORT_FILM: TrackScene[] = [
  { id: 'Wide-02-Reveal', name: '2 Reveal', component: S02Reveal, frames: 45 },
  { id: 'Wide-03-Remember', name: '3 Remember.', component: S03Remember, frames: 26 },
  { id: 'Wide-04-Connect', name: '4 Sources → memory → AI', component: S04Connect, frames: CONNECT_LEN },
  { id: 'Wide-05-Scan', name: '5 Scan', component: S05Scan, frames: SCAN_LEN },
  { id: 'Wide-05c-Ready', name: '5c Your memory is ready', component: S05cMemoryReady, frames: MEMORY_READY_LEN },
  { id: 'Wide-06-TopicMap', name: '6 Topic map', component: S06TopicMap, frames: TOPIC_LEN },
  { id: 'Wide-06b-Words', name: '6b 17× words', component: S06bWords, frames: WORDS_LEN },
  { id: 'Wide-06c-Images', name: '6c Images that travel', component: S06cImages, frames: IMAGES_LEN },
  { id: 'Wide-06d-Why', name: '6d Why people respond', component: S06dWhy, frames: WHY_LEN },
  { id: 'Wide-06e-Asking', name: '6e What they ask for', component: S06eAsking, frames: ASKING_LEN },
  { id: 'Wide-06f-Across', name: '6f Gaps between channels', component: S06fAcross, frames: ACROSS_LEN },
  { id: 'Wide-08-PowerUp', name: '8 Power up', component: S08PowerUp, frames: POWER_LEN },
  { id: 'Wide-09-Understand', name: '9 Understand.', component: S09Understand, frames: 26 },
  { id: 'Wide-10-HitDna', name: '10 Hit DNA', component: S10HitDna, frames: DNA_LEN },
  { id: 'Wide-11-Create', name: '11 Create.', component: S11Create, frames: 26 },
  { id: 'Wide-13-Prompts', name: '13 Prompts', component: S13Prompts, frames: PROMPTS_DURATION },
  { id: 'Wide-16-Grow', name: '16 Make more of what wins', component: S16Grow, frames: GROW_LEN },
  { id: 'Wide-14-Recap', name: '14 Recap', component: S14Recap, frames: 56 },
  { id: 'Wide-15-EndCard', name: '15 End card', component: S15EndCard, frames: END_LEN },
  { id: 'Wide-17-Available', name: '17 Available on the web and iOS', component: S17Available, frames: AVAILABLE_LEN },
];

export const LAUNCH_SHORT_LEN = LAUNCH_SHORT_FILM.reduce((n, s) => n + s.frames, 0);

export const MySocialLaunchShort: React.FC = () => <SceneTrack scenes={LAUNCH_SHORT_FILM} />;
