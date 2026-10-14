import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Ask } from '../../../../kit/talk/machine/Ask';

registerRoot(scenePreview('ask', Ask));
