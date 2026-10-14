import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Worked } from '../../../../kit/talk/zero/Worked';

registerRoot(scenePreview('worked', Worked));
