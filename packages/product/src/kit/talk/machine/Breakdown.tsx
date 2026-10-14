import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { Panel, clamp } from '../Panel';
import {
  BUBBLE,
  Bubble,
  CAM,
  COMPOSER_TOP_WITH_TILE,
  ClaudeComposer,
  ClaudeGreeting,
  ClaudeStage,
  GREET_GAP,
  LinkTile,
  TEXT_X,
  Thread,
  ThreadState,
  X,
  Y,
  kf,
  lerp,
  lineCentre,
  sparkBelow,
  tileSlot,
  toPanel,
} from './Give';

/*
 * breakdown: "and ask it to break it down." (split, 54 frames; after `give`, before `transcript`).
 *
 * The second turn of the one Claude conversation (the thread and its pieces live in Give.tsx).
 *
 * Concepts weighed (2026-10-12, cut 2):
 *   A. (built) His words type into Claude's input box next to the video, and the message is SENT on "break":
 *      the video and "Break it down" lift out of the box into the thread as his message, the box drops away,
 *      Claude's mark wakes under it and the Mysocial tool call starts running by "down.". The chat doing it,
 *      in the order it happens.
 *   B. Cut 1's exploded view (the card coming apart into three glass layers). He asked to see Claude actually
 *      doing it instead.
 *   C. Send, then push into the tool call's request (the URL in JSON). Small, technical text; not for a phone.
 *
 * What lands where (his words: and 0, ask 7, it 13, to 18, break 24, it 32, down. 36):
 *   0        give's last frame: the box with the video attached, the caret blinking
 *   "ask"    "Break it down" types after it, a key per letter, done just before "break"
 *   "break"  sent (the clay button pressed): the tile and the words lift into his message at the top of the
 *            thread (the bubble forms around the words), the box drops away in five frames, Claude's name goes
 *   then     Claude's mark pops in, turning, where the reply will end, and the tool call slides in under his
 *            message: Mysocial · transcribe_video_url, its spinner turning, a light running along the name
 *   "down."  the call is running; the camera follows down to it and pushes in (transcript starts there)
 *
 * Truth: the typed words are his ("Break it down"); the tool is the real Mysocial tool Claude calls on a video
 * link (data.ts TOOL); "Mysocial" is the connector's name. ILLUSTRATIVE: the timing of Claude's response (in
 * Claude it takes a moment longer before the tool call shows), the shimmer, the mark turning.
 */

const TEXT = 'Break it down';

