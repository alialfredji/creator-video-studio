import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Audience } from '../../../../kit/talk/zero/Audience';

registerRoot(scenePreview('audience', Audience));
