import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Find } from '../../../../kit/talk/idea/Find';

registerRoot(scenePreview('find', Find));
