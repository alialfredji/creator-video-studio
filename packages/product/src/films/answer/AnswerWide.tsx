import React from 'react';
import { AnswerSpec } from './spec';
import { AnswerFilm } from './film';

/**
 * The 16:9 answer (YouTube search): 1920×1080, 30 fps, the same beats re-laid out, with the spec's
 * chapters as a small label and as the YouTube timestamps in HANDOFF.md (spec.ts chapterTimes).
 */
export const ANSWER_WIDE = { width: 1920, height: 1080, fps: 30 } as const;

export const AnswerWide: React.FC<{ spec: AnswerSpec }> = ({ spec }) => <AnswerFilm spec={spec} chapters />;
