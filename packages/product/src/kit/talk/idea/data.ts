/**
 * The facts the "No idea what to post" scenes may put on screen. FROZEN while the
 * scene agents work: read from here, never edit it. Anything a scene draws that
 * is not in this file is either Mustafa's own words (the transcript) or a product
 * label, or it is illustration (and the scene file says so in a comment).
 *
 * Pulled from his workspace "musti" (profile 1) through the Mysocial MCP on 2026-10-12.
 */
import { audience, channels, creator, nextIdea, topPost } from '../../../data/memory';
import { APP, WINNERS } from '../zero/data';

export { audience, channels, creator, nextIdea, topPost, APP, WINNERS };

export type Source = { tool: string; pulled: string; note?: string };
const src = (tool: string, note?: string): Source => ({ tool, pulled: '2026-10-12', note });

/** His Creator Universe: the public posts and creators Mysocial discovered around his topics. */
export const UNIVERSE = {
  creators: 17652,
  posts: 8189,
  /** Posts in his For You feed that beat their own creator's usual views by 3× or more. */
  outliers: 4273,
  /** Some of the topics he researches in the Universe (his own subscriptions), for "my niche". */
  topics: ['high standards', 'self sabotage', 'discernment', 'celibacy', 'wasted time', 'ego death'],
  source: src('universe_status + universe_content minMultiple 3', 'creators 17,652, posts 8,189; For You total 4,273'),
} as const;

/**
 * Real outliers in his niche (relationships), from his Creator Universe: universe_content topic
 * "shes a 10", minMultiple 5 (423 posts), pulled 2026-10-12. `multiple` is views ÷ the creator's own
 * recent median views (creatorMultiple), TRUNCATED to a whole number: show it as "27×". `thumb` is
 * the post's real cover (Mysocial's stored thumbnail, cropped 9:16 to 540×960).
 * THIRD-PARTY POSTS. Mustafa, 2026-10-12: "just add real thumbnails, that would make it much more
 * powerful when identifying outliers" — so their covers show (faces and any words inside the image
 * included). Still never their handle, name or caption, and never their transcript or comment words.
 * Two candidates were left out: one names a person on screen, one shows children at a wedding.
 */
export const OUTLIERS = [
  { platform: 'tiktok', multiple: 27, views: 1041100, usual: 37553, subtopic: 'relationship red flags', thumb: 'talk/idea/outliers/tiktok-7646163606823898399.jpg' },
  { platform: 'tiktok', multiple: 31, views: 941915, usual: 29987, subtopic: 'relationship red flags', thumb: 'talk/idea/outliers/tiktok-7662819577578966285.jpg' },
  { platform: 'instagram', multiple: 90, views: 179579, usual: 1988, subtopic: 'dating standards', thumb: 'talk/idea/outliers/instagram-3791916716175422730.jpg' },
  { platform: 'instagram', multiple: 72, views: 237311, usual: 3278, subtopic: 'relationship red flags', thumb: 'talk/idea/outliers/instagram-3308024445893215769.jpg' },
  { platform: 'tiktok', multiple: 79, views: 896696, usual: 11254, subtopic: 'funny dating memes', thumb: 'talk/idea/outliers/tiktok-7459537301576748330.jpg' },
  { platform: 'tiktok', multiple: 20, views: 175912, usual: 8781, subtopic: 'dating standards', thumb: 'talk/idea/outliers/tiktok-7662186921744977172.jpg' },
  { platform: 'tiktok', multiple: 11, views: 1831432, usual: 162642, subtopic: 'shes a 10', thumb: 'talk/idea/outliers/tiktok-7633258178309917966.jpg' },
  { platform: 'instagram', multiple: 34, views: 251941, usual: 7331, subtopic: 'shes a 10', thumb: 'talk/idea/outliers/instagram-2905394368318799404.jpg' },
] as const;

/**
 * The one he picks: the first OUTLIERS row, a 106-second TikTok in his "relationship red flags"
 * territory (get_universe_post tiktok 7646163606823898399). Same third-party rule as above.
 * Why it fits his audience: its subtopic sits in his territory "firm boundaries and self-respect"
 * (audience.territories); Mysocial scored its account fit 0.63 (don't show that number). Its cover is OUTLIERS[0].thumb.
 */
export const PICKED = {
  platform: 'tiktok',
  views: 1041100,
  usual: 37553,
  multiple: 27,
  likes: 202589,
  comments: 1997,
  saves: 28834,
  shares: 6490,
  durationSeconds: 106,
  subtopic: 'relationship red flags',
  fitsTerritory: 'firm boundaries and self-respect',
  source: src('get_universe_post', 'metrics observed 2026-08-29; creator median 37,553 views over 21 recent posts'),
} as const;

/**
 * The idea that ends up saved: his real next idea (check_if_idea_already_posted, 2026-09-24), shown
 * as the result of this flow, and the hook of Claude's SCRIPT below. The saved idea's card shows only
 * the hook.
 */
export const IDEA = { hook: nextIdea.hook, format: nextIdea.format, duplicateRiskScore: nextIdea.duplicateRiskScore } as const;

/**
 * Claude's reply when he asks it to turn the outlier into his own script: written by Claude (the
 * session that built this film) on 2026-10-12 from the picked post's topic (relationship red flags),
 * his next idea's hook (IDEA.hook), the ask his own commenters repeat most, "Concrete examples of
 * real effort in dating" (find_content_gaps, 2026-09-25: 34 people across 21 posts), and the voice of
 * his posts ("Words are cute. Effort is cuter."). So "Claude generated the idea" is literally true;
 * the exact prompt on screen is staged. Show these lines as the reply; never add lines.
 * NOT saved in his Mysocial (yet): the save on screen is illustrative until he approves a real save.
 */
export const SCRIPT = {
  intro: "Here's a script in your voice, built on what made that video work:",
  hook: IDEA.hook,
  lines: [
    "The rollercoaster: hot one day, gone the next. You call it chemistry. It's anxiety.",
    'Sunday morning: they text back. They show up when they said they would.',
    'Real effort looks small. It remembers your order. It checks you got home.',
  ],
  close: 'Stop calling the drop in your stomach love.',
} as const;

/** The follow-up he sends (his words: "save the idea in Mysocial") and what Claude answers. The tool is the real Mysocial MCP tool. */
export const SAVE = {
  ask: 'Save the idea in Mysocial',
  tool: 'save_content_idea',
  reply: 'Saved to your Ideas in Mysocial.',
} as const;
