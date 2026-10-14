import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { KitPage, LEN } from '../../../../kit/talk/mk/KitPage';

registerRoot(sceneRoot('MK-KitPage', KitPage, LEN));
