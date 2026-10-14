import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Generator, LEN } from '../Generator';

registerRoot(sceneRoot('AL-Generator', Generator, LEN));
