import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { Dot } from '../../../lib/Logo';
import { Composer } from '../../../scenes/ChatThread';
import { font, logoGradient, ms } from '../../../theme';
import { LightSweep } from '../mk/common';
import { PANEL, Panel, clamp } from '../Panel';
import { ClaudeMark, VideoCard } from './common';
import { VIDEO, creator } from './data';

/**
 * version: "and how would I make my own version?" (split, 68 frames; the film holds this graphic back
 * the first 16 while the camera pulls out of the `ask` zoom, so it runs 52 frames and its phrases are
 * already shifted: "make" ≈ 10, "own" ≈ 25, "version?" ≈ 29).
 *
 * The question goes in; his own version comes out. The machine here is a copier: one print head
 * across two bays, reading the video from his niche in the left one while it writes his own version
 * into the empty right one.
 *
 *   0          the composer from `ask` is back in the same place and scale (his words ≈ 55 px), now three
 *              rows, its edge light running, and the rest of his question types in fast after "…and
 *              how would". Below it, the tops of the two bays: the niche video (VideoCard: @leland.d's
 *              real cover, lit, 51×) and an empty one.
 *   "make"     it sends: the words lift, the edge light drains into one packet of light that drops down
 *              a rail between the bays, and the camera tilts down with it into the machine. Claude's
 *              mark (the engine) takes it at the centre and the light spreads from it into a print head
 *              across both bays, riding two rails.
 *   → "own"    the head runs down: over the niche video it only passes a faint reading light; in the right
 *              bay it writes, and what it leaves is his own talking-head video, a still of
 *              him from this very take. On "own" his avatar and his name land on it ("Mustafa", 56 px).
 *   "version?" the head locks at the bottom (a click): his version steps forward, lit in the mark's
 *              gradient; the niche video steps back, soft; the rails fold away,
 *              a light sweep crosses his card and the camera settles in on it.
 *
 * Truth:
 * - The words typed are his (the transcript): "What can I learn from this and how would I make my own
 *   version?", "what" capitalised as the prompt's first word.
 * - The niche video is data.ts VIDEO through the shared VideoCard (its real cover, handle, views and
 *   51×, transcribe_video_url 2026-10-12). Its own labels are VideoCard's (about 24–37 px at this size).
 * - ILLUSTRATIVE: "his own version" is a still of him from this take (talk/machine/version/still.jpg,
 *   source.mp4 at 20.1 s, facing the lens), his avatar (creator.avatar) and his first name
 *   (creator.name): his version of a creator-niche talking head, not a real post, with no hook or script
 *   text (the `script` beat owns IDEA.hook). Also staged: the typing burst ahead of his voice, the
 *   packet, bays, rails, print head, reading light, the lock.
 *
 * Cut 3 (his audience is marketing managers, CEOs and GTM teams: "super extreme graphics … feels like
 * marketed for gamers"): no sparks, flashes or heavy glow. The machine is calm and precise, a thin
 * line in the mark's blue on clean rails; the energy is the timing and the lock (critically damped,
 * no overshoot), one accent per frame.
 *
 * Sound: keys, the send (tap + swish), a soft swish down the rail, a tick as the head ignites, the
 * scan's sand swish while it runs, a pop for his avatar, a click on the lock. The pull-back whoosh for
 * this beat's camera move is in Ask.tsx: this graphic's own sound layer only starts after the move.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670

/* ------------------------------------------------------------------ geometry (world px = panel px before the tilt) */

/**
 * The composer exactly as `ask` sets it (80 px, laid out 1378 wide and scaled by S to the panel's width,
 * text ≈ 55 px), now three rows for the whole question, at panel y 2: 940 × 340 on the canvas.
 */
const S = 0.682;
const FONT = 80;
const ROWS = 3;
const LINE_H = Math.round(FONT * 1.36);
const COMP = { top: 2, w: W / S, h: 232 + (ROWS - 1) * LINE_H + (LINE_H - 60), r: 64 } as const;
const COMP_BOTTOM = COMP.top + COMP.h * S;

