import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Turn, LEN } from '../../../../kit/talk/mk/Turn';

registerRoot(sceneRoot('MK-Turn', Turn, LEN));
