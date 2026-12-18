import { continueRender, delayRender, staticFile } from 'remotion';

/** Loads the brand fonts once per render tab. All font files are local (no network). */
const faces: Array<[string, string, string, string]> = [
  ['Cormorant Garamond', 'cormorant-garamond-latin-300-normal.woff2', '300', 'normal'],
  ['Cormorant Garamond', 'cormorant-garamond-latin-300-italic.woff2', '300', 'italic'],
  ['Cormorant Garamond', 'cormorant-garamond-latin-400-normal.woff2', '400', 'normal'],
  ['Cormorant Garamond', 'cormorant-garamond-latin-400-italic.woff2', '400', 'italic'],
  ['Cormorant Garamond', 'cormorant-garamond-latin-500-normal.woff2', '500', 'normal'],
  ['Cormorant Garamond', 'cormorant-garamond-latin-500-italic.woff2', '500', 'italic'],
  ['Inter', 'inter-latin-300-normal.woff2', '300', 'normal'],
  ['Inter', 'inter-latin-400-normal.woff2', '400', 'normal'],
  ['Inter', 'inter-latin-500-normal.woff2', '500', 'normal'],
];

let promise: Promise<void> | null = null;
let loaded = false;
/** true once every brand face is loaded (synchronous check) */
export const fontsLoaded = () => loaded;

export const fontsReady = (): Promise<void> => {
  if (promise) return promise;
  const handle = delayRender('Loading brand fonts');
  promise = Promise.all(
    faces.map(([family, file, weight, style]) => {
      const f = new FontFace(family, `url(${staticFile('fonts/' + file)}) format('woff2')`, {
        weight,
        style,
      });
      return f.load().then((loaded) => {
        (document.fonts as unknown as { add: (f: FontFace) => void }).add(loaded);
      });
    }),
  ).then(() => {
    loaded = true;
    continueRender(handle);
  });
  return promise;
};

// Kick off immediately when the bundle loads.
if (typeof window !== 'undefined') fontsReady();

/**
 * Original logo artwork (when brand.logoFile is set) is preloaded here so that the
 * relief/emboss effects can paint it into the shader's height map.
 */
import { brand } from './brand.config';
export let logoImage: HTMLImageElement | null = null;
if (typeof window !== 'undefined' && brand.logoFile) {
  const h = delayRender('Loading logo artwork');
  const img = new Image();
  img.onload = () => {
    logoImage = img;
    continueRender(h);
  };
  img.onerror = () => continueRender(h);
  img.src = staticFile(brand.logoFile);
}
