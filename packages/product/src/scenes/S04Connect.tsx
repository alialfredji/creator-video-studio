import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { BrandGlyph } from '../lib/BrandGlyph';
import { LogoMark } from '../lib/Logo';
import { full } from '../lib/format';
import { AIS, bez, connectTiming, curvePath, SOURCES, type Pt } from '../lib/connect';
import { font, ms } from '../theme';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/*
 * SCENE 4 — His channels become one memory, and the memory reaches his AI,
 * in one shot (Mustafa, 2026-09-25: "instead of having it as a separate
 * scene… a fluid motion with the camera"). One wide board: the six sources on
 * the left (his four connected accounts with real follower counts, then
 * YouTube and Substack, which carry no number), the memory in the middle,
 * Claude and ChatGPT on the right. The camera frames the sources and the
 * memory while they rail in, then pans right to frame the memory and the AIs
 * as the memory rails into them. The reel does the same, vertically
 * (R04Connect); timing and the source list are shared (lib/connect.ts).
 */

const CHANNELS = SOURCES;
const T = connectTiming(CHANNELS.length);
export const CONNECT_LEN = T.len;

// The board, in world pixels. The first view is the old S04Link frame, the second the old S04bAI frame.
const CH = { x: 150, w: 600, h: 128, gap: 22 };
const CH_TOP = (1080 - (CHANNELS.length * CH.h + (CHANNELS.length - 1) * CH.gap)) / 2;
const chY = (i: number) => CH_TOP + i * (CH.h + CH.gap);
const MEM = { x: 1070, w: 720, h: 440 };
const MEM_Y = (1080 - MEM.h) / 2;
const MEM_MID = MEM_Y + MEM.h / 2;
/** How far the camera travels: the memory ends where the AI frame had it (x 130). */
const CAM_TO = MEM.x - 130;
const AI = { x: MEM.x + MEM.w + 310, w: 640, h: 250, gap: 60 };
const AI_TOP = (1080 - (2 * AI.h + AI.gap)) / 2;
const aiY = (j: number) => AI_TOP + j * (AI.h + AI.gap);

const chCurve = (i: number): [Pt, Pt, Pt, Pt] => {
  const y = chY(i) + CH.h / 2;
  const x0 = CH.x + CH.w;
  return [[x0, y], [x0 + 130, y], [MEM.x - 130, MEM_MID], [MEM.x, MEM_MID]];
};
const aiCurve = (j: number): [Pt, Pt, Pt, Pt] => {
  const y = aiY(j) + AI.h / 2;
  const x0 = MEM.x + MEM.w;
  return [[x0, MEM_MID], [x0 + 130, MEM_MID], [AI.x - 130, y], [AI.x, y]];
};

