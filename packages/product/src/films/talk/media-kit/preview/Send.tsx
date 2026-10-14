import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Send, LEN } from '../../../../kit/talk/mk/Send';

registerRoot(sceneRoot('MK-Send', Send, LEN));
