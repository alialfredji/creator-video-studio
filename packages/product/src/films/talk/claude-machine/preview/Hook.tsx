import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Hook } from '../../../../kit/talk/machine/Hook';

registerRoot(scenePreview('hook', Hook));
