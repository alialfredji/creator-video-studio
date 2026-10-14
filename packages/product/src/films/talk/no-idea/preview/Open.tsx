import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Open } from '../../../../kit/talk/idea/Open';

registerRoot(scenePreview('open', Open));
