import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { BrandGlyph, GlyphName } from '../../../lib/BrandGlyph';
import { readFrames } from '../../../lib/read';
import { logoGradient, ms } from '../../../theme';
import { BOX, Bloom, Headline, LinkPill, Stage, card, clamp, springs } from '../../../kit/talk/mk/common';
import { UI, WORDS } from './data';

/**
 * Free (scene 8 of Answer-LinkTools, cut 2): "1 link a day, free, without an account",
 * then "Signed in: unlimited free links, no click cap."
 *
 * One world under one camera (a perspective rig like the DM scene's):
 *
 * 1. Frame 0 is already the big "1" rolling on its reel (the Odometer technique from
 *    mk/common, copied so each glyph can carry the mark's gradient: the one accent of the
 *    beat). It locks on a pop; "link a day" and "free, without an account" rise under it;
 *    the camera creeps in while it reads.
 * 2. Far behind the type, out of focus, the website generator's own limit card rises out
 *    of the depth. On the cut of the reading time the camera pushes forward: the headline
 *    passes the lens and the card racks sharp, the product the way the page draws it
 *    (UI.generator: "That was today's free link", the body, the dark log-in button).
 * 3. "Signed in: unlimited free links, no click cap." rises above it (budgeted by
 *    readFrames; the gradient full stop is now the accent) and the card turns into a
 *    wall of tiles that flip in a diagonal wave (the kit's Flip technique), their backs
 *    painted with the web app's "Your links" list. The wall is taller than the limit
 *    card, so the lower tiles flip in from nothing: the list is bigger than the limit.
 * 4. Rows pop in one after another, faster each time, each a link pill behind its
 *    platform mark; once the list is full it scrolls to keep taking them (no cap) and
 *    holds, still drifting, to the cut.
 *
 * Truth: every string is data.ts (WORDS.free*, UI.generator.limitTitle/limitBody/
 * unlimited, UI.app.yourLinks, UI.shortLink); the only number on screen is "1" (digits
 * in transit on the reel are the technique, never at rest). ILLUSTRATIVE: the list's
 * rows all carry data.ts's one placeholder key (inventing keys would put words on screen
 * that are not in data.ts), and their platform marks cycle the generator's own three
 * (Instagram, YouTube, TikTok). The limit card's button reads UI.generator.unlimited;
 * the live card's CTA string is not in data.ts. No counts on the rows.
 *
 * Everything that moves is computed inside components that read the frame themselves,
 * so the Stage's motion blur (on only for the roll, the push and the flip) samples it.
 */

/* ---------------------------------------------------------------- timeline */

export const LEN = 150;

const T = {
  /** The "1" locks (its reel started before the cut: frame 0 is mid-spin). */
  lock: 12,
  /** "link a day" rises. */
  unit: 4,
  /** "free, without an account" rises; it has landed by ~22 and reads until `leave`. */
  label: 10,
  /** The limit card starts rising out of the depth, soft. */
  cardIn: 26,
  /** The camera pushes through the headline … */
  leave: 50,
  /** … and the card is sharp at the lens. */
  sharp: 62,
  /** The second headline rises (three lines, landed by ~100: 49 frames to read, 86% of its 70% budget). */
  head2: 80,
  /** The flip wave starts; the last tile has landed by `whole`. */
  flip: 84,
} as const;
/** When each row of "Your links" pops in: faster each time (abundance), the last one still readable. */
const ROW_AT = [100, 106, 111, 115, 119, 122, 125, 128, 131, 134] as const;
/** The reel's roll started before the cut and settles a frame after the lock, so no digit but "1" is ever at rest on screen. */
const ROLL_FROM = -3;
const ROLL_TO = T.lock + 1;
/** Turns of the reel before the digit. */
const TURNS = 2;
/** Ticks while the reel spins, thinning as it slows. */
const TICKS = [0, 1, 3, 5, 8] as const;

/** Its moments, for a later voice alignment (lib/Warp). */
export const SYNC = {
  lock: T.lock,
  unit: T.unit,
  label: T.label,
  cardIn: T.cardIn,
  leave: T.leave,
  sharp: T.sharp,
  headline: T.head2,
  flip: T.flip,
  rows: ROW_AT,
  lastRow: ROW_AT[ROW_AT.length - 1],
  /** The second headline is legible from about here to the cut (49 frames, 86% of its 70% readFrames budget). */
  head2Legible: 100,
} as const;

/* ---------------------------------------------------------------- geometry (BOX px) */

