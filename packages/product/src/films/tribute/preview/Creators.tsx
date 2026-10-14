import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Creators, LEN } from '../scenes/Creators';

registerRoot(sceneRoot('Tribute-Creators', 'creators', Creators, LEN));
