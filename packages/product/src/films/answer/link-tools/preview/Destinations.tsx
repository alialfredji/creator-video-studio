import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Destinations, LEN } from '../Destinations';

registerRoot(sceneRoot('AL-Destinations', Destinations, LEN));
