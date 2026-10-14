import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Inputs } from '../../../../kit/talk/machine/Inputs';

registerRoot(scenePreview('inputs', Inputs));
