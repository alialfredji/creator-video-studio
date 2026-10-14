import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { Panel, clamp } from '../Panel';
import { CAM, ClaudeStage, QUOTE, QUOTE_LEN, Thread, ThreadState, kf, sparkBelow } from './Give';

/*
 * transcript: "Here's the transcript," (split, 38 frames, 1.3 s; after `breakdown`, before `comments`).
 *
 * The third moment of the one Claude conversation (the thread and its pieces live in Give.tsx).
 *
 * Concepts weighed (2026-10-12, cut 2):
 *   A. (built) The Mysocial call ticks done and Claude writes the transcript out under it: a "Transcript"
 *      heading, then her words streaming into a quote, big, the camera following down. Only the first lines
 *      are read in 1.3 s, so they come first and fastest and are whole by "transcript,".
 *   B. The tool row opens like Claude's disclosure and shows the raw response with "transcript": "…". (Real,
 *      but small monospace text and JSON on a phone.)
 *   C. Cut 1's waveform falling into lines of text. (It doesn't show Claude doing it, which is his note.)
 *
 * What lands where (his words: Here's 0, the 7, transcript, 13):
 *   0              breakdown's last frame: the call running, pushed in
 *   ~3             the spinner turns into a check (a tick), a light passes over the row
 *   ~4             "Transcript" (Claude's heading) rises in under it
 *   then           her words stream in, two words a frame, and the camera follows down to them
 *   "transcript,"  the first two lines are whole ("I've been getting one to two / paid brand deals a month");
 *                  the rest of her first two sentences streams on below while the camera keeps pushing in
 *
 * Truth: her words are data.ts TRANSCRIPT, verbatim (its first two sentences, then " …": Claude writes out
 * more than fits; the lines are checked against the data in Give.tsx). The tool and connector are TOOL.
 * "Transcript" is his word. ILLUSTRATIVE: the streaming speed and the moment the call completes.
 */

/** Characters in the first two lines (with the space between them): whole by "transcript,". */
const FIRST_TWO = QUOTE[0].length + 1 + QUOTE[1].length;

export const Transcript: React.FC<GraphicProps> = ({ at, frames, start }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const film = start + f;
  const tTr = Math.max(9, at('transcript'));
  const end = Math.max(tTr + 6, frames);

  /* ---- the call completes, the heading, her words */
  const done = spring({ frame: f - 2, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 9 });
  const head = spring({ frame: f - 4, fps, config: { damping: 200, mass: 0.55 }, durationInFrames: 10 });
  const streamFrom = 5;
  const chars = kf(f, [[streamFrom, 0], [tTr - 1, FIRST_TWO], [Math.max(tTr + 4, end - 8), QUOTE_LEN]], Easing.linear);

  /* ---- the camera: from the running call down to the transcript by "transcript,", then a slow push in */
  const camYAt = (fr: number) => (fr <= tTr - 1 ? kf(fr, [[0, CAM.bdEnd.y], [tTr - 1, CAM.tr.y]]) : interpolate(fr, [tTr - 1, end], [CAM.tr.y, CAM.trEnd.y], clamp));
  const camSAt = (fr: number) => (fr <= tTr - 1 ? kf(fr, [[0, CAM.bdEnd.s], [tTr - 1, CAM.tr.s]]) : interpolate(fr, [tTr - 1, end], [CAM.tr.s, CAM.trEnd.s], clamp));
  const camY = camYAt(f);
  const camS = camSAt(f);
  // A little vertical blur while it moves fast (as in comments).
  const speed = Math.abs(camYAt(f) - camYAt(f - 1)) * camS;
  const vblur = Math.min(7, Math.max(0, speed - 10) * 0.18);

  const s: ThreadState = {
    film,
    cam: { y: camY, s: camS },
    user: true,
    spark: { in: 1, y: 0 },
    tool: { in: 1, done, sweep: interpolate(f, [2, 15], [0, 1], clamp) },
    trHead: head,
    trChars: chars,
    cmHead: 0,
    c1: { in: 0, chars: 0, pop: 0 },
    c2: { in: 0, chars: 0, pop: 0 },
    vblur,
  };
  s.spark.y = sparkBelow(s);

  const sfx = (
    <>
      <Sfx src={asmr.tick(2)} at={3} volume={0.34} />
      <Sfx src={asmr.swishSoft} at={streamFrom} volume={0.1} />
    </>
  );

  return (
    <Panel drift={false} sfx={sfx}>
      <ClaudeStage film={film}>
        <Thread s={s} uid="tr" />
      </ClaudeStage>
    </Panel>
  );
};
