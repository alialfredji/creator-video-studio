import { Beat } from '../lib';
import { TIMELINE } from './timeline';
import { Hook } from '../../../kit/talk/machine/Hook';
import { Machine } from '../../../kit/talk/machine/Machine';
import { Connect } from '../../../kit/talk/machine/Connect';
import { Give } from '../../../kit/talk/machine/Give';
import { Breakdown } from '../../../kit/talk/machine/Breakdown';
import { Transcript } from '../../../kit/talk/machine/Transcript';
import { Comments } from '../../../kit/talk/machine/Comments';
import { Performance } from '../../../kit/talk/machine/Performance';
import { Ask } from '../../../kit/talk/machine/Ask';
import { Version } from '../../../kit/talk/machine/Version';
import { Inputs } from '../../../kit/talk/machine/Inputs';
import { Script } from '../../../kit/talk/machine/Script';
import { Save } from '../../../kit/talk/machine/Save';
import { Devices } from '../../../kit/talk/machine/Devices';
import { Notes } from '../../../kit/talk/machine/Notes';
import { Cta } from '../../../kit/talk/machine/Cta';

/**
 * "Claude social media machine": one scene per beat, each in its own file in src/kit/talk/machine
 * (one agent per file or two, 2026-10-12). The beats and their phrases live in timeline.ts.
 */
const GRAPHICS: Record<string, Beat['graphic']> = {
  hook: Hook,
  machine: Machine,
  connect: Connect,
  give: Give,
  breakdown: Breakdown,
  transcript: Transcript,
  comments: Comments,
  performance: Performance,
  ask: Ask,
  version: Version,
  inputs: Inputs,
  script: Script,
  save: Save,
  devices: Devices,
  notes: Notes,
  cta: Cta,
};

export const BEATS: Beat[] = TIMELINE.map((b) => ({ ...b, graphic: GRAPHICS[b.id] }));
