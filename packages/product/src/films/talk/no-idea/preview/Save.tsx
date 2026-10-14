import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Save } from '../../../../kit/talk/idea/Save';

registerRoot(scenePreview('save', Save));
