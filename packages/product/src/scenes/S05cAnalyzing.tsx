import React from 'react';
import { AbsoluteFill, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { LogoMark } from '../lib/Logo';
import { Check } from '../lib/icons';
import { full } from '../lib/format';
import { readFrames } from '../lib/read';
import { audience, channels } from '../data/memory';
import { font, logoGradient, ms } from '../theme';
import { SAFE_CY, useTall } from '../lib/canvas';

/*
 * SCENE 5c — Analyzing your content, then the payoff, kinetic. First the app's
 * stage rows, big and centred, counting up and checking. Then "Your memory is
 * ready" and nothing else (Mustafa: no list under it). The line duplicates in
 * a fast stack, each copy bigger and bolder than the one before it (memory
 * growing, getting better), with a rising pop on each. The older copies fly
 * off and the last one lands huge, in the mark's gradient, and holds for its
 * reading time.
 */

/** The rows finish and the kinetic line takes over. */
const READY = 36;
const LINE = 'Your memory is ready';

/** The stack: size and weight grow, colour goes from pale to the gradient. */
const COPIES = [
  { size: 52, weight: 400, color: '#c7c7cc' },
  { size: 68, weight: 500, color: '#aeaeb2' },
  { size: 88, weight: 600, color: '#86868b' },
  { size: 112, weight: 700, color: ms.ink2 },
  { size: 146, weight: 900, color: 'gradient' },
] as const;
/** Frames between copies: fast enough to read as one gesture. */
const EVERY = 3;
const spawnAt = (i: number) => READY + i * EVERY;
const LAST = COPIES.length - 1;
/** The older copies fly off once the last one has landed. */
export const CLEAR = spawnAt(LAST) + 7;
const LANDED = CLEAR + 6;
export const ANALYZING_LEN = LANDED + readFrames(LINE);

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** The brand dots breathing in sequence: the app's "wave" state for an active row. */
const Wave: React.FC<{ size: number }> = ({ size }) => {
  const frame = useCurrentFrame();
  const pop = [0, 1, 2].map((i) => 0.72 + 0.28 * Math.sin(frame * 0.4 - i * 1.3)) as [number, number, number];
  return <LogoMark size={size} pop={pop} />;
};

const Row: React.FC<{ from: number; until: number; children: React.ReactNode }> = ({ from, until, children }) => {
  const frame = useCurrentFrame();
  const tall = useTall();
  const state = frame >= until ? 'done' : frame >= from ? 'active' : 'pending';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 26, height: tall ? 104 : 96, opacity: state === 'pending' ? 0.35 : 1 }}>
      <div style={{ width: tall ? 64 : 56, display: 'flex', justifyContent: 'center' }}>
        {state === 'done' ? <Check size={tall ? 62 : 54} /> : state === 'active' ? <Wave size={tall ? 60 : 52} /> : <div style={{ width: 16, height: 16, borderRadius: '50%', background: ms.grey }} />}
      </div>
      <div style={{ fontSize: tall ? 56 : 56, fontWeight: 600, letterSpacing: '-0.02em', color: state === 'done' ? ms.ink2 : ms.ink, fontVariantNumeric: 'tabular-nums' }}>
        {children}
      </div>
    </div>
  );
};

/**
 * On a vertical reel every copy breaks onto two lines ("Your memory / is
 * ready"), so the last one lands about 140px tall rather than shrinking to fit
 * one line across a phone.
 */
const TALL_K = 0.95;
const TALL_LINE = 'Your memory\nis ready';
/** Line height of copy i, for stacking. */
const lineH = (i: number, k = 1, lines = 1) => COPIES[i].size * k * 1.08 * lines;

