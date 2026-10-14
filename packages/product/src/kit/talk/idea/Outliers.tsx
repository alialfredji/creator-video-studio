import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { full } from '../../../lib/format';
import { logoGradient, ms } from '../../../theme';
import { Odometer } from '../mk/common';
import { PANEL, Panel, clamp } from '../Panel';
import { OutlierCard } from './common';
import { OUTLIERS, UNIVERSE } from './data';
import { CreatorsCount, NicheField } from './Find';

/*
 * "and show me the videos that performed above their usual views." (beat `outliers`, split, ~124 frames).
 *
 * The camera keeps diving. It opens on the same constellation `find` ended on (NicheField from
 * Find.tsx, on the film's clock, so the cut is invisible) and flies through it, the lights streaking
 * past. On "videos" the eight real outliers fly in out of the vanishing point and stand in a lineup
 * that recedes into depth on a floor line, OUTLIERS[0] nearest. On "above" they rise off the floor
 * one after another and light up (OutlierCard `lit`: the gradient edge and the "27×" pill). On
 * "usual" the floor line lights from the front to the back and reads "usual views": every card
 * hangs above it. The count of outliers in his feed rolls to 4,273 and lands on "views.".
 *
 *   0 → "videos"      the field from `find`, then the fly-through (streaks), 17,652 goes
 *   "videos"          eight cards out of depth, far first, OUTLIERS[0] last and nearest
 *   "above"           they rise and light, front to back
 *   "usual"           the floor line lights, "usual views"
 *   "views."          4,273 outliers lands
 *   end               OUTLIERS[0] front left, lit, the biggest card on screen, for `pick`
 *
 * Facts (kit/talk/idea/data.ts): OUTLIERS (universe_content minMultiple 3, 2026-10-12; views and
 * the truncated multiple per card, drawn by OutlierCard); UNIVERSE.outliers 4,273 (his For You total
 * at 3× or more); UNIVERSE.creators for the carried-over count.
 *
 * ILLUSTRATIVE (staged for the film): the lineup itself and the order of the cards in it (data
 * order, OUTLIERS[0] at the front because `pick` picks it next), the floor line as "usual views"
 * (each card's own creator has a different usual; one line stands for all of them), how high each
 * card rises (ordered by its multiple, not to scale: 27× is not drawn 27 times higher), the order
 * they rise and light, and the fly-through. Third-party posts: OutlierCard only (no thumbnail,
 * handle or words).
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670
const CX = W / 2;

/* ------------------------------------------------------------- lineup */

/** The lineup's lens and horizon (panel y of the cards' centres). */
const P = 1200;
const HORIZON = 386;
/** Card size in the world (the front card is drawn at this width). */
const CW = 220;
const CH = (CW * 16) / 9;
/** Slot i along the lineup: front left, receding to the right. */
const slot = (t: number) => ({ x: -292 + 188 * t, z: -255 * t });
/** How far a card rises off the floor, world px: ordered by its multiple, not to scale (see the header). */
const M_MIN = Math.min(...OUTLIERS.map((o) => o.multiple));
const M_MAX = Math.max(...OUTLIERS.map((o) => o.multiple));
const riseOf = (m: number) => 34 + (66 * (m - M_MIN)) / Math.max(1, M_MAX - M_MIN);

type Cam = { x: number; dz: number };
const project = (x: number, y: number, z: number, cam: Cam) => {
  const zz = z + cam.dz;
  const s = P / Math.max(40, P - zz);
  return { x: CX + (x - cam.x) * s, y: HORIZON + y * s, s };
};

/** The floor line's two ends (lineup params) and its screen ends on a frame. */
const LINE_T = [-0.75, 9.6] as const;
const floorAt = (t: number, cam: Cam) => {
  const p = slot(t);
  return project(p.x, CH / 2, p.z, cam);
};

/* -------------------------------------------------------------- scene */

