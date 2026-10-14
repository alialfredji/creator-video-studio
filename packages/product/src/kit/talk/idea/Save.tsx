import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr, typingFrames } from '../../../lib/asmr';
import { logoGradient, ms } from '../../../theme';
import { PANEL, Panel, Ring, clamp } from '../Panel';
import { LightSweep, keys, shake } from '../mk/common';
import { IdeaCard } from './common';
import { SAVE } from './data';
import { DONE, Dock, L, REELS, Thread, ThreadState, VOICE_CAM, X, lerp, sched, toPanel } from './Script';

/**
 * save: "and save the idea in Mysocial." (split, 96 frames, after `voice`, before the full-frame `record`).
 *
 * The follow-up in the same Claude thread (Mustafa on cut 1: "then you can ask a follow-up question to
 * Claude in the chat to save the idea"), then the idea goes home:
 *   and         the docked composer (where `script` docked it, the reply's hook still above it) types his
 *               follow-up, SAVE.ask: "Save the idea in Mysocial".
 *   save        it sends: the line lifts out of the composer into his second bubble and the thread scrolls up
 *               to it; Claude's mark pops under it and the Mysocial call slides in, running: save_content_idea.
 *   the         it ticks and Claude answers SAVE.reply: "Saved to your Ideas in Mysocial."
 *   idea        the saved idea (IdeaCard, its "Saved" chip popping with a ring) lifts out of the call toward
 *               the camera while the thread falls back out of focus; the camera pulls back and the Mysocial
 *               app icon rises out of the depth under it, its three dots held apart.
 *   in Mysocial the card dives into the icon on a streak of light and the dots snap shut on it: the lock
 *               (pulse, two rings in the tile's shape, bloom, a soft pop). The camera pushes in until the
 *               icon is the frame's one thing, centred in the panel, and a sweep crosses the tile to the cut
 *               (the next split beat, `apps`, starts from the icon centred, after the full-frame `record`).
 *
 * Truth:
 * - The words are his (SAVE.ask), the real tool's name (SAVE.tool, the Mysocial MCP's save_content_idea)
 *   and Claude's reply (SAVE.reply). The card is IdeaCard (common.tsx): his real next idea's hook and the
 *   card's own "Saved" chip. ILLUSTRATIVE (data.ts): the save itself is staged until he approves a real one,
 *   and that hook was not written from the picked outlier.
 * - The icon is the app's own: its tile colour #0E0E12 and the dot artwork from
 *   services/connect-mobile/assets/images/splash-icon.png (copied to public/talk/idea/save/). Laid on the tile
 *   it is pixel for pixel APP.icon (same dot centres, size and gradient; measured), drawn as layers so the
 *   three dots can part and lock. The parting, the lift and the dive are illustration.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670

/* ------------------------------------------------------------------ the thread part */

/** The camera on the follow-up: his second bubble, the call and the reply in view. */
const SAVE_CAM = { fy: 1628, z: 1 } as const;

/* ------------------------------------------------------------------ the flight (panel px; its camera moves over it) */

/** His card once lifted: centred in the panel, 880 wide (IdeaCard at this width is 362 tall: measured). */
const CARD_W = 880;
const U = CARD_W / 800;
const CARD_H = 362;
const CARD = { cx: W / 2, cy: H / 2 };
/** The Saved chip's centre relative to the card's top-left (IdeaCard's padding and chip size). */
const CHIP = { x: CARD_W - 48 * U - 72 * U, y: 40 * U + 22 * U };

/** The app icon, under the card. */
const TILE = 200;
const ICON = { cx: W / 2, cy: CARD.cy + CARD_H / 2 + 60 + TILE / 2 };
const RADIUS = TILE * 0.2237;

