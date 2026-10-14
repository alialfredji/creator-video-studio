import { Beat } from '../lib';
import { TIMELINE } from './timeline';
import { Hook } from '../../../kit/talk/zero/Hook';
import { Month } from '../../../kit/talk/zero/Month';
import { Grind } from '../../../kit/talk/zero/Grind';
import { Again } from '../../../kit/talk/zero/Again';
import { Built } from '../../../kit/talk/zero/Built';
import { Connect } from '../../../kit/talk/zero/Connect';
import { Worked } from '../../../kit/talk/zero/Worked';
import { Audience } from '../../../kit/talk/zero/Audience';
import { Next } from '../../../kit/talk/zero/Next';
import { Store } from '../../../kit/talk/zero/Store';
import { Close } from '../../../kit/talk/zero/Close';

/**
 * "Stay consistent": one scene per beat, each in its own file in
 * src/kit/talk/zero (one agent per file, 2026-10-11). The beats and their
 * phrases live in timeline.ts.
 */
const GRAPHICS: Record<string, Beat['graphic']> = {
  hook: Hook,
  month: Month,
  grind: Grind,
  again: Again,
  built: Built,
  connect: Connect,
  worked: Worked,
  audience: Audience,
  next: Next,
  store: Store,
  close: Close,
};

export const BEATS: Beat[] = TIMELINE.map((b) => ({ ...b, graphic: GRAPHICS[b.id] }));
