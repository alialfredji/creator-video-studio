import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from './Sfx';
import { asmr } from './asmr';
import { full } from './format';
import { readFrames } from './read';
import { instagramFollowersYear } from '../data/memory';
import { logoGradient, ms } from '../theme';

/*
 * The end state, shared by the landscape film (S16Grow) and the reels
 * (R16Grow): "Make more of what wins." settles at the top, his top post's
 * real views and likes count up, then the camera pans down to his real
 * Instagram follower curve for the year. Timing, sound, the numbers and the
 * curve live here; each scene only lays them out for its canvas.
 */

export const GROW_LINE = 'Make more of what wins.';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Timing
/** The line alone first (a set-up line: about 60% of its reading time), then it moves up. */
export const UP = Math.round(readFrames(GROW_LINE) * 0.6);
export const POST_AT = UP + 2;
export const VIEWS = [UP + 10, UP + 28] as const;
export const LIKES = [UP + 16, UP + 32] as const;
/** The two figures land and hold for about half their reading time; then the camera pans down. */
const PAN_AT = LIKES[1] + Math.round(readFrames('2,164,673 views 282,881 likes') * 0.45);
export const PAN = [PAN_AT, PAN_AT + 20] as const;
export const CHART = [PAN[0] + 12, PAN[0] + 48] as const;
export const CHIP_AT = CHART[1] + 2;
export const GROW_LEN = CHIP_AT + Math.round(readFrames('Instagram followers 34,261 +319%') * 0.5);

// The curve: x by date, y from zero so 4× looks like 4×.
const PTS = instagramFollowersYear.points.map(([d, v]) => ({ t: Date.parse(d), v }));
export const T0 = PTS[0].t;
export const T1 = PTS[PTS.length - 1].t;
const Y_MAX = 36000;
const FIRST = PTS[0].v;
const LAST = PTS[PTS.length - 1].v;
/** 26,095 / 8,166 = 319.56% → "+319%", truncated like every figure in the film. */
export const GROWTH = `+${Math.floor(((LAST - FIRST) / FIRST) * 100)}%`;
/** Followers at time t, straight between snapshots. */
export const valueAt = (t: number) => {
  for (let i = 1; i < PTS.length; i++) {
    if (t <= PTS[i].t) return interpolate(t, [PTS[i - 1].t, PTS[i].t], [PTS[i - 1].v, PTS[i].v]);
  }
  return LAST;
};
export const monthYear = (t: number) => new Date(t).toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Every moving value in the scene, frame by frame. */
export const useGrow = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = (f: number, d = 8) => spring({ frame: frame - f, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: d });
  const count = (range: readonly [number, number], to: number) => Math.floor(interpolate(frame, range, [0, to], { ...clamp, easing: Easing.out(Easing.cubic) }));
  const pan = interpolate(frame, PAN, [0, 1], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const drawn = interpolate(frame, CHART, [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const tNow = T0 + drawn * (T1 - T0);
  return {
    frame,
    at,
    count,
    headIn: at(0),
    up: spring({ frame: frame - UP, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 12 }),
    post: at(POST_AT, 10),
    viewsIn: at(VIEWS[0] - 2),
    likesIn: at(LIKES[0] - 2),
    pan,
    /** The post and its figures fade as the camera leaves them, so nothing slides under the line. */
    leave: interpolate(pan, [0, 0.55], [1, 0], clamp),
    chartIn: at(PAN[0] + 4, 10),
    drawn,
    tNow,
    followers: Math.floor(valueAt(tNow)),
    landed: spring({ frame: frame - CHART[1], fps, config: { damping: 11, mass: 0.5, stiffness: 200 }, durationInFrames: 12 }),
    chip: spring({ frame: frame - CHIP_AT, fps, config: { damping: 12, mass: 0.45, stiffness: 200 }, durationInFrames: 12 }),
    tilt: interpolate(frame, [POST_AT, PAN[0]], [-1.2, -0.4], clamp),
  };
};

export const GrowSfx: React.FC = () => (
  <>
    <Sfx src={asmr.swishSoft} at={0} volume={0.4} />
    <Sfx src={asmr.swishSoft} at={UP} volume={0.35} />
    <Sfx src={asmr.pop(2)} at={POST_AT + 2} volume={0.45} />
    {Array.from({ length: Math.floor((LIKES[1] - VIEWS[0]) / 3) }, (_, k) => (
      <Sfx key={`c${k}`} src={asmr.tick(k)} at={VIEWS[0] + k * 3} volume={0.2 + k * 0.012} />
    ))}
    <Sfx src={asmr.pop(4)} at={VIEWS[1]} volume={0.5} />
    <Sfx src={asmr.pop(3)} at={LIKES[1]} volume={0.5} />
    <Sfx src={asmr.swishLong} at={PAN[0]} volume={0.4} />
    <Sfx src={asmr.rise} at={CHART[1] - 60} volume={0.45} />
    <Sfx src={asmr.chime} at={CHART[1]} volume={0.55} />
    <Sfx src={asmr.pop(5)} at={CHIP_AT} volume={0.5} />
    <Sfx src={asmr.sparkle} at={CHIP_AT + 1} volume={0.4} />
  </>
);

export const Eye: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <path d="M12 5C6.5 5 2.7 9.2 1.5 12c1.2 2.8 5 7 10.5 7s9.3-4.2 10.5-7C21.3 9.2 17.5 5 12 5z" fill={ms.ink} />
    <circle cx={12} cy={12} r={4.2} fill="#fff" />
    <circle cx={12} cy={12} r={2.3} fill={ms.ink} />
  </svg>
);

export const Heart: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <path fill="#ff3040" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 2.9 4.5 6.6 4.5c2.1 0 3.6 1.1 4.4 2.6.8-1.5 2.3-2.6 4.4-2.6 3.7 0 5.7 3.8 4.2 7.2C18.5 16.4 12 21 12 21z" />
  </svg>
);

