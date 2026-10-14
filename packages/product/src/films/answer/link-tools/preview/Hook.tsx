import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Hook, LEN } from '../Hook';

registerRoot(sceneRoot('AL-Hook', Hook, LEN));
