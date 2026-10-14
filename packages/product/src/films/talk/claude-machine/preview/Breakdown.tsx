import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Breakdown } from '../../../../kit/talk/machine/Breakdown';

registerRoot(scenePreview('breakdown', Breakdown));
