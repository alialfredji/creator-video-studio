import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Opened, LEN } from '../../../../kit/talk/mk/Opened';

registerRoot(sceneRoot('MK-Opened', Opened, LEN));
