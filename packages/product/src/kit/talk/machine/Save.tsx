import React from 'react';
import { Easing, interpolate, interpolateColors, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { PANEL, Panel, Ring, clamp } from '../Panel';
import { LightSweep, shake } from '../mk/common';
import { LOGO_DOTS, LOGO_DOT_D, LogoMark } from '../../../lib/Logo';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { ms } from '../../../theme';
import { IdeaCard } from './common';
import { CARD_H, CARD_W, HANDOFF, typedAt, typedChars, wordKeys } from './Script';
import { IDEA } from './data';

/**
 * save: "and save the idea in Mysocial." (split, 79 frames, after `script`, before `devices`).
 *
 * Concepts weighed (2026-10-12):
 *   A. The dock (built): his card is where `script` left it, Claude still writing its second sentence.
 *      On "save" its own "Saved" chip pops. On "the idea" the card lifts and a long glass base flies in
 *      under it from depth, the Mysocial lockup on its face. On "Mysocial." the card drops into the
 *      base's slot and seats with a magnetic snap: light runs out along the slot, the mark pulses with
 *      the app's own save landing (brand-motion `heartbeat`), a ring goes out, the card's edge lights.
 *      Then a slow orbit. The card stays big and readable throughout, and it is unlike "No idea what to
 *      post" (its app icon opens its dots and the card dives in) and leaves the logo assembly to `cta`.
 *   B. The vault: two glass panes close around the card and lock along a seam of light, the mark
 *      etched on the glass. (Premium, but white glass over a white card reads as nothing on a phone.)
 *   C. The clasp: the app icon flies in and locks onto the card's corner like a badge while its edge
 *      lights up. (Clear, but small for the beat's landing, and the icon flying to the card is the
 *      other film's move.)
 *
 * What lands where (on his words; the take re-times it):
 *   frame 0      the card exactly as `script` leaves it (HANDOFF), the writing going on.
 *   "save"       a 58 px "Saved" pops over the card's corner (the card takes a tap, light crosses it),
 *                then settles into the card's own chip and becomes it.
 *   "the idea"   the card lifts; the Mysocial base flies in from depth under it and lands on "idea".
 *   then         the card lowers toward the slot, the slot glowing as it nears.
 *   "Mysocial."  seated (the last character of the hook is written on this frame): snap, light along the
 *                slot, the mark's heartbeat, a ring; then a slow orbit and a sweep over the base.
 *
 * The typing continues `script`'s count at reading speed (typedAt, film-frame based) and completes on
 * "Mysocial.". So "Saved" pops while the end of the hook is still being written, like a notes app
 * saving as you type: the hook is 86 characters, 129 frames at 20 a second, and the beat before is 83.
 *
 * Phone legibility (cut 2): the hook stays 56+ px (the camera never pulls back below 0.975 of the
 * 920 card), "Saved" is shown at 58 px before it becomes the card's small chip, the base's name is 64 px.
 * IdeaCard's own header ("Idea" and its chip, 30u / 26u) is smaller; that is common.tsx's to change.
 *
 * Truth:
 * - The card is IdeaCard (common.tsx): a real idea in his Mysocial (data.ts IDEA) and its own "Saved" chip;
 *   the big "Saved" is that chip's label, enlarged. ILLUSTRATIVE: the hook was not written from this flow's
 *   research (data.ts IDEA), and the saving moment is staged.
 * - The base is drawn for the film (not product UI); on it only the Mysocial mark (LogoMark, exactly)
 *   and the name. The heartbeat is the pose the apps play when a like or save lands
 *   (connect-web/app/components/brand-motion/variants.js `heartbeat`), copied here.
 * - No other saved ideas are shown.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670
const CX = W / 2;
const CY = H / 2;

/* ------------------------------------------------------------------ layout (world px; the camera scales about the panel centre) */

/** How far the card's bottom edge goes into the slot (only its bottom padding: no text is covered). */
const INSERT = 24;
/** The base: a long glass bar; its top surface seen from a little above (the slot runs along its middle). */
const DOCK_W = 936;
const DOCK_FACE = 108;
const BAND = 30;
/** The top surface's far edge is this much narrower each side (perspective from above). */
const BAND_INSET = 10;
/** Seated card top, chosen so card + base sit centred in the panel. */
const BLOCK = CARD_H - INSERT + BAND / 2 + DOCK_FACE;
const SEAT_TOP = CY - BLOCK / 2;
const SLOT_Y = SEAT_TOP + CARD_H - INSERT;
const FACE_TOP = SLOT_Y + BAND / 2;
/** How high the card hovers over the slot before it drops in (a gap you can see). */
const HOVER = 120;
const CARD_X = CX - CARD_W / 2;
const START_TOP = HANDOFF.cy - CARD_H / 2;

/** IdeaCard's "Saved" chip centre, card-local at CARD_W 920 (measured on a still). */
const CHIP = { x: 779, y: 74 };
const RADIUS = 34.5; // IdeaCard's corner at this width (30 × 920/800)
/** The big "Saved": 58 px (56+ on the canvas); the card's own chip is 26u = 29.9 px, so it shrinks to this. */
const BIG = 58;
const CHIP_SCALE = (26 * (CARD_W / 800)) / BIG;
/** The lockup on the base: the mark's centre x (mark 80 + gap 20 + "Mysocial" at 64 px, centred). */
const MARK = 80;
const NAME = 64;
const LOCKUP_W = MARK + 20 + 276;
const MARK_CX = CX - LOCKUP_W / 2 + MARK / 2;

const io = Easing.inOut(Easing.cubic);

/* ------------------------------------------------------------------ the app's heartbeat (brand-motion, copied) */

const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(Math.PI * ((t - a) / (b - a))));
/** connect-web brand-motion `heartbeat` (900 ms, "a like/save landing — double pulse"): the mark's scale at t 0..1. */
const heartbeat = (t: number) => 1 + 0.1 * bump(t, 0.02, 0.2) + 0.16 * bump(t, 0.24, 0.5);
/** The order brand-motion `fillmeter` lights the dots in: bottom-left, top, bottom-right (LOGO_DOTS indexes 0, 1, 2). */
const FILL_ORDER = [0, 1, 2];

