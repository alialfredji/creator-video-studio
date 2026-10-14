import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Record } from '../../../../kit/talk/idea/Record';

registerRoot(scenePreview('record', Record));
