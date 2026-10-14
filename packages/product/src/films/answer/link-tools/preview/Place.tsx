import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Place, LEN } from '../Place';

registerRoot(sceneRoot('AL-Place', Place, LEN));