export const S04Connect: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const pop = (at: number) => spring({ frame: frame - at, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });
  const glow = interpolate(frame, [T.connectAt(0), T.JOINED], [0, 1], clamp);
  const pan = interpolate(frame, [T.PAN[0], T.PAN[1]], [0, 1], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const camX = pan * CAM_TO;
  const zoom = interpolate(frame, [0, durationInFrames], [1, 1.03]);

  return (
    <Scene
      blur={0}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.5} />
          {CHANNELS.map((_, i) => (
            <React.Fragment key={i}>
              <Sfx src={asmr.tap(i)} at={T.appearAt(i)} volume={0.55} />
              <Sfx src={asmr.tick(i)} at={T.connectAt(i)} volume={0.6} />
            </React.Fragment>
          ))}
          <Sfx src={asmr.chimeLow} at={T.JOINED} volume={0.45} />
          <Sfx src={asmr.swishLong} at={T.PAN[0]} volume={0.4} />
          {AIS.map((_, j) => (
            <React.Fragment key={j}>
              <Sfx src={asmr.pop(2 + j)} at={T.aiAppear(j)} volume={0.55} />
              <Sfx src={asmr.tick(j + 2)} at={T.linkedAt(j)} volume={0.6} />
            </React.Fragment>
          ))}
          <Sfx src={asmr.chimeLow} at={T.linkedAt(1) + 2} volume={0.45} />
        </>
      }
    >
      <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink, transform: `translateX(${-camX}px) scale(${zoom})`, transformOrigin: `${960 + camX}px 540px` }}>
        <svg width={AI.x + AI.w} height={1080} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
          {CHANNELS.map((_, i) => {
            const p = interpolate(frame, [T.connectAt(i) - 2, T.connectAt(i) + 6], [0, 1], { ...clamp, easing: Easing.bezier(0.4, 0, 0.2, 1) });
            return <path key={`c${i}`} d={curvePath(chCurve(i))} fill="none" stroke="#c9ccd6" strokeWidth={4} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />;
          })}
          {AIS.map((_, j) => {
            const p = interpolate(frame, [T.LINK_AT + j * 3, T.LINK_AT + 8 + j * 3], [0, 1], { ...clamp, easing: Easing.bezier(0.4, 0, 0.2, 1) });
            return <path key={`a${j}`} d={curvePath(aiCurve(j))} fill="none" stroke="#c9ccd6" strokeWidth={4} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />;
          })}
          {/* data flowing: into the memory, then out to the AI */}
          {CHANNELS.flatMap((_, i) =>
            [0, 0.5].map((off) => {
              if (frame < T.connectAt(i) + 8) return null;
              const t = (((frame - T.connectAt(i)) / 24 + off) % 1 + 1) % 1;
              const [x, y] = bez(...chCurve(i), t);
              return <circle key={`dc${i}-${off}`} cx={x} cy={y} r={9} fill={ms.logo.b} opacity={Math.sin(t * Math.PI)} />;
            }),
          )}
          {AIS.flatMap((_, j) =>
            [0, 0.5].map((off) => {
              if (frame < T.linkedAt(j)) return null;
              const t = (((frame - T.linkedAt(j)) / 22 + off) % 1 + 1) % 1;
              const [x, y] = bez(...aiCurve(j), t);
              return <circle key={`da${j}-${off}`} cx={x} cy={y} r={9} fill={ms.logo.c} opacity={Math.sin(t * Math.PI)} />;
            }),
          )}
        </svg>

        {/* The sources */}
        {CHANNELS.map((c, i) => {
          const inP = pop(T.appearAt(i));
          return (
            <div
              key={c.name}
              style={{
                position: 'absolute',
                left: CH.x,
                top: chY(i),
                width: CH.w,
                height: CH.h,
                opacity: inP,
                translate: `${(1 - inP) * -40}px 0px`,
                display: 'flex',
                alignItems: 'center',
                gap: 26,
                padding: '0 36px',
                borderRadius: 30,
                background: ms.white,
                border: `1px solid ${ms.line}`,
                boxShadow: '0 20px 44px rgba(29,29,31,0.08)',
              }}
            >
              <BrandGlyph name={c.glyph} size={76} uid={`link-${i}`} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 48, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.1 }}>{c.name}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 36, fontWeight: 500, color: ms.ink2, marginTop: 2, whiteSpace: 'nowrap' }}>
                  <div style={{ width: 15, height: 15, borderRadius: '50%', background: ms.green, flexShrink: 0 }} />
                      {c.followers !== undefined ? `${full(c.followers)} followers` : c.sub}
                </div>
              </div>
            </div>
          );
        })}

        {/* The one memory */}
        <div
          style={{
            position: 'absolute',
            left: MEM.x,
            top: MEM_Y,
            width: MEM.w,
            height: MEM.h,
            opacity: pop(0),
            borderRadius: 40,
            background: ms.white,
            border: `3px solid rgba(37,110,255,${0.18 + glow * 0.5})`,
            boxShadow: `0 40px 90px rgba(37,110,255,${0.08 + glow * 0.16}), 0 12px 28px rgba(29,29,31,0.06)`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 30,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <LogoMark size={92} />
            <div style={{ fontSize: 84, fontWeight: 600, letterSpacing: '-0.035em' }}>mysocial</div>
          </div>
          <div style={{ fontSize: 56, fontWeight: 600, letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>One connected memory</div>
        </div>

        {/* Your AI */}
        {AIS.map((a, j) => {
          const inP = pop(T.aiAppear(j));
          return (
            <div
              key={a.name}
              style={{
                position: 'absolute',
                left: AI.x,
                top: aiY(j),
                width: AI.w,
                height: AI.h,
                opacity: inP,
                translate: `${(1 - inP) * 40}px 0px`,
                borderRadius: 36,
                background: ms.white,
                border: `1px solid ${ms.line}`,
                boxShadow: '0 24px 54px rgba(29,29,31,0.09)',
                padding: '0 48px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 22,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
                <BrandGlyph name={a.glyph} size={104} uid={`ai-${j}`} />
                <div style={{ fontSize: 68, fontWeight: 700, letterSpacing: '-0.035em' }}>{a.name}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 40, fontWeight: 500, whiteSpace: 'nowrap', color: ms.ink2 }}>
                <div style={{ width: 18, height: 18, borderRadius: '50%', background: ms.green, flexShrink: 0 }} />
                Memory connected
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    </Scene>
  );
};
