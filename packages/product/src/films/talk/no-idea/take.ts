import { Take } from '../lib';
import takeJson from './take.json';

/**
 * His own A-roll of 2026-10-12 ("F93AEFA8-A144-44CA-95E1-0848A6FC8EB4.MP4", 48.1 s, 1440×2560
 * HEVC 30 fps, lav mic). From this film on he cuts the A-roll himself and Claude does the rest.
 * Ingested with `npm run take -- <file> no-idea` (no --enhance: "the audio is already high
 * quality"). Transcript hand-fixed: "my social" → "Mysocial" (twice).
 *
 * He stops right after "bio."; the tail lets the end card glide to the centre and hold. He sits
 * close to the lens: at the default 48% his hair touched the split window's top, so 51%.
 */
export const take: Take = { ...(takeJson as Take), tailMs: 1800, faceY: 0.51 };
