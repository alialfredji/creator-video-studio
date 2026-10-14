import React, { createContext, useContext } from 'react';
import { staticFile } from 'remotion';
import { Sfx } from './Sfx';
import { asmr } from './asmr';

/**
 * The logo reveal: the moment the three full stops fly together and become the
 * mark. Mustafa found the old single bell "so cheap" and asked for a release:
 * a build as the dots fly, a bloom as they land, a lush tail under the end
 * card. Built from Mixkit recordings (HANDOFF.md, "Sound"). `at` is the frame
 * the mark forms; every layer is placed around it.
 *
 *   A · Bloom  riser into a soft hit, a choir shine blooming off it, chimes
 *   B · Harp   a harp sweep cresting on the landing, an angelic swell under it
 *   C · Choir  a choir chord swelling up to the landing, a shimmer, a soft hit
 *   D · Beat   for cuts with music: a quick swish as the dots fly, a thump and
 *              a click as they lock, a small sparkle. Over in half a second
 *
 * Mustafa picked C on 2026-09-25 ("I loved the choir"); it is the default.
 * Over music it drags: its choir swells for 1.2 s before the landing, which
 * "doesn't fit the speed" of a 150 BPM cut (Mustafa, same day), so the music
 * version uses D and lets the song's downbeat carry the moment. A and B stay
 * for the Audition-LogoReveal composition.
 */
export type StingVariant = 'A' | 'B' | 'C' | 'D';
export const STING_NAMES: Record<StingVariant, string> = { A: 'Bloom', B: 'Harp', C: 'Choir', D: 'Beat' };
export const StingVariantContext = createContext<StingVariant>('C');

const s = (name: string) => staticFile(`sfx/reveal-${name}.wav`);
const sec = (x: number) => Math.round(x * 30);

/** Each layer: file, where its own peak or onset sits in the file (s), volume. */
const LAYERS: Record<StingVariant, Array<{ src: string; peak: number; volume: number; nudge?: number }>> = {
  A: [
    { src: s('riser'), peak: 1.6, volume: 0.8 },
    { src: s('shine'), peak: 0.05, volume: 0.9 },
    { src: s('chimes'), peak: 0, volume: 0.55, nudge: 2 },
    { src: asmr.thump, peak: 0, volume: 0.7 },
  ],
  B: [
    { src: s('harp'), peak: 1.52, volume: 0.85 },
    { src: s('angelic'), peak: 0.92, volume: 0.7 },
    { src: s('chimes'), peak: 0, volume: 0.5 },
    { src: asmr.thump, peak: 0, volume: 0.5 },
  ],
  C: [
    { src: s('choir'), peak: 1.2, volume: 0.8 },
    { src: s('astral'), peak: 0.42, volume: 0.6 },
    { src: s('riser'), peak: 1.6, volume: 0.45 },
    { src: asmr.thump, peak: 0, volume: 0.6 },
  ],
  D: [
    { src: asmr.swishSoft, peak: 0.5, volume: 0.45 },
    { src: asmr.thump, peak: 0, volume: 0.8 },
    { src: asmr.pop(5), peak: 0, volume: 0.5 },
    { src: asmr.sparkle, peak: 0, volume: 0.3, nudge: 1 },
  ],
};

export const LogoSting: React.FC<{ at: number; variant?: StingVariant }> = ({ at, variant }) => {
  const chosen = useContext(StingVariantContext);
  return (
    <>
      {LAYERS[variant ?? chosen].map((l, i) => (
        <Sfx key={i} src={l.src} at={at - sec(l.peak) + (l.nudge ?? 0)} peak={sec(l.peak)} volume={l.volume} />
      ))}
    </>
  );
};
