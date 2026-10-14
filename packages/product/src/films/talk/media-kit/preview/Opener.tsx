import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Opener, LEN } from '../../../../kit/talk/mk/Opener';

registerRoot(sceneRoot('MK-Opener', Opener, LEN));
