import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Connect } from '../../../../kit/talk/zero/Connect';

registerRoot(scenePreview('connect', Connect));
