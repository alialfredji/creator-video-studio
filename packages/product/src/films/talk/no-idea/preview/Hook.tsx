import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Hook } from '../../../../kit/talk/idea/Hook';

registerRoot(scenePreview('hook', Hook));