/** The camera's lens and how far behind the type the card world sits. */
const LENS = 1800;
const DEPTH = 900;

/** The headline block: the "1", the unit, the label, centred in the safe box. */
const NUM = 420;
const UNIT = 136;
const UNIT_LH = Math.round(UNIT * 1.1);
const LABEL = 54;
const LABEL_LH = Math.round(LABEL * 1.3);
const BLOCK_H = NUM + 4 + UNIT_LH + 18 + LABEL_LH;
const BLOCK_TOP = Math.round((BOX.height - BLOCK_H) / 2);

/** The tile wall: the card that flips. The list card is the whole wall; the limit card sits centred inside it. */
const WALL = { top: 312, w: BOX.width, h: 728 } as const;
const COLS = 5;
const TROWS = 4;
const TW = WALL.w / COLS;
const TH = WALL.h / TROWS;
/** Frames between the diagonals of the wave, and each tile's turn (the kit's Flip). */
const STEP = 1.4;
const TURN = 16;
const DIAGONALS = COLS + TROWS - 1;
/** The last tile has landed: from here the list renders whole. */
const WHOLE = Math.ceil(T.flip + (DIAGONALS - 1) * STEP + TURN);
const LIMIT = { h: 540 } as const;
const LIMIT_TOP = (WALL.h - LIMIT.h) / 2;
const RADIUS = 36;

/** The list: the section label, then rows of thumb + pill; five fit, the rest scroll. */
const PAD = 44;
const LABEL_H = 48;
const LIST_TOP = PAD + LABEL_H + 18;
const ROW_H = 112;
const VISIBLE = 5;
const PILL = 46;

/** Which platform mark each row carries: the generator's own three, Instagram first. */
const VENDORS: readonly GlyphName[] = ['instagram', 'instagram', 'youtube', 'instagram', 'tiktok', 'instagram', 'youtube', 'instagram', 'tiktok', 'instagram'];

/* ---------------------------------------------------------------- words */

/** Break a data.ts line onto lines before the given word indices (the words stay verbatim). */
const breakAt = (text: string, at: readonly number[]) =>
  text
    .split(' ')
    .map((w, i) => (at.includes(i) ? `\n${w}` : i === 0 ? w : ` ${w}`))
    .join('');

const HEAD2 = breakAt(WORDS.freeSignedIn, [2, 5]);
const LIMIT_TITLE = breakAt(UI.generator.limitTitle, [3]);
/** The second headline's 70% budget (57 frames); it gets 49 at LEN 150, the rest went to the "1" and the limit card. */
export const HEAD2_READ = Math.ceil(0.7 * readFrames(WORDS.freeSignedIn));

/* ---------------------------------------------------------------- camera */

/** The camera's z (the world moved toward the lens): a creep while the "1" reads, the push through it, a creep after. */
const camZ = (f: number) =>
  interpolate(f, [0, T.leave], [0, 70], clamp) +
  interpolate(f, [T.leave, T.sharp], [0, DEPTH - 70], { ...clamp, easing: Easing.inOut(Easing.cubic) }) +
  interpolate(f, [T.sharp, LEN], [0, 40], clamp);

/** A small drift so no frame is still (the Stage's own drift is off: the scene runs its camera). */
const camDrift = (f: number) => ({ x: interpolate(f, [0, LEN], [8, -8], clamp), ry: interpolate(f, [0, LEN], [1.2, -1.2], clamp) });

const blurOf = (px: number) => (px > 0.3 ? `blur(${px.toFixed(2)}px)` : undefined);

/* ---------------------------------------------------------------- the "1" */

const REEL_MASK = 'linear-gradient(to bottom, transparent 0%, #000 15%, #000 89%, transparent 100%)';
/** Ghost copies that smear the reel by its speed, so a digit in transit is a streak, never a readable figure. */
const GHOSTS = 7;

/** The reel's position (em) at a frame: TURNS full turns, then the digit, with the kit's small overshoot as it locks. */
const reelPos = (digit: number, frame: number) =>
  (digit + 10 * TURNS) * interpolate(frame, [ROLL_FROM, ROLL_TO], [0, 1], { ...clamp, easing: Easing.bezier(0.2, 0.7, 0.2, 1.06) });

/**
 * One digit on a reel (the Odometer technique, mk/common): a column of 0–9 that rolls
 * TURNS turns and lands on `digit`. Each glyph carries the mark's gradient (background-clip
 * on the leaf, so the moving reel keeps it). While it moves fast the column is drawn as
 * ghost copies spread over the frame's travel (its own motion blur), sharp once it slows.
 */
