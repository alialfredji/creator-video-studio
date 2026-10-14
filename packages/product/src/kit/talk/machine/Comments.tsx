import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { Panel, clamp } from '../Panel';
import { C1_LEN, C2_LEN, CAM, ClaudeStage, QUOTE_LEN, Thread, ThreadState, kf, sparkBelow } from './Give';

/*
 * comments: "here is the comments," (split, 39 frames, 1.3 s; after `transcript`, before `performance`).
 *
 * The last moment of the one Claude conversation (the thread and its pieces live in Give.tsx).
 *
 * Concepts weighed (2026-10-12, cut 2):
 *   A. (built) Claude's reply runs on: the camera scrolls down past the rest of the transcript to a
 *      "Comments" heading, her top comment streams into a card and lands with its 197 likes on "comments,",
 *      the next one starts streaming under it. One move (the scroll), one landing (the likes).
 *   B. Comment cards flying out of the tool row and stacking. (The cards wouldn't be Claude writing.)
 *   C. A wall of comments with a count rolling up. (Cut 1's storm; nothing to read, and he wants the words.)
 *
 * What lands where (his words: here 0, is 6, the 11, comments, 18):
 *   "here"       the camera starts down from the transcript (a scroll, with a little vertical blur at speed)
 *   ~2           "Comments" (Claude's heading) rises in as it scrolls into view
 *   "is" → "the" the top comment's card comes in and her commenter's words stream into it
 *   "comments,"  "Hidden SEOs are the best!!" is whole; its likes pop in: ♥ 197 (a pop), a warm light passes
 *   then         the second comment streams in under it, the camera drifting on; the conversation is still on
 *                screen for the cut to `performance`
 *
 * Truth: the comments are data.ts COMMENTS[0] and [1], verbatim with their likes (197, 48); no commenter's
 * name or avatar. "Comments" is his word. ILLUSTRATIVE: the streaming, the moment each like count shows.
 */

export const Comments: React.FC<GraphicProps> = ({ at, frames, start }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const film = start + f;
  const tCm = Math.max(12, at('comments'));
  const end = Math.max(tCm + 6, frames);

  /* ---- the camera: down past the transcript to the comments, landing just before "comments,", then a slow push */
  const arrive = tCm - 3;
  const camYAt = (fr: number) => (fr <= arrive ? kf(fr, [[0, CAM.trEnd.y], [arrive, CAM.cm.y]]) : interpolate(fr, [arrive, end], [CAM.cm.y, CAM.cmEnd.y], clamp));
  const camSAt = (fr: number) => (fr <= arrive ? kf(fr, [[0, CAM.trEnd.s], [arrive, CAM.cm.s]]) : interpolate(fr, [arrive, end], [CAM.cm.s, CAM.cmEnd.s], clamp));
  const camY = camYAt(f);
  const camS = camSAt(f);
  // A little vertical blur while it scrolls fast (px of blur per px moved per frame, on screen).
  const speed = Math.abs(camYAt(f) - camYAt(f - 1)) * camS;
  const vblur = Math.min(9, Math.max(0, speed - 8) * 0.2);

  /* ---- the heading, the top comment landing on "comments,", the next one streaming in */
  const head = spring({ frame: f - 2, fps, config: { damping: 200, mass: 0.55 }, durationInFrames: 10 });
  const c1In = spring({ frame: f - 5, fps, config: { damping: 200, mass: 0.55 }, durationInFrames: 10 });
  const c1Chars = kf(f, [[7, 0], [tCm - 3, C1_LEN]], Easing.linear);
  // The likes land on "comments," (the pop starts two frames ahead so it is there on the word).
  const c1Pop = spring({ frame: f - (tCm - 2), fps, config: { damping: 12, mass: 0.5, stiffness: 200 }, durationInFrames: 16 });
  const c2In = spring({ frame: f - (tCm + 2), fps, config: { damping: 200, mass: 0.55 }, durationInFrames: 10 });
  const c2Chars = kf(f, [[tCm + 5, 0], [end + 6, C2_LEN]], Easing.linear);

  const s: ThreadState = {
    film,
    cam: { y: camY, s: camS },
    user: true,
    spark: { in: 1, y: 0 },
    tool: { in: 1, done: 1 },
    trHead: 1,
    trChars: QUOTE_LEN,
    cmHead: head,
    c1: { in: c1In, chars: c1Chars, pop: c1Pop },
    c2: { in: c2In, chars: c2Chars, pop: 0 },
    vblur,
  };
  s.spark.y = sparkBelow(s);

  const sfx = (
    <>
      <Sfx src={asmr.swishLong} at={0} volume={0.16} />
      <Sfx src={asmr.pop(4)} at={tCm - 1} volume={0.34} />
      <Sfx src={asmr.tick(0)} at={tCm + 3} volume={0.12} />
    </>
  );

  return (
    <Panel drift={false} sfx={sfx}>
      <ClaudeStage film={film}>
        <Thread s={s} uid="cm" />
      </ClaudeStage>
    </Panel>
  );
};