export const Breakdown: React.FC<GraphicProps> = ({ at, frames, start }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const film = start + f;

  const tAsk = at('ask it to');
  const tBreak = Math.max(tAsk + 8, at('break it down'));
  const tDown = Math.max(tBreak + 6, at('down'));
  const end = Math.max(tBreak + 20, frames);

  /* ---- his words type in from "ask", done just before "break" */
  const typeFrom = Math.max(1, tAsk - 3);
  const typeTo = Math.max(typeFrom + 8, tBreak - 3);
  const charAt = (i: number) => Math.round(typeFrom + ((i + 1) / TEXT.length) * (typeTo - typeFrom));
  const nTyped = TEXT.split('').filter((_, i) => f >= charAt(i)).length;
  const typing = f >= typeFrom && f < typeTo + 2;
  const sent = f >= tBreak;
  const caret = !sent && (typing || Math.floor(film / 9) % 2 === 0);

  /* ---- sent on "break": the press, the message lifting into the thread, the box dropping away */
  const press = interpolate(f, [tBreak - 1, tBreak + 1, tBreak + 6], [0, 1, 0], clamp);
  const flyTile = spring({ frame: f - tBreak, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const flyBubble = spring({ frame: f - tBreak - 2, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  // The box clears out of the way at once (down and out in five frames), before Claude's answer arrives where it was.
  const drop = kf(f, [[tBreak + 1, 0], [tBreak + 6, 1]], Easing.in(Easing.quad));
  const cTop = COMPOSER_TOP_WITH_TILE + 120 * drop;
  const headO = 1 - kf(f, [[tBreak, 0], [tBreak + 6, 1]]);

  /* ---- the camera follows his message up and the reply down: CAM.sent on "break" → the tool row → CAM.bdEnd */
  const settle = Math.min(end - 1, tBreak + 16);
  const camY = f <= settle ? kf(f, [[tBreak, CAM.sent.y], [settle, CAM.tool.y]]) : interpolate(f, [settle, end], [CAM.tool.y, CAM.bdEnd.y], clamp);
  const camS = interpolate(f, [Math.min(tDown - 4, end - 2), end], [CAM.tool.s, CAM.bdEnd.s], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const cam = { y: camY, s: camS };

  /* ---- Claude answers: its mark pops in turning, then the tool call slides in, running */
  const sparkIn = spring({ frame: f - (tBreak + 5), fps, config: { damping: 13, mass: 0.5, stiffness: 170 }, durationInFrames: 14 });
  const toolIn = spring({ frame: f - (tBreak + 7), fps, config: { damping: 200, mass: 0.55 }, durationInFrames: 10 });
  const s: ThreadState = {
    film,
    cam,
    user: false,
    spark: { in: sent ? sparkIn : 0, y: 0 },
    tool: { in: sent ? toolIn : 0, done: 0 },
    trHead: 0,
    trChars: 0,
    cmHead: 0,
    c1: { in: 0, chars: 0, pop: 0 },
    c2: { in: 0, chars: 0, pop: 0 },
  };
  s.spark.y = sparkBelow(s);

  /* ---- his message in flight: from the box to its place in the thread (drawn there by the thread from `transcript` on) */
  const slot0 = tileSlot(COMPOSER_TOP_WITH_TILE);
  const tileEnd = toPanel(cam, X.tile, Y.tile);
  const tileAt = { x: lerp(slot0.x, tileEnd.x, flyTile), y: lerp(slot0.y, tileEnd.y, flyTile), s: lerp(1, cam.s, flyTile) };
  const bubbleStart = { x: TEXT_X - BUBBLE.padX, y: lineCentre(COMPOSER_TOP_WITH_TILE, 1) - BUBBLE.h / 2 };
  const bubbleEnd = toPanel(cam, X.bubble, Y.bubble);
  const bubbleAt = { x: lerp(bubbleStart.x, bubbleEnd.x, flyBubble), y: lerp(bubbleStart.y, bubbleEnd.y, flyBubble), s: lerp(1, cam.s, flyBubble) };

  /* ---- sound: a key per letter, the send, Claude waking, the tool call */
  const sfx = (
    <>
      {TEXT.split('').map((ch, i) => (ch === ' ' ? null : <Sfx key={i} src={asmr.key(i)} at={charAt(i)} volume={0.2} />))}
      <Sfx src={asmr.tap(0)} at={tBreak} volume={0.32} />
      <Sfx src={asmr.swish} at={tBreak + 1} volume={0.24} />
      <Sfx src={asmr.pop(1)} at={tBreak + 6} volume={0.16} />
      <Sfx src={asmr.tick(1)} at={tBreak + 9} volume={0.16} />
    </>
  );

  return (
    <Panel drift={false} sfx={sfx}>
      <ClaudeStage film={film}>
        {headO > 0.01 ? <ClaudeGreeting top={COMPOSER_TOP_WITH_TILE - GREET_GAP - 30 * (1 - headO)} o={headO} /> : null}
        {drop < 1 ? (
          <ClaudeComposer top={cTop} tileOpen={1} typed={sent ? '' : TEXT.slice(0, nTyped)} caret={caret} placeholder={!sent && nTyped === 0 ? 1 : 0} sendOn={1} press={press} style={{ opacity: 1 - Math.min(1, drop * 1.8) }} />
        ) : null}
        <Thread s={s} uid="bd">
          {/* his message: in the box until "break", then lifting into the thread */}
          <LinkTile style={{ left: tileAt.x, top: tileAt.y, transformOrigin: '0 0', scale: String(tileAt.s.toFixed(5)) }} />
          {sent ? <Bubble bg={flyBubble} style={{ left: bubbleAt.x, top: bubbleAt.y, transformOrigin: '0 0', scale: String(bubbleAt.s.toFixed(5)) }} /> : null}
        </Thread>
      </ClaudeStage>
    </Panel>
  );
};
