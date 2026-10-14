import React from 'react';
import { AbsoluteFill, Img, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../../../lib/Scene';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { readFrames } from '../../../lib/read';
import { hitDna } from '../../../data/memory';
import { font, ms } from '../../../theme';
import { SAFE } from '../layout';

/**
 * REEL 10b — The three patterns, one per frame (the phone-first split: three
 * rows would be too small at 9:16). Each: which pattern of three, its name
 * verbatim, its best multiple spelled out, and the three real posts that
 * proved it with their multiples. Hard cuts between patterns; each holds for
 * about 70% of its reading time.
 */

/** 52.73 → "52.7×", 15 → "15×": truncated like every other figure in the film. */
const times = (m: number) => `${(Math.floor(m * 10) / 10).toString()}×`;

const STRANDS = hitDna.strands.map((s) => {
  const best = Math.max(...s.evidence.map((e) => e.multiple));
  const stat = `${s.hits} hits · up to ${times(best)} your typical post`;
  return { ...s, best, stat, len: 10 + Math.round(readFrames(`${s.name} ${stat}`) * 0.7) };
});
const startOf = (i: number) => STRANDS.slice(0, i).reduce((n, s) => n + s.len, 0);
export const R_PATTERNS_LEN = startOf(STRANDS.length);

/** Three across the full safe width, cropped a little taller than the posts' 4:5 so they fill the phone. */
const THUMB = { w: 296, h: 450, gap: 26 };

const Pattern: React.FC<{ i: number }> = ({ i }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = STRANDS[i];
  const at = (f: number) => spring({ frame: frame - f, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const head = at(0);
  const name = at(1);
  const stat = at(4);

  return (
    <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink }}>
      {/* One block, centred in the safe area: the pattern, then its three posts. */}
      <div style={{ position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: SAFE.top, height: SAFE.bottom - SAFE.top, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 56 }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 38, fontWeight: 700, letterSpacing: '0.12em', color: ms.logo.c, opacity: head }}>
          PATTERN {i + 1} OF {STRANDS.length}
        </div>
        <div style={{ fontSize: 80, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1.04, marginTop: 20, opacity: name, translate: `0px ${(1 - name) * 20}px` }}>
          {s.name}
        </div>
        <div style={{ fontSize: 44, fontWeight: 600, color: ms.ink2, marginTop: 22, opacity: stat }}>
          {s.hits} hits · up to <span style={{ color: ms.logo.c, fontWeight: 700 }}>{times(s.best)}</span> your typical post
        </div>
      </div>

      <div style={{ display: 'flex', gap: THUMB.gap }}>
        {s.evidence.map((e, k) => {
          const q = spring({ frame: frame - 6 - k * 3, fps, config: { damping: 14, mass: 0.5, stiffness: 190 }, durationInFrames: 12 });
          return (
            <div
              key={e.key}
              style={{
                position: 'relative',
                width: THUMB.w,
                height: THUMB.h,
                borderRadius: 24,
                overflow: 'hidden',
                background: ms.fill,
                opacity: Math.min(1, q * 1.6),
                translate: `0px ${(1 - q) * 40}px`,
                boxShadow: '0 18px 40px rgba(29,29,31,0.16)',
              }}
            >
              <Img src={staticFile(`posts/${e.key}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <div style={{ position: 'absolute', left: 12, bottom: 12, padding: '6px 16px', borderRadius: 999, background: 'rgba(0,0,0,0.72)', color: '#fff', fontSize: 46, fontWeight: 700 }}>
                {times(e.multiple)}
              </div>
            </div>
          );
        })}
      </div>
      </div>
    </AbsoluteFill>
  );
};

export const R10bPatterns: React.FC = () => (
  <Scene
    blur={0}
    tone={ms.ice}
    sfx={
      <>
        {STRANDS.map((s, i) => (
          <React.Fragment key={s.name}>
            <Sfx src={asmr.pop(2 + i)} at={startOf(i) + 2} volume={0.55} />
            {[6, 9, 12].map((d, k) => (
              <Sfx key={d} src={asmr.tap(i + k)} at={startOf(i) + d} volume={0.25} />
            ))}
          </React.Fragment>
        ))}
      </>
    }
  >
    {STRANDS.map((s, i) => (
      <Sequence key={s.name} from={startOf(i)} durationInFrames={s.len} layout="none">
        <Pattern i={i} />
      </Sequence>
    ))}
  </Scene>
);
