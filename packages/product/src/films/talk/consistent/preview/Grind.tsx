import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Grind } from '../../../../kit/talk/zero/Grind';

registerRoot(scenePreview('grind', Grind));