const Reel: React.FC<{ digit: number; frame: number }> = ({ digit, frame }) => {
  const pos = reelPos(digit, frame);
  const v = pos - reelPos(digit, frame - 1);
  const smear = interpolate(Math.abs(v), [0.04, 0.5], [0, 1], clamp);
  const column = (offset: number, opacity: number, key: string) => (
    <span key={key} style={{ position: 'absolute', left: 0, top: 0, display: 'flex', flexDirection: 'column', opacity, transform: `translateY(${(-(pos + offset)).toFixed(4)}em)` }}>
      {Array.from({ length: 10 * TURNS + 11 }, (_, k) => (
        <span key={k} style={{ height: '1em', lineHeight: '1em', background: logoGradient, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>
          {k % 10}
        </span>
      ))}
    </span>
  );
  return (
    <span style={{ position: 'relative', display: 'inline-block', height: '1em', lineHeight: '1em', overflow: 'hidden', verticalAlign: 'bottom', WebkitMaskImage: REEL_MASK, maskImage: REEL_MASK }}>
      <span style={{ visibility: 'hidden' }}>0</span>
      {smear < 1 ? column(0, 1 - smear, 'sharp') : null}
      {smear > 0 ? Array.from({ length: GHOSTS }, (_, g) => column((g / (GHOSTS - 1) - 0.5) * v, smear * 0.32, `g${g}`)) : null}
    </span>
  );
};

/** A line rising out of a masked line box. */
const Rise: React.FC<{ p: number; size: number; lh: number; weight: number; color: string; children: React.ReactNode }> = ({ p, size, lh, weight, color, children }) => (
  <div style={{ height: lh, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
    <div style={{ fontSize: size, fontWeight: weight, letterSpacing: weight >= 700 ? '-0.045em' : '-0.02em', lineHeight: `${lh}px`, whiteSpace: 'pre', color, transform: `translateY(${((1 - p) * lh).toFixed(2)}px)`, opacity: interpolate(p, [0, 0.35], [0, 1], clamp) }}>
      {children}
    </div>
  </div>
);

/** The first beat's type, at the lens (plane z 0): it passes the camera on the push. */
const HeadBlock: React.FC<{ frame: number; fps: number; number: string; unit: string; label: string }> = ({ frame, fps, number, unit, label }) => {
  const ze = camZ(frame);
  if (ze > 760) return null;
  const unitP = spring({ frame: frame - T.unit, fps, config: { damping: 200, mass: 0.5, stiffness: 180 }, durationInFrames: 14 });
  const labelP = spring({ frame: frame - T.label, fps, config: { damping: 200, mass: 0.5, stiffness: 180 }, durationInFrames: 14 });
  const lockKick = frame < T.lock ? 1 : 1 + 0.04 * Math.exp(-(frame - T.lock) / 3.5) * Math.sin((Math.PI * (frame - T.lock)) / 5);
  const out = interpolate(ze, [220, 640], [1, 0], clamp);
  const soft = interpolate(ze, [120, 700], [0, 14], clamp);
  const digits = [...number].map((c) => Number(c));
  return (
    <div style={{ position: 'absolute', left: 0, top: BLOCK_TOP, width: BOX.width, transform: 'translateZ(0px)' }}>
      <div style={{ opacity: out, filter: blurOf(soft) }}>
        <div style={{ height: NUM, display: 'flex', justifyContent: 'center', alignItems: 'flex-end', fontSize: NUM, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1, fontVariantNumeric: 'tabular-nums', transform: `scale(${lockKick.toFixed(4)})`, transformOrigin: '50% 60%' }}>
          {digits.map((d, i) => (
            <Reel key={i} digit={d} frame={frame} />
          ))}
        </div>
        <div style={{ marginTop: 4 }}>
          <Rise p={unitP} size={UNIT} lh={UNIT_LH} weight={700} color={ms.ink}>
            {unit}
          </Rise>
        </div>
        <div style={{ marginTop: 18 }}>
          <Rise p={labelP} size={LABEL} lh={LABEL_LH} weight={500} color={ms.ink2}>
            {label}
          </Rise>
        </div>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- the cards */

/** A card's white body (the page's card: white, hairline, rounded), wall-local. */
const Body: React.FC<{ top: number; h: number }> = ({ top, h }) => (
  <div style={{ position: 'absolute', left: 0, top, width: WALL.w, height: h, boxSizing: 'border-box', borderRadius: RADIUS, background: ms.white, border: `1px solid ${ms.line}` }} />
);

/** The website generator's limit card, the way the page draws it (centred text, the dark log-in button): its words and button, over its body. Wall-local. */
const LimitContent: React.FC<{ title: string; body: string; cta: string }> = ({ title, body, cta }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: LIMIT_TOP,
      width: WALL.w,
      height: LIMIT.h,
      boxSizing: 'border-box',
      padding: '0 54px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
    }}
  >
    <div style={{ fontSize: 66, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1.12, color: ms.ink, whiteSpace: 'pre' }}>{title}</div>
    <div style={{ marginTop: 24, maxWidth: 780, fontSize: 42, fontWeight: 500, lineHeight: 1.32, color: ms.ink2 }}>{body}</div>
    <div style={{ marginTop: 34, height: 84, padding: '0 42px', borderRadius: 30, background: ms.ink, color: ms.white, fontSize: 42, fontWeight: 700, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', whiteSpace: 'nowrap' }}>{cta}</div>
  </div>
);

/** The web app's "Your links" list: the section label, then rows popping in and scrolling once full. Over the wall's body; wall-local. */
const ListContent: React.FC<{ frame: number; fps: number; label: string; url: string }> = ({ frame, fps, label, url }) => {
  const rows = ROW_AT.map((at) => spring({ frame: frame - at, fps, config: springs.pop, durationInFrames: 18 }));
  const scroll = ROW_AT.reduce((sum, at, i) => (i < VISIBLE ? sum : sum + ROW_H * spring({ frame: frame - at, fps, config: springs.settle, durationInFrames: 12 })), 0);
  const labelP = spring({ frame: frame - T.flip - 10, fps, config: springs.settle, durationInFrames: 12 });
  const fade = 'linear-gradient(to bottom, transparent 0px, #000 64px, #000 100%)';
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: WALL.w, height: WALL.h, borderRadius: RADIUS, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: PAD, top: PAD, height: LABEL_H, lineHeight: `${LABEL_H}px`, fontSize: 40, fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', color: ms.grey, opacity: labelP, translate: `0px ${((1 - labelP) * 16).toFixed(2)}px` }}>
        {label}
      </div>
      <div style={{ position: 'absolute', left: PAD, right: PAD, top: LIST_TOP, height: VISIBLE * ROW_H, overflow: 'hidden', WebkitMaskImage: scroll > 1 ? fade : undefined, maskImage: scroll > 1 ? fade : undefined }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, transform: `translateY(${(-scroll).toFixed(2)}px)` }}>
          {ROW_AT.map((_, i) => {
            const p = rows[i];
            if (p <= 0) return null;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: i * ROW_H,
                  height: ROW_H,
                  boxSizing: 'border-box',
                  borderTop: i > 0 ? `1px solid ${ms.line}` : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                  opacity: Math.min(1, p * 2),
                  transform: `translateY(${((1 - Math.min(1, p)) * 36).toFixed(2)}px) scale(${(0.94 + 0.06 * p).toFixed(4)})`,
                  transformOrigin: '0% 50%',
                }}
              >
                <div style={{ width: 108, height: 74, borderRadius: 18, background: ms.fill, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <BrandGlyph name={VENDORS[i % VENDORS.length]} size={50} uid={`free-${i}`} />
                </div>
                <LinkPill url={url} size={PILL} style={{ boxShadow: '0 10px 26px rgba(37,110,255,0.10), 0 2px 8px rgba(29,29,31,0.05)' }} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/** The card's shadow, as its own plane under the wall: the limit card's rect, growing to the whole wall on the flip. */
const CardShadow: React.FC<{ frame: number }> = ({ frame }) => {
  const g = interpolate(frame, [T.flip, T.flip + 18], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const top = LIMIT_TOP * (1 - g);
  const h = LIMIT.h + (WALL.h - LIMIT.h) * g;
  return <div style={{ position: 'absolute', left: 0, top, width: WALL.w, height: h, borderRadius: RADIUS, boxShadow: card.boxShadow }} />;
};

type Faces = { limitContent: React.ReactNode; listContent: React.ReactNode };

/**
 * The wall: the limit card whole, then its tiles flipping over in a diagonal wave from
 * the top-left (each on its own axis, a dip mid-turn, the kit's Flip), then the list
 * whole. A tile's front is the limit card's white with its words dissolving as the tile
 * starts to turn; its back is the list's white, the list's content arriving as the tile
 * lands. The wall is taller than the limit card, so its outer tiles turn in from nothing.
 */
const Wall: React.FC<{ frame: number; fps: number } & Faces> = ({ frame, fps, limitContent, listContent }) => {
  const limitBody = <Body top={LIMIT_TOP} h={LIMIT.h} />;
  const listBody = <Body top={0} h={WALL.h} />;
  if (frame < T.flip)
    return (
      <>
        {limitBody}
        {limitContent}
      </>
    );
  if (frame >= WHOLE)
    return (
      <>
        {listBody}
        {listContent}
      </>
    );
  const face: React.CSSProperties = { position: 'absolute', inset: 0, backfaceVisibility: 'hidden', overflow: 'hidden' };
  const slice: React.CSSProperties = { position: 'absolute', width: WALL.w, height: WALL.h };
  /** The limit card's words dissolve over the wave's first frames, so the trailing tiles turn plain white. */
  const gone = interpolate(frame, [T.flip, T.flip + 9], [1, 0], clamp);
  return (
    <>
      {Array.from({ length: TROWS }, (_, r) =>
        Array.from({ length: COLS }, (_, c) => {
          const p = spring({ frame: frame - T.flip - (c + r) * STEP, fps, config: { damping: 15, mass: 0.6, stiffness: 150 }, durationInFrames: TURN });
          const mid = Math.sin(Math.min(1, p) * Math.PI);
          const dip = 1 - 0.12 * mid;
          const radius = 16 * mid;
          const wordsOut = (1 - Math.min(1, p * 2.5)) * gone;
          const wordsIn = interpolate(p, [0.55, 0.9], [0, 1], clamp);
          const at = { left: -c * TW, top: -r * TH };
          return (
            <div key={`${r}-${c}`} style={{ position: 'absolute', left: c * TW, top: r * TH, width: TW, height: TH, perspective: 900 }}>
              <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateY(${(p * 180).toFixed(3)}deg) scale(${dip.toFixed(4)})` }}>
                <div style={{ ...face, borderRadius: radius }}>
                  <div style={{ ...slice, ...at }}>{limitBody}</div>
                  {wordsOut > 0 ? <div style={{ ...slice, ...at, opacity: wordsOut }}>{limitContent}</div> : null}
                </div>
                <div style={{ ...face, borderRadius: radius, transform: 'rotateY(180deg)' }}>
                  <div style={{ ...slice, ...at }}>{listBody}</div>
                  {wordsIn > 0 ? <div style={{ ...slice, ...at, opacity: wordsIn }}>{listContent}</div> : null}
                </div>
              </div>
            </div>
          );
        }),
      )}
    </>
  );
};

/** The card world, a plane DEPTH behind the type: it rises out of the depth soft, then the camera brings it to the lens. */
const CardPlane: React.FC<{ frame: number; fps: number } & Faces> = ({ frame, fps, limitContent, listContent }) => {
  if (frame < T.cardIn) return null;
  const rise = interpolate(frame, [T.cardIn, T.cardIn + 18], [-1300, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const ze = -DEPTH + rise + camZ(frame);
  const soft = Math.min(16, Math.abs(Math.min(0, ze)) * 0.02);
  // Half-present while it is a soft shape behind the type; whole as the push brings it to the lens.
  const o = interpolate(frame, [T.cardIn, T.cardIn + 14], [0, 1], clamp) * interpolate(frame, [T.leave, T.sharp - 2], [0.5, 1], clamp);
  return (
    <div style={{ position: 'absolute', left: 0, top: WALL.top, width: WALL.w, height: WALL.h, transform: `translateZ(${(-DEPTH + rise).toFixed(2)}px)` }}>
      <div style={{ position: 'absolute', inset: 0, opacity: o, filter: blurOf(soft) }}>
        <CardShadow frame={frame} />
        <Wall frame={frame} fps={fps} limitContent={limitContent} listContent={listContent} />
      </div>
    </div>
  );
};

/** The second headline, on the card's plane above the wall. */
const Head2: React.FC<{ frame: number; text: string }> = ({ frame, text }) => {
  if (frame < T.head2 - 1) return null;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: BOX.width, height: WALL.top, transform: `translateZ(${-DEPTH}px)` }}>
      <Headline text={text} at={T.head2} size={84} top={0} />
    </div>
  );
};

/** The world under the camera. Reads the frame itself, so the Stage's motion blur samples the motion. */
const World: React.FC<{ number: string; unit: string; label: string; head2: string; limitTitle: string; limitBody: string; limitCta: string; yourLinks: string; url: string }> = ({
  number,
  unit,
  label,
  head2,
  limitTitle,
  limitBody,
  limitCta,
  yourLinks,
  url,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const z = camZ(frame);
  const d = camDrift(frame);
  const limitContent = <LimitContent title={limitTitle} body={limitBody} cta={limitCta} />;
  const listContent = <ListContent frame={frame} fps={fps} label={yourLinks} url={url} />;
  return (
    <div style={{ position: 'absolute', inset: 0, perspective: LENS, perspectiveOrigin: '50% 50%' }}>
      <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: '50% 50%', transform: `translate3d(${d.x.toFixed(2)}px, 0px, ${z.toFixed(2)}px) rotateY(${d.ry.toFixed(3)}deg)` }}>
        <CardPlane frame={frame} fps={fps} limitContent={limitContent} listContent={listContent} />
        <Head2 frame={frame} text={head2} />
        <HeadBlock frame={frame} fps={fps} number={number} unit={unit} label={label} />
      </div>
    </div>
  );
};

/** The accent's light behind the "1" as it locks; gone by the time the card is the thing. */
const Light: React.FC = () => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [T.lock - 3, T.lock + 2, T.lock + 30, T.leave, T.sharp], [0, 0.55, 0.28, 0.28, 0], clamp);
  if (o <= 0) return null;
  return <Bloom x={BOX.left + BOX.width / 2} y={BOX.top + BLOCK_TOP + NUM * 0.55} r={520} o={o} />;
};

/* ---------------------------------------------------------------- scene */

export const Free: React.FC<{
  number?: string;
  unit?: string;
  label?: string;
  signedIn?: string;
  limitTitle?: string;
  limitBody?: string;
  limitCta?: string;
  yourLinks?: string;
  url?: string;
}> = ({
  number = WORDS.freeNumber,
  unit = WORDS.freeUnit,
  label = WORDS.freeLabel,
  signedIn = HEAD2,
  limitTitle = LIMIT_TITLE,
  limitBody = UI.generator.limitBody,
  limitCta = UI.generator.unlimited,
  yourLinks = UI.app.yourLinks,
  url = UI.shortLink,
}) => {
  const frame = useCurrentFrame();
  // Motion blur only where something moves fast: the reel, the push through the headline, the flip.
  const moving = frame <= T.lock + 1 || (frame >= T.leave && frame <= T.sharp + 1) || (frame >= T.flip && frame <= T.flip + 22);
  const sfx = (
    <>
      {/* the odometer: ticks thinning as the reel slows, a pop as the "1" locks */}
      {TICKS.map((t, k) => (
        <Sfx key={`t${k}`} src={asmr.tick(k)} at={t} volume={0.16 + 0.015 * k} />
      ))}
      <Sfx src={asmr.pop(3)} at={T.lock - 1} volume={0.42} />
      <Sfx src={asmr.swishSoft} at={T.unit} volume={0.2} />
      <Sfx src={asmr.tick(2)} at={T.label + 8} volume={0.2} />
      {/* the push through the headline, the card arriving at the lens */}
      <Sfx src={asmr.swishLong} at={T.leave - 1} volume={0.26} />
      <Sfx src={asmr.tap(1)} at={T.sharp - 1} volume={0.3} />
      {/* the flip: one swish, the wave's ticks diagonal by diagonal */}
      <Sfx src={asmr.swish} at={T.flip} volume={0.4} />
      {Array.from({ length: DIAGONALS }, (_, k) => (
        <Sfx key={`d${k}`} src={asmr.tick(k)} at={Math.round(T.flip + k * STEP + 5)} volume={0.1 + 0.08 * Math.sin((k / DIAGONALS) * Math.PI)} />
      ))}
      {/* the rows: rising pops, louder as the list speeds up */}
      {ROW_AT.map((t, i) => (
        <Sfx key={`r${i}`} src={asmr.pop(Math.min(5, i))} at={t + 2} volume={Math.min(0.42, 0.24 + 0.02 * i)} />
      ))}
      {/* the second headline's full stop lands */}
      <Sfx src={asmr.tick(1)} at={T.head2 + 24} volume={0.22} />
    </>
  );
  return (
    <Stage drift={false} blur={moving ? 3 : 0} back={<Light />} sfx={sfx}>
      <World number={number} unit={unit} label={label} head2={signedIn} limitTitle={limitTitle} limitBody={limitBody} limitCta={limitCta} yourLinks={yourLinks} url={url} />
    </Stage>
  );
};

