import React from 'react';
import { AbsoluteFill, Easing, Freeze, interpolate, useCurrentFrame } from 'remotion';
import { W } from '../../look';
import { MotionBlur } from '../toast/kit';

/**
 * A whip pan between two shots: the outgoing picture streaks off to the left as the incoming one streaks
 * in from the right, side by side like a strip of film, passing the frame's centre exactly on the cut.
 * Each picture keeps its own camera move (they are rendered at their own frames), and the slide is
 * motion-blurred with 15 samples (5 strobe into visible copies at this speed; the blur samples the slide,
 * so the move is computed inside the blur).
 *
 * Mount it in a window of 2·half + 1 frames, from `half` frames before the cut to `half` after it, above
 * the two shots (`whipWindow`). `outFrom` is the outgoing shot's own frame at the window's start.
 */
const WhipInner: React.FC<{ out: React.ReactNode; inn: React.ReactNode; outFrom: number; half: number }> = ({ out, inn, outFrom, half }) => {
  const w = useCurrentFrame();
  // 0 on the window's first frame, ½ on the cut, 1 on its last frame (the incoming shot then carries on alone).
  const e = interpolate(w, [0, 2 * half], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin) });
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${(-W * e).toFixed(2)}px)` }}>
        <Freeze frame={w + outFrom}>{out}</Freeze>
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${(W * (1 - e)).toFixed(2)}px)` }}>
        <Freeze frame={Math.max(0, w - half)}>{inn}</Freeze>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Whip: React.FC<{ out: React.ReactNode; inn: React.ReactNode; outFrom: number; half?: number }> = ({ out, inn, outFrom, half = 3 }) => (
  <MotionBlur samples={15} shutter={240}>
    <WhipInner out={out} inn={inn} outFrom={outFrom} half={half} />
  </MotionBlur>
);

/** The scene frames a whip on `cut` covers: [from, to). */
export const whipWindow = (cut: number, half = 3) => ({ from: cut - half, to: cut + half + 1 });
