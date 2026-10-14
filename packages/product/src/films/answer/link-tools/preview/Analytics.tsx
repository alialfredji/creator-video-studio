import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Analytics, LEN } from '../Analytics';

registerRoot(sceneRoot('AL-Analytics', Analytics, LEN));
