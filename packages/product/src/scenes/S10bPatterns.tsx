import React from 'react';
import { AbsoluteFill, Img, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { readFrames } from '../lib/read';
import { hitDna } from '../data/memory';
import { font, ms } from '../theme';

/**
 * SCENE 10b — The three patterns, as their own frame: one big row each, the
 * name verbatim from the report, its hits and best multiple, and the three
 * real posts that proved it with their multiples. Rows land one at a time.
 */

const ROW_AT = (i: number) => 4 + i * 16;
const lastStrand = hitDna.strands[hitDna.strands.length - 1];
export const PATTERNS_LEN = ROW_AT(hitDna.strands.length - 1) + 10 + readFrames(`${lastStrand.name} ${lastStrand.hits} hits`);
const ROW = { x: 120, w: 1680, h: 250, gap: 28 };
const TOP = 170;

/** 52.73 → "52.7×", 15 → "15×": truncated like every other figure in the film. */
const times = (m: number) => `${(Math.floor(m * 10) / 10).toString()}×`;

export const S10bPatterns: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const head = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });

  return (
    <Scene
      blur={0}
      tone={ms.ice}
      sfx={
        <>
          {hitDna.strands.map((_, i) => (
            <React.Fragment key={i}>
              <Sfx src={asmr.pop(2 + i)} at={ROW_AT(i) + 2} volume={0.55} />
              {[6, 9, 12].map((d, k) => (
                <Sfx key={d} src={asmr.tap(i + k)} at={ROW_AT(i) + d} volume={0.22} />
              ))}
            </React.Fragment>
          ))}
        </>
      }
    >
      <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink }}>
        <div style={{ position: 'absolute', left: ROW.x, top: 70, fontSize: 36, fontWeight: 600, color: ms.ink2, opacity: head }}>
          <span style={{ color: ms.logo.c, fontWeight: 700 }}>×</span> = views compared with your typical post
        </div>

        {hitDna.strands.map((strand, i) => {
          const p = spring({ frame: frame - ROW_AT(i), fps, config: { damping: 16, mass: 0.6, stiffness: 180 }, durationInFrames: 12 });
          const best = Math.max(...strand.evidence.map((e) => e.multiple));
          return (
            <div
              key={strand.name}
              style={{
                position: 'absolute',
                left: ROW.x,
                top: TOP + i * (ROW.h + ROW.gap),
                width: ROW.w,
                height: ROW.h,
                display: 'flex',
                alignItems: 'center',
                gap: 40,
                padding: '0 36px 0 56px',
                borderRadius: 36,
                background: ms.white,
                border: `1px solid ${ms.line}`,
                boxShadow: '0 30px 70px rgba(37,110,255,0.10), 0 8px 22px rgba(29,29,31,0.06)',
                opacity: Math.min(1, p * 1.6),
                scale: String(0.9 + p * 0.1),
                transformOrigin: 'left center',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 60, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1.04 }}>{strand.name}</div>
                <div style={{ fontSize: 40, fontWeight: 600, color: ms.ink2, marginTop: 14 }}>
                  {strand.hits} hits · up to <span style={{ color: ms.logo.c, fontWeight: 700 }}>{times(best)}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 16 }}>
                {strand.evidence.map((e, k) => {
                  const q = spring({ frame: frame - ROW_AT(i) - 6 - k * 3, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });
                  return (
                    <div
                      key={e.key}
                      style={{
                        position: 'relative',
                        width: 150,
                        height: 200,
                        borderRadius: 18,
                        overflow: 'hidden',
                        background: ms.fill,
                        opacity: q,
                        translate: `0px ${(1 - q) * 16}px`,
                        boxShadow: '0 8px 20px rgba(29,29,31,0.14)',
                      }}
                    >
                      <Img src={staticFile(`posts/${e.key}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <div
                        style={{
                          position: 'absolute',
                          left: 8,
                          bottom: 8,
                          padding: '4px 12px',
                          borderRadius: 999,
                          background: 'rgba(0,0,0,0.7)',
                          color: '#fff',
                          fontSize: 30,
                          fontWeight: 700,
                        }}
                      >
                        {times(e.multiple)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    </Scene>
  );
};
