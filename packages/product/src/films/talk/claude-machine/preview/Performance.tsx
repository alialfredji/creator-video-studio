import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Performance } from '../../../../kit/talk/machine/Performance';

registerRoot(scenePreview('performance', Performance));
