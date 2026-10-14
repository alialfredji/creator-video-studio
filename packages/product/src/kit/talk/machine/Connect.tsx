import React from 'react';
import { Easing, interpolate, interpolateColors, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { PANEL, Panel, clamp } from '../Panel';
import { Sfx } from '../../../lib/Sfx';
import { asmr, typingFrames } from '../../../lib/asmr';
import { LogoMark } from '../../../lib/Logo';
import { logoGradient } from '../../../theme';
import { CONNECTOR } from './data';
import { ClaudeMark } from './common';
import { CART_SEAT, Cam, Cartridge, ContentMachine, HERO, MACHINE, Stage3D, indexRun, kf, sinceLand, stepAt } from './Machine';

/*
 * connect: "First, connect to Mysocial MCP." (split, 88 frames).
 *
 * Cut 3 (2026-10-12): the payoff is Mysocial plugging into the machine `machine` just showed (the same
 * ContentMachine, the same product angle, so the two beats rhyme), calm and precise. Concepts weighed:
 *   A. (built) Claude's own "Add custom connector" dialog, used: the name and the URL type, Add folds
 *      it into the Mysocial connector, Connect compresses the connector into a module (a cartridge:
 *      the Mysocial mark, its contacts at its foot); the camera follows it down to the machine, and on
 *      "MCP." it seats into the machine's top bay with a click. The machine powers on: the window's
 *      glass clears on Claude's mark, its light ring charges from the cartridge round, and the line takes
 *      its first step (the first card out). The real flow and labels, one physical click, the machine on.
 *   B. A power cable from a Mysocial socket to the machine, the URL written along it. (No product UI:
 *      people need to see where to click to do it.)
 *   C. Claude's connectors list with a toggle switching on. (Too close to "No idea what to post"'s
 *      `open`, which toggles Mysocial on in Claude's "+" menu.)
 *
 * What lands where (frames from the beat's start; every one is placed from his words):
 *   0          the dialog arrives, already reading "Add custom connector"; the name types
 *   "connect"  the caret is in the URL field: "app.mysocial.io/mcp" types at 1.6× reading speed
 *   "to"       a cursor clicks Add: the dialog folds into the connector card (the name, Connect)
 *   "Mysocial" the Mysocial mark lands on the card; the cursor clicks Connect: the card compresses into
 *              the cartridge, which gains its depth as the camera tilts down and round to the machine
 *   "MCP."     the cartridge seats in the bay (click, thump); the glass clears on Claude's mark, the ring
 *              charges from twelve o'clock (under the cartridge), the rail lights and the line steps.
 *
 * Truth (data.ts CONNECTOR; services/website/src/pages/mcp.astro for "Add"):
 * - Labels are Claude's own: "Settings", "Connectors", "Add custom connector", "Name", "Remote MCP
 *   server URL", "Add" (the dialog's button, as Mysocial's own setup page names it) and "Connect"
 *   (the connector's next step, which signs in to Mysocial with OAuth). The URL is CONNECTOR.shown.
 * - Claude's look is approximated (warm ivory surfaces, near-black ink, warm greys, a dark primary
 *   button) in the film's font; it is not a screenshot. The Claude mark is BrandGlyph (ClaudeMark).
 * - STAGED (illustrative): the dialog shows only the two fields and Add (no Cancel, no advanced
 *   settings); the connector card is drawn after Claude's connector row (its name and Connect); the
 *   OAuth sign-in is left out (Connect goes straight to connected); the cartridge, the machine, its
 *   power-on and its first card are the film's machine motif, not product UI; the cursor is drawn.
 *
 * Every word meant to be read is 48 px or more on the canvas (the camera holds at 1× or more while
 * the dialog and the card are up): the breadcrumb 48, the title 60, the labels 48, the typed name and URL
 * 56, Add and Connect 52, the connector's name 62.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670

/** Claude's light theme, approximated: warm ivory surfaces, near-black ink, warm greys, a dark primary button. */
const CL = {
  surface: '#FAF9F5',
  field: '#FFFFFF',
  ink: '#141413',
  ink2: '#3D3D3A',
  grey: '#73726C',
  line: '#E3DFD5',
  focus: '#8F8B81',
  button: '#1F1E1D',
  buttonInk: '#FAF9F5',
};

/* ---------------------------------------------------------------- geometry (world px; the camera frames them) */

/** The dialog, nearly the panel. */
const DLG = { x: 26, y: 20, w: 888, h: 630, r: 36 };
const PADX = 46;
const KICK = { y: 22, h: 56, size: 48 };
const TITLE = { y: 94, size: 60 };
const LABEL = { size: 48 };
const F1 = { label: 182, y: 238, h: 88 };
const F2 = { label: 344, y: 400, h: 88 };
const FIELD_W = DLG.w - 2 * PADX;
const VALUE = { size: 56, pad: 28 };
const ADD = { w: 176, h: 80, y: 520 };

/** The connector card the dialog folds into: the mark, the name, Connect. */
const CARD = { x: 40, y: 255, w: 860, h: 160, r: 46 };
const CARD_MARK = { x: 30, size: 100 };
const CARD_NAME = { x: 160, size: 62 };
const CONNECT = { w: 244, h: 84 };

/** The cartridge the card compresses into: its front face, centred where the card was. */
const CART = MACHINE.cart;
const FORM = { cx: CARD.x + CARD.w / 2, cy: CARD.y + CARD.h / 2 };

/** The machine, below the dialog in the world (hidden until the camera comes down to it). */
const MX = FORM.cx;
const MY = 1000;
/** The cartridge seated in its bay (world). */
const SEAT = { cx: MX + CART_SEAT.x, cy: MY + CART_SEAT.cy, z: CART_SEAT.z };
/** It hovers with its foot just over the unit's top, then pushes in. */
const HOVER_CY = MY + MACHINE.unit.top - 8 - CART.h / 2;

const NAME = CONNECTOR.name; // "Mysocial"
const URL = CONNECTOR.shown; // "app.mysocial.io/mcp"

/* ------------------------------------------------------------------ helpers */

type Rect = { x: number; y: number; w: number; h: number };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });

/** A press: down in 2 frames, back up over 5. */
const press = (frame: number, at: number) =>
  frame < at - 2 || frame > at + 5 ? 0 : frame <= at ? interpolate(frame, [at - 2, at], [0, 1], clamp) : interpolate(frame, [at, at + 5], [1, 0], clamp);

/** Text placed by an anchor on its centre line (world px): `anchor` 0 = its left edge at x, 0.5 = its centre at x. */
const Line: React.FC<{ x: number; cy: number; size: number; color: string; weight?: number; opacity?: number; anchor?: number; children: React.ReactNode }> = ({ x, cy, size, color, weight = 500, opacity = 1, anchor = 0, children }) =>
  opacity <= 0.001 ? null : (
    <div style={{ position: 'absolute', left: x, top: cy - size * 0.62, height: size * 1.24, lineHeight: `${size * 1.24}px`, fontSize: size, fontWeight: weight, color, letterSpacing: '-0.02em', whiteSpace: 'pre', opacity, translate: `${-anchor * 100}% 0` }}>
      {children}
    </div>
  );

/** BR Sonoma has no "›": Claude's breadcrumb chevron, drawn. */
const Chevron: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size * 0.42} height={size * 0.7} viewBox="0 0 10 16" style={{ display: 'block' }}>
    <path d="M2.5 2.5L8 8l-5.5 5.5" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** A pointer, drawn (an arrow like the desktop's); its tip is the element's origin. */
const Pointer: React.FC<{ down: number }> = ({ down }) => (
  <svg width={46} height={60} viewBox="0 0 22 29" style={{ position: 'absolute', left: -4, top: -3, overflow: 'visible', scale: String(1 - 0.12 * down), transformOrigin: '4px 3px', filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.25))' }}>
    <path d="M2 1.5 L2 22.5 L7.2 17.6 L10.6 25.8 L14.2 24.3 L10.8 16.2 L18 16.2 Z" fill="#111" stroke="#fff" strokeWidth={1.6} strokeLinejoin="round" />
  </svg>
);

/* ------------------------------------------------------------------ scene */

export const Connect: React.FC<GraphicProps> = ({ at, frames }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  // His words (beat frames): connect 19, Mysocial 49, MCP. 75 in his take.
  const tConnect = at('connect to');
  const tMys = at('Mysocial MCP');
  const tMcp = at('MCP');
  const end = frames;

  // The plan, placed from the words. Typing runs at 1.6× reading speed (Prompt.tsx).
  const nameLen = Math.ceil(Math.ceil((NAME.length / 20) * fps) / 1.6);
  const urlLen = Math.ceil(Math.ceil((URL.length / 20) * fps) / 1.6);
  const tName = 2;
  const tFocus = Math.max(tName + nameLen + 2, tConnect - 4);
  const tUrl = tConnect;
  const tUrlDone = tUrl + urlLen;
  const tAdd = Math.max(tUrlDone + 3, tMys - 8); // Add, on "to … Mysocial"
  const tFold = tAdd + 1;
  const FOLD_LEN = 9;
  const tConn = Math.max(tFold + FOLD_LEN + 2, tMys + 6); // Connect
  const tComp = tConn + 1;
  const COMP_LEN = 7;
  const tSolid = tComp + COMP_LEN; // from here the cartridge is a solid
  const tSeat = tMcp; // it seats on "MCP."
  const tHover = Math.max(tSolid + 4, tSeat - 4);
  const tMove = tComp; // the camera starts down with the click on Connect, as the card compresses
  const tLand = Math.min(end - 1, tSeat + 1 + Math.max(4, Math.round((end - tSeat) * 0.75))); // the first card locks
  const STEP_MOVE = 5;

  const sp = (from: number, config: { damping: number; mass: number; stiffness?: number }, d: number) => spring({ frame: f - from, fps, config, durationInFrames: d });
  const settle = { damping: 200, mass: 0.6 };

  /* ---- the connector object: dialog → card → cartridge */
  const arrive = sp(-4, settle, 14); // already part-way in on frame 0
  const fold = interpolate(f, [tFold, tFold + FOLD_LEN], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const comp = interpolate(f, [tComp, tSolid], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const dlgRect: Rect = { x: DLG.x, y: DLG.y, w: DLG.w, h: DLG.h };
  const cardRect: Rect = { x: CARD.x, y: CARD.y, w: CARD.w, h: CARD.h };
  const cartRect: Rect = { x: FORM.cx - CART.w / 2, y: FORM.cy - CART.h / 2, w: CART.w, h: CART.h };
  const surf = comp > 0 ? lerpRect(cardRect, cartRect, comp) : lerpRect(dlgRect, cardRect, fold);
  const radius = comp > 0 ? lerp(CARD.r, CART.r, comp) : lerp(DLG.r, CARD.r, fold);

  // Typing.
  const nameChars = f < tName ? 0 : Math.min(NAME.length, Math.floor(((f - tName) / nameLen) * NAME.length) + 1);
  const urlChars = f < tUrl ? 0 : Math.min(URL.length, Math.floor(((f - tUrl) / urlLen) * URL.length) + 1);
  const focus2 = interpolate(f, [tFocus, tFocus + 4], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const blink = (from: number) => Math.floor((f - from) / 8) % 2 === 0;
  const caret1 = f < tFocus && (f < tName + nameLen || blink(tName + nameLen));
  const caret2 = f >= tFocus + 2 && f < tAdd && (f < tUrlDone || blink(tUrlDone));

  // Through the fold (the dialog's own parts leave first; the name rides into the card) and the compression.
  const chrome = 1 - interpolate(fold, [0, 0.28], [0, 1], clamp);
  const namePos = {
    x: lerp(DLG.x + PADX + VALUE.pad, CARD.x + CARD_NAME.x, fold),
    cy: lerp(DLG.y + F1.y + F1.h / 2, CARD.y + CARD.h / 2, fold),
    s: lerp(VALUE.size, CARD_NAME.size, fold),
  };
  const nameO = 1 - interpolate(comp, [0, 0.3], [0, 1], clamp);
  const urlPos = { x: DLG.x + PADX + VALUE.pad, cy: DLG.y + F2.y + F2.h / 2 };
  const urlO = 1 - interpolate(fold, [0.05, 0.35], [0, 1], clamp);
  // Add → Connect → the cartridge's contacts.
  const addRect: Rect = { x: DLG.x + DLG.w - PADX - ADD.w, y: DLG.y + ADD.y, w: ADD.w, h: ADD.h };
  const connRect: Rect = { x: CARD.x + CARD.w - 30 - CONNECT.w, y: CARD.y + (CARD.h - CONNECT.h) / 2, w: CONNECT.w, h: CONNECT.h };
  const contactsRect: Rect = { x: cartRect.x + 38, y: cartRect.y + CART.h - 18 - 14, w: CART.w - 76, h: 14 };
  const btn = comp > 0 ? lerpRect(connRect, contactsRect, comp) : lerpRect(addRect, connRect, fold);
  const btnR = comp > 0 ? lerp(18, 7, comp) : 18;
  const addLabel = 1 - interpolate(fold, [0.15, 0.45], [0, 1], clamp);
  // the label only once the button has (nearly) its full width, so it is never clipped mid-morph
  const connLabel = interpolate(fold, [0.72, 0.95], [0, 1], clamp) * (1 - interpolate(comp, [0, 0.2], [0, 1], clamp));
  const pressAdd = press(f, tAdd);
  const pressConn = press(f, tConn);
  // The Mysocial mark lands on "Mysocial", on the card's left; it moves to the cartridge's face.
  const markIn = sp(tMys - 3, { damping: 12, mass: 0.5, stiffness: 210 }, 16);
  const cardMark = { x: CARD.x + CARD_MARK.x, y: CARD.y + (CARD.h - CARD_MARK.size) / 2, s: CARD_MARK.size };
  const cartMark = { x: FORM.cx - 46, y: cartRect.y + 16, s: 92 };
  const markRect = { x: lerp(cardMark.x, cartMark.x, comp), y: lerp(cardMark.y, cartMark.y, comp), s: lerp(cardMark.s, cartMark.s, comp) };

  /* ---- the cartridge as a solid: gains its depth, rides down with the camera, hovers, seats on "MCP." */
  const depth = interpolate(f, [tSolid, tSolid + 5], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const cartCy =
    f < tSolid
      ? FORM.cy
      : f < tHover
        ? lerp(FORM.cy, HOVER_CY, interpolate(f, [tSolid, tHover], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) }))
        : f < tSeat
          ? lerp(HOVER_CY, SEAT.cy, interpolate(f, [tHover, tSeat], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) }))
          : SEAT.cy - 4 * Math.exp(-(f - tSeat) / 1.6) * Math.cos((f - tSeat) * 1.6) + 0;
  const cartZ = interpolate(f, [tSolid, tHover], [0, SEAT.z], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const glow = interpolate(f, [tSeat, tSeat + 3], [0, 1], clamp);

  /* ---- the machine: off until the cartridge seats; then the glass clears, the ring charges, the line steps */
  const power = interpolate(f, [tSeat + 1, tSeat + 5], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const charge = interpolate(f, [tSeat + 1, tSeat + 9], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const ends = [tLand];
  const run = indexRun(f, ends, STEP_MOVE);
  const trail = [0.25, 0.5, 0.75].map((d) => indexRun(f - d, ends, STEP_MOVE));
  const step = stepAt(f, ends, STEP_MOVE);
  const since = sinceLand(f, ends);

  /* ---- the camera: flat on the dialog; then one long move down and round to the machine's product angle,
     from the click to just after the seat. It rides with the cartridge (which stays in the top third of the
     frame) while the machine comes up under it, and is still settling when the cartridge seats, so it never
     stops dead. */
  const io = Easing.bezier(0.3, 0, 0.2, 1);
  const tCam = tSeat + 5;
  const finalCam: Cam = { x: MX + HERO.x, y: MY + HERO.y - 62, s: HERO.s * 0.96, rx: HERO.rx, ry: HERO.ry };
  const cam: Cam = {
    x: kf(f, [[0, W / 2], [tMove, W / 2], [tCam, finalCam.x], [end, finalCam.x - 4]], io),
    y: kf(f, [[0, H / 2], [tMove, H / 2], [tCam, finalCam.y], [end, finalCam.y - 2]], io),
    s: kf(f, [[0, 1.0], [tUrlDone, 1.015], [tMove, 1.015], [tCam, finalCam.s], [end, finalCam.s * 1.02]], io),
    rx: kf(f, [[0, 0], [tMove + 2, 0], [tCam, finalCam.rx], [end, finalCam.rx - 0.5]], io),
    ry: kf(f, [[0, 0], [tMove + 2, 0], [tCam, finalCam.ry], [end, finalCam.ry + 1]], io),
  };

  /* ---- the cursor (world px): to Add, click; to Connect, click; away */
  // the pointer clicks low and right of each label, so its tip never sits on the word
  const addC = { x: addRect.x + addRect.w * 0.78, y: addRect.y + addRect.h * 0.74 };
  const connC = { x: connRect.x + connRect.w * 0.8, y: connRect.y + connRect.h * 0.76 };
  const off = { x: 990, y: 700 };
  const curX = kf(f, [[tAdd - 10, off.x], [tAdd - 2, addC.x], [tAdd + 2, addC.x], [tConn - 3, connC.x], [tConn + 2, connC.x], [tConn + 10, connC.x + 150]]);
  const curY = kf(f, [[tAdd - 10, off.y], [tAdd - 2, addC.y], [tAdd + 2, addC.y], [tConn - 3, connC.y], [tConn + 2, connC.y], [tConn + 10, connC.y + 210]]);
  const curO = interpolate(f, [tAdd - 10, tAdd - 7, tConn + 2, tConn + 5], [0, 1, 1, 0], clamp);

  const keysName = typingFrames(tName, tName + nameLen, 2, 'mc-name');
  const keysUrl = typingFrames(tUrl, tUrlDone, 2, 'mc-url');
  const sfx = (
    <>
      {keysName.map((k, i) => <Sfx key={`n${i}`} src={asmr.key(i)} at={k} volume={0.17} />)}
      <Sfx src={asmr.tick(1)} at={tFocus + 1} volume={0.2} />
      {keysUrl.map((k, i) => <Sfx key={`u${i}`} src={asmr.key(i + 3)} at={k} volume={0.17} />)}
      <Sfx src={asmr.tap(0)} at={tAdd} volume={0.34} />
      <Sfx src={asmr.pop(2)} at={tMys} volume={0.24} />
      <Sfx src={asmr.tap(2)} at={tConn} volume={0.36} />
      {/* the card compresses into the cartridge: a small mechanical click as it closes */}
      <Sfx src={asmr.tick(0)} at={tSolid} volume={0.22} />
      {/* "MCP.": the cartridge seats (the lock), the machine powers on (the ring closes), the first card locks */}
      <Sfx src={asmr.thump} at={tSeat} volume={0.32} />
      <Sfx src={asmr.tick(3)} at={tSeat} volume={0.36} />
      <Sfx src={asmr.tap(3)} at={tSeat + 1} volume={0.22} />
      <Sfx src={asmr.tick(2)} at={tSeat + 9} volume={0.24} />
      <Sfx src={asmr.tap(1)} at={tLand} volume={0.28} />
    </>
  );

  const showMachine = f >= tMove;
  const showSolid = f >= tSolid;

  return (
    <Panel drift={false} sfx={sfx}>
      <Stage3D cam={cam}>
        {/* THE MACHINE, below the dialog in the world */}
        {showMachine ? (
          <div style={{ position: 'absolute', left: MX, top: MY, width: 0, height: 0, transformStyle: 'preserve-3d' }}>
            <ContentMachine run={run} power={power} charge={charge} step={step} since={since} first={0} trail={trail} uid="mc-m" />
          </div>
        ) : null}

        {/* THE CARTRIDGE as a solid, from the moment the card has become it */}
        {showSolid ? <Cartridge x={FORM.cx} cy={cartCy} z={cartZ} depth={depth} glow={glow} /> : null}

        {/* THE CONNECTOR: Claude's dialog, folding into the Mysocial connector, then compressing into the cartridge */}
        {!showSolid ? (
          <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transform: `translateZ(${lerp(-420, 0, arrive).toFixed(2)}px) rotateX(${((1 - arrive) * 10).toFixed(2)}deg)` }}>
            {/* the surface: Claude's ivory, white once it is becoming the cartridge */}
            <div
              style={{
                position: 'absolute', left: surf.x, top: surf.y, width: surf.w, height: surf.h, borderRadius: radius, boxSizing: 'border-box', overflow: 'hidden',
                opacity: interpolate(arrive, [0, 0.25], [0, 1], clamp),
                background: comp > 0 ? 'linear-gradient(180deg, #ffffff 0%, #f7f8fa 62%, #eceef2 100%)' : CL.surface,
                border: comp > 0 ? 'none' : `1.5px solid ${CL.line}`,
                boxShadow: comp > 0 ? `inset 0 1.5px 0 #ffffff, inset 0 0 0 1.5px rgba(29,29,31,0.07), 0 24px 50px rgba(29,29,31,${(0.12 * (1 - comp)).toFixed(3)})` : '0 34px 80px rgba(29,29,31,0.12), 0 8px 20px rgba(29,29,31,0.06)',
              }}
            />

            {/* the dialog's own parts: Claude's breadcrumb with its mark, the title, the labels and fields */}
            {chrome > 0.001 ? (
              <div style={{ position: 'absolute', left: 0, top: 0, opacity: chrome * interpolate(arrive, [0, 0.25], [0, 1], clamp) }}>
                <div style={{ position: 'absolute', left: DLG.x + PADX, top: DLG.y + KICK.y, height: KICK.h, display: 'flex', alignItems: 'center', gap: 14, fontSize: KICK.size, fontWeight: 500, color: CL.grey, letterSpacing: '-0.015em', whiteSpace: 'nowrap' }}>
                  <ClaudeMark size={KICK.h} uid="mc-kick" style={{ marginRight: 4 }} />
                  <span>Settings</span>
                  <Chevron size={KICK.size} color={CL.grey} />
                  <span>Connectors</span>
                </div>
                <Line x={DLG.x + PADX} cy={DLG.y + TITLE.y + TITLE.size * 0.55} size={TITLE.size} color={CL.ink} weight={600}>Add custom connector</Line>
                <Line x={DLG.x + PADX} cy={DLG.y + F1.label + LABEL.size * 0.62} size={LABEL.size} color={CL.ink2} weight={500}>Name</Line>
                <Line x={DLG.x + PADX} cy={DLG.y + F2.label + LABEL.size * 0.62} size={LABEL.size} color={CL.ink2} weight={500}>Remote MCP server URL</Line>
                {[F1, F2].map((fl, i) => {
                  const on = i === 0 ? 1 - focus2 : focus2;
                  return (
                    <div
                      key={i}
                      style={{
                        position: 'absolute', left: DLG.x + PADX, top: DLG.y + fl.y, width: FIELD_W, height: fl.h, borderRadius: 18, boxSizing: 'border-box', background: CL.field,
                        border: `2px solid ${on > 0.5 ? CL.focus : CL.line}`,
                        boxShadow: `0 0 0 ${(5 * on).toFixed(1)}px rgba(20,20,19,${(0.06 * on).toFixed(3)})`,
                      }}
                    />
                  );
                })}
              </div>
            ) : null}

            {/* the name, typed; then the connector's name */}
            <Line x={namePos.x} cy={namePos.cy} size={namePos.s} color={CL.ink} weight={fold > 0.5 ? 600 : 500} opacity={nameO * interpolate(arrive, [0, 0.25], [0, 1], clamp)}>
              {NAME.slice(0, nameChars)}
              {caret1 ? <span style={{ display: 'inline-block', width: 3, height: VALUE.size * 1.05, marginLeft: 3, background: CL.ink, verticalAlign: 'middle' }} /> : null}
            </Line>
            {/* the URL, typed from "connect" */}
            <Line x={urlPos.x} cy={urlPos.cy} size={VALUE.size} color={CL.ink} opacity={urlO}>
              {URL.slice(0, urlChars)}
              {caret2 ? <span style={{ display: 'inline-block', width: 3, height: VALUE.size * 1.05, marginLeft: 3, background: CL.ink, verticalAlign: 'middle' }} /> : null}
            </Line>

            {/* the Mysocial mark lands on "Mysocial" */}
            {markIn > 0.001 ? (
              <div style={{ position: 'absolute', left: markRect.x, top: markRect.y, width: markRect.s, height: markRect.s, scale: String(0.3 + 0.7 * markIn), opacity: Math.min(1, markIn * 2) }}>
                <LogoMark size={markRect.s} />
              </div>
            ) : null}

            {/* Add → Connect → the cartridge's contacts */}
            <div
              style={{
                position: 'absolute', left: btn.x, top: btn.y, width: btn.w, height: btn.h, borderRadius: btnR, overflow: 'hidden',
                // the dark button pales into the contacts' grey as it shrinks into them
                background: interpolateColors(comp, [0, 0.55], [CL.button, '#d9dde4']),
                boxShadow: comp > 0.35 ? 'inset 0 1px 2px rgba(29,29,31,0.18)' : `0 6px 16px rgba(20,20,19,${(0.18 * (1 - comp / 0.35)).toFixed(3)})`,
                scale: String(1 - 0.05 * (pressAdd + pressConn)),
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              {comp > 0.35 ? <div style={{ position: 'absolute', inset: 0, background: logoGradient, opacity: 0.35 * interpolate(comp, [0.35, 1], [0, 1], clamp) }} /> : null}
              {addLabel > 0.01 ? <span style={{ position: 'absolute', fontSize: 52, fontWeight: 600, color: CL.buttonInk, letterSpacing: '-0.01em', opacity: addLabel }}>Add</span> : null}
              {connLabel > 0.01 ? <span style={{ position: 'absolute', fontSize: 52, fontWeight: 600, color: CL.buttonInk, letterSpacing: '-0.01em', opacity: connLabel }}>Connect</span> : null}
            </div>

            {/* the cursor */}
            {curO > 0 ? (
              <div style={{ position: 'absolute', left: curX, top: curY, width: 0, height: 0, transform: 'translateZ(60px)', opacity: curO }}>
                <Pointer down={pressAdd + pressConn} />
              </div>
            ) : null}
          </div>
        ) : null}
      </Stage3D>
    </Panel>
  );
};
