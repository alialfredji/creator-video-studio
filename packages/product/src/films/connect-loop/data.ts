import type { GlyphName } from '../../lib/BrandGlyph';
import { audience } from '../../data/memory';

/**
 * Connect loop: six sources rail into Mysocial, Mysocial scans their content
 * like a checkout line, and the intelligence rails out to Claude and ChatGPT.
 * 6 s, seamless.
 */
export const FPS = 30;
/** One item through the scanner: 5 frames moving, 5 under the beam. */
export const STEP = 10;
export const FRAMES = 180; // 18 scans = 3 rounds of the 6 item types

export const SOURCES: Array<{ glyph: GlyphName; name: string }> = [
  { glyph: 'instagram', name: 'Instagram' },
  { glyph: 'tiktok', name: 'TikTok' },
  { glyph: 'youtube', name: 'YouTube' },
  { glyph: 'linkedin', name: 'LinkedIn' },
  { glyph: 'threads', name: 'Threads' },
  { glyph: 'substack', name: 'Substack' },
];

export const AIS: Array<{ glyph: GlyphName; name: string }> = [
  { glyph: 'claude', name: 'Claude' },
  { glyph: 'openai', name: 'ChatGPT' },
];

/**
 * What goes over the scanner. Images are Mustafa's own posts from the launch
 * film's assets (public/posts). YouTube and Substack are not his connected
 * accounts, so their long-form video and article are drawn, with no third
 * party's thumbnail or words. The Thread is drawn too (his avatar,
 * text lines): his Threads images crop into unreadable text at card size.
 */
export type Item = { label: string; glyph: GlyphName; media?: string; draw?: 'video' | 'article' | 'thread' };
export const ITEMS: Item[] = [
  { label: 'Reel', glyph: 'instagram', media: 'posts/ig-attachment.jpg' },
  { label: 'Long-form', glyph: 'youtube', draw: 'video' },
  { label: 'Post', glyph: 'linkedin', media: 'posts/li-finalist.jpg' },
  { label: 'Short', glyph: 'tiktok', media: 'posts/tt-rightperson-cover.jpg' },
  { label: 'Article', glyph: 'substack', draw: 'article' },
  { label: 'Thread', glyph: 'threads', draw: 'thread' },
];

/** Counter targets: get_audience, model built 2026-09-21 (src/data/memory.ts). */
export const COUNTS = [
  { value: audience.postsRead, label: 'posts analyzed' },
  { value: audience.commentsRead, label: 'comments analyzed' },
];

/** v1's cycling findings line. Film.tsx no longer uses it; Cinematic.tsx (a parallel cut) does. */
export const FINDINGS = ['Psychographics', 'Your audience', 'Topics that win', 'Hit DNA'];
