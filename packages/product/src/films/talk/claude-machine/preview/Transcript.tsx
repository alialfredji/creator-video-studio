import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Transcript } from '../../../../kit/talk/machine/Transcript';

registerRoot(scenePreview('transcript', Transcript));