/** A figure row: icon, the number right-aligned in a fixed box (so it doesn't jitter as it counts), the unit. */
export const GrowFigure: React.FC<{
  icon: React.ReactNode;
  value: number;
  unit: string;
  left: number;
  top: number;
  height: number;
  numberW: number;
  size: number;
  unitSize: number;
  p: number;
}> = ({ icon, value, unit, left, top, height, numberW, size, unitSize, p }) => (
  <div style={{ position: 'absolute', left, top, height, display: 'flex', alignItems: 'center', gap: size * 0.21, opacity: Math.min(1, p * 2), translate: `0px ${(1 - p) * 24}px` }}>
    {icon}
    <div style={{ width: numberW, textAlign: 'right', fontSize: size, fontWeight: 800, letterSpacing: '-0.045em', fontVariantNumeric: 'tabular-nums', color: ms.ink }}>{full(value)}</div>
    <div style={{ fontSize: unitSize, fontWeight: 600, letterSpacing: '-0.02em', color: ms.ink2 }}>{unit}</div>
  </div>
);

/** The follower count, counting with the curve, and the growth chip that pops when it lands. */
export const GrowCounter: React.FC<{ followers: number; landed: number; chip: number; landedYet: boolean; numberW: number; size: number; chipSize: number }> = ({
  followers,
  landed,
  chip,
  landedYet,
  numberW,
  size,
  chipSize,
}) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: size * 0.15 }}>
    <div
      style={{
        width: numberW,
        textAlign: 'right',
        fontSize: size,
        fontWeight: 800,
        letterSpacing: '-0.05em',
        lineHeight: 1,
        fontVariantNumeric: 'tabular-nums',
        backgroundImage: logoGradient,
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        color: 'transparent',
        scale: String(landedYet ? 0.94 + 0.06 * landed : 0.94),
        transformOrigin: '100% 50%',
      }}
    >
      {full(followers)}
    </div>
    <div
      style={{
        padding: `${chipSize * 0.23}px ${chipSize * 0.5}px`,
        borderRadius: 999,
        background: ms.logo.c,
        color: '#fff',
        fontSize: chipSize,
        fontWeight: 800,
        letterSpacing: '-0.03em',
        opacity: Math.min(1, chip * 1.5),
        scale: String(0.6 + 0.4 * chip),
      }}
    >
      {GROWTH}
    </div>
  </div>
);

/** The curve drawn so far, in a box at (left, top) of w × h, with the first and last month under it. */
export const GrowChart: React.FC<{ left: number; top: number; w: number; h: number; drawn: number; tNow: number; landed: number; labelSize: number; stroke: number; uid: string }> = ({
  left,
  top,
  w,
  h,
  drawn,
  tNow,
  landed,
  labelSize,
  stroke,
  uid,
}) => {
  const cx = (t: number) => ((t - T0) / (T1 - T0)) * w;
  const cy = (v: number) => h - (v / Y_MAX) * h;
  const shown = PTS.filter((p) => p.t <= tNow);
  const head = { x: cx(tNow), y: cy(valueAt(tNow)) };
  const line = [...shown.map((p) => `${cx(p.t)},${cy(p.v)}`), `${head.x},${head.y}`].join(' L ');
  const area = `M 0,${h} L ${line} L ${head.x},${h} Z`;
  return (
    <>
      <svg width={w} height={h} style={{ position: 'absolute', left, top, overflow: 'visible' }}>
        <defs>
          <linearGradient id={`${uid}-area`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={ms.logo.b} stopOpacity={0.28} />
            <stop offset="100%" stopColor={ms.logo.b} stopOpacity={0} />
          </linearGradient>
          <linearGradient id={`${uid}-line`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={ms.logo.a} />
            <stop offset="100%" stopColor={ms.logo.c} />
          </linearGradient>
        </defs>
        {[10000, 20000, 30000].map((v) => (
          <line key={v} x1={0} x2={w} y1={cy(v)} y2={cy(v)} stroke={ms.line} strokeWidth={2} />
        ))}
        <line x1={0} x2={w} y1={h} y2={h} stroke="#d1d1d6" strokeWidth={2} />
        {drawn > 0 && (
          <>
            <path d={area} fill={`url(#${uid}-area)`} />
            <path d={`M ${line}`} fill="none" stroke={`url(#${uid}-line)`} strokeWidth={stroke} strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={head.x} cy={head.y} r={stroke * 2.9 + landed * stroke * 1.1} fill={ms.logo.c} opacity={0.16} />
            <circle cx={head.x} cy={head.y} r={stroke * 1.45} fill={ms.logo.c} stroke="#fff" strokeWidth={stroke * 0.55} />
          </>
        )}
      </svg>
      <div style={{ position: 'absolute', left, width: w, top: top + h + labelSize * 0.5, display: 'flex', justifyContent: 'space-between', fontSize: labelSize, fontWeight: 600, color: ms.grey }}>
        <span>{monthYear(T0)}</span>
        <span>{monthYear(T1)}</span>
      </div>
    </>
  );
};
