import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Version } from '../../../../kit/talk/machine/Version';

registerRoot(scenePreview('version', Version));
