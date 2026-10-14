/**
 * Remotion CLI configuration (studio + render; not read by the SSR APIs).
 */
import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
Config.setCodec('h264');
Config.setPixelFormat('yuv420p');

// Each worker is a full Chrome tab. At 4, page setup intermittently failed
// ("Visited index.html but got no response"); 2 has rendered reliably.
Config.setConcurrency(2);
