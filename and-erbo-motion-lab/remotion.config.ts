import { Config } from '@remotion/cli/config';

// Deterministic, offline rendering.
Config.setVideoImageFormat('png');
Config.setChromiumOpenGlRenderer('swiftshader');
Config.setConcurrency(4);
Config.setPixelFormat('yuv420p');
Config.setCodec('h264');
Config.setCrf(12);
// Use a locally installed Chrome Headless Shell when present (no download needed).
if (process.env.REMOTION_BROWSER) Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
