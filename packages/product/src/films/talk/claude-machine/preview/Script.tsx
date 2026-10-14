import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Script } from '../../../../kit/talk/machine/Script';

registerRoot(scenePreview('script', Script));
