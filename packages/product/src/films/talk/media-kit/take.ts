import { Take } from '../lib';
import takeJson from './take.json';

/**
 * The voice-over take: Mustafa's ElevenLabs read of SCRIPT.md (2026-10-11), ingested with
 * `npm run take -- takes/media-kit-vo.mp3 media-kit`. The end card holds TAIL_MS past the last word.
 */
const TAIL_MS = 1100;
export const take: Take = { ...(takeJson as Take), tailMs: TAIL_MS };
