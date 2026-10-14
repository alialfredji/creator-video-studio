import { Beat } from '../lib';
import { TIMELINE } from './timeline';
import { Hook } from '../../../kit/talk/idea/Hook';
import { Show } from '../../../kit/talk/idea/Show';
import { Open } from '../../../kit/talk/idea/Open';
import { Find } from '../../../kit/talk/idea/Find';
import { Outliers } from '../../../kit/talk/idea/Outliers';
import { Pick } from '../../../kit/talk/idea/Pick';
import { Ask } from '../../../kit/talk/idea/Ask';
import { Responding } from '../../../kit/talk/idea/Responding';
import { Questions } from '../../../kit/talk/idea/Questions';
import { Start } from '../../../kit/talk/idea/Start';
import { Script } from '../../../kit/talk/idea/Script';
import { Voice } from '../../../kit/talk/idea/Voice';
import { Save } from '../../../kit/talk/idea/Save';
import { Record } from '../../../kit/talk/idea/Record';
import { Apps } from '../../../kit/talk/idea/Apps';
import { Cta } from '../../../kit/talk/idea/Cta';

/**
 * "No idea what to post": one scene per beat, each in its own file in src/kit/talk/idea
 * (one agent per file, 2026-10-12). The beats and their phrases live in timeline.ts.
 */
const GRAPHICS: Record<string, Beat['graphic']> = {
  hook: Hook,
  show: Show,
  open: Open,
  find: Find,
  outliers: Outliers,
  pick: Pick,
  ask: Ask,
  responding: Responding,
  questions: Questions,
  start: Start,
  script: Script,
  voice: Voice,
  save: Save,
  record: Record,
  apps: Apps,
  cta: Cta,
};

export const BEATS: Beat[] = TIMELINE.map((b) => ({ ...b, graphic: GRAPHICS[b.id] }));
