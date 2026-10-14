import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Channels, LEN } from '../../../../kit/talk/mk/Channels';

registerRoot(sceneRoot('MK-Channels', Channels, LEN));