/** The bays: two 9:16 cards as big as the panel's height allows, with a gap for the drop rail. */
const CARD_W = 330;
const CARD_H = (CARD_W * 16) / 9; // 586.7
const U = CARD_W / 300; // VideoCard's unit at this width
const RADIUS = 26 * U;
const SRC_L = 40; // the niche video
const HIS_L = W - 40 - CARD_W; // 570: his version
const HIS_CX = HIS_L + CARD_W / 2;
/** Where the bays wait under the composer, and where the tilt brings them: centred in the panel. */
const CARD_T = 450;
const REST_T = (H - CARD_H) / 2; // 41.7
const TILT = CARD_T - REST_T;
const CY = CARD_T + CARD_H / 2;
/** The two rails the head rides, just outside the bays, and how far past the bays they run. */
const RAIL_L = SRC_L - 18;
const RAIL_R = HIS_L + CARD_W + 18;
const RAIL_OVER = 14;
/** Claude's mark at the centre of the print head. */
const HUB = 60;
/** The drop rail from the composer down between the bays. */
const DROP = { x: W / 2, y0: COMP_BOTTOM + 8, y1: CARD_T - 4 } as const;

/** His version: a still of him from this take, his avatar and his first name (illustrative, see above). */
const HIS = {
  still: 'talk/machine/version/still.jpg',
  avatar: creator.avatar,
  name: creator.name.split(' ')[0],
} as const;
/** The name line on his card: avatar and name, the name at 56 px (cut 2's floor for words that carry meaning). */
const ID = { avatar: 64, gap: 12, inset: 16, size: 56 } as const;

/** The prompt, his words; when this graphic starts he has said it up to "would". */
const TEXT = 'What can I learn from this and how would I make my own version?';
const SAID = 'What can I learn from this and how would'.length;

const easeInOut = Easing.inOut(Easing.cubic);
const easeOut = Easing.out(Easing.cubic);

/* ------------------------------------------------------------------ the composer's light (as in Ask.tsx) */

const EdgeLight: React.FC<{ angle: number; o: number }> = ({ angle, o }) => {
  if (o <= 0.001) return null;
  const a = (x: number) => Math.min(1, x * 0.8).toFixed(3);
  const conic = `conic-gradient(from ${angle.toFixed(1)}deg at 50% 50%, rgba(86,204,242,0) 0deg, rgba(86,204,242,${a(0.3)}) 28deg, rgba(86,204,242,${a(0.85)}) 66deg, rgba(255,255,255,${a(1)}) 84deg, rgba(61,155,249,${a(1)}) 92deg, rgba(37,110,255,0) 118deg, rgba(37,110,255,0) 182deg, rgba(86,204,242,${a(0.25)}) 212deg, rgba(61,155,249,${a(0.6)}) 252deg, rgba(37,110,255,${a(0.55)}) 266deg, rgba(37,110,255,0) 290deg)`;
  const base = 'linear-gradient(rgba(61,155,249,0.26), rgba(61,155,249,0.26))';
  const ring = (pad: number, extra: React.CSSProperties): React.CSSProperties => ({
    position: 'absolute',
    left: -pad,
    top: -pad,
    width: COMP.w + pad * 2,
    height: COMP.h + pad * 2,
    borderRadius: COMP.r + pad,
    padding: pad,
    background: `${conic}, ${base}`,
    WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
    WebkitMaskComposite: 'xor',
    maskComposite: 'exclude',
    pointerEvents: 'none',
    ...extra,
  });
  return (
    <>
      <div style={ring(15, { opacity: o * 0.6, filter: 'blur(11px)' })} />
      <div style={ring(4.5, { opacity: o })} />
    </>
  );
};

/* ------------------------------------------------------------------ his version */

