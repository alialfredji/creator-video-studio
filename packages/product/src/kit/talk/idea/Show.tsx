import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { LogoMark } from '../../../lib/Logo';
import { Composer } from '../../../scenes/ChatThread';
import { ms } from '../../../theme';
import { PANEL, Panel, clamp } from '../Panel';
import { LightSweep } from '../mk/common';

/**
 * show: "let me show you something." Claude arrives: the home base every later chat beat returns to.
 *
 * The beat is 52 frames but the first 16 belong to the camera's pull-back into the split, so the
 * panel has 36 (1.2 s). The Claude mark flies in from the left out of the depth, the Mysocial mark
 * from the right; they meet in the middle on "something." (a ring, a warm-and-blue bloom), and out
 * of the meeting point the approved composer flies toward the lens, swallowing both marks, tilts
 * flat and settles: empty ("Ask anything"), a caret blinking, a light running across its glass.
 * It ends exactly where `open` starts.
 *
 * Illustrative: the marks meeting is a staged moment (the marks themselves are the real geometry,
 * BrandGlyph and LogoMark). No numbers, no words but the composer's own label.
 *
 * THE COMPOSER (shared with open, find, outliers, ask, script): `Composer` from scenes/ChatThread
 * with width 940 (PANEL.width), rows 2, fontSize 46. Remotion's default CSS is border-box, so that
 * is a 940 × 298 box, radius 64, at panel (0, 186): centred, the panel's full width. Its rest state
 * is no transform at all (this scene's last frames, `open`'s first).
 */

/* ------------------------------------------------------------------ geometry (panel px) */

const COMPOSER = { width: PANEL.width, rows: 2, fontSize: 46 } as const;
/** The composer's box (border-box): 232 + one more 63 px line + 3. */
const BOX = { w: COMPOSER.width, h: 298, r: 64 };
const TOP = (PANEL.height - BOX.h) / 2;
const CX = PANEL.width / 2;
const CY = TOP + BOX.h / 2;
/** Where the caret stands in the empty box: just before "Ask anything" (content starts at 58, 46; line 63, caret 51). */
const CARET = { x: 55, y: 46 + 6, h: 51 };

/** The marks: their size and how far apart they start and meet. */
const MARK = 224;
const START_OFF = 350;
const MEET_OFF = MARK / 2 + 10;

/* ------------------------------------------------------------------ pieces */

/** The two marks flying in from the depth, meeting, then swallowed by the composer as it passes them. */
const Marks: React.FC<{ meet: number }> = ({ meet }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, meet], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  // The touch: a small squash toward each other, then they fall into the centre behind the glass.
  const bump = frame < meet ? 0 : Math.exp(-(frame - meet) / 2.5) * Math.sin(((frame - meet) * Math.PI) / 4);
  const gone = interpolate(frame, [meet, meet + 6], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  if (gone >= 1) return null;
  return (
    <>
      {([-1, 1] as const).map((side) => {
        const off = interpolate(p, [0, 1], [START_OFF, MEET_OFF]) * (1 - 0.7 * gone);
        const z = interpolate(p, [0, 1], [-900, 0]) - 420 * gone;
        const ry = side * interpolate(p, [0, 1], [-48, 0]);
        const rz = side * interpolate(p, [0, 1], [-14, 0]);
        const s = 1 + 0.06 * bump;
        return (
          <div
            key={side}
            style={{
              position: 'absolute',
              left: CX + side * off - MARK / 2,
              top: CY - MARK / 2,
              width: MARK,
              height: MARK,
              transform: `translateZ(${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${s.toFixed(4)})`,
              opacity: interpolate(p, [0, 0.18], [0, 1], clamp) * (1 - gone),
            }}
          >
            {side < 0 ? (
              <BrandGlyph name="claude" size={MARK} uid="show-claude" style={{ boxShadow: '0 24px 60px rgba(217,119,87,0.32), 0 6px 16px rgba(29,29,31,0.10)' }} />
            ) : (
              <div style={{ width: MARK, height: MARK, borderRadius: MARK * 0.29, background: ms.white, border: `1px solid ${ms.line}`, boxShadow: '0 24px 60px rgba(37,110,255,0.20), 0 6px 16px rgba(29,29,31,0.08)', display: 'grid', placeItems: 'center' }}>
                <LogoMark size={MARK * 0.66} />
              </div>
            )}
          </div>
        );
      })}
    </>
  );
};

