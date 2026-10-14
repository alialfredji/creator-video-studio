import React from 'react';
import { Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps, framing } from '../../../films/talk/lib';
import { take } from '../../../films/talk/no-idea/take';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { ms } from '../../../theme';
import { PANEL, Panel, clamp } from '../Panel';

/**
 * "No idea what to post", beat 1 (hook, layout full, the thumbnail):
 * "If you're a content creator and you have no idea what to post right now,"
 * The camera pulls back into the split on "let me show you", where the beat ends.
 *
 * His face fills the canvas and nothing is drawn over it (cut 4 of "Stay consistent": "I want my
 * face to be fully clear"). The title sits in the strip above his head, placed from this take's
 * face boxes (talking-head skill, Titles): he rises to about canvas y 537 here, so the strip from
 * the safe top (250) to 40 px above his hair holds two stacked lines.
 *
 *   frame 0     the thumbnail, complete: "no idea" white over "what to post" in #FFE800, BR Sonoma
 *               900, lowercase, −0.06em, line-height 0.86, a tight shadow of its own. A slow push.
 *   "no idea"   the turn: a caret appears after "post" and backspaces the yellow line away, letter
 *               by letter, until only "no idea" and a caret blinking alone, centred on the empty
 *               line, are left: the blank caption box.
 *   "what to post"  the line types itself back, each word as he says it (a key per letter).
 *   → the end   the riser swells, the title charges (a push, the yellow glows) and pops away on the
 *               beat's last frames, where the riser peaks and the camera pulls back.
 *
 * Every word on screen is his. The caret, the deleting and the retyping are staged (illustrative):
 * nobody's caption box is shown.
 */

const W = PANEL.width; // 940
const YELLOW = '#FFE800';
const LH = 0.86;
const TRACK = '-0.06em';
/** A tight dark edge and a soft spread: the title lifts itself off the wall, no scrim behind it. */
const SHADOW = '0 2px 6px rgba(0,0,0,0.45), 0 10px 32px rgba(0,0,0,0.35)';
const GLOW = (a: number) => `${SHADOW}, 0 0 ${18 + 16 * a}px rgba(255,232,0,${(0.3 + 0.35 * a).toFixed(3)})`;

/**
 * Sizes: the yellow line is the loud one (as in his reference, the topic word as wide as it can
 * be), the white line 0.85 of it. The foot is line 2's line box, as in "Stay consistent": BR Sonoma
 * Black's baseline sits 0.7975 em into a 0.86 em box, so only the p of "post" dips below the foot
 * (0.2 em), still about 20 px clear of his highest hair. Capped below cut 4's 150 / 164 px, which
 * he found big.
 */
const RATIO = 0.85;
const MAX_SIZE = 144;

/** Where his hair reaches during this beat, in canvas px: the highest face box minus 45% of its height (Apple Vision boxes run brows to chin). */
const CLEAR = 40;
const FULL = framing(take, 'full', { width: 1080, height: 1920 });
const headTop = (toMs: number) => {
  const tops = take.faces.filter((f) => f.face && f.ms <= toMs).map((f) => FULL.y + (f.face!.y - 0.45 * f.face!.h) * FULL.scale);
  return tops.length ? Math.min(...tops) : PANEL.top + 300;
};

const LINE1 = 'no idea';
const LINE2 = 'what to post';
const CHARS = [...LINE2];

/** The caret: solid while a key is down, blinking (8 on, 7 off) when it rests. */
const caretOn = (frame: number, lastKey: number) => {
  const u = frame - lastKey;
  return u < 4 ? 1 : (u - 4) % 15 < 8 ? 1 : 0;
};

