import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Connect } from '../../../../kit/talk/machine/Connect';

registerRoot(scenePreview('connect', Connect));
