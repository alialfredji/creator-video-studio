/**
 * The facts the "Stay consistent" scenes may put on screen. FROZEN while the
 * scene agents work: read from here, never edit it. Anything a scene draws that
 * is not in this file is either Mustafa's own words (the script) or a product
 * label, or it is illustration (and the scene file says so in a comment).
 */
import { audience, channels, commentAsk, hitDna, nextIdea, topPost, wall } from '../../../data/memory';
import { SOURCES } from '../../../films/connect-loop/data';

export { audience, channels, commentAsk, hitDna, nextIdea, topPost, wall, SOURCES };

/**
 * The app as the App Store lists it, looked up 2026-10-11 (itunes.apple.com/lookup?id=1441478610).
 * NOTE: the script says "Mysocial: Social Intelligence", the live listing is
 * "Mysocial: Content Intelligence" (US, SE and GB). The screen shows the listing;
 * if the App Store name changes before the film ships, change it here only.
 */
export const APP = {
  name: 'Mysocial: Content Intelligence',
  /** What a viewer types in the App Store search field. */
  query: 'mysocial',
  developer: 'mysocial',
  /** US storefront, 2026-10-11: 4.6 stars from 185 ratings (SE 4.7 / 35, GB 4.6 / 41). */
  rating: 4.6,
  ratings: 185,
  /** The app's own icon (services/connect-mobile/assets/images/icon.png, 512 px): three gradient dots on near-black. */
  icon: 'talk/zero/app-icon.png',
  id: 1441478610,
} as const;

/**
 * His own posts for the "what worked" scene: Instagram image posts with the
 * multiple of the channel's median views (25,979) each reached, from Hit DNA
 * (get_hit_dna, built 2026-09-21). Images are in public/posts/<key>.jpg.
 * Show a multiple as "52×" (truncate, never round up).
 */
export const WINNERS = hitDna.strands.flatMap((s) => s.evidence.map((e) => ({ ...e, strand: s.name, media: `posts/${e.key}.jpg` })));

/**
 * The scenes' running motif, so the cuts rhyme: the grind is a loop, "tomorrow"
 * resets every counter to 0, and the close turns that 0 into the three dots of
 * the Mysocial mark ("stop starting from zero").
 */
export const MOTIF = { zero: '0' } as const;
