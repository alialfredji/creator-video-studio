import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Machine } from '../../../../kit/talk/machine/Machine';

registerRoot(scenePreview('machine', Machine));
