import React from 'react';
import { Easing, interpolate, interpolateColors, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { LogoMark } from '../../../lib/Logo';
import { Composer } from '../../../scenes/ChatThread';
import { logoGradient, ms } from '../../../theme';
import { PANEL, Panel, clamp } from '../Panel';
import { LightSweep } from '../mk/common';

/**
 * open: "Open Claude with Mysocial connected and say,"
 *
 * The composer from `show` sits empty. A cursor glides to its "+" and clicks just after "Claude";
 * the connectors menu grows out of the "+" toward the lens while the composer falls back out of
 * focus. On "Mysocial" the cursor is on its row; on "connected" the toggle switches on (the knob
 * snaps over, the track fills with the mark's gradient, a ring, the dots pop, a tick) and the name
 * turns the mention's blue. A breath later the menu folds back into the "+", and the blue Mysocial
 * mention lifts off the row and lands inside the composer, a caret blinking after it, ready by
 * "say,". Two states about two seconds apart: the menu with Mysocial switching on, then the
 * mention in the box.
 *
 * Illustrative: the menu is drawn after Claude's "+" menu ("Connectors", one toggle per connector),
 * not a screenshot; the cursor is drawn; showing only the Mysocial row is a simplification. The
 * words on screen are product labels ("Connectors", "Mysocial", the composer's "Ask anything").
 *
 * THE COMPOSER (the same as `show`'s last frame and what find/outliers/ask/script pick up):
 * `Composer` from scenes/ChatThread, width 940 (PANEL.width), rows 2, fontSize 46, a 940 × 298
 * box (border-box) at panel (0, 186), no transform. Here it ends with the mention in it:
 * text "", draft 1, placeholder 0, ready false, and the caret blinking 16 on / 16 off
 * (typed 0 shows it, typed 1 with an empty text hides it).
 */

/* ------------------------------------------------------------------ geometry (panel px) */

const COMPOSER = { width: PANEL.width, rows: 2, fontSize: 46 } as const;
const BOX = { w: COMPOSER.width, h: 298, r: 64 };
const TOP = (PANEL.height - BOX.h) / 2;
const CX = PANEL.width / 2;
const CY = TOP + BOX.h / 2;
/** Inside the box: the text starts at (58, 46) (border 2 + padding 56 / 44), lines are 63 px; the "+" is centred at (81, 227). */
const SLOT = { x: 58, y: TOP + 46 };
const PLUS = { x: 81, y: TOP + 227 };
const CARET = { x: 55, y: 46 + 6, h: 51 };
/** Composer's mention: LogoMark 48 (fontSize × 1.05) beside "Mysocial" at 46 px on a 63 px line. */
const MENTION = { size: 48, font: 46, line: 63 };

/** The menu card, at rest: centred over the receding composer. */
const CARD = { w: 860, h: 268, r: 36 };
const CARD_X = (PANEL.width - CARD.w) / 2;
const CARD_Y = (PANEL.height - CARD.h) / 2;
const HEAD = { x: CARD_X + 46, y: CARD_Y + 32, size: 42, line: 54 };
const ROW = { x: CARD_X + 16, y: CARD_Y + 32 + 54 + 8, w: CARD.w - 32, h: 150, r: 28 };
/** The row's mention is the composer's, scaled up: logo 72. */
const K = 72 / MENTION.size;
const ROW_MENTION = { x: ROW.x + 30, y: ROW.y + (ROW.h - MENTION.line * K) / 2 };
const TOGGLE = { w: 136, h: 80, knob: 68 };
const TOGGLE_X = ROW.x + ROW.w - 30 - TOGGLE.w;
const TOGGLE_Y = ROW.y + (ROW.h - TOGGLE.h) / 2;
const TOGGLE_C = { x: TOGGLE_X + TOGGLE.w / 2, y: TOGGLE_Y + TOGGLE.h / 2 };

/* ------------------------------------------------------------------ helpers */

const track = (frame: number, pts: Array<[number, number]>, easing: (t: number) => number = Easing.inOut(Easing.cubic)) =>
  interpolate(frame, pts.map((p) => p[0]), pts.map((p) => p[1]), { ...clamp, easing });

type Timing = { click: number; hover: number; on: number; fold: number; land: number };

/** The composer's mention, drawn outside it (same structure as ChatThread's Mention) so it can fly; `color` lets the menu row start in ink. */
const MentionLike: React.FC<{ color: string; pop?: [number, number, number] }> = ({ color, pop }) => (
  <div style={{ fontSize: MENTION.font, lineHeight: `${MENTION.line}px`, letterSpacing: '-0.015em', fontWeight: 500, whiteSpace: 'nowrap' }}>
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: MENTION.size * 0.32, color, fontWeight: 600, verticalAlign: 'top' }}>
      <LogoMark size={MENTION.size} pop={pop} />
      Mysocial
    </span>
  </div>
);

