/**
 * BR Sonoma, imported straight from the website's tracked copy
 * (assets/fonts/br-sonoma). Remotion's bundler emits imported
 * font files as assets, so the film shares one source of truth with the site
 * instead of carrying a duplicate — see packages/assets/README.md for why
 * duplicated assets are a bug in this repo.
 *
 * Loaded behind delayRender: headless Chrome does not wait for webfonts, and a
 * frame captured before the font resolves bakes the fallback face in forever.
 */
import { continueRender, delayRender } from 'remotion';
import regular from '../assets/fonts/br-sonoma/BRSonoma-Regular.woff2';
import medium from '../assets/fonts/br-sonoma/BRSonoma-Medium.woff2';
import semibold from '../assets/fonts/br-sonoma/BRSonoma-SemiBold.woff2';
import bold from '../assets/fonts/br-sonoma/BRSonoma-Bold.woff2';
import black from '../assets/fonts/br-sonoma/BRSonoma-Black.woff2';

const WEIGHTS: Array<[url: string, weight: string]> = [
  [regular, '400'],
  [medium, '500'],
  [semibold, '600'],
  [bold, '700'],
  [black, '900'],
];

let loaded: Promise<void> | null = null;

export const loadMySocialFonts = (): Promise<void> => {
  if (loaded) return loaded;
  const handle = delayRender('Loading BR Sonoma');
  loaded = Promise.all(
    WEIGHTS.map(async ([url, weight]) => {
      const face = new FontFace('BR Sonoma', `url(${url}) format('woff2')`, { weight });
      await face.load();
      document.fonts.add(face);
    }),
  )
    .then(() => continueRender(handle))
    .catch((err) => {
      continueRender(handle);
      throw new Error(`BR Sonoma failed to load from assets/fonts: ${String(err)}`);
    });
  return loaded;
};
