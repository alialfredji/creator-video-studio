import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Problem, LEN } from '../Problem';

registerRoot(sceneRoot('AL-Problem', Problem, LEN));
