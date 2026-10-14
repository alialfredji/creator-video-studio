import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Notes } from '../../../../kit/talk/machine/Notes';

registerRoot(scenePreview('notes', Notes));
