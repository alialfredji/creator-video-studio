import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../../../lib/Scene';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { LogoMark } from '../../../lib/Logo';
import { full } from '../../../lib/format';
import { font, ms } from '../../../theme';
import { AIS, bez, connectTiming, curvePath, SOURCES, type ConnectChannel, type Pt } from '../../../lib/connect';
import { SAFE_CX, SAFE_CY } from '../layout';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/*
 * REEL 4 — Channels → one memory → your AI, as ONE continuous scene. The three
 * tiers are laid out top to bottom on one tall board; the camera frames the
 * channels and the memory while the channels connect, then pans down to frame
 * the memory and Claude and ChatGPT while the memory connects to them. Nothing
 * is removed; the camera moves (Mustafa, 2026-09-25: "one big scene instead of
 * two… much more of a camera pan rather than removing the objects").
 * Everything is sized for a phone.
 */

// The board, in world pixels (x centred on the canvas). Six channels make a third row, a little shorter.
const MEM = { w: 900, h: 400 };
const AI = { w: 440, h: 300, gap: 24 };
const board = (n: number) => {
  const rows = Math.ceil(n / 2);
  const CH = { w: 458, h: n > 4 ? 172 : 190, gap: 24 };
  const MEM_TOP = rows * CH.h + (rows - 1) * CH.gap + (n > 4 ? 150 : 170);
  const AI_TOP = MEM_TOP + MEM.h + 190;
  return {
    CH,
    MEM_TOP,
    AI_TOP,
    chX: (i: number) => SAFE_CX + (i % 2 === 0 ? -CH.w - CH.gap / 2 : CH.gap / 2),
    chY: (i: number) => Math.floor(i / 2) * (CH.h + CH.gap),
    /** Camera: the world y that sits at the centre of the safe area. First the channels + memory, then memory + your AI. */
    VIEW_1: (MEM_TOP + MEM.h) / 2,
    VIEW_2: (MEM_TOP + AI_TOP + AI.h) / 2,
  };
};
const aiX = (j: number) => SAFE_CX + (j === 0 ? -AI.w - AI.gap / 2 : AI.gap / 2);

export const connectLen = (channels: ConnectChannel[]) => connectTiming(channels.length).len;
export const CONNECT_LEN = connectLen(SOURCES);


const Card: React.FC<{ x: number; y: number; w: number; h: number; p: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, w, h, p, children, style }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      opacity: Math.min(1, p * 1.5),
      scale: String(0.92 + 0.08 * p),
      borderRadius: 36,
      background: ms.white,
      border: `1px solid ${ms.line}`,
      boxShadow: '0 24px 54px rgba(29,29,31,0.09)',
      ...style,
    }}
  >
    {children}
  </div>
);