/** The meeting: a bloom in both marks' colours and a ring leaving the point where they touch. */
const Meet: React.FC<{ meet: number }> = ({ meet }) => {
  const frame = useCurrentFrame();
  const u = frame - meet;
  const a = interpolate(u, [-4, 0, 3, 14], [0, 0.55, 0.7, 0], clamp);
  const r = interpolate(u, [-4, 0, 14], [120, 210, 330], clamp);
  const ring = interpolate(u, [0, 15], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const ringR = 110 + 260 * ring;
  return (
    <>
      {a > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: CX - r,
            top: CY - r,
            width: 2 * r,
            height: 2 * r,
            borderRadius: '50%',
            background: `radial-gradient(circle, rgba(255,255,255,${a}) 0%, rgba(217,119,87,${(a * 0.22).toFixed(3)}) 28%, rgba(86,204,242,${(a * 0.3).toFixed(3)}) 50%, rgba(37,110,255,0) 72%)`,
          }}
        />
      ) : null}
      {ring > 0 && ring < 1 ? (
        <svg width={2 * ringR + 20} height={2 * ringR + 20} style={{ position: 'absolute', left: CX - ringR - 10, top: CY - ringR - 10, overflow: 'visible', opacity: 0.85 * Math.pow(1 - ring, 1.5) }}>
          <defs>
            <linearGradient id="show-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={ms.logo.a} />
              <stop offset="0.52" stopColor={ms.logo.b} />
              <stop offset="1" stopColor={ms.logo.c} />
            </linearGradient>
          </defs>
          <circle cx={ringR + 10} cy={ringR + 10} r={ringR} fill="none" stroke="url(#show-ring)" strokeWidth={6 - 4 * ring} />
        </svg>
      ) : null}
    </>
  );
};

/** The approved composer, flying out of the meeting point toward the lens and settling flat, empty and ready. */
const Box: React.FC<{ meet: number }> = ({ meet }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = spring({ frame: frame - meet, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 14 });
  const settled = meet + 13;
  const s = interpolate(g, [0, 1], [0.16, 1]);
  const rx = interpolate(g, [0, 1], [30, 0]);
  const z = interpolate(g, [0, 1], [-60, 0]);
  // The light finishes its pass before the cut, so `open` picks up a still glass.
  const sweep = interpolate(frame, [meet + 6, meet + 22], [0, 1], clamp);
  // The caret blinks 16 on, 16 off from the settle, so it is on across the cut into `open`.
  const caretOn = frame >= settled && Math.floor((frame - settled) / 16) % 2 === 0;
  const glow = interpolate(g, [0.3, 1], [0, 1], clamp);
  const transform = g >= 0.9999 ? undefined : `translateZ(${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) scale(${s.toFixed(4)})`;
  if (frame < meet) return null;
  return (
    <>
      {/* the soft cobalt glow under the box, as in the approved composer */}
      <div style={{ position: 'absolute', left: -60, top: TOP + 60, width: PANEL.width + 120, height: BOX.h + 40, opacity: glow, background: 'radial-gradient(ellipse 50% 46% at 50% 62%, rgba(37,110,255,0.13) 0%, rgba(37,110,255,0) 70%)' }} />
      <div style={{ position: 'absolute', left: 0, top: TOP, width: BOX.w, height: BOX.h, transformOrigin: '50% 50%', transform, opacity: interpolate(g, [0, 0.22], [0, 1], clamp) }}>
        <Composer text="" typed={0} draft={0} placeholder={1} ready={false} width={COMPOSER.width} rows={COMPOSER.rows} fontSize={COMPOSER.fontSize} />
        <div style={{ position: 'absolute', inset: 0, borderRadius: BOX.r, overflow: 'hidden', pointerEvents: 'none' }}>
          <LightSweep p={sweep} angle={20} width={0.3} opacity={0.2} />
        </div>
        {caretOn ? <div style={{ position: 'absolute', left: CARET.x, top: CARET.y, width: 3, height: CARET.h, background: ms.ink }} /> : null}
      </div>
    </>
  );
};

/** A perspective box in panel px, centred on the composer. */
const Stage3D: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ position: 'absolute', inset: 0, perspective: 2200, perspectiveOrigin: `${CX}px ${CY}px` }}>
    <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d' }}>{children}</div>
  </div>
);

/* ------------------------------------------------------------------ the scene */

export const Show: React.FC<GraphicProps> = ({ at }) => {
  // "something." is about 8 frames into the panel's 36; keep room for the marks before and the settle after.
  const meet = Math.min(14, Math.max(7, at('something')));
  return (
    <Panel
      drift={false}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.22} />
          <Sfx src={asmr.pop(2)} at={meet} volume={0.34} />
          <Sfx src={asmr.tick(1)} at={meet + 1} volume={0.2} />
          <Sfx src={asmr.swish} at={meet + 2} volume={0.2} />
          <Sfx src={asmr.tap(1)} at={meet + 12} volume={0.22} />
        </>
      }
    >
      {/* the bloom and ring sit behind the 3D stage, so the box passes in front of them */}
      <Meet meet={meet} />
      {/* Two 3D stages, the box's drawn last: it always passes in front of the marks instead of slicing through them. */}
      <Stage3D>
        <Marks meet={meet} />
      </Stage3D>
      <Stage3D>
        <Box meet={meet} />
      </Stage3D>
    </Panel>
  );
};
