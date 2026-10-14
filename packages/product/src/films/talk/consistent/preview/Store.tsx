import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Store } from '../../../../kit/talk/zero/Store';

registerRoot(scenePreview('store', Store));
