import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Dm, LEN } from '../../../../kit/talk/mk/Dm';

registerRoot(sceneRoot('MK-Dm', Dm, LEN));
