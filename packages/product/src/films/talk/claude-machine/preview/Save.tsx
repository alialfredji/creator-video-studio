import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Save } from '../../../../kit/talk/machine/Save';

registerRoot(scenePreview('save', Save));