const ConnectBoard: React.FC<{ channels: ConnectChannel[] }> = ({ channels }) => {
  const frame = useCurrentFrame();
  const { CH, MEM_TOP, AI_TOP, chX, chY, VIEW_1, VIEW_2 } = board(channels.length);
  const { appearAt, connectAt, JOINED, PAN, aiAppear, LINK_AT, linkedAt } = connectTiming(channels.length);
  const chCurve = (i: number): [Pt, Pt, Pt, Pt] => {
    const x0 = chX(i) + CH.w / 2;
    const y0 = chY(i) + CH.h;
    return [[x0, y0], [x0, y0 + 80], [SAFE_CX, MEM_TOP - 80], [SAFE_CX, MEM_TOP]];
  };
  const aiCurve = (j: number): [Pt, Pt, Pt, Pt] => {
    const x1 = aiX(j) + AI.w / 2;
    const y0 = MEM_TOP + MEM.h;
    return [[SAFE_CX, y0], [SAFE_CX, y0 + 90], [x1, AI_TOP - 90], [x1, AI_TOP]];
  };
  const { fps, durationInFrames } = useVideoConfig();
  const pop = (at: number) => spring({ frame: frame - at, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });
  const glow = interpolate(frame, [connectAt(0), JOINED], [0, 1], clamp);
  const pan = interpolate(frame, [PAN[0], PAN[1]], [0, 1], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const viewY = interpolate(pan, [0, 1], [VIEW_1, VIEW_2]);
  const zoom = interpolate(frame, [0, durationInFrames], [1, 1.03]);

  return (
    <Scene
      blur={0}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.5} />
          {channels.map((_, i) => (
            <React.Fragment key={i}>
              <Sfx src={asmr.tap(i)} at={appearAt(i)} volume={0.55} />
              <Sfx src={asmr.tick(i)} at={connectAt(i)} volume={0.6} />
            </React.Fragment>
          ))}
          <Sfx src={asmr.chimeLow} at={JOINED} volume={0.45} />
          <Sfx src={asmr.swishLong} at={PAN[0]} volume={0.4} />
          {AIS.map((_, j) => (
            <React.Fragment key={j}>
              <Sfx src={asmr.pop(2 + j)} at={aiAppear(j)} volume={0.5} />
              <Sfx src={asmr.tick(j + 2)} at={linkedAt(j)} volume={0.6} />
            </React.Fragment>
          ))}
          <Sfx src={asmr.chimeLow} at={linkedAt(1) + 2} volume={0.45} />
        </>
      }
    >
      <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink, transform: `translateY(${SAFE_CY - viewY}px) scale(${zoom})`, transformOrigin: `50% ${viewY}px` }}>
        <svg width={1080} height={AI_TOP + AI.h + 40} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
          {channels.map((_, i) => {
            const p = interpolate(frame, [connectAt(i) - 2, connectAt(i) + 6], [0, 1], { ...clamp, easing: Easing.bezier(0.4, 0, 0.2, 1) });
            return <path key={`c${i}`} d={curvePath(chCurve(i))} fill="none" stroke="#c9ccd6" strokeWidth={5} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />;
          })}
          {AIS.map((_, j) => {
            const p = interpolate(frame, [LINK_AT + j * 3, LINK_AT + 8 + j * 3], [0, 1], { ...clamp, easing: Easing.bezier(0.4, 0, 0.2, 1) });
            return <path key={`a${j}`} d={curvePath(aiCurve(j))} fill="none" stroke="#c9ccd6" strokeWidth={5} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />;
          })}
          {/* data flowing: into the memory, then out to the AI */}
          {channels.flatMap((_, i) =>
            [0, 0.5].map((off) => {
              if (frame < connectAt(i) + 6) return null;
              const t = (((frame - connectAt(i)) / 22 + off) % 1 + 1) % 1;
              const [x, y] = bez(...chCurve(i), t);
              return <circle key={`dc${i}-${off}`} cx={x} cy={y} r={11} fill={ms.logo.b} opacity={Math.sin(t * Math.PI)} />;
            }),
          )}
          {AIS.flatMap((_, j) =>
            [0, 0.5].map((off) => {
              if (frame < linkedAt(j)) return null;
              const t = (((frame - linkedAt(j)) / 22 + off) % 1 + 1) % 1;
              const [x, y] = bez(...aiCurve(j), t);
              return <circle key={`da${j}-${off}`} cx={x} cy={y} r={11} fill={ms.logo.c} opacity={Math.sin(t * Math.PI)} />;
            }),
          )}
        </svg>

        {/* Tier 1: his four connected channels */}
        {channels.map((c, i) => {
          return (
            <Card key={c.name} x={chX(i)} y={chY(i)} w={CH.w} h={CH.h} p={pop(appearAt(i))} style={{ padding: '26px 28px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <BrandGlyph name={c.glyph} size={72} uid={`rc-${i}`} />
                <div style={{ fontSize: 52, fontWeight: 700, letterSpacing: '-0.03em' }}>{c.name}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 40, fontWeight: 500, color: ms.ink2, whiteSpace: 'nowrap' }}>
                <div style={{ width: 16, height: 16, borderRadius: '50%', background: ms.green, flexShrink: 0 }} />
                    {c.followers !== undefined ? `${full(c.followers)} followers` : c.sub}
              </div>
            </Card>
          );
        })}

        {/* Tier 2: the one memory */}
        <Card
          x={SAFE_CX - MEM.w / 2}
          y={MEM_TOP}
          w={MEM.w}
          h={MEM.h}
          p={pop(0)}
          style={{
            borderRadius: 44,
            border: `3px solid rgba(37,110,255,${0.18 + glow * 0.5})`,
            boxShadow: `0 40px 90px rgba(37,110,255,${0.08 + glow * 0.18}), 0 12px 28px rgba(29,29,31,0.06)`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 28,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <LogoMark size={110} />
            <div style={{ fontSize: 104, fontWeight: 600, letterSpacing: '-0.04em' }}>mysocial</div>
          </div>
          <div style={{ fontSize: 64, fontWeight: 600, letterSpacing: '-0.03em' }}>One connected memory</div>
        </Card>

        {/* Tier 3: your AI */}
        {AIS.map((a, j) => {
          return (
            <Card key={a.name} x={aiX(j)} y={AI_TOP} w={AI.w} h={AI.h} p={pop(aiAppear(j))} style={{ padding: '0 30px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <BrandGlyph name={a.glyph} size={104} uid={`ra-${j}`} />
                <div style={{ fontSize: 60, fontWeight: 700, letterSpacing: '-0.035em' }}>{a.name}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 38, fontWeight: 500, whiteSpace: 'nowrap', color: ms.ink2 }}>
                <div style={{ width: 18, height: 18, borderRadius: '50%', background: ms.green, flexShrink: 0 }} />
                Memory connected
              </div>
            </Card>
          );
        })}
      </AbsoluteFill>
    </Scene>
  );
};

/** Every cut uses the six sources: his four connected accounts, then YouTube and Substack (Mustafa, 2026-09-25). */
export const R04Connect: React.FC = () => <ConnectBoard channels={SOURCES} />;
