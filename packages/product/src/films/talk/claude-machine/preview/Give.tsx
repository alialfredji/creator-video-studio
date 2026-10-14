import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Give } from '../../../../kit/talk/machine/Give';

registerRoot(scenePreview('give', Give));
