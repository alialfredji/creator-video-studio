import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Understood, LEN } from '../scenes/Understood';

registerRoot(sceneRoot('Tribute-Understood', 'understood', Understood, LEN));