export const Hook: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const F = frames;

  /* ---------------------------------------------------------------- timing, from his words */
  const no = at('no idea');
  const what = at('what to post');
  const to = at('to post');
  const post = at('post');
  // The backspace runs one letter a frame from just after "no" (through "idea"), done before "what".
  const delFrom = no + 2;
  const delStep = Math.min(1, Math.max(0.6, (what - 6 - delFrom) / CHARS.length));
  const del = CHARS.map((_, i) => Math.round(delFrom + (CHARS.length - 1 - i) * delStep));
  const delEnd = Math.max(...del);
  // Each word types as he says it; spaces just before the next word.
  const add = [what, what + 2, what + 4, what + 6, to - 2, to, to + 2, post - 2, post, post + 2, post + 3, post + 5].map((f, i, a) => Math.max(f, i ? a[i - 1] + 1 : f));
  const typed = add[add.length - 1];
  const keys = [...del, ...add].sort((a, b) => a - b);
  const lastKey = keys.filter((k) => k <= frame).pop() ?? -99;

  /* ---------------------------------------------------------------- layout (panel px) */
  const foot = headTop((F / fps) * 1000) - CLEAR - PANEL.top;
  const size = Math.min(MAX_SIZE, Math.floor((foot - 4) / (LH * (1 + RATIO))));
  const size1 = Math.round(size * RATIO);
  const top2 = foot - LH * size;
  const top1 = top2 - LH * size1;

  /* ---------------------------------------------------------------- the camera on the type */
  const X = F - 5;
  const exit = interpolate(frame, [X, F], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const settle = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 10 });
  const push = interpolate(frame, [0, X], [1, 1.025], clamp);
  const charge = interpolate(frame, [typed, X], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const scale = (0.98 + 0.02 * settle) * push * (1 + 0.035 * charge) * (1 + 0.1 * exit);

  // The caret: from the turn on, at the end of the visible letters (the line reflows, centred, like a centred text field).
  const visible = CHARS.map((_, i) => frame < del[i] || frame >= add[i]);
  const caretAt = visible.lastIndexOf(true); // −1: the line is empty
  const caret = frame >= delFrom - 1 && frame < X ? caretOn(frame, lastKey) : 0;

  const sfx = (
    <>
      {/* frame 0: the title is already there; a soft landing so the reel doesn't open on silence */}
      <Sfx src={asmr.pop(1)} at={0} volume={0.24} />
      {/* the backspace: one press, the letters ticking away, the release */}
      <Sfx src={asmr.key(2)} at={delFrom - 1} volume={0.22} />
      {del.filter((_, i) => i % 2 === 0).map((f, i) => (
        <Sfx key={`d${i}`} src={asmr.tick(i)} at={f} volume={0.09} />
      ))}
      <Sfx src={asmr.key(4)} at={delEnd + 1} volume={0.14} />
      {/* retyping "what to post" with his voice, a key per letter */}
      {add.map((f, i) => (
        <Sfx key={`k${i}`} src={asmr.key(i)} at={f} volume={0.2} />
      ))}
      {/* the riser (his cut-3 note on "Stay consistent": "some kind of riser … suspenseful"): a slow
          synthesized swell ending on the cut, and the recorded riser whose peak (1.45 s in) lands there too */}
      <Sfx src={asmr.rise} at={Math.max(0, F - 66)} volume={0.5} />
      <Sfx src={staticFile('sfx/reveal-riser.wav')} at={F - 44} volume={0.3} />
      {/* the hit on "let me show you", and the camera's pull-back: the whoosh peaks mid-move */}
      <Sfx src={asmr.thump} at={F} volume={0.42} />
      <Sfx src={asmr.tick(1)} at={F + 1} volume={0.2} />
      <Sfx src={whoosh.air.src} at={F + 8 - Math.round(whoosh.air.peak * fps)} volume={0.28} />
    </>
  );

  const line: React.CSSProperties = {
    position: 'absolute',
    left: 0,
    width: W,
    display: 'flex',
    justifyContent: 'center',
    whiteSpace: 'pre',
    fontSize: size,
    fontWeight: 900,
    letterSpacing: TRACK,
    lineHeight: LH,
  };

  const caretEl = (left: string) => (
    <span
      style={{
        position: 'absolute',
        left,
        top: '0.05em',
        width: '0.075em',
        height: '0.9em',
        marginLeft: '0.025em',
        borderRadius: '0.03em',
        background: YELLOW,
        boxShadow: '0 2px 6px rgba(0,0,0,0.4), 0 0 14px rgba(255,232,0,0.4)',
        opacity: caret,
      }}
    />
  );

  return (
    <Panel drift={false} sfx={sfx}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: W,
          height: foot,
          transformOrigin: `50% ${foot}px`,
          scale: String(scale),
          translate: `0 ${(-26 * exit).toFixed(2)}px`,
          opacity: 1 - exit,
        }}
      >
        <div style={{ ...line, top: top1, height: LH * size1, fontSize: size1, color: ms.white, textShadow: SHADOW }}>{LINE1}</div>
        <div style={{ ...line, top: top2, height: LH * size, color: YELLOW, textShadow: GLOW(charge) }}>
          {CHARS.map((ch, i) => {
            if (!visible[i]) return null;
            // A typed letter lands like a key stamp: a touch large, settling in a few frames.
            const typedIn = frame >= add[i] ? spring({ frame: frame - add[i], fps, config: { damping: 200, mass: 0.4 }, durationInFrames: 5 }) : 1;
            return (
              <span key={i} style={{ display: 'inline-block', scale: String(1.16 - 0.16 * typedIn), transformOrigin: '50% 75%' }}>
                {ch}
              </span>
            );
          })}
          {/* the caret rides the end of the centred line, so on the empty line it sits centred under "no idea" */}
          <span style={{ position: 'relative', display: 'inline-block', width: 0, height: '1em' }}>{caretEl(caretAt === -1 ? '-0.06em' : '0px')}</span>
        </div>
      </div>
    </Panel>
  );
};
