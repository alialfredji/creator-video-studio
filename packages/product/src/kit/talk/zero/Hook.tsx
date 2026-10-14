import React from 'react';
import { Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { take } from '../../../films/talk/consistent/take';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { ms } from '../../../theme';
import { PANEL, Panel, clamp } from '../Panel';

/**
 * "Stay consistent", beat 1 (hook, layout full): "You can be great at creating content and
 * still" — the camera pulls back into the split on "hate", where the month takes over (Month.tsx).
 *
 * His face fills the canvas and nothing is drawn over it (cut 4: "I want my face to be fully
 * clear"). The title sits in the strip above his head, placed from the take's face boxes, not by
 * eye (cut 5: "the title is too big and it's over my head"): he rises to y ≈ 407 here.
 *
 *   frame 0     the thumbnail: "stay consistent" on one line, "consistent" in yellow, heavy and
 *               tight like the winning reels he sent. A slow push while he talks, under a riser.
 *   last 5 f    the title pops away on the hit ("hate": a thump), as the camera starts to pull
 *               back; the month's heading carries the same words in the panel.
 */

const W = PANEL.width; // 940
const YELLOW = '#FFE800';
const SIZE = 112;
const LH = 0.86;
const TRACK = '-0.06em';
/** A tight dark edge and a soft spread: the title lifts itself off the wall, no scrim behind it. */
const SHADOW = '0 2px 6px rgba(0,0,0,0.45), 0 10px 32px rgba(0,0,0,0.35)';

/**
 * Where his head reaches during this beat: the highest face box minus 45% of its height for
 * the hair (Apple Vision boxes run from the brows to the chin), in canvas px. The title's foot
 * stays CLEAR px above it and never above the safe area's top.
 */
const CLEAR = 40;
const headTop = (beatMs: number) => {
  const tops = take.faces.filter((f) => f.face && f.ms <= beatMs).map((f) => f.face!.y - 0.45 * f.face!.h);
  return tops.length ? Math.min(...tops) : PANEL.top + 340;
};

export const Hook: React.FC<GraphicProps> = ({ frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const F = frames;
  // The beat ends on "hate": the hit is the cut.
  const X = Math.max(0, F - 5);
  const exit = interpolate(frame, [X, F], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });

  // The title's foot clears his head; panel-local y.
  const foot = Math.max(SIZE * LH, Math.min(340, headTop((F / fps) * 1000) - CLEAR - PANEL.top));
  const top = foot - SIZE * LH;

  const sfx = (
    <>
      {/* frame 0: the title is already there; a soft landing so the reel doesn't open on silence */}
      <Sfx src={asmr.pop(1)} at={0} volume={0.24} />
      {/* the riser (cut 3: "some kind of riser … suspenseful in the beginning"): a slow synthesized
          swell that ends on "hate", and the recorded riser whose peak (1.45 s in) lands there too */}
      <Sfx src={asmr.rise} at={Math.max(0, F - 66)} volume={0.5} />
      <Sfx src={staticFile('sfx/reveal-riser.wav')} at={F - 44} volume={0.3} />
      {/* the hit on "hate", and the camera's pull-back: the whoosh peaks mid-move */}
      <Sfx src={asmr.thump} at={F} volume={0.42} />
      <Sfx src={asmr.tick(1)} at={F + 1} volume={0.2} />
      <Sfx src={whoosh.air.src} at={F + 8 - Math.round(whoosh.air.peak * fps)} volume={0.28} />
    </>
  );

  const settle = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 10 });
  return (
    <Panel drift={false} sfx={sfx}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          width: W,
          top,
          height: SIZE * LH,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          whiteSpace: 'pre',
          fontSize: SIZE,
          fontWeight: 900,
          letterSpacing: TRACK,
          lineHeight: LH,
          transformOrigin: '50% 100%',
          // frame 0 is already set (the thumbnail); a slow push while he talks, a pop away on the hit
          scale: String((0.98 + 0.02 * settle) * interpolate(frame, [0, Math.max(1, X)], [1, 1.03], clamp) * (1 + 0.12 * exit)),
          opacity: 1 - exit,
        }}
      >
        <span style={{ color: ms.white, textShadow: SHADOW }}>stay </span>
        <span style={{ color: YELLOW, textShadow: `${SHADOW}, 0 0 18px rgba(255,232,0,0.35)` }}>consistent</span>
      </div>
    </Panel>
  );
};