/** A small pulse after `at`: 0 → up → settles back to 0 in about 10 frames. */
const bump = (frame: number, at: number) => (frame < at ? 0 : Math.exp(-(frame - at) / 3) * Math.sin(((frame - at) * Math.PI) / 5));

/* ------------------------------------------------------------------ pieces */

/** The approved composer: empty with its placeholder and a blinking caret, then (from the landing) holding the mention. */
const Box: React.FC<{ T: Timing; recede: number }> = ({ T, recede }) => {
  const frame = useCurrentFrame();
  const landed = frame >= T.land;
  // Blinks 16 on / 16 off: on across the cut from `show`, restarting on the landing.
  const caretOn = landed ? Math.floor((frame - T.land) / 16) % 2 === 0 : Math.floor(frame / 16) % 2 === 0;
  // The placeholder clears as the mention lifts off the row, so it never shows under the flight.
  const placeholder = interpolate(frame, [T.fold, T.fold + 4], [1, 0], clamp);
  const sweep = interpolate(frame, [T.land + 1, T.land + 19], [0, 1], clamp);
  const s = 1 - 0.07 * recede;
  return (
    <>
      <div style={{ position: 'absolute', left: -60, top: TOP + 60, width: PANEL.width + 120, height: BOX.h + 40, opacity: 1 - 0.6 * recede, background: 'radial-gradient(ellipse 50% 46% at 50% 62%, rgba(37,110,255,0.13) 0%, rgba(37,110,255,0) 70%)' }} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: TOP,
          width: BOX.w,
          height: BOX.h,
          transformOrigin: '50% 50%',
          scale: recede > 0.0001 ? String(s) : undefined,
          opacity: 1 - 0.42 * recede,
          filter: recede > 0.01 ? `blur(${(7 * recede).toFixed(2)}px)` : undefined,
        }}
      >
        <Composer
          text=""
          typed={landed && !caretOn ? 1 : 0}
          draft={landed ? 1 : 0}
          placeholder={placeholder}
          ready={false}
          width={COMPOSER.width}
          rows={COMPOSER.rows}
          fontSize={COMPOSER.fontSize}
        />
        <div style={{ position: 'absolute', inset: 0, borderRadius: BOX.r, overflow: 'hidden', pointerEvents: 'none' }}>
          <LightSweep p={sweep} angle={20} width={0.3} opacity={0.26} />
        </div>
        {!landed && frame < T.fold && caretOn ? <div style={{ position: 'absolute', left: CARET.x, top: CARET.y, width: 3, height: CARET.h, background: ms.ink }} /> : null}
      </div>
    </>
  );
};

/** The toggle: off grey, on in the mark's gradient, the knob snapping across with a little overshoot. */
const Toggle: React.FC<{ on: number; ring: number }> = ({ on, ring }) => {
  const inset = (TOGGLE.h - TOGGLE.knob) / 2;
  const travel = TOGGLE.w - TOGGLE.knob - 2 * inset;
  const fill = Math.min(1, Math.max(0, on));
  return (
    <div style={{ position: 'absolute', left: TOGGLE_X, top: TOGGLE_Y, width: TOGGLE.w, height: TOGGLE.h }}>
      {ring > 0 && ring < 1 ? (
        <div style={{ position: 'absolute', left: TOGGLE.w / 2 - 80, top: TOGGLE.h / 2 - 80, width: 160, height: 160, borderRadius: '50%', border: `${(5 - 3 * ring).toFixed(2)}px solid ${ms.logo.b}`, scale: String(0.55 + 0.9 * ring), opacity: 0.8 * Math.pow(1 - ring, 1.4) }} />
      ) : null}
      <div style={{ position: 'absolute', inset: 0, borderRadius: TOGGLE.h / 2, background: '#e3e4e8' }} />
      <div style={{ position: 'absolute', inset: 0, borderRadius: TOGGLE.h / 2, background: logoGradient, opacity: fill }} />
      <div
        style={{
          position: 'absolute',
          left: inset + travel * on,
          top: inset,
          width: TOGGLE.knob,
          height: TOGGLE.knob,
          borderRadius: '50%',
          background: ms.white,
          boxShadow: '0 3px 8px rgba(29,29,31,0.22), 0 1px 2px rgba(29,29,31,0.12)',
        }}
      />
    </div>
  );
};

