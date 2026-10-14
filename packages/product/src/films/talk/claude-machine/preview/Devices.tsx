import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Devices } from '../../../../kit/talk/machine/Devices';

registerRoot(scenePreview('devices', Devices));
