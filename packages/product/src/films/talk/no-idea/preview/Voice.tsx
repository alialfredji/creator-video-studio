import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Voice } from '../../../../kit/talk/idea/Voice';

registerRoot(scenePreview('voice', Voice));
