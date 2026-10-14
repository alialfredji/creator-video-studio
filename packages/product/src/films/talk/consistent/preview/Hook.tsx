import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Hook } from '../../../../kit/talk/zero/Hook';

registerRoot(scenePreview('hook', Hook));
