import React from 'react';
import { AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { full } from '../lib/format';
import { readFrames } from '../lib/read';
import { SAFE, SAFE_CY, useTall } from '../lib/canvas';
import { audience, commentAsk } from '../data/memory';
import { font, logoGradient, ms } from '../theme';

/*
 * SCENE 6e — It knows what they're asking for (Mustafa, 2026-09-25: "a kinetic
 * comment section… what your audience is asking for", then "really rethink
 * the comments… step by step, like a motion designer").
 *
 * The first version scrolled a column of grey comment rows: it read as a
 * loading state, the moment of finding the signal was buried mid-scroll, and
 * it ended on a card. This one tells it in steps, with a speed ramp:
 *   1. the line, then it settles at the top;
 *   2. the source: one big comment icon;
 *   3. the flood: comment bubbles burst out of it and fan across the frame,
 *      fast, while the count runs to every comment Mysocial analyzed;
 *   4. slow motion: the burst settles into a still cloud, the noise fades
 *      back, and the bubbles that ask light up blue;
 *   5. the pull: the blue ones are drawn together and become one giant speech
 *      bubble, the question they share, in Mysocial's words (its gap label);
 *   6. the gap: a tag lands under it, how little of it he has covered.
 * The small bubbles are shapes, never words: commenters are third parties.
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const ASKING_LINE = 'It knows what they’re asking for.';

// Timing
const UP = Math.round(readFrames(ASKING_LINE) * 0.5);
const ICON_AT = UP + 4;
export const BURST = [UP + 10, UP + 40] as const;
const SLOW = [UP + 36, UP + 52] as const;
const PULL = [UP + 56, UP + 72] as const;
const ASK_AT = UP + 66;
const TAG_AT = ASK_AT + 20;
export const ASKING_LEN = TAG_AT + Math.round(readFrames(`${commentAsk.people} people keep asking for ${commentAsk.label}`) * 0.55);

/** The cloud: jittered cells so it fills the frame evenly; about one in four asks. Fewer, bigger bubbles on a phone. */
const GRID = { tall: { cols: 3, rows: 8 }, wide: { cols: 6, rows: 6 } };
const bubbles = Array.from({ length: 48 }, (_, i) => {
  const r = (k: string) => random(`b-${i}-${k}`);
  return {
    i,
    jx: r('x') - 0.5,
    jy: r('y') - 0.5,
    w: 0.62 + r('w') * 0.34,
    delay: r('d') * 12,
    tilt: (r('t') - 0.5) * 8,
    asks: r('a') < 0.26,
    hue: 195 + r('h') * 40,
  };
});

const SmallBubble: React.FC<{ w: number; h: number; asks: boolean; lit: number; hue: number; tail: 'left' | 'right' }> = ({ w, h, asks, lit, hue, tail }) => {
  const on = asks && lit > 0;
  const edge = on ? `rgba(37,110,255,${0.3 + 0.6 * lit})` : ms.line;
  const fill = on ? `rgba(233,242,255,${0.6 + 0.4 * lit})` : ms.white;
  const stroke = 1.5 + 1.5 * (on ? lit : 0);
  return (
    <div style={{ position: 'relative', width: w, height: h }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: h / 2,
          background: fill,
          border: `${stroke}px solid ${edge}`,
          boxShadow: on ? `0 0 ${36 * lit}px rgba(86,204,242,${0.45 * lit})` : '0 10px 26px rgba(29,29,31,0.07)',
          display: 'flex',
          alignItems: 'center',
          gap: h * 0.18,
          padding: `0 ${h * 0.24}px`,
        }}
      >
        <div style={{ width: h * 0.5, height: h * 0.5, borderRadius: '50%', flexShrink: 0, background: `linear-gradient(135deg, hsl(${hue}, 70%, 76%), hsl(335, 60%, 85%))` }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: h * 0.12 }}>
          <div style={{ width: '38%', height: h * 0.13, borderRadius: 99, background: '#b9bdc8' }} />
          <div style={{ width: '82%', height: h * 0.15, borderRadius: 99, background: '#cfd2da' }} />
        </div>
        {asks && (
          <div
            style={{
              width: h * 0.46,
              height: h * 0.46,
              borderRadius: '50%',
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              background: lit > 0.5 ? ms.logo.c : ms.fill,
              color: lit > 0.5 ? '#fff' : ms.grey,
              fontFamily: font.sans,
              fontSize: h * 0.3,
              fontWeight: 800,
            }}
          >
            ?
          </div>
        )}
      </div>
      {/* the tail */}
      <div
        style={{
          position: 'absolute',
          bottom: -h * 0.12,
          [tail]: h * 0.36,
          width: h * 0.3,
          height: h * 0.3,
          background: fill,
          borderRight: `${stroke}px solid ${edge}`,
          borderBottom: `${stroke}px solid ${edge}`,
          transform: 'rotate(45deg)',
          borderBottomRightRadius: 4,
        }}
      />
    </div>
  );
};

const CommentIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 64 64">
    <defs>
      <linearGradient id="ask-icon" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={ms.logo.a} />
        <stop offset="100%" stopColor={ms.logo.c} />
      </linearGradient>
    </defs>
    <path d="M32 8C17.6 8 6 17.9 6 30.2c0 6.6 3.4 12.6 8.8 16.7L12.6 57l11.6-6.3c2.5.6 5.1.9 7.8.9 14.4 0 26-9.9 26-22.2S46.4 8 32 8Z" fill="#fff" stroke="url(#ask-icon)" strokeWidth={4} strokeLinejoin="round" />
    {[22, 32, 42].map((cx) => (
      <circle key={cx} cx={cx} cy={30} r={3.4} fill="url(#ask-icon)" />
    ))}
  </svg>
);

export const S06eAsking: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const tall = useTall();

  // 1 · the line
  const head = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const up = spring({ frame: frame - UP, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 12 });
  const headY = interpolate(up, [0, 1], [tall ? SAFE_CY : 540, tall ? SAFE.top + 75 : 96]);
  const headK = interpolate(up, [0, 1], [1, 0.5]);

  // 2 · the source, 3 · the flood, 4 · slow motion, 5 · the pull, 6 · the gap
  const icon = spring({ frame: frame - ICON_AT, fps, config: { damping: 11, mass: 0.5, stiffness: 200 }, durationInFrames: 14 });
  const iconOut = interpolate(frame, [SLOW[0], SLOW[1]], [1, 0], clamp);
  const slow = interpolate(frame, SLOW, [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const lit = spring({ frame: frame - SLOW[0] - 6, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 10 });
  const pull = interpolate(frame, PULL, [0, 1], { ...clamp, easing: Easing.bezier(0.55, 0, 0.25, 1) });
  const ask = spring({ frame: frame - ASK_AT, fps, config: { damping: 13, mass: 0.55, stiffness: 170 }, durationInFrames: 16 });
  const tag = spring({ frame: frame - TAG_AT, fps, config: { damping: 14, mass: 0.45, stiffness: 200 }, durationInFrames: 12 });
  const count = Math.floor(interpolate(frame, [BURST[0], SLOW[0]], [0, audience.commentsRead], { ...clamp, easing: Easing.out(Easing.cubic) }));

  // Where things sit.
  const field = tall ? { left: 70, right: 1010, top: SAFE.top + 170, bottom: SAFE.bottom } : { left: 110, right: 1810, top: 190, bottom: 1010 };
  const origin = { x: width / 2, y: tall ? SAFE_CY + 80 : 600 };
  const grid = tall ? GRID.tall : GRID.wide;
  const bubbleH = tall ? 96 : 72;
  const cellW = (field.right - field.left) / grid.cols;
  const cellH = (field.bottom - field.top) / grid.rows;
  const askBox = tall ? { w: 940, y: SAFE_CY + 20 } : { w: 1240, y: 520 };

  return (
    <Scene
      blur={0}
      tone={ms.ice}
      vignette={false}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.4} />
          <Sfx src={asmr.pop(2)} at={ICON_AT} volume={0.5} />
          <Sfx src={asmr.swishLong} at={BURST[0]} volume={0.5} />
          {Array.from({ length: 14 }, (_, k) => (
            <Sfx key={k} src={asmr.tick(k)} at={BURST[0] + Math.round(k * 1.6)} volume={0.16 + (k % 3) * 0.04} />
          ))}
          <Sfx src={asmr.pop(3)} at={SLOW[0] + 6} volume={0.4} />
          <Sfx src={asmr.pop(4)} at={SLOW[0] + 9} volume={0.35} />
          <Sfx src={asmr.swishSoft} at={PULL[0]} volume={0.45} />
          <Sfx src={asmr.pop(5)} at={ASK_AT} volume={0.55} />
          <Sfx src={asmr.chime} at={ASK_AT + 2} volume={0.4} />
          <Sfx src={asmr.tap(2)} at={TAG_AT} volume={0.5} />
        </>
      }
    >
      <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink }}>
        {/* the flood: every bubble flies from the icon to its place in the cloud */}
        {bubbles.slice(0, grid.cols * grid.rows).map((b) => {
          const col = b.i % grid.cols;
          const row = Math.floor(b.i / grid.cols);
          const t0 = BURST[0] + b.delay;
          const t = interpolate(frame, [t0, t0 + 20], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
          if (t <= 0) return null;
          const w = cellW * 0.92 * b.w;
          const home = { x: field.left + (col + 0.5 + b.jx * 0.3) * cellW, y: field.top + (row + 0.5 + b.jy * 0.35) * cellH };
          // a fountain arc: out of the icon, up and over, into place
          const cx = (origin.x + home.x) / 2;
          const cyArc = Math.min(origin.y, home.y) - 180;
          const mt = 1 - t;
          const px = mt * mt * origin.x + 2 * mt * t * cx + t * t * home.x;
          const py = mt * mt * origin.y + 2 * mt * t * cyArc + t * t * home.y;
          // pulled into the big bubble
          const target = { x: origin.x + (col - (grid.cols - 1) / 2) * 40, y: askBox.y };
          const x = b.asks ? interpolate(pull, [0, 1], [px, target.x]) : px;
          const y = b.asks ? interpolate(pull, [0, 1], [py, target.y]) : py;
          const noise = b.asks ? 1 : interpolate(slow, [0, 1], [1, 0.32]) * interpolate(pull, [0, 1], [1, 0]);
          const opacity = Math.min(1, t * 3) * noise * (b.asks ? interpolate(pull, [0.6, 1], [1, 0], clamp) : 1);
          if (opacity < 0.01) return null;
          const scale = interpolate(t, [0, 1], [0.3, 1]) * (b.asks ? interpolate(pull, [0, 1], [1 + 0.12 * lit, 0.5]) : 1);
          return (
            <div
              key={b.i}
              style={{
                position: 'absolute',
                left: x - w / 2,
                top: y - bubbleH / 2,
                opacity,
                scale: String(scale),
                rotate: `${b.tilt * (1 - pull)}deg`,
                filter: !b.asks && slow > 0 ? `blur(${3 * slow}px)` : undefined,
                zIndex: b.asks ? 2 : 1,
              }}
            >
              <SmallBubble w={w} h={bubbleH} asks={b.asks} lit={b.asks ? lit : 0} hue={b.hue} tail={col % 2 ? 'right' : 'left'} />
            </div>
          );
        })}

        {/* the source */}
        <div
          style={{
            position: 'absolute',
            left: origin.x,
            top: origin.y,
            translate: '-50% -50%',
            opacity: Math.min(1, icon * 1.5) * iconOut,
            scale: String((0.5 + 0.5 * icon) * interpolate(frame, [BURST[0], BURST[0] + 4, BURST[0] + 10], [1, 1.18, 1], clamp)),
            zIndex: 3,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 22,
          }}
        >
          <div style={{ filter: 'drop-shadow(0 20px 40px rgba(37,110,255,0.25))' }}>
            <CommentIcon size={tall ? 230 : 200} />
          </div>
          <div
            style={{
              padding: '12px 30px',
              borderRadius: 999,
              background: ms.ink,
              color: ms.white,
              fontSize: tall ? 44 : 40,
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
              whiteSpace: 'nowrap',
              opacity: interpolate(frame, [BURST[0], BURST[0] + 4], [0, 1], clamp),
            }}
          >
            {full(count)} comments
          </div>
        </div>

        {/* 5 · the question they share, as one giant speech bubble */}
        <div
          style={{
            position: 'absolute',
            left: width / 2 - askBox.w / 2,
            width: askBox.w,
            top: askBox.y,
            translate: '0 -50%',
            opacity: Math.min(1, ask * 1.5),
            scale: String(0.6 + 0.4 * ask),
            visibility: ask < 0.01 ? 'hidden' : 'visible',
            zIndex: 4,
          }}
        >
          <div style={{ textAlign: 'center', fontSize: tall ? 40 : 38, fontWeight: 700, letterSpacing: '0.1em', marginBottom: 24 }}>
            <span style={{ backgroundImage: logoGradient, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{commentAsk.people} PEOPLE KEEP ASKING FOR</span>
          </div>
          <div
            style={{
              position: 'relative',
              padding: tall ? '54px 56px' : '56px 76px',
              borderRadius: 56,
              background: ms.white,
              border: `3px solid ${ms.logo.c}`,
              boxShadow: '0 40px 100px rgba(29,29,31,0.08), 0 0 120px rgba(86,204,242,0.35)',
              textAlign: 'center',
              fontSize: tall ? 84 : 92,
              fontWeight: 700,
              letterSpacing: '-0.045em',
              lineHeight: 1.05,
              textWrap: 'balance',
            }}
          >
            {commentAsk.label}
            <div
              style={{
                position: 'absolute',
                bottom: -24,
                left: 110,
                width: 48,
                height: 48,
                background: ms.white,
                borderRight: `3px solid ${ms.logo.c}`,
                borderBottom: `3px solid ${ms.logo.c}`,
                transform: 'rotate(45deg)',
                borderBottomRightRadius: 6,
              }}
            />
          </div>
          {/* 6 · the gap */}
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 54 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '16px 32px',
                borderRadius: 999,
                background: ms.white,
                border: `1.5px solid ${ms.line}`,
                boxShadow: '0 14px 34px rgba(29,29,31,0.08)',
                fontSize: tall ? 42 : 40,
                fontWeight: 600,
                color: ms.ink2,
                opacity: Math.min(1, tag * 1.5),
                translate: `0px ${(1 - tag) * 24}px`,
              }}
            >
              <div style={{ width: 16, height: 16, borderRadius: '50%', background: '#ff9f0a', flexShrink: 0 }} />
              You’ve covered it in {commentAsk.coveredPosts} post
            </div>
          </div>
        </div>
      </AbsoluteFill>

      {/* nothing passes under the settled line */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: tall ? SAFE.top + 120 : 140, background: `linear-gradient(${ms.ice} 0%, ${ms.ice} 70%, ${ms.ice}00 100%)`, opacity: up, zIndex: 5 }} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: headY,
          translate: '0 -50%',
          textAlign: 'center',
          fontFamily: font.sans,
          fontSize: tall ? 96 : 116,
          fontWeight: 700,
          letterSpacing: '-0.045em',
          lineHeight: 1.02,
          whiteSpace: 'pre',
          color: ms.ink,
          opacity: head,
          scale: String(headK * (0.96 + 0.04 * head)),
          zIndex: 6,
        }}
      >
        {tall ? 'It knows what\nthey’re asking for.' : ASKING_LINE}
      </div>
    </Scene>
  );
};
