import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Close, LEN } from '../../../../kit/talk/mk/Close';

registerRoot(sceneRoot('MK-Close', Close, LEN));
