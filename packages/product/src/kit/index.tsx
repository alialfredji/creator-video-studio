import React from 'react';
import type { TrackScene } from '../lib/SceneTrack';
import { KitProps } from './KitScene';
import { KitThemeName } from './theme';
import { Count, COUNT_LEN } from './scenes/Count';
import { Draw, DRAW_LEN } from './scenes/Draw';
import { Drop, DROP_LEN } from './scenes/Drop';
import { Flip, FLIP_LEN } from './scenes/Flip';
import { Lines, LINES_TEXT, linesFrames } from './scenes/Lines';
import { Mark, MARK_LEN } from './scenes/Mark';
import { Orbit, ORBIT_LEN } from './scenes/Orbit';
import { Pulse, PULSE_LEN } from './scenes/Pulse';
import { Slam, SLAM_LEN } from './scenes/Slam';
import { Split, SPLIT_LEN } from './scenes/Split';
import { Stack, STACK_LEN } from './scenes/Stack';
import { Tunnel, TUNNEL_LEN } from './scenes/Tunnel';

export { KIT_THEMES, kitTheme, useStage } from './theme';
export type { KitThemeName } from './theme';
export { Count, Draw, Drop, Flip, Lines, linesFrames, LINES_TEXT, Mark, Orbit, Pulse, Slam, Split, Stack, Tunnel };
export { COUNT_LEN, DRAW_LEN, DROP_LEN, FLIP_LEN, MARK_LEN, ORBIT_LEN, PULSE_LEN, SLAM_LEN, SPLIT_LEN, STACK_LEN, TUNNEL_LEN };

type AnyKitScene = React.FC<KitProps & { to?: string; label?: string }>;

/**
 * The scene kit, one row per choreography. `frames` is the default length;
 * every scene holds or stretches to whatever length its Sequence gives it, so
 * pass more frames for a longer read. See KIT.md for when to use which.
 */
export const KIT: Array<{ id: string; component: AnyKitScene; frames: number; props: KitProps & { to?: string; label?: string } }> = [
  { id: 'Drop', component: Drop, frames: DROP_LEN, props: { text: 'Physics.' } },
  { id: 'Pulse', component: Pulse, frames: PULSE_LEN, props: { text: 'Rhythm.' } },
  { id: 'Tunnel', component: Tunnel, frames: TUNNEL_LEN, props: { text: 'Depth.' } },
  { id: 'Stack', component: Stack, frames: STACK_LEN, props: { text: 'Type.' } },
  { id: 'Slam', component: Slam, frames: SLAM_LEN, props: { text: 'Speed.' } },
  { id: 'Flip', component: Flip, frames: FLIP_LEN, props: { text: 'Flip.' } },
  { id: 'Draw', component: Draw, frames: DRAW_LEN, props: { text: 'Draw.' } },
  { id: 'Orbit', component: Orbit, frames: ORBIT_LEN, props: { text: 'Orbit.' } },
  { id: 'Split', component: Split, frames: SPLIT_LEN, props: { text: 'Idea.', to: 'Post.' } },
  { id: 'Count', component: Count, frames: COUNT_LEN, props: { text: '2026' } },
  { id: 'Lines', component: Lines, frames: linesFrames(LINES_TEXT), props: { text: LINES_TEXT } },
  { id: 'Mark', component: Mark, frames: MARK_LEN, props: { text: 'Mysocial' } },
];

/** One beat of a film built from kit scenes, ready for SceneTrack. */
export const beat = (
  id: string,
  C: AnyKitScene,
  props: KitProps & { to?: string; label?: string },
  frames: number,
): TrackScene => {
  const component: React.FC = () => <C {...props} />;
  return { id, name: `${id} · ${props.text ?? ''}`.trim(), component, frames };
};

/** Every kit scene back to back in one look: the catalogue reel. */
export const kitCatalogue = (theme: KitThemeName): TrackScene[] =>
  KIT.map(({ id, component, frames, props }) => beat(`Kit-${theme}-${id}`, component, { ...props, theme }, frames));
