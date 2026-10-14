import { Take } from '../lib';
import takeJson from './take.json';

/**
 * His own A-roll of 2026-10-12 ("C4A7102C-46ED-4BEC-B418-5B73399B83CD.MP4", 42.5 s, 1080×1920 HEVC
 * 30 fps), cut by him from the raw takes of IMG_8581.MOV. Ingested with
 * `npm run take -- <file> claude-machine --enhance`, but the film plays the original sound: DeepFilterNet
 * only lowered the floor by 2 dB (−55.8 → −57.8 dB at the 5th percentile), and his edit is already clean.
 * Transcript hand-fixed: "my social" → "Mysocial" (three times, merged tokens). "connect to Mysocial
 * MCP" is "to" in two of three whisper passes.
 *
 * He stops right after "bio."; the tail lets the end card glide to the centre and hold. His hair reaches
 * source y 462–582 while the median face centre is at 896, so at the default 48% the split window cut
 * the top of his head: 55%.
 */
/**
 * Cut 5 (2026-10-12): the tail is 3 s, so the cinematic close from the media-kit film (dots from depth,
 * the choir sting on the lock, the end card) plays out after his last word and holds (was 1.8 s).
 */
export const take: Take = { ...(takeJson as Take), tailMs: 3000, faceY: 0.55 };
