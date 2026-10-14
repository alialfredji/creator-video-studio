import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Machines, LEN } from '../scenes/Machines';

registerRoot(sceneRoot('Tribute-Machines', 'machines', Machines, LEN));