/** The kinetic stack: every copy's vertical offset from the centre line, its scale and its opacity. */
const Stack: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tall = useTall();
  const k = tall ? TALL_K : 1;
  const lines = tall ? 2 : 1;
  const cy = tall ? SAFE_CY : 540;
  const inP = COPIES.map((_, i) => spring({ frame: frame - spawnAt(i), fps, config: { damping: 14, mass: 0.4, stiffness: 220 }, durationInFrames: 9 }));
  // Each new copy lands on the centre line and pushes the ones before it up by its height.
  const pushAbove = (i: number) => COPIES.reduce((y, _, j) => (j > i ? y + lineH(j, k, lines) * Math.min(1, inP[j]) : y), 0);
  const clear = interpolate(frame, [CLEAR, CLEAR + 6], [0, 1], { ...clamp, easing: (t) => t * t });
  const settle = spring({ frame: frame - CLEAR, fps, config: { damping: 12, mass: 0.5, stiffness: 180 }, durationInFrames: 12 });
  // After it lands, the final line breathes very slightly so the frame is never still.
  const breathe = interpolate(frame, [LANDED, ANALYZING_LEN], [1, 1.035], clamp);

  return (
    <AbsoluteFill style={{ fontFamily: font.sans }}>
      {COPIES.map((c, i) => {
        if (frame < spawnAt(i)) return null;
        const final = i === LAST;
        const p = inP[i];
        const y = -pushAbove(i) - (final ? 0 : clear * 260 * k);
        const opacity = final ? Math.min(1, p * 1.6) : Math.min(1, p * 1.6) * (1 - clear);
        const scale = final ? (0.7 + 0.3 * p) * (frame >= CLEAR ? 0.94 + 0.06 * settle : 1) * breathe : 0.8 + 0.2 * p;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: cy - lineH(i, k, lines) / 2 + y,
              height: lineH(i, k, lines),
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              opacity,
              scale: String(scale),
              filter: !final && clear > 0 ? `blur(${clear * 6}px)` : undefined,
            }}
          >
            <div
              style={{
                fontSize: c.size * k,
                fontWeight: c.weight,
                letterSpacing: '-0.045em',
                lineHeight: 1.04,
                whiteSpace: 'pre',
                textAlign: 'center',
                ...(c.color === 'gradient'
                  ? { backgroundImage: logoGradient, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }
                  : { color: c.color }),
              }}
            >
              {tall ? TALL_LINE : LINE}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** `readyOnly`: the payoff alone, without the analysis rows (the short cut goes straight from the scan to it). */
export const S05cAnalyzing: React.FC<{ readyOnly?: boolean }> = ({ readyOnly = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tall = useTall();
  const inP = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const count = (to: number, from: number, until: number) =>
    full(Math.floor(interpolate(frame, [from, until], [0, to], { ...clamp, easing: easeOut })));
  // Every row checked, a beat to see it, rows out; then the line takes the frame.
  const rowsOut = interpolate(frame, [READY - 5, READY], [1, 0], clamp);

  return (
    <Scene
      blur={0}
      sfx={
        <>
          {!readyOnly && (
            <>
              <Sfx src={asmr.swishSoft} at={0} volume={0.45} />
              {[14, 22, 26, 30].map((at, k) => (
                <Sfx key={at} src={asmr.tick(k)} at={at} volume={0.4} />
              ))}
            </>
          )}
          {/* each copy: a pop, climbing in pitch as it grows */}
          {COPIES.map((_, i) => (
            <Sfx key={`c${i}`} src={asmr.pop(i + 1)} at={spawnAt(i)} volume={0.45 + i * 0.05} />
          ))}
          <Sfx src={asmr.swishSoft} at={CLEAR} volume={0.4} />
          <Sfx src={asmr.chime} at={CLEAR + 2} volume={0.5} />
        </>
      }
    >
      {!readyOnly && frame < READY && (
        <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink, opacity: inP * rowsOut, translate: `0px ${(1 - inP) * 30}px` }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: tall ? SAFE_CY - 320 : 290, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: tall ? 20 : 30 }}>
            <LogoMark size={tall ? 72 : 92} />
            <div style={{ fontSize: tall ? 72 : 92, fontWeight: 700, letterSpacing: '-0.045em' }}>Analyzing your content</div>
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: tall ? SAFE_CY - 190 : 440, display: 'flex', justifyContent: 'center' }}>
            <div>
              <Row from={0} until={0}>{channels.length} channels connected</Row>
              <Row from={0} until={22}>Analyzing {count(audience.postsRead, 0, 22)} posts</Row>
              <Row from={2} until={14}>Transcribing videos</Row>
              <Row from={4} until={26}>Analyzing {count(audience.commentsRead, 4, 26)} comments</Row>
              <Row from={14} until={30}>Finding the patterns</Row>
            </div>
          </div>
        </AbsoluteFill>
      )}
      <Stack />
    </Scene>
  );
};

/**
 * "Your memory is ready" on its own: the scene entered on the frame the
 * first copy appears, so the stack starts on the cut.
 */
export const READY_FROM = READY;
export const MEMORY_READY_LEN = ANALYZING_LEN - READY_FROM;
export const S05cMemoryReady: React.FC = () => {
  // As long as the slot it is given (the music cut gives it 72 frames): a fixed
  // length here left the last frames of a longer slot empty, a black flash.
  const { durationInFrames } = useVideoConfig();
  return (
    <Sequence from={-READY_FROM} durationInFrames={durationInFrames + READY_FROM} layout="none">
      <S05cAnalyzing readyOnly />
    </Sequence>
  );
};
