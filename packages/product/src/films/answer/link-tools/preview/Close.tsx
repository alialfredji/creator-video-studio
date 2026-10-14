import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Close, LEN } from '../Close';

registerRoot(sceneRoot('AL-Close', Close, LEN));