/** The connectors menu: out of the "+" toward the lens, Mysocial switching on, back into the "+". */
const Menu: React.FC<{ T: Timing; inP: number; outP: number }> = ({ T, inP, outP }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (inP <= 0.001 || outP >= 0.999) return null;
  // It grows out of the "+" (its transform origin) to its place over the composer, tilted toward the lens, and tucks back in.
  const p = inP * (1 - outP);
  const s = interpolate(Easing.out(Easing.cubic)(p), [0, 1], [0.05, 1]);
  const rx = interpolate(p, [0, 1], [-16, 0]);
  const ry = interpolate(p, [0, 1], [18, 0]);
  const hover = interpolate(frame, [T.hover, T.hover + 5], [0, 1], clamp);
  const on = spring({ frame: frame - T.on, fps, config: { damping: 14, mass: 0.5, stiffness: 220 }, durationInFrames: 14 });
  const tOn = interpolate(frame, [T.on, T.on + 5], [0, 1], clamp);
  const ring = interpolate(frame, [T.on, T.on + 16], [0, 1], clamp);
  const pop: [number, number, number] = [1 + 0.28 * bump(frame, T.on + 1), 1 + 0.28 * bump(frame, T.on + 3), 1 + 0.28 * bump(frame, T.on + 5)];
  const lifted = frame >= T.fold;
  return (
    <div
      style={{
        position: 'absolute',
        left: CARD_X,
        top: CARD_Y,
        width: CARD.w,
        height: CARD.h,
        transformOrigin: `${PLUS.x - CARD_X}px ${PLUS.y - CARD_Y}px`,
        transform: `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${s.toFixed(4)})`,
        opacity: interpolate(inP, [0, 0.25], [0, 1], clamp) * interpolate(outP, [0, 0.55], [1, 0], clamp),
      }}
    >
      {/* everything inside is laid out in card px (the rest position minus CARD_X / CARD_Y) */}
      <div style={{ position: 'absolute', inset: 0, borderRadius: CARD.r, background: ms.white, border: `1px solid ${ms.line}`, boxShadow: '0 44px 100px rgba(29,29,31,0.20), 0 12px 30px rgba(29,29,31,0.08)' }} />
      <div style={{ position: 'absolute', left: HEAD.x - CARD_X, top: HEAD.y - CARD_Y, fontSize: HEAD.size, lineHeight: `${HEAD.line}px`, fontWeight: 600, letterSpacing: '-0.015em', color: ms.ink2 }}>Connectors</div>
      <div style={{ position: 'absolute', left: ROW.x - CARD_X, top: ROW.y - CARD_Y, width: ROW.w, height: ROW.h, borderRadius: ROW.r, background: `rgba(37,110,255,${(0.07 * hover).toFixed(3)})` }} />
      <div style={{ position: 'absolute', left: ROW_MENTION.x - CARD_X, top: ROW_MENTION.y - CARD_Y, transformOrigin: '0 0', scale: String(K), opacity: lifted ? 0 : 1 }}>
        <MentionLike color={interpolateColors(tOn, [0, 1], [ms.ink, ms.logo.c])} pop={pop} />
      </div>
      <div style={{ position: 'absolute', left: -CARD_X, top: -CARD_Y }}>
        <Toggle on={on} ring={ring} />
      </div>
    </div>
  );
};

