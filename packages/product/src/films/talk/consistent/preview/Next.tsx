import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Next } from '../../../../kit/talk/zero/Next';

registerRoot(scenePreview('next', Next));