/** The icon's dots, as fractions of the tile (measured on APP.icon / splash-icon.png): centres and radius. */
const DOTS = [
  { x: 0.499, y: 0.34 },
  { x: 0.318, y: 0.658 },
  { x: 0.68, y: 0.658 },
] as const;
const DOT_R = 0.129;
const CENTROID = { x: (DOTS[0].x + DOTS[1].x + DOTS[2].x) / 3, y: (DOTS[0].y + DOTS[1].y + DOTS[2].y) / 3 };
const SPLASH = 'talk/idea/save/splash-icon.png';
const TILE_BG = '#0E0E12';

const logLerp = (a: number, b: number, t: number) => Math.exp(lerp(Math.log(a), Math.log(b), t));
/** keys() that tolerates keyframes squeezed together by a fast read: a later duplicate replaces the earlier one. */
const ktrack = (frame: number, pts: Array<[number, number]>, easing: (t: number) => number = Easing.inOut(Easing.cubic)) => {
  const out: Array<[number, number]> = [];
  for (const p of pts) {
    if (out.length && p[0] <= out[out.length - 1][0]) out[out.length - 1] = [out[out.length - 1][0], p[1]];
    else out.push(p);
  }
  return keys(frame, out, easing);
};
/** A lock: a quick swell and a small recoil, settled in about 15 frames. */
const pulse = (u: number, amp = 0.1) => (u <= 0 ? 1 : 1 + amp * Math.exp(-u / 4) * Math.sin((Math.PI * u) / 6));

/** The tile itself (under the card, so the card can dive into it). */
const Tile: React.FC<{ sweep: number }> = ({ sweep }) => (
  <div style={{ position: 'absolute', inset: 0, borderRadius: RADIUS, background: TILE_BG, overflow: 'hidden', boxShadow: '0 26px 60px rgba(14,14,18,0.28), 0 6px 16px rgba(14,14,18,0.14)' }}>
    <LightSweep p={sweep} color="255,255,255" opacity={0.2} width={0.4} />
  </div>
);

/** The three dots (over the card): each a clip of the real artwork, moved out from the centroid by `spread`. */
const Dots: React.FC<{ spread: number; pop: number }> = ({ spread, pop }) => (
  <div style={{ position: 'absolute', inset: 0, borderRadius: RADIUS, overflow: 'hidden' }}>
    {DOTS.map((d, i) => (
      <div
        key={i}
        style={{
          position: 'absolute',
          inset: 0,
          clipPath: `circle(${DOT_R * 100}% at ${d.x * 100}% ${d.y * 100}%)`,
          transformOrigin: `${d.x * 100}% ${d.y * 100}%`,
          transform: `translate(${(d.x - CENTROID.x) * (spread - 1) * TILE}px, ${(d.y - CENTROID.y) * (spread - 1) * TILE}px) scale(${pop})`,
        }}
      >
        <Img src={staticFile(SPLASH)} style={{ width: '100%', height: '100%', display: 'block' }} />
      </div>
    ))}
  </div>
);

/** A ring in the tile's own shape, growing out from its edge as `p` goes 0 → 1 (world px, around the icon). */
const TileRing: React.FC<{ p: number; width: number; color: string }> = ({ p, width, color }) => {
  if (p <= 0 || p >= 1) return null;
  const grow = 1 + 0.75 * p;
  const size = TILE * grow + width * 2;
  return (
    <div
      style={{
        position: 'absolute',
        left: ICON.cx - size / 2,
        top: ICON.cy - size / 2,
        width: size,
        height: size,
        boxSizing: 'border-box',
        borderRadius: RADIUS * grow + width,
        border: `${width}px solid ${color}`,
        opacity: (1 - p) * 0.85,
        transform: 'translateZ(2px)',
      }}
    />
  );
};

/* ------------------------------------------------------------------ scene */

