import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Close } from '../../../../kit/talk/zero/Close';

registerRoot(scenePreview('close', Close));
