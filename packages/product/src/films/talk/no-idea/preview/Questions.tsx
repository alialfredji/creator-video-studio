import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Questions } from '../../../../kit/talk/idea/Questions';

registerRoot(scenePreview('questions', Questions));