/* ------------------------------------------------------------------ the base */

const glassFace: React.CSSProperties = {
  background: 'linear-gradient(180deg, #ffffff 0%, #f7f9fd 42%, #e8eef8 100%)',
  boxShadow: 'inset 0 2px 0 rgba(255,255,255,1), inset 0 -18px 34px rgba(61,155,249,0.08), 0 0 0 1px rgba(29,29,31,0.05), 0 36px 74px rgba(29,29,31,0.15), 0 8px 18px rgba(29,29,31,0.06)',
};

/** The top surface as a trapezoid (far edge narrower), cut at the slot: `half` 'back' is behind the card, 'front' over its foot. */
const Band: React.FC<{ half: 'back' | 'front' }> = ({ half }) => {
  const near = DOCK_W;
  const top = SLOT_Y - BAND / 2;
  // x inset of the band's edge at height y (0 at the near edge, BAND_INSET at the far edge)
  const insetAt = (y: number) => BAND_INSET * (1 - (y - top) / BAND);
  const y0 = half === 'back' ? top : SLOT_Y;
  const y1 = half === 'back' ? SLOT_Y + 1 : top + BAND;
  const a = insetAt(y0);
  const b = insetAt(y1);
  const left = CX - near / 2;
  return (
    <div
      style={{
        position: 'absolute',
        left,
        top: y0,
        width: near,
        height: y1 - y0,
        clipPath: `polygon(${a}px 0, ${near - a}px 0, ${near - b}px 100%, ${b}px 100%)`,
        background: half === 'back' ? 'linear-gradient(180deg, #dfe6f1 0%, #edf1f8 100%)' : 'linear-gradient(180deg, #eef2f9 0%, #fbfcfe 100%)',
      }}
    >
      {half === 'back' ? <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 1.5, background: 'rgba(255,255,255,0.9)' }} /> : null}
    </div>
  );
};

