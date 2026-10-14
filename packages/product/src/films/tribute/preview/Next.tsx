import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Next, LEN } from '../scenes/Next';

registerRoot(sceneRoot('Tribute-Next', 'next', Next, LEN));