/** His version in VideoCard's frame: the still of him, a shade at the foot as VideoCard has, the lit edge on the lock. */
const HisCard: React.FC<{ lit: number }> = ({ lit }) => (
  <div style={{ position: 'relative', width: CARD_W, height: CARD_H, borderRadius: RADIUS, overflow: 'hidden', background: '#2a2430' }}>
    <Img src={staticFile(HIS.still)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '34%', background: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.62) 100%)' }} />
    <div style={{ position: 'absolute', inset: 0, borderRadius: RADIUS, padding: 4 * U, background: logoGradient, opacity: lit, WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude' }} />
  </div>
);

/** The empty bay: a recessed slot with registration marks at its corners, gone once his version fills it. */
const EmptyBay: React.FC<{ o: number }> = ({ o }) => {
  const m = 10; // marks sit this far outside the slot
  const arm = 24;
  const mark = (x: number, y: number, sx: number, sy: number, k: number) => (
    <div key={k} style={{ position: 'absolute', left: x - (sx < 0 ? arm : 0), top: y - (sy < 0 ? arm : 0), width: arm, height: arm, borderStyle: 'solid', borderColor: 'rgba(29,29,31,0.34)', borderWidth: `${sy > 0 ? 2 : 0}px ${sx < 0 ? 2 : 0}px ${sy < 0 ? 2 : 0}px ${sx > 0 ? 2 : 0}px` }} />
  );
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: CARD_W, height: CARD_H, opacity: o }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: RADIUS, background: 'linear-gradient(180deg, #e9e9ed 0%, #eeeef1 100%)', border: '1.5px solid rgba(29,29,31,0.07)', boxShadow: 'inset 0 3px 12px rgba(29,29,31,0.09)' }} />
      {mark(-m, -m, 1, 1, 0)}
      {mark(CARD_W + m, -m, -1, 1, 1)}
      {mark(-m, CARD_H + m, 1, -1, 2)}
      {mark(CARD_W + m, CARD_H + m, -1, -1, 3)}
    </div>
  );
};

/* ------------------------------------------------------------------ the scene */

