import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { End, LEN } from '../scenes/End';

registerRoot(sceneRoot('Tribute-End', 'end', End, LEN));
