/**
 * His posts for cut 2 (the fly-through and the scan wall), each one looked at (2026-10-12). Only his own
 * work from public/posts: Instagram cards, his TikTok covers (only him), Threads, and LinkedIn, drawn in
 * its own chrome (the text post verbatim, and the finalist photo with his co-founder).
 *
 * Left out: ig-hardtofool (a numeral: "She's a 10"), ig-facecard (a grammar slip), tt-rightperson (a blue
 * sky: the dot is the only blue).
 */
export type Kind = 'image' | 'li-text' | 'li-photo' | 'threads-text';
export type Vendor = 'instagram' | 'tiktok' | 'threads' | 'linkedin';

/** A post as the card draws it: its world size in px (the scene scales it). */
export type CardPost = { key: string; kind: Kind; vendor: Vendor; w: number; h: number };

const ig = (name: string): CardPost => ({ key: `ig-${name}`, kind: 'image', vendor: 'instagram', w: 460, h: 460 / (3 / 4) });
const post = (key: string, kind: Kind, vendor: Vendor, w: number, aspect: number): CardPost => ({ key, kind, vendor, w, h: w / aspect });

export const POOL: CardPost[] = [
  ig('effort'),
  post('li-artist', 'li-text', 'linkedin', 760, 760 / 330),
  ig('butterflies'),
  post('tt-beautiful', 'image', 'tiktok', 460, 3 / 4),
  ig('rude'),
  post('threads-database', 'image', 'threads', 460, 880 / 1168),
  ig('attachment'),
  post('li-finalist', 'li-photo', 'linkedin', 860, 860 / 800),
  ig('grocery'),
  post('tt-selfcontrol', 'image', 'tiktok', 380, 576 / 1024),
  ig('cold'),
  post('threads-deepsleep', 'threads-text', 'threads', 640, 640 / 300),
  ig('empathy'),
  post('threads-effort', 'image', 'threads', 640, 1576 / 998),
  ig('jealous'),
  post('tt-loneliest', 'image', 'tiktok', 380, 576 / 1024),
  ig('pattern'),
  ig('save'),
  post('threads-sharp', 'image', 'threads', 900, 2048 / 682),
  ig('secure'),
  ig('divinely'),
  ig('privacy'),
  ig('pray'),
  ig('fightback'),
  ig('deepsleep'),
  ig('nervous'),
];

/** A deterministic 0..1 hash (layout only). */
export const hash01 = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000003) / 1000003;
};

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** t mapped from [a, b] to [0, 1], clamped. */
export const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t: number) => t * t * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
