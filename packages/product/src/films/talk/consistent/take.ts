import { Take } from '../lib';
import takeJson from './take.json';

/**
 * His take of 2026-10-11 ("71C3D43F-…-2.MP4", 32.7 s, 1080×1920 HEVC 30 fps),
 * ingested with `npm run take -- <file> consistent --enhance`: the picture is
 * source.mp4, the speech DeepFilterNet-enhanced. Transcript hand-fixed:
 * "my social" → "Mysocial" (twice), "app store," → "App Store,".
 * The stand-in (script.ts) is kept for comparison.
 */
/**
 * He stops 0.3 s after "morning."; the tail lets the close play its 0 → mark on his words, then
 * the end card glides to the centre while his window fades, and holds there about 1 s (cut 3).
 */
export const take: Take = { ...(takeJson as Take), source: 'takes/consistent/source-enhanced.mp4', tailMs: 1800 };
