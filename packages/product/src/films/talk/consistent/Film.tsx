import React from 'react';
import { Music, TalkFilm, takeFrames } from '../TalkFilm';
import { BEATS } from './edit';
import { take } from './take';

export const CONSISTENT_FRAMES = takeFrames(take);

/**
 * The music he sent on 2026-10-11: "biscuit", a lofi beat by lukrembo ("no copyright music";
 * lukrembo asks for a credit, e.g. "Music: lukrembo – biscuit"). public/music is git-ignored:
 * copy the MP3 to public/music/lukrembo-biscuit.mp3 to render. Its kick drops 12.07 s in after a
 * soft intro; the track starts so the drop lands on "hate", the hit where the camera pulls back
 * and the month begins, and the intro sits under the hook's riser. About 18 dB under his voice
 * (the track is −12 LUFS; 0.08 ≈ −22 dB). At 0.18 (11 dB under) he said "the music is too loud"
 * (cut 7). Lifted a little for the end card.
 */
const DROP = 12.07;
const hate = take.captions.find((w) => /^hate/i.test(w.text));
const music: Music = { src: 'music/lukrembo-biscuit.mp3', from: DROP - (hate ? hate.startMs / 1000 : 2.75), volume: 0.08, tailVolume: 0.16 };

export const Consistent: React.FC = () => <TalkFilm take={take} beats={BEATS} music={music} />;
