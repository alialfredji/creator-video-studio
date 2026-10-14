import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Backdrop } from '../../../Backdrop';
import { SceneTrack, type TrackScene } from '../../../lib/SceneTrack';
import { PLAN } from './data';
import { Hook, LEN as HOOK } from './Hook';
import { Problem, LEN as PROBLEM } from './Problem';
import { OpensApp, LEN as OPENS } from './OpensApp';
import { Generator, LEN as GEN } from './Generator';
import { Place, LEN as PLACE } from './Place';
import { Destinations, LEN as DEST } from './Destinations';
import { Analytics, LEN as ANALYTICS } from './Analytics';
import { Close, LEN as CLOSE } from './Close';

/**
 * Answer-LinkTools, cut 3 (MS-881): eight scene files built by eight agents from BRIEF.md, played
 * back to back with hard cuts on the house ground, in PLAN order (data.ts). Each scene owns its
 * length (its exported LEN). No film-level overlay: the scenes use the whole safe area, the brand is
 * on the smart link in OpensApp and locks on the end card.
 */
const SCENES: Array<{ scene: (typeof PLAN)[number]['scene']; component: React.FC; frames: number }> = [
  { scene: 'Hook', component: Hook, frames: HOOK },
  { scene: 'Problem', component: Problem, frames: PROBLEM },
  { scene: 'OpensApp', component: OpensApp, frames: OPENS },
  { scene: 'Generator', component: Generator, frames: GEN },
  { scene: 'Place', component: Place, frames: PLACE },
  { scene: 'Destinations', component: Destinations, frames: DEST },
  { scene: 'Analytics', component: Analytics, frames: ANALYTICS },
  { scene: 'Close', component: Close, frames: CLOSE },
];

for (const p of PLAN) {
  const s = SCENES.find((x) => x.scene === p.scene);
  if (!s) throw new Error(`Film.tsx: PLAN names ${p.scene} but no scene is wired for it`);
  if (s.frames !== p.len) throw new Error(`Film.tsx: ${p.scene} exports LEN ${s.frames}, PLAN says ${p.len}: align data.ts or the scene`);
}

const ORDERED = PLAN.map((p) => SCENES.find((x) => x.scene === p.scene)!);
/** Frame at which a scene starts: for stills, chapter notes and a later voice alignment. */
export const startOf = (name: string) => ORDERED.slice(0, ORDERED.findIndex((x) => x.scene === name)).reduce((s, x) => s + x.frames, 0);
export const LINK_TOOLS_FRAMES = ORDERED.reduce((s, x) => s + x.frames, 0);

export const LinkToolsFilm: React.FC = () => {
  const scenes = React.useMemo<TrackScene[]>(
    () => ORDERED.map((x, i) => ({ id: `${i}-${x.scene}`, name: `${i} ${x.scene}`, component: x.component, frames: x.frames })),
    [],
  );
  return (
    <AbsoluteFill>
      <Backdrop />
      <SceneTrack scenes={scenes} />
    </AbsoluteFill>
  );
};