/** The slot (a groove; warm as the card nears, a blaze of light out from the middle when it seats) and the face with the lockup. */
const UNLIT = '#d3d8e1';
const Front: React.FC<{ warm: number; burst: number; beat: number; frame: number; seatAt: number }> = ({ warm, burst, beat, frame, seatAt }) => {
  const runP = interpolate(frame, [seatAt, seatAt + 7], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  // Unlit until the card seats, then it powers on: the dots light in the app's fill order, the name inks in.
  const dotOn = (k: number) => interpolate(frame, [seatAt + 1 + 3 * FILL_ORDER.indexOf(k), seatAt + 6 + 3 * FILL_ORDER.indexOf(k)], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const nameOn = interpolate(frame, [seatAt + 2, seatAt + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const slotW = CARD_W + 4;
  return (
    <>
      <Band half="front" />
      <div style={{ position: 'absolute', left: CX - slotW / 2, width: slotW, top: SLOT_Y - 3, height: 6, borderRadius: 4, background: 'rgba(29,29,31,0.2)', boxShadow: '0 1.5px 0 rgba(255,255,255,0.95)' }} />
      {/* warming under the card before it seats */}
      <div style={{ position: 'absolute', left: CX - CARD_W / 2 + 30, width: CARD_W - 60, top: SLOT_Y - 2, height: 4, borderRadius: 4, background: 'rgba(86,204,242,0.95)', boxShadow: `0 0 ${10 + 14 * warm}px ${2 + 4 * warm}px rgba(86,204,242,${0.6 * warm})`, opacity: runP > 0 ? 0 : warm }} />
      {/* seated: the light runs out along the slot and stays on */}
      {runP > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: CX - (slotW / 2) * runP,
            width: slotW * runP,
            top: SLOT_Y - 3,
            height: 6,
            borderRadius: 4,
            background: 'linear-gradient(90deg, rgba(86,204,242,0.5) 0%, #ffffff 50%, rgba(86,204,242,0.5) 100%)',
            boxShadow: `0 0 ${14 + 26 * burst}px ${3 + 9 * burst}px rgba(86,204,242,${0.5 + 0.45 * burst}), 0 0 ${50 + 70 * burst}px ${8 + 18 * burst}px rgba(61,155,249,${0.2 + 0.35 * burst})`,
          }}
        />
      ) : null}
      <div style={{ position: 'absolute', left: CX - DOCK_W / 2, width: DOCK_W, top: FACE_TOP, height: DOCK_FACE, borderRadius: '6px 6px 34px 34px', overflow: 'hidden', ...glassFace }}>
        {/* a gloss line just under the lip */}
        <div style={{ position: 'absolute', left: 24, right: 24, top: 7, height: 2, borderRadius: 2, background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, #ffffff 30%, #ffffff 70%, rgba(255,255,255,0) 100%)' }} />
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
          <div style={{ position: 'relative', width: MARK, height: MARK, scale: String(beat), filter: burst > 0.02 ? `drop-shadow(0 0 ${(18 * burst).toFixed(1)}px rgba(86,204,242,${(0.8 * burst).toFixed(2)}))` : undefined }}>
            <LogoMark size={MARK} pop={[0.55 + 0.45 * dotOn(0), 0.55 + 0.45 * dotOn(1), 0.55 + 0.45 * dotOn(2)]} />
            {/* the unlit dots over the mark, each going out as it lights */}
            {LOGO_DOTS.map((d, k) => {
              const size = MARK * LOGO_DOT_D;
              return <div key={k} style={{ position: 'absolute', left: d.u * MARK - size / 2, top: d.v * MARK - size / 2, width: size, height: size, borderRadius: '50%', background: UNLIT, opacity: 1 - dotOn(k) }} />;
            })}
          </div>
          <div style={{ fontSize: NAME, fontWeight: 700, letterSpacing: '-0.04em', color: interpolateColors(nameOn, [0, 1], ['#c3c9d4', ms.ink]), lineHeight: 1 }}>Mysocial</div>
        </div>
        {/* light sweep removed: Mustafa on cut 3, "the amount of times you do the sweep … scanning all the time"; kept only where something is scanned or arrives */}
      </div>
    </>
  );
};

/* ------------------------------------------------------------------ "Saved", readable */

/** The card's "Saved" chip at 58 px: pops on "save", holds, then shrinks onto the card's own chip and hands over to it. */
const BigSaved: React.FC<{ frame: number; at: number }> = ({ frame, at }) => {
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const pop = spring({ frame: frame - at, fps, config: { damping: 13, mass: 0.6, stiffness: 190 }, durationInFrames: 14 });
  const settle = interpolate(frame, [at + 14, at + 22], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const opacity = interpolate(pop, [0, 0.3], [0, 1], clamp) * interpolate(settle, [0.6, 1], [1, 0], clamp);
  if (opacity <= 0) return null;
  const scale = (0.55 + 0.45 * pop) * (1 + (CHIP_SCALE - 1) * settle);
  return (
    <div style={{ position: 'absolute', left: CHIP.x, top: CHIP.y, width: 0, height: 0 }}>
      <div
        style={{
          position: 'absolute',
          transform: `translate(-50%, -50%) scale(${scale})`,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '12px 30px 12px 22px',
          borderRadius: 999,
          background: '#e8f1ff',
          color: ms.logo.c,
          fontSize: BIG,
          fontWeight: 700,
          letterSpacing: '-0.03em',
          lineHeight: 1.1,
          whiteSpace: 'nowrap',
          opacity,
          boxShadow: `0 ${18 * (1 - settle)}px ${40 * (1 - settle)}px rgba(37,110,255,${0.22 * (1 - settle)}), 0 0 0 2px rgba(255,255,255,0.9)`,
        }}
      >
        <svg viewBox="0 0 24 24" style={{ width: 52, height: 52 }}>
          <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke={ms.logo.c} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - interpolate(frame, [at + 2, at + 8], [0, 1], clamp)} />
        </svg>
        Saved
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ scene */

export const Save: React.FC<GraphicProps> = ({ at, frames, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const phrase = (p: string, fallback: number) => {
    try {
      const v = at(p);
      return v >= 0 && v < frames ? v : fallback;
    } catch {
      return fallback;
    }
  };
  const SAVE = phrase('save the idea', 6);
  const IDEA_AT = Math.max(SAVE + 12, phrase('idea in', 26));
  // Seat on "Mysocial."; never before the hook has finished writing (it finishes on that word in this take).
  let done = 0;
  while (done < frames && typedChars(start + done) < IDEA.hook.length) done++;
  const SEAT = Math.min(frames - 20, Math.max(IDEA_AT + 16, phrase('Mysocial', 46), done));

  const typed = typedAt(start + frame);

  // "save": the card takes a tap, its chip pops with a ring, light crosses it.
  // The card's own chip comes in as the big "Saved" lands on it.
  const saved = interpolate(frame, [SAVE + 17, SAVE + 22], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const press = frame >= SAVE ? interpolate(frame - SAVE, [0, 2, 10], [0, 1, 0], clamp) : 0;
  const chipRing = interpolate(frame, [SAVE + 2, SAVE + 20], [0, 1], clamp);

  // "the idea": the card rises and the camera pulls back as the base flies in from depth under it, landing on "idea".
  const rise = interpolate(frame, [IDEA_AT - 12, IDEA_AT + 2], [0, 1], { ...clamp, easing: io });
  const dockIn = spring({ frame: frame - (IDEA_AT - 11), fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 13 });

  // Then it hovers over the slot, sinking a touch, and on "Mysocial." falls in (pulled, accelerating) and seats with a small bounce.
  const FALL = 9;
  const sink = interpolate(frame, [IDEA_AT + 2, SEAT - FALL], [0, 12], clamp);
  const hoverTop = SEAT_TOP - HOVER + sink;
  const fall = interpolate(frame, [SEAT - FALL, SEAT], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const bounce = frame >= SEAT ? -5 * Math.sin(Math.min(1, (frame - SEAT) / 6) * Math.PI) * Math.exp(-(frame - SEAT) / 5) : 0;
  const cardTop = START_TOP + (hoverTop - START_TOP) * rise + (SEAT_TOP - hoverTop) * fall + bounce;
  const warm = interpolate(frame, [SEAT - FALL - 8, SEAT], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const burst = frame >= SEAT ? Math.exp(-(frame - SEAT) / 8) : 0;
  const seated = frame >= SEAT ? 1 : 0;
  const beat = frame >= SEAT ? heartbeat((frame - SEAT) / 27) : 1;
  const rim = seated * (0.3 + 0.7 * burst);

  // Camera: carries on `script`'s push, pulls back for the base (the hovering card and the base centred), knocks on
  // the seat, then re-centres on the seated pair and pushes in slowly while it orbits.
  const settle = interpolate(frame, [SEAT + 2, SEAT + 18], [0, 1], { ...clamp, easing: io });
  // (never below 0.975: the hook stays 56+ px on the canvas)
  const s = interpolate(frame, [0, IDEA_AT - 12, IDEA_AT + 4, SEAT, Math.max(SEAT + 1, frames - 1)], [HANDOFF.scale, HANDOFF.scale + 0.006, 0.977, 0.982, 0.995], { ...clamp, easing: io });
  const ty = s * (HOVER / 2) * rise * (1 - settle);
  // (0 at the cut, so `script`'s last frame and this first one match)
  const orbit = interpolate(frame, [IDEA_AT - 12, IDEA_AT + 4, Math.max(IDEA_AT + 5, frames - 1)], [0, -1.6, 2.6], { ...clamp, easing: io });
  const tilt = interpolate(frame, [IDEA_AT - 12, IDEA_AT + 4], [0, 2.6], { ...clamp, easing: io });
  const knock = shake(frame, SEAT, 4, 9, 'zm-save-seat');

  const dockMove: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    transform: `translateY(${110 * (1 - dockIn)}px) translateZ(${-620 * (1 - dockIn)}px) rotateX(${-18 * (1 - dockIn)}deg)`,
    opacity: interpolate(dockIn, [0, 0.3], [0, 1], clamp),
  };

  const sfx = (
    <>
      {wordKeys(start, 1, done + 1).map((f, k) => <Sfx key={`k${f}`} src={asmr.key(k + 2)} at={f} volume={0.13} />)}
      <Sfx src={asmr.tap(0)} at={SAVE} volume={0.22} />
      <Sfx src={asmr.pop(3)} at={SAVE + 2} volume={0.4} />
      <Sfx src={asmr.tick(1)} at={SAVE + 5} volume={0.26} />
      <Sfx src={asmr.swishSoft} at={IDEA_AT - 11} volume={0.22} />
      <Sfx src={asmr.tap(1)} at={IDEA_AT + 1} volume={0.2} />
      <Sfx src={asmr.swishSoft} at={SEAT - FALL + 1} volume={0.14} />
      <Sfx src={asmr.thump} at={SEAT} volume={0.26} />
      <Sfx src={asmr.pop(5)} at={SEAT} volume={0.34} />
      <Sfx src={asmr.tick(3)} at={SEAT + 3} volume={0.3} />
      <Sfx src={asmr.tap(2)} at={SEAT + 8} volume={0.18} />
    </>
  );

  return (
    <Panel drift={false} sfx={sfx}>
      <div style={{ position: 'absolute', inset: 0, perspective: 1800, perspectiveOrigin: `${CX}px ${CY}px` }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: `${CX}px ${CY}px`,
            transform: `translate(${knock.x}px, ${knock.y + ty}px) rotateX(${tilt}deg) rotateY(${orbit}deg) scale(${s})`,
          }}
        >
          {/* Mysocial's light around the slot: warming as the card nears, blooming when it seats */}
          <div
            style={{
              position: 'absolute',
              left: CX - 560,
              top: SLOT_Y - 280,
              width: 1120,
              height: 560,
              borderRadius: '50%',
              background: `radial-gradient(closest-side, rgba(86,204,242,${0.1 * warm + 0.3 * burst + 0.08 * seated}) 0%, rgba(61,155,249,${0.05 * warm + 0.14 * burst + 0.03 * seated}) 42%, rgba(37,110,255,0) 72%)`,
              opacity: dockIn,
            }}
          />

          {/* the base, back half of its top surface (flies in from depth) */}
          <div style={{ position: 'absolute', inset: 0, perspective: 1400, perspectiveOrigin: `${CX}px ${SLOT_Y}px` }}>
            <div style={dockMove}>
              <Band half="back" />
            </div>
          </div>

          {/* his card */}
          <div style={{ position: 'absolute', left: CARD_X, top: cardTop, width: CARD_W, height: CARD_H, scale: String(1 - 0.016 * press) }}>
            <IdeaCard width={CARD_W} typed={typed} saved={saved} />
            {/* light across it on "save", its edge lit by the base once seated */}
            {/* light sweep removed: Mustafa on cut 3, "the amount of times you do the sweep … scanning all the time"; kept only where something is scanned or arrives */}
            <div style={{ position: 'absolute', inset: 0, borderRadius: RADIUS, pointerEvents: 'none', boxShadow: `0 0 0 ${1.5 + 2 * burst}px rgba(61,155,249,${0.6 * rim}), 0 0 ${24 + 36 * burst}px rgba(86,204,242,${0.5 * rim})` }} />
            <div style={{ position: 'absolute', left: CHIP.x - 1, top: CHIP.y - 1, width: 2, height: 2 }}>
              <Ring p={chipRing} radius={150} width={4} />
            </div>
            <BigSaved frame={frame} at={SAVE} />
          </div>

          {/* the base, front half of its top surface (over the card's foot), the slot, the face */}
          <div style={{ position: 'absolute', inset: 0, perspective: 1400, perspectiveOrigin: `${CX}px ${SLOT_Y}px` }}>
            <div style={dockMove}>
              <Front warm={warm * (1 - seated)} burst={burst} beat={beat} frame={frame} seatAt={SEAT} />
              {/* a ring out of the mark as it lands */}
              <div style={{ position: 'absolute', left: MARK_CX - 1, top: FACE_TOP + DOCK_FACE / 2 - 1, width: 2, height: 2 }}>
                <Ring p={interpolate(frame, [SEAT + 1, SEAT + 20], [0, 1], clamp)} radius={66} width={4} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
};
