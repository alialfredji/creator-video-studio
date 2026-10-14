import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Built } from '../../../../kit/talk/zero/Built';

registerRoot(scenePreview('built', Built));
