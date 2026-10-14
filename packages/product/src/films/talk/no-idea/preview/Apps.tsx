import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Apps } from '../../../../kit/talk/idea/Apps';

registerRoot(scenePreview('apps', Apps));
