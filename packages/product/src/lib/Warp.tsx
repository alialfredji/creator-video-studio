import React, { createContext, useContext } from 'react';
import { Freeze, useCurrentFrame } from 'remotion';
import { SceneLayerContext } from './Scene';

/**
 * Time-fitting (the media-kit film's voice-over, 2026-10-11): play a scene built at its own pace
 * on another clock. `keys` pins scene frames to frames of the beat the scene plays in, as
 * [scene, beat] pairs increasing in both; between two keys time runs evenly, so the scene's moments
 * land on the words and its holds stretch or shrink to fill the gaps. Before the first key and after
 * the last, the scene runs at its own speed.
 *
 * Key the start and end of every move and let the holds absorb the difference: a move played at
 * much more or less than its built speed (outside about 0.7–1.8×) reads as a glitch or as slow
 * motion. A first key past scene frame 0 starts the scene part-way in.
 *
 * Picture: the scene sees the warped frame (a Freeze, fractional frames included, which the Stage's
 * motion blur samples like any other). Sound can't be stretched: each Sfx in the scene moves its
 * anchor (its start, or its `peak`) through the same keys and plays at normal speed. A cue anchored
 * before the beat starts or after the last key belongs to a stretch the fitted scene doesn't show,
 * and stays silent. A whoosh whose peak is in the beat but whose rise would start before it is
 * heard from the beat's first frame (the beat's sound starts with its cut).
 */
export type WarpKeys = ReadonlyArray<readonly [scene: number, beat: number]>;

type WarpClock = {
  /** The beat frame on which scene frame `s` plays. */
  toBeat: (s: number) => number;
  /** The last scene frame the fitted scene shows. */
  last: number;
  /** The warp's own (beat) frame now, so a cue inside a nested Sequence can find its offset. */
  frame: number;
};
export const WarpContext = createContext<WarpClock | null>(null);

/** Through the keys from axis `a` to axis `b` (0 scene, 1 beat): piecewise linear, rate 1 beyond the ends. */
const through = (keys: WarpKeys, x: number, a: 0 | 1, b: 0 | 1) => {
  const first = keys[0];
  if (x <= first[a]) return first[b] + (x - first[a]);
  for (let i = 1; i < keys.length; i++) {
    const p = keys[i - 1];
    const q = keys[i];
    if (x <= q[a]) return p[b] + ((x - p[a]) / (q[a] - p[a])) * (q[b] - p[b]);
  }
  const last = keys[keys.length - 1];
  return last[b] + (x - last[a]);
};

const check = (keys: WarpKeys) => {
  if (keys.length < 2) throw new Error('Warp: at least two keys');
  keys.forEach((k, i) => {
    if (!Number.isFinite(k[0]) || !Number.isFinite(k[1])) throw new Error(`Warp: key ${i} is not a number: [${k}]`);
    if (i > 0 && (k[0] <= keys[i - 1][0] || k[1] <= keys[i - 1][1])) throw new Error(`Warp: keys must increase in both scene and beat frames: [${keys[i - 1]}] then [${k}]`);
  });
};

export const Warp: React.FC<{ keys: WarpKeys; children: React.ReactNode }> = ({ keys, children }) => {
  const frame = useCurrentFrame();
  const layer = useContext(SceneLayerContext);
  check(keys);
  const picture = <Freeze frame={through(keys, frame, 1, 0)}>{children}</Freeze>;
  const sound = (
    <WarpContext.Provider value={{ toBeat: (s) => through(keys, s, 0, 1), last: keys[keys.length - 1][0], frame }}>{children}</WarpContext.Provider>
  );
  if (layer === 'visual') return picture;
  if (layer === 'audio') return sound;
  return (
    <>
      <SceneLayerContext.Provider value="visual">{picture}</SceneLayerContext.Provider>
      <SceneLayerContext.Provider value="audio">{sound}</SceneLayerContext.Provider>
    </>
  );
};
