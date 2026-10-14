import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Start } from '../../../../kit/talk/idea/Start';

registerRoot(scenePreview('start', Start));