/** The mention leaving the row on an arc and landing in the composer's first line. */
const Flight: React.FC<{ T: Timing; recede: number }> = ({ T, recede }) => {
  const frame = useCurrentFrame();
  if (frame < T.fold || frame >= T.land) return null;
  const t = interpolate(frame, [T.fold, T.land], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  // The slot moves with the composer while it comes back into focus.
  const cs = 1 - 0.07 * recede;
  const bx = CX + (SLOT.x - CX) * cs;
  const by = CY + (SLOT.y - CY) * cs;
  const ax = ROW_MENTION.x;
  const ay = ROW_MENTION.y;
  const qx = (ax + bx) / 2 - 40;
  const qy = Math.min(ay, by) - 110;
  const x = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * qx + t * t * bx;
  const y = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * qy + t * t * by;
  const s = interpolate(t, [0, 1], [K, cs]) * (1 + 0.08 * Math.sin(t * Math.PI));
  return (
    <div style={{ position: 'absolute', left: x, top: y, transformOrigin: '0 0', scale: String(s), filter: `drop-shadow(0 ${(14 * Math.sin(t * Math.PI)).toFixed(1)}px 18px rgba(37,110,255,${(0.28 * Math.sin(t * Math.PI)).toFixed(3)}))` }}>
      <MentionLike color={ms.logo.c} />
    </div>
  );
};

/** A drawn pointer (tip at its origin): to the "+", click, to the toggle, click, away. */
const Cursor: React.FC<{ T: Timing }> = ({ T }) => {
  const frame = useCurrentFrame();
  const plus = { x: PLUS.x + 4, y: PLUS.y + 6 };
  const tog = { x: TOGGLE_C.x + 8, y: TOGGLE_C.y + 6 };
  const start = { x: 930, y: 610 };
  const away = { x: 905, y: 610 };
  const pts = (k: 'x' | 'y'): Array<[number, number]> => [
    [1, start[k]],
    [T.click - 1, plus[k]],
    [T.click + 5, plus[k]],
    [Math.min(T.hover + 7, T.on - 3), tog[k]],
    [T.on + 4, tog[k]],
    [T.fold + 8, away[k]],
  ];
  const x = track(frame, pts('x'));
  // A slight arc on the long moves: the y eases on a sine so the path bows.
  const y = track(frame, pts('y'), Easing.inOut(Easing.sin));
  const press = (at: number) => (frame >= at - 1 && frame <= at + 2 ? 0.86 : 1);
  const o = interpolate(frame, [0, 3, T.fold + 2, T.fold + 8], [0, 1, 1, 0], clamp);
  if (o <= 0) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: 0, height: 0, opacity: o }}>
      <svg width={46} height={66} viewBox="0 0 28 40" style={{ position: 'absolute', left: -4.9, top: -3.3, overflow: 'visible', transformOrigin: '4.9px 3.3px', scale: String(press(T.click) * press(T.on)), filter: 'drop-shadow(0 6px 10px rgba(29,29,31,0.28))' }}>
        <path d="M3 2 L3 30.5 L10.2 23.6 L14.8 34.2 L19.4 32.2 L14.9 21.9 L24 21.9 Z" fill={ms.ink} stroke="#fff" strokeWidth={2.2} strokeLinejoin="round" />
      </svg>
    </div>
  );
};

/* ------------------------------------------------------------------ the scene */

export const Open: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // The click just after "Claude", the row under the cursor on "Mysocial", the switch on "connected",
  // the mention in the box well before "say,".
  const click = Math.min(16, Math.max(8, at('Claude') + 4));
  const hover = Math.max(click + 12, at('Mysocial'));
  const on = Math.max(hover + 8, at('connected'));
  const fold = on + 9;
  const land = Math.min(fold + 11, Math.max(fold + 8, at('say') - 8), frames - 10);
  const T: Timing = { click, hover, on, fold, land };
  const inP = spring({ frame: frame - click, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const outP = spring({ frame: frame - fold, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const recede = inP * (1 - spring({ frame: frame - fold, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 }));
  // The stage leans in on the menu and comes back to rest (no transform) for the cut.
  const push = 1 + 0.02 * recede;
  return (
    <Panel
      drift={false}
      sfx={
        <>
          <Sfx src={asmr.tap(0)} at={click} volume={0.34} />
          <Sfx src={asmr.swishSoft} at={click + 1} volume={0.24} />
          <Sfx src={asmr.tick(2)} at={on} volume={0.45} />
          <Sfx src={asmr.pop(3)} at={on + 2} volume={0.2} />
          <Sfx src={asmr.swishSoft} at={fold} volume={0.2} />
          <Sfx src={asmr.pop(4)} at={land} volume={0.3} />
        </>
      }
    >
      <div style={{ position: 'absolute', inset: 0, transformOrigin: `${CX}px ${CY}px`, scale: push > 1.0001 ? String(push) : undefined }}>
        <Box T={T} recede={recede} />
        <div style={{ position: 'absolute', inset: 0, perspective: 2200, perspectiveOrigin: `${CX}px ${CY}px` }}>
          <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d' }}>
            <Menu T={T} inP={inP} outP={outP} />
          </div>
        </div>
        <Flight T={T} recede={recede} />
        <Cursor T={T} />
      </div>
    </Panel>
  );
};
