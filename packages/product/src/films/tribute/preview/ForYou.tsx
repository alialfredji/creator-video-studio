import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { ForYou, LEN } from '../scenes/ForYou';

registerRoot(sceneRoot('Tribute-ForYou', 'foryou', ForYou, LEN));
