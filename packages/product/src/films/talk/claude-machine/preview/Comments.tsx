import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Comments } from '../../../../kit/talk/machine/Comments';

registerRoot(scenePreview('comments', Comments));
