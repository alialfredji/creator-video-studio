import React from 'react';
import { AnswerSpec } from './spec';
import { AnswerFilm } from './film';

/** The 9:16 answer (Shorts, TikTok, Reels): 1080×1920, 30 fps. `durationFor(spec)` is its length. */
export const ANSWER = { width: 1080, height: 1920, fps: 30 } as const;

export const Answer: React.FC<{ spec: AnswerSpec }> = ({ spec }) => <AnswerFilm spec={spec} />;
