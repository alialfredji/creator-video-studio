import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Ask } from '../../../../kit/talk/idea/Ask';

registerRoot(scenePreview('ask', Ask));