export const Save: React.FC<GraphicProps> = ({ at, frames, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sp = (f: number, config: { damping: number; mass: number; stiffness?: number } = { damping: 200, mass: 0.6 }, d = 12) =>
    spring({ frame: frame - f, fps, config, durationInFrames: d });

  // His words: "and@0 save@9 the@23 idea@33 in@59 Mysocial.@59" ("in Mysocial." is one breath).
  const SEND = Math.max(6, at('save'));
  const MARK2 = SEND + 3;
  const R3 = SEND + 4;
  const R3_DONE = Math.max(R3 + 6, Math.min(at('the') - 3, SEND + 10));
  const LIFT = Math.max(R3_DONE + 7, at('idea') - 1); // the idea lifts out of the call
  const tChip = LIFT + 8; // its Saved chip pops
  const tPull = LIFT + 10; // the camera pulls back to show where it goes
  const tIcon = LIFT + 11; // the icon rises out of the depth
  const tMy = at('Mysocial');
  const tDive = tMy - 2; // the card dives
  const tLock = Math.min(tMy + 10, frames - 18);
  const end = Math.max(tLock + 12, frames);

  /* ---------------------------------------------------- the follow-up in the thread */
  const typed = interpolate(frame, [0, SEND - 1], [0, 1], clamp);
  const sent = sp(SEND, { damping: 200, mass: 0.6 }, 10);
  const keyF = typingFrames(0, SEND - 1, 1, 'zi-save');
  const camT = interpolate(frame, [SEND, SEND + 14], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const cam = { fy: lerp(VOICE_CAM.fy, SAVE_CAM.fy, camT), z: lerp(VOICE_CAM.z, SAVE_CAM.z, camT) };
  const dim = interpolate(frame, [LIFT, LIFT + 12], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });

  const s: ThreadState = {
    ...cam,
    g: start + frame,
    att: 1,
    bub1: 1,
    mark1: 1,
    work1: interpolate(frame, [0, 6], [1, 0], clamp),
    r1: { in: 1, done: 1 },
    strip: REELS.length,
    r2: { in: 1, done: 1 },
    voice: 1,
    text: {
      intro: DONE,
      hook: DONE,
      l0: DONE,
      l1: DONE,
      l2: DONE,
      close: DONE,
      ...(frame >= R3_DONE ? { reply2: sched(R3_DONE + 1, R3_DONE + 6, SAVE.reply.split(' ').length) } : {}),
    },
    // his second bubble joins the thread under the reply as it sends, and comes up from behind the composer with the scroll
    bub2: interpolate(frame, [SEND, SEND + 2], [0, 1], clamp),
    mark2: sp(MARK2, { damping: 12, mass: 0.5, stiffness: 210 }, 16),
    mark2Ring: interpolate(frame, [MARK2 + 3, MARK2 + 17], [0, 1], clamp),
    work2: interpolate(frame, [MARK2 + 2, MARK2 + 8, R3_DONE + 8, R3_DONE + 14], [0, 1, 1, 0], clamp),
    r3: { in: sp(R3, { damping: 200, mass: 0.55 }, 10), done: interpolate(frame, [R3_DONE, R3_DONE + 14], [0, 1], clamp) },
    dim,
  };

  /* ---------------------------------------------------- the idea: lifts, saved, the icon, the dive, the lock */
  const lift = sp(LIFT, { damping: 200, mass: 0.75 }, 16);
  const r3At = toPanel(X.col + 320, L.r3.top + L.r3.h / 2, SAVE_CAM);
  const press = frame < tChip - 1 ? 0 : interpolate(frame, [tChip - 1, tChip + 1, tChip + 7], [0, 1, 0], clamp);
  const saved = spring({ frame: frame - (tChip + 1), fps, config: { damping: 13, mass: 0.6, stiffness: 190 }, durationInFrames: 18 });
  const chipRing = interpolate(frame, [tChip + 3, tChip + 19], [0, 1], clamp);
  const cardSweep = interpolate(frame, [tChip + 3, tChip + 22], [0, 1], clamp);
  const edge = interpolate(frame, [tChip + 1, tChip + 5, tChip + 24], [0, 1, 0.35], clamp);

  const iconIn = spring({ frame: frame - tIcon, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 14 });
  const u = frame - tLock;
  const spread =
    frame < tDive
      ? interpolate(iconIn, [0, 1], [1.7, 1.32])
      : u < 0
        ? interpolate(frame, [tDive, tLock - 3, tLock], [1.32, 1.5, 1.0], { ...clamp, easing: Easing.in(Easing.cubic) })
        : 1 - 0.06 * Math.exp(-u / 3) * Math.sin((Math.PI * u) / 5); // a small recoil as they lock
  const dotPop = u < 0 ? 1 : pulse(u, 0.12);
  const tilePulse = u < 0 ? 1 : pulse(u, 0.07);
  const lockRing = interpolate(frame, [tLock, tLock + 16], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const lockRing2 = interpolate(frame, [tLock + 4, tLock + 22], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const bloom = interpolate(frame, [tLock - 4, tLock + 2, tLock + 26], [0, 1, 0.35], clamp);
  const tileSweep = interpolate(frame, [tLock + 7, tLock + 25], [0, 1], clamp);

  /* the dive: down into the tile while it shrinks, slowly first and fast at the end, tipping in */
  const diveT = interpolate(frame, [tDive, tLock - 1], [0, 1], clamp);
  const cardAt = (t: number) => {
    const k = Math.min(1, Math.max(0, t));
    const pos = Easing.inOut(Easing.cubic)(k);
    const sc = logLerp(1, 0.05, Easing.in(Easing.quad)(k));
    const x = lerp(CARD.cx, ICON.cx, pos) + Math.sin(pos * Math.PI) * 46;
    const y = lerp(CARD.cy, ICON.cy, pos);
    return { x, y, sc, rx: 26 * k, rz: -10 * pos };
  };
  const dive = cardAt(diveT);
  // before the dive: out of the save call (small, where the row is) up to the middle of the panel, toward the camera
  const card = frame < tDive ? { x: lerp(r3At.x, CARD.cx, lift), y: lerp(r3At.y, CARD.cy, lift), sc: lerp(0.12, 1, lift), rx: (1 - lift) * 18, rz: 0 } : dive;
  const liftZ = Math.sin(Math.PI * Math.min(1, lift)) * 120;
  const cardO = frame < LIFT ? 0 : frame >= tLock ? 0 : interpolate(lift, [0, 0.2], [0, 1], clamp) * interpolate(diveT, [0.88, 1], [1, 0], clamp);

  /* the flight's camera: the card centred; a small turn on the chip; pull back to card + icon; push in on the icon */
  const drift = interpolate(frame, [0, end], [1.2, -1.2], clamp);
  const camP = interpolate(frame, [tDive + 2, tLock + 7], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const pull = interpolate(frame, [tPull, tPull + 14], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const settleS = interpolate(frame, [tLock + 7, end], [1.32, 1.38], clamp);
  const fyPull = lerp(CARD.cy, (CARD.cy - CARD_H / 2 + ICON.cy + TILE / 2) / 2, pull);
  const sPull = logLerp(1, 0.84, pull);
  const fc = {
    s: logLerp(sPull, settleS, camP) * (1 - 0.012 * press),
    fx: W / 2,
    fy: lerp(fyPull, ICON.cy, camP),
    rx: lerp(ktrack(frame, [[0, 0], [LIFT, 0], [tChip + 10, 4], [tPull + 14, 7]]), 4, camP),
    ry: lerp(ktrack(frame, [[0, 0], [LIFT, 0], [tChip + 12, -5], [tPull + 14, -2]]) + drift * pull, -3 + 2 * drift, camP),
  };
  const knock = shake(frame, tLock, 4, 9, 'save-lock');

  /* the streak of light behind the diving card: its centre's path over the last few frames */
  const streak = frame >= tDive && frame < tLock + 2 ? Array.from({ length: 9 }, (_, i) => cardAt(diveT - i * 0.045)) : [];
  const streakO = interpolate(frame, [tDive, tDive + 3, tLock - 1, tLock + 2], [0, 1, 1, 0], clamp);

  const mask = 'linear-gradient(to bottom, transparent 0px, #000 26px, #000 640px, transparent 670px)';
  const maskX = 'linear-gradient(to right, transparent 0px, #000 22px, #000 918px, transparent 940px)';

  return (
    <Panel
      drift={false}
      sfx={
        <>
          {/* the follow-up: keys, send, the bubble, Claude, the call */}
          {keyF.map((f, i) => (
            <Sfx key={`k${i}`} src={asmr.key(i)} at={f} volume={0.16} />
          ))}
          <Sfx src={asmr.tap(1)} at={SEND} volume={0.32} />
          <Sfx src={asmr.swish} at={SEND + 1} volume={0.22} />
          <Sfx src={asmr.pop(2)} at={MARK2 + 3} volume={0.32} />
          <Sfx src={asmr.tick(2)} at={R3 + 3} volume={0.24} />
          <Sfx src={asmr.tick(1)} at={R3_DONE + 2} volume={0.3} />
          {/* the idea lifts, is saved */}
          <Sfx src={asmr.swishSoft} at={LIFT + 1} volume={0.22} />
          <Sfx src={asmr.pop(3)} at={tChip + 4} volume={0.42} />
          <Sfx src={asmr.tick(0)} at={tChip + 7} volume={0.26} />
          {/* the pull-back and the icon arriving */}
          <Sfx src={asmr.swishSoft} at={tPull} volume={0.18} />
          <Sfx src={asmr.pop(1)} at={tIcon + 8} volume={0.26} />
          {/* the dive and the lock */}
          <Sfx src={asmr.swish} at={tDive + 1} volume={0.26} />
          <Sfx src={asmr.pop(5)} at={tLock} volume={0.5} />
          <Sfx src={asmr.thump} at={tLock} volume={0.22} />
          <Sfx src={asmr.tick(3)} at={tLock + 3} volume={0.28} />
        </>
      }
    >
      {/* ---------------------------------------------------- the thread, receding as the idea lifts out */}
      {dim < 1 ? (
        <Thread
          s={s}
          dock={
            <Dock
              p={1}
              text={SAVE.ask}
              typed={typed}
              draft={frame < 1 ? 0 : 1 - sent}
              placeholder={frame < 1 ? 1 : interpolate(frame, [SEND + 6, SEND + 14], [0, 1], clamp)}
              ready={typed >= 1 && sent < 0.5}
              sent={sent}
            />
          }
        />
      ) : null}

      {/* ---------------------------------------------------- the idea's flight home */}
      {frame >= LIFT ? (
        <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, overflow: 'hidden', WebkitMaskImage: `${mask}, ${maskX}`, WebkitMaskComposite: 'source-in', maskImage: `${mask}, ${maskX}`, maskComposite: 'intersect' }}>
          <div style={{ position: 'absolute', inset: 0, perspective: 2200, perspectiveOrigin: `${W / 2}px ${H / 2}px` }}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: 0,
                height: 0,
                transformStyle: 'preserve-3d',
                transformOrigin: '0 0',
                transform: `translate3d(${W / 2 + knock.x}px, ${H / 2 + knock.y}px, 0) scale3d(${fc.s}, ${fc.s}, ${fc.s}) rotateX(${fc.rx}deg) rotateY(${fc.ry}deg) translate3d(${-fc.fx}px, ${-fc.fy}px, 0)`,
              }}
            >
              {/* the bloom behind the icon at the lock */}
              {bloom > 0 ? (
                <div
                  style={{
                    position: 'absolute',
                    left: ICON.cx - 330,
                    top: ICON.cy - 330,
                    width: 660,
                    height: 660,
                    borderRadius: '50%',
                    background: `radial-gradient(closest-side, rgba(86,204,242,${0.42 * bloom}) 0%, rgba(61,155,249,${0.18 * bloom}) 45%, rgba(37,110,255,0) 100%)`,
                    transform: 'translateZ(-2px)',
                  }}
                />
              ) : null}

              {/* the tile, rising out of the depth */}
              {frame >= tIcon ? (
                <div
                  style={{
                    position: 'absolute',
                    left: ICON.cx - TILE / 2,
                    top: ICON.cy - TILE / 2,
                    width: TILE,
                    height: TILE,
                    transform: `translateZ(${(1 - iconIn) * -900}px) translateY(${(1 - iconIn) * 60}px) scale(${tilePulse})`,
                    opacity: interpolate(iconIn, [0, 0.35], [0, 1], clamp),
                    filter: iconIn < 0.98 ? `blur(${((1 - iconIn) * 10).toFixed(2)}px)` : undefined,
                  }}
                >
                  <Tile sweep={tileSweep} />
                </div>
              ) : null}

              {/* the streak: a soft line of the mark's light along the card's path */}
              {streak.length > 1 && streakO > 0 ? (
                <svg width={W} height={H + 400} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: streakO, filter: 'blur(5px)' }}>
                  {streak.slice(1).map((p, i) => {
                    const a = streak[i];
                    return <line key={i} x1={a.x} y1={a.y} x2={p.x} y2={p.y} stroke={i < 3 ? '#ffffff' : ms.logo.a} strokeWidth={Math.max(6, 90 * a.sc) * (1 - i / 10)} strokeLinecap="round" opacity={0.75 * (1 - i / 9)} />;
                  })}
                </svg>
              ) : null}

              {/* his card */}
              {cardO > 0 ? (
                <div
                  style={{
                    position: 'absolute',
                    left: card.x - CARD_W / 2,
                    top: card.y,
                    width: CARD_W,
                    opacity: cardO < 1 ? cardO : undefined,
                    transform: `translateY(-50%) translateZ(${liftZ}px) rotateX(${card.rx}deg) rotateZ(${card.rz}deg) scale(${card.sc * (1 - 0.018 * press)})`,
                  }}
                >
                  <div style={{ position: 'relative' }}>
                    <IdeaCard width={CARD_W} saved={saved} />
                    <div style={{ position: 'absolute', inset: 0, borderRadius: 30 * U, overflow: 'hidden', pointerEvents: 'none' }}>
                      <LightSweep p={cardSweep} opacity={0.24} width={0.4} />
                    </div>
                    {edge > 0 ? (
                      <div style={{ position: 'absolute', inset: -1, borderRadius: 30 * U + 1, padding: 4, background: logoGradient, opacity: edge, WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude', boxShadow: `0 0 ${36 * edge}px rgba(61,155,249,${0.35 * edge})`, pointerEvents: 'none' }} />
                    ) : null}
                    <div style={{ position: 'absolute', left: CHIP.x, top: CHIP.y, width: 0, height: 0 }}>
                      <Ring p={chipRing} radius={78} width={4} />
                    </div>
                  </div>
                </div>
              ) : null}

              {/* the dots, over the card so it dives in between them */}
              {frame >= tIcon ? (
                <div
                  style={{
                    position: 'absolute',
                    left: ICON.cx - TILE / 2,
                    top: ICON.cy - TILE / 2,
                    width: TILE,
                    height: TILE,
                    transform: `translateZ(${(1 - iconIn) * -900 + 1}px) translateY(${(1 - iconIn) * 60}px) scale(${tilePulse})`,
                    opacity: interpolate(iconIn, [0, 0.35], [0, 1], clamp),
                  }}
                >
                  <Dots spread={spread} pop={dotPop} />
                </div>
              ) : null}

              {/* the lock's rings: the tile's own outline growing out from its edge */}
              <TileRing p={lockRing} width={5} color={ms.logo.b} />
              <TileRing p={lockRing2} width={3} color={ms.logo.a} />
            </div>
          </div>
        </div>
      ) : null}
    </Panel>
  );
};