export const Outliers: React.FC<GraphicProps> = ({ at, frames, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const clock = start + frame;
  const tVideos = at('videos');
  const tAbove = at('above');
  const tUsual = at('usual');
  const tViews = at('views');

  // The camera: a slow truck and push over the whole beat (nothing is ever still).
  const cam: Cam = {
    x: interpolate(frame, [0, frames], [-14, 14], clamp),
    dz: interpolate(frame, [tVideos, frames], [-10, 84], clamp),
  };

  /* --- 0 → "videos": the field from `find`, then through it */
  const dzField = (f: number) => interpolate(f, [2, tVideos + 4], [0, 1900], { ...clamp, easing: Easing.in(Easing.cubic) });
  const fieldOpacity = interpolate(frame, [tVideos - 4, tVideos + 4], [1, 0], clamp);
  const creatorsOut = interpolate(frame, [tVideos - 12, tVideos - 4], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });

  /* --- "videos": the cards fly in out of the vanishing point, far first */
  // they leave the vanishing point a few frames before the word, so they are already coming on "videos"
  const landAt = (i: number) => tVideos - 6 + (OUTLIERS.length - 1 - i) * 2;
  const flyP = (i: number) => spring({ frame: frame - landAt(i), fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 16 });

  /* --- "above": they rise and light, front to back */
  const riseAt = (i: number) => Math.min(frames - 18, tAbove + i * 3);
  const riseP = (i: number) => spring({ frame: frame - riseAt(i), fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 14 });

  /* --- "usual": the floor line lights front to back, and says what it is */
  const lineIn = interpolate(frame, [tVideos + 6, tVideos + 20], [0, 1], clamp);
  const sweep = interpolate(frame, [tUsual - 1, tUsual + 13], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const labelIn = spring({ frame: frame - (tUsual + 3), fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 10 });
  const glow = interpolate(frame, [tViews, tViews + 4, tViews + 16], [0, 1, 0.35], clamp);

  /* --- the count: rolls while they rise, lands on "views." */
  const countAt = tAbove + 4;
  const countLand = Math.min(frames - 10, tViews + 2);
  const roll = interpolate(frame, [countAt, countLand], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const countIn = spring({ frame: frame - countAt, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 10 });
  const countPop = spring({ frame: frame - countLand, fps, config: { damping: 12, mass: 0.5, stiffness: 220 }, durationInFrames: 12 });

  // Floor line geometry on this frame.
  const a = floorAt(LINE_T[0], cam);
  const b = floorAt(LINE_T[1], cam);
  const head = floorAt(LINE_T[0] + (LINE_T[1] - LINE_T[0]) * sweep, cam);
  const strip = (p: { x: number; y: number; s: number }, q: { x: number; y: number; s: number }, w: number) =>
    `${p.x},${p.y - w * p.s} ${q.x},${q.y - w * q.s} ${q.x},${q.y + w * q.s} ${p.x},${p.y + w * p.s}`;
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const labelPt = floorAt(4.9, cam);

  const cards = OUTLIERS.map((o, i) => {
    const s0 = slot(i);
    const fp = flyP(i);
    const rp = riseP(i);
    const bob = Math.sin((clock + i * 17) / 16) * 4 * interpolate(fp, [0.8, 1], [0, 1], clamp);
    const y = -riseOf(o.multiple) * rp + bob;
    const z = s0.z - 2600 * (1 - fp);
    const c = project(s0.x, y, z, cam);
    const foot = project(s0.x, CH / 2, s0.z, cam);
    return { o, i, fp, rp, c, foot };
  });

  return (
    <Panel
      drift={false}
      sfx={
        <>
          <Sfx src={asmr.swishLong} at={4} volume={0.2} />
          {cards.map(({ i }) => (i % 2 === 1 || i === 0 ? <Sfx key={`l${i}`} src={asmr.tap(i)} at={landAt(i) + 6} volume={i === 0 ? 0.26 : 0.14} /> : null))}
          {cards.map(({ i }) => <Sfx key={`r${i}`} src={asmr.pop(Math.min(5, Math.floor(i * 0.75)))} at={riseAt(i) + 4} volume={0.16 + 0.02 * (i % 3)} />)}
          <Sfx src={asmr.beam} at={tUsual} volume={0.24} />
          <Sfx src={asmr.pop(5)} at={countLand} volume={0.32} />
          <Sfx src={asmr.thump} at={countLand} volume={0.14} />
        </>
      }
    >
      {/* the field from `find`, flown through */}
      {fieldOpacity > 0 ? <NicheField clock={clock} dz={dzField(frame)} dzPrev={dzField(frame - 1.5)} lit={() => 1} chip={() => 1} opacity={fieldOpacity} uid="idea-outliers" /> : null}
      {creatorsOut < 1 ? <CreatorsCount p={1} opacity={1 - creatorsOut} y={-26 * creatorsOut} scale={1 + 0.08 * creatorsOut} /> : null}

      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        {/* the floor line: grey while they stand on it, the mark's gradient from "usual" */}
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <linearGradient id="idea-out-line" gradientUnits="userSpaceOnUse" x1={a.x} y1={a.y} x2={b.x} y2={b.y}>
              <stop offset="0%" stopColor={ms.logo.c} stopOpacity={0} />
              <stop offset="9%" stopColor={ms.logo.c} />
              <stop offset="55%" stopColor={ms.logo.b} />
              <stop offset="100%" stopColor={ms.logo.a} stopOpacity={0.5} />
            </linearGradient>
          </defs>
          <linearGradient id="idea-out-base" gradientUnits="userSpaceOnUse" x1={a.x} y1={a.y} x2={b.x} y2={b.y}>
            <stop offset="0%" stopColor="#c9cdd6" stopOpacity={0} />
            <stop offset="9%" stopColor="#c9cdd6" />
            <stop offset="100%" stopColor="#c9cdd6" />
          </linearGradient>
          <polygon points={strip(a, b, 1.6)} fill="url(#idea-out-base)" opacity={lineIn} />
          {sweep > 0 ? <polygon points={strip(a, head, 2.6 + 1.4 * glow)} fill="url(#idea-out-line)" /> : null}
          {sweep > 0 ? <polygon points={strip(a, head, 14)} fill="url(#idea-out-line)" opacity={0.1 + 0.12 * glow} /> : null}
        </svg>

        {/* shadows and lift light on the floor, under each card */}
        {cards.map(({ i, fp, rp, c, foot }) => {
          if (fp < 0.6) return null;
          const k = interpolate(fp, [0.6, 1], [0, 1], clamp);
          const w = CW * foot.s;
          const top = c.y + (CH / 2) * c.s;
          return (
            <React.Fragment key={`sh${i}`}>
              <div style={{ position: 'absolute', left: foot.x - w * 0.55, top: foot.y - 16 * foot.s, width: w * 1.1, height: 32 * foot.s, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(29,29,31,0.30), rgba(29,29,31,0))', opacity: k * (1 - 0.45 * rp) }} />
              {rp > 0.02 && foot.y > top ? (
                <div style={{ position: 'absolute', left: foot.x - w * 0.5, top: top - 6, width: w, height: foot.y - top + 12, background: 'radial-gradient(ellipse 46% 100% at 50% 100%, rgba(61,155,249,0.34) 0%, rgba(61,155,249,0.12) 55%, rgba(61,155,249,0) 100%)', opacity: rp }} />
              ) : null}
            </React.Fragment>
          );
        })}

        {/* the cards, far first */}
        {[...cards].reverse().map(({ o, i, fp, rp, c }) => {
          if (fp <= 0) return null;
          const w = CW * c.s;
          return (
            <div key={`c${i}`} style={{ position: 'absolute', left: c.x - w / 2, top: c.y - (CH / 2) * c.s, opacity: interpolate(fp, [0, 0.25], [0, 1], clamp) }}>
              <OutlierCard o={o} width={w} lit={rp} seed={i} />
            </div>
          );
        })}

        {/* "usual views", lying along the line */}
        {labelIn > 0 ? (
          <div
            style={{
              position: 'absolute',
              left: labelPt.x,
              top: labelPt.y,
              transformOrigin: '50% 0%',
              transform: `translate(-50%, ${20 + (1 - labelIn) * 14}px) rotate(${angle}deg)`,
              opacity: labelIn,
              fontSize: 40,
              fontWeight: 600,
              letterSpacing: '-0.02em',
              color: ms.ink2,
              whiteSpace: 'nowrap',
            }}
          >
            usual views
          </div>
        ) : null}
      </div>

      {/* the count: 4,273 outliers */}
      {countIn > 0 ? (
        <div style={{ position: 'absolute', right: 24, top: 26, display: 'flex', alignItems: 'baseline', gap: 16, opacity: countIn, translate: `0 ${(1 - countIn) * -22}px`, scale: String(1 + 0.06 * Math.sin(Math.PI * Math.min(1, countPop)) * (countPop < 1 ? 1 : 0)), transformOrigin: '100% 50%' }}>
          <Odometer text={full(UNIVERSE.outliers)} p={roll} style={{ fontSize: 100, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1, color: ms.ink }} />
          <span style={{ fontSize: 52, fontWeight: 600, letterSpacing: '-0.025em', backgroundImage: logoGradient, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', paddingRight: 4 }}>outliers</span>
        </div>
      ) : null}
    </Panel>
  );
};