export const Version: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // His words (already shifted by the camera's hold).
  const make = Math.max(6, at('make my own'));
  const own = Math.max(make + 8, at('own version'));
  const ver = Math.max(own + 2, at('version'));

  /* timing */
  const typeEnd = make - 1;
  const SEND_AT = make;
  // The packet drops ahead of the camera, so it is seen falling into the machine; the camera follows.
  const dropFrom = SEND_AT + 1;
  const dropTo = SEND_AT + 6;
  const tiltFrom = SEND_AT + 2;
  const tiltTo = SEND_AT + 13;
  const ignite = dropTo;
  const runFrom = ignite + 2;
  // The head writes his card by just after "own" (his name lands on it), then locks on "version?".
  const runTo = Math.max(runFrom + 6, own + 2);
  const LOCK = Math.max(ver, runTo + 1);
  const end = Math.max(LOCK + 12, frames);

  /* the composer */
  const compIn = interpolate(frame, [0, 4], [0, 1], { ...clamp, easing: easeOut });
  const chars = Math.floor(interpolate(frame, [0, typeEnd], [SAID, TEXT.length], clamp));
  const sent = spring({ frame: frame - SEND_AT, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const edge = compIn * (1 - interpolate(frame, [SEND_AT, SEND_AT + 6], [0, 1], clamp));
  const angle = -30 + (frame + 74 + 16) * 8; // carries on from where `ask`'s light was turning

  /* the camera: a tilt down the rail into the machine, then a slow push in on his card */
  const tilt = interpolate(frame, [tiltFrom, tiltTo], [0, TILT], { ...clamp, easing: easeInOut });
  const push = interpolate(frame, [LOCK, end], [1, 1.02], { ...clamp, easing: Easing.out(Easing.quad) });

  /* the packet down the drop rail */
  const dropP = interpolate(frame, [dropFrom, dropTo], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const dropOn = frame >= dropFrom && frame <= dropTo + 1;
  const packetY = DROP.y0 + (DROP.y1 - DROP.y0) * dropP;
  const dropRail = interpolate(frame, [0, 6], [0, 1], clamp) * (1 - interpolate(frame, [ignite + 2, ignite + 8], [0, 1], clamp));

  /* the rails: drawn down as the packet lands, folded away after the lock */
  const railsIn = interpolate(frame, [ignite - 4, ignite + 2], [0, 1], { ...clamp, easing: easeOut });
  const railsOut = interpolate(frame, [LOCK + 2, LOCK + 10], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });

  /* the print head */
  const spreadP = interpolate(frame, [ignite, ignite + 3], [0, 1], { ...clamp, easing: easeOut });
  const runP = interpolate(frame, [runFrom, runTo], [0, 1], { ...clamp, easing: easeInOut });
  const barRel = runP * CARD_H;
  const barY = CARD_T + barRel;
  const barO = frame < ignite ? 0 : interpolate(frame, [LOCK, LOCK + 2, LOCK + 6], [1, 1, 0], clamp);

  /* Claude at the head's centre: it takes the packet, lights the head and rides it down */
  const hub = spring({ frame: frame - ignite, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 10 });

  /* the lock: his version forward, the niche video back */
  const fwd = spring({ frame: frame - LOCK, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const back = interpolate(frame, [LOCK, LOCK + 10], [0, 1], { ...clamp, easing: easeOut });
  const lit = interpolate(frame, [LOCK, LOCK + 5], [0, 1], clamp);
  // a soft daylight behind his version once it locks, not a glow
  const halo = interpolate(frame, [LOCK, LOCK + 12], [0, 1], { ...clamp, easing: easeOut });
  const sweep = interpolate(frame, [LOCK + 2, LOCK + 17], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const bayMarks = 1 - interpolate(frame, [LOCK + 1, LOCK + 7], [0, 1], clamp);

  /* "own": his avatar and name land on his card, on the word (a spring takes about 3 frames to get there) */
  const badge = spring({ frame: frame - (own - 2), fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 10 });
  const nameIn = spring({ frame: frame - own, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 10 });

  const keyFrames = [0, 2, 4, 6, 8].filter((f) => f < typeEnd);

  return (
    <Panel
      drift={false}
      sfx={
        <>
          {keyFrames.map((f, i) => (
            <Sfx key={i} src={asmr.key(i + 2)} at={f} volume={0.14} />
          ))}
          <Sfx src={asmr.tap(1)} at={SEND_AT} volume={0.32} />
          <Sfx src={asmr.swish} at={SEND_AT + 1} volume={0.26} />
          <Sfx src={asmr.swishSoft} at={dropFrom + 2} volume={0.16} />
          <Sfx src={asmr.tick(1)} at={ignite} volume={0.3} />
          <Sfx src={asmr.beam} at={runFrom} volume={0.2} />
          <Sfx src={asmr.pop(3)} at={own + 1} volume={0.42} />
          <Sfx src={asmr.tick(3)} at={LOCK} volume={0.34} />
          <Sfx src={asmr.pop(5)} at={LOCK + 1} volume={0.36} />
        </>
      }
    >
      {/* the camera's window: soft top and bottom edges, so things pass in and out of the panel, never past it */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: W,
          height: H,
          WebkitMaskImage: 'linear-gradient(180deg, transparent 0px, #000 16px, #000 654px, transparent 670px)',
          maskImage: 'linear-gradient(180deg, transparent 0px, #000 16px, #000 654px, transparent 670px)',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          // the panel comes in as the camera's pull-back settles: a quick rise and fade
          opacity: compIn,
        }}
      >
        <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: `${HIS_CX}px ${REST_T + CARD_H / 2}px`, transform: `scale(${push.toFixed(4)})` }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `translateY(${(-tilt + (1 - compIn) * 24).toFixed(2)}px)` }}>
            {/* soft daylight behind his version once it locks */}
            {halo > 0.001 ? (
              <div
                style={{
                  position: 'absolute',
                  left: HIS_CX - 360,
                  top: CY - 360,
                  width: 720,
                  height: 720,
                  background: `radial-gradient(closest-side, rgba(86,204,242,${(0.12 * halo).toFixed(3)}) 0%, rgba(61,155,249,${(0.05 * halo).toFixed(3)}) 50%, rgba(37,110,255,0) 100%)`,
                }}
              />
            ) : null}

            {/* the drop rail and its packet */}
            {dropRail > 0.001 ? (
              <>
                <div style={{ position: 'absolute', left: DROP.x - 1, top: DROP.y0, width: 2, height: DROP.y1 - DROP.y0, borderRadius: 1, background: 'rgba(29,29,31,0.13)', opacity: dropRail }} />
                <Dot size={12} style={{ position: 'absolute', left: DROP.x - 6, top: DROP.y0 - 6, opacity: dropRail }} />
                {dropOn ? (
                  <>
                    <div
                      style={{
                        position: 'absolute',
                        left: DROP.x - 1,
                        top: Math.max(DROP.y0, packetY - 56),
                        width: 2,
                        height: packetY - Math.max(DROP.y0, packetY - 56),
                        background: `linear-gradient(180deg, rgba(61,155,249,0) 0%, ${ms.logo.b} 100%)`,
                      }}
                    />
                    <Dot size={16} style={{ position: 'absolute', left: DROP.x - 8, top: packetY - 8, boxShadow: '0 2px 6px rgba(37,110,255,0.3)' }} />
                  </>
                ) : null}
              </>
            ) : null}

            {/* the rails, with a dot at each end */}
            {railsIn > 0 && railsOut < 1
              ? [RAIL_L, RAIL_R].map((x) => {
                  const top = CARD_T - RAIL_OVER;
                  const full = CARD_H + RAIL_OVER * 2;
                  const len = full * railsIn * (1 - railsOut);
                  const y0 = top + full * railsOut; // folding away toward the bottom ends
                  const litTop = Math.max(y0, barY - 80);
                  return (
                    <React.Fragment key={x}>
                      <div style={{ position: 'absolute', left: x - 1, top: y0, width: 2, height: len, borderRadius: 1, background: 'rgba(29,29,31,0.16)' }} />
                      {frame >= ignite && barO > 0 ? (
                        <div style={{ position: 'absolute', left: x - 1, top: litTop, width: 2, height: Math.max(0, barY - litTop), background: `linear-gradient(180deg, rgba(61,155,249,0) 0%, ${ms.logo.b} 100%)`, opacity: 0.8 * barO }} />
                      ) : null}
                      <Dot size={12} style={{ position: 'absolute', left: x - 6, top: top - 6, opacity: railsIn * (1 - railsOut), scale: String(railsIn) }} />
                      <Dot size={12} style={{ position: 'absolute', left: x - 6, top: top + full - 6, opacity: railsIn * (1 - railsOut), scale: String(railsIn) }} />
                    </React.Fragment>
                  );
                })
              : null}

            {/* left bay: the niche video, read by the head; it steps back once his version is made */}
            <div
              style={{
                position: 'absolute',
                left: SRC_L,
                top: CARD_T,
                width: CARD_W,
                height: CARD_H,
                transformOrigin: '50% 50%',
                transform: `scale(${(1 - 0.05 * back).toFixed(4)})`,
                opacity: 1 - 0.3 * back,
                // the camera racks focus to his version: the original goes soft as it steps back
                filter: back > 0.01 ? `blur(${(2.4 * back).toFixed(2)}px)` : undefined,
              }}
            >
              <VideoCard v={VIDEO} width={CARD_W} lit={1} />
              {/* a faint reading light, trailing the head */}
              {runP > 0 && runP < 1 ? (
                <div style={{ position: 'absolute', inset: 0, borderRadius: RADIUS, overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', left: 0, right: 0, top: barRel - 70, height: 70, background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.22) 100%)' }} />
                </div>
              ) : null}
            </div>

            {/* right bay: empty, then written into his version from the top down */}
            <div
              style={{
                position: 'absolute',
                left: HIS_L,
                top: CARD_T,
                width: CARD_W,
                height: CARD_H,
                transformOrigin: '50% 50%',
                transform: `scale(${(1 + 0.03 * fwd).toFixed(4)})`,
              }}
            >
              <EmptyBay o={bayMarks} />
              {/* his card's shadow, coming in as it is made (the clip below would cut its own) */}
              <div style={{ position: 'absolute', inset: 0, borderRadius: RADIUS, boxShadow: `0 ${22 + 10 * fwd}px ${56 + 14 * fwd}px rgba(29,29,31,${(0.18 + 0.06 * fwd).toFixed(3)}), 0 6px 16px rgba(29,29,31,0.10)`, opacity: runP }} />
              <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0px 0px ${(CARD_H - barRel).toFixed(2)}px 0px)` }}>
                <HisCard lit={lit} />
                {/* a faint edge of light where the head has just written */}
                {runP > 0 && runP < 1 ? (
                  <div style={{ position: 'absolute', left: 0, right: 0, top: barRel - 50, height: 50, background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.2) 100%)' }} />
                ) : null}
                {/* light sweep removed: Mustafa on cut 3, "the amount of times you do the sweep … scanning all the time"; kept only where something is scanned or arrives */}
              </div>
              {/* "own": his avatar and his name land on it, where the niche card has its handle and views */}
              {badge > 0.001 ? (
                <div
                  style={{
                    position: 'absolute',
                    left: ID.inset,
                    top: CARD_H - ID.inset - ID.avatar,
                    width: ID.avatar,
                    height: ID.avatar,
                    borderRadius: '50%',
                    padding: 3,
                    background: logoGradient,
                    boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
                    scale: String(0.8 + 0.2 * Math.max(0, badge)),
                    opacity: Math.min(1, badge * 1.6),
                  }}
                >
                  <Img src={staticFile(HIS.avatar)} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block', border: `3px solid ${ms.white}` }} />
                </div>
              ) : null}
              {nameIn > 0.001 ? (
                <div
                  style={{
                    position: 'absolute',
                    left: ID.inset + ID.avatar + ID.gap,
                    top: CARD_H - ID.inset - ID.avatar / 2 - ID.size * 0.6,
                    height: ID.size * 1.2,
                    display: 'flex',
                    alignItems: 'center',
                    fontFamily: font.sans,
                    fontSize: ID.size,
                    fontWeight: 700,
                    letterSpacing: '-0.02em',
                    lineHeight: 1,
                    color: ms.white,
                    textShadow: '0 2px 12px rgba(0,0,0,0.5)',
                    whiteSpace: 'nowrap',
                    opacity: nameIn,
                    translate: `${((1 - nameIn) * -18).toFixed(2)}px 0px`,
                  }}
                >
                  {HIS.name}
                </div>
              ) : null}
            </div>

            {/* the print head: one thin line in the mark's blue across both bays, riding the rails */}
            {barO > 0 && frame >= ignite ? (
              <>
                <div
                  style={{
                    position: 'absolute',
                    left: DROP.x - ((RAIL_R - RAIL_L) / 2 + 8) * spreadP,
                    top: barY - 1.5,
                    width: (RAIL_R - RAIL_L + 16) * spreadP,
                    height: 3,
                    borderRadius: 2,
                    background: `linear-gradient(90deg, ${ms.logo.a}, ${ms.logo.b} 50%, ${ms.logo.c})`,
                    boxShadow: '0 1px 4px rgba(37,110,255,0.3)',
                    opacity: barO,
                  }}
                />
                {spreadP >= 1
                  ? [RAIL_L, RAIL_R].map((x) => (
                      <div key={x} style={{ position: 'absolute', left: x - 6, top: barY - 13, width: 12, height: 26, borderRadius: 6, background: ms.white, border: '1px solid rgba(29,29,31,0.14)', boxShadow: '0 2px 6px rgba(29,29,31,0.16)', opacity: barO }} />
                    ))
                  : null}
                {/* the engine: Claude's mark, exactly (ClaudeMark), as the head's hub between the bays */}
                <div
                  style={{
                    position: 'absolute',
                    display: 'flex',
                    left: DROP.x - HUB / 2 - 5,
                    top: barY - HUB / 2 - 5,
                    padding: 5,
                    borderRadius: HUB * 0.29 + 5,
                    background: ms.white,
                    border: '1px solid rgba(29,29,31,0.08)',
                    boxShadow: '0 6px 16px rgba(29,29,31,0.16)',
                    opacity: barO * Math.min(1, hub * 1.5),
                    scale: String(0.85 + 0.15 * Math.max(0, hub)),
                  }}
                >
                  <ClaudeMark size={HUB} uid="version-hub" />
                </div>
              </>
            ) : null}

            {/* the composer: the question, completed and sent (as `ask` sets it, scaled by S) */}
            {frame < tiltTo + 2 ? (
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: COMP.top,
                  width: W,
                  height: COMP.h * S,
                  transformOrigin: '50% 0%',
                  transform: `scale(${(0.985 + 0.015 * compIn).toFixed(4)})`,
                }}
              >
                <div style={{ position: 'absolute', left: 0, top: 0, width: COMP.w, height: COMP.h, transformOrigin: '0 0', transform: `scale(${S})` }}>
                  <EdgeLight angle={angle} o={edge} />
                  <Composer
                    text={TEXT.slice(0, chars)}
                    typed={frame < typeEnd ? 0.999 : 1}
                    draft={1 - sent}
                    placeholder={0}
                    ready
                    width={COMP.w}
                    rows={ROWS}
                    fontSize={FONT}
                    style={{ position: 'relative', boxShadow: '0 14px 34px rgba(29,29,31,0.14), 0 4px 10px rgba(29,29,31,0.07), 0 30px 70px rgba(37,110,255,0.10)' }}
                    textStyle={{ translate: `0 ${(-sent * 40).toFixed(2)}px` }}
                    sendStyle={{ scale: String(1 + 0.25 * Math.sin(Math.min(1, sent) * Math.PI)) }}
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </Panel>
  );
};
