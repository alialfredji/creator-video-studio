import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Next, LEN } from '../scenes/Next';

registerRoot(sceneRoot('Idea-Next', Next, LEN));
