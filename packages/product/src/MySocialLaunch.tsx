import React from 'react';
import { SceneTrack } from './lib/SceneTrack';
import { FILM } from './film';

/**
 * Mysocial launch film — "Every chat starts from zero."
 * Demo creator: Mustafa, on his own four connected channels. Every fact on
 * screen comes from his content memory (data/memory.ts); every image is one
 * of his published posts (public/posts/, via npm run pull-assets).
 *
 *   2  Reveal    Meet Mysocial
 *   3  Remember. → 4  his channels link into one memory, which reads, finds
 *                      the patterns, and hands context to Claude and ChatGPT
 *                → 5  the scan: a masonry wall of his real posts, each one read by
 *                      the app's scanning beam, values extracted, until it knows him
 *   6  Topic map his real topic universe (every keyword a hex) fills in as it
 *                      learns; a cursor hovers emotional safety, calm, divinely protected
 *   7  Content World  his real groups, every post linked; Instagram deep sleep shows
 *                      its Threads twin; "on my Instagram but never on TikTok?" → 247 topics
 *   8  Power up  Mysocial feeds ChatGPT and Claude everything it read; each piece
 *                      charges them up until they know him
 *   9  Understand. → 10  what wins: his Hit DNA — three strands, each with
 *                      the real posts that proved it
 *   11 Create.   → 12  five-word prompt with Mysocial mentioned; the answer is
 *                      a new post in his strongest strand, with its sources
 *   13 Prompts   the chat box zoomed in, five more prompts typing and sending,
 *                      faster each time — no answers, just what you can now ask
 *   14 Recap     the three full stops fly together and become the mark
 *   15 End card  Bring your AI. We bring the memory.
 *
 * Hard cuts throughout. Scene order and lengths live in film.ts, which Root.tsx
 * reads too, so the film's total is always the sum of its scenes. Sound runs on
 * its own track so it rings across the cuts (lib/SceneTrack.tsx).
 */
export const MySocialLaunch: React.FC = () => <SceneTrack scenes={FILM} />;
