/**
 * The facts the "Claude social media machine" scenes may put on screen. Read from here; anything a scene
 * draws that is not in this file is either Mustafa's own words (the transcript) or a product label, or it
 * is illustration (and the scene file says so in a comment).
 *
 * Cut 2 (2026-10-12): Mustafa wants the example to be real and in the creator niche, not his own
 * relationship content: "use real thumbnails of videos and real stats … more like real talking heads,
 * brand deals or social media or influencer marketing … growing on Instagram … the content creation
 * niche", found with our own search tools, thumbnails downloaded. So the niche videos below are other
 * creators' public TikToks with their real covers, handles and counts (his call; it overrides the
 * anonymous-card rule for this film). Commenters stay anonymous: their words, never their names.
 */
import { audience, channels, creator, topPost } from '../../../data/memory';
import { APP, WINNERS } from '../zero/data';

/** `audience` is his relationship audience (cut 1's inputs): kept exported so nothing breaks, not for cut 2's screens. */
export { audience, channels, creator, topPost, APP, WINNERS };

export type Source = { tool: string; pulled: string; note?: string };
const src = (tool: string, note?: string): Source => ({ tool, pulled: '2026-10-12', note });

/**
 * The Mysocial MCP as Claude connects it: a custom connector (Claude › Settings › Connectors ›
 * "Add custom connector": a Name and a "Remote MCP server URL", then Connect, which signs in to
 * Mysocial with OAuth). On screen the URL is shown without the scheme.
 */
export const CONNECTOR = {
  name: 'Mysocial',
  url: 'https://app.mysocial.io/mcp',
  shown: 'app.mysocial.io/mcp',
  source: { tool: 'plugins/mysocial-intelligence/.mcp.json', pulled: '2026-10-12' } as Source,
} as const;

/**
 * The Mysocial tool Claude calls on a video link: one call returns the transcript, the top comments,
 * the metrics and the comparison with that creator's usual posts (services/connect-api
 * feature-mcp/tools/transcribe-video-url.tool.js, title "Inspect Post URL"). In Claude's chat a tool call
 * shows as the connector and the tool: "Mysocial" · `transcribe_video_url`.
 */
export const TOOL = { connector: 'Mysocial', name: 'transcribe_video_url', title: 'Inspect Post URL' } as const;

/**
 * "A video from your niche": a real TikTok in the creator niche, inspected through that tool on
 * 2026-10-12 (transcribe_video_url, save false; metrics observed 02:15 UTC). Mysocial already holds this
 * creator, so the comparison is the product's own: her median over her 23 most recent posts is 2,259
 * views (baseline built 2026-08-28), and this video has 115,949: 51.3×, shown TRUNCATED as "51×".
 */
export const VIDEO = {
  platform: 'tiktok',
  handle: '@leland.d',
  url: 'https://www.tiktok.com/@leland.d/video/7672169550200261919',
  /** The cover's own title text (burned into the thumbnail). */
  title: 'how I get consistent paid brand deals with 6k',
  thumb: 'talk/machine/niche/hero.jpg',
  views: 115949,
  viewsLabel: '115.9K',
  likes: 11936,
  comments: 527,
  shares: 557,
  saves: 4330,
  durationSeconds: 49,
  /** "That creator's usual posts": her median views over her 23 most recent posts (Mysocial's stored baseline). */
  usual: 2259,
  recentPosts: 23,
  /** views ÷ usual = 51.33, TRUNCATED: show it as "51×", never "52×". */
  multiple: 51,
  source: src('transcribe_video_url', 'comparison: creator_median 2,259 over 23 recent posts, multiple 51.328'),
} as const;

/**
 * Her transcript, verbatim from the tool (spoken words, audio). Show it as Claude writing it out; a beat
 * of 1.3 s shows only the start, so the first lines matter most.
 */
export const TRANSCRIPT =
  "I've been getting one to two paid brand deals a month consistently as a super, super, super small content creator. And I didn't even realize that this was possible. So here are a couple tips that I think have helped me actually land these deals. Use hidden SEOs. Brand search TikTok using keywords. So what I do is I put a ton of keywords related to the video. I make them super small as text on screen. I move them off screen so you can't see them, but they are working hard for you.";

/** Her top comments by likes, verbatim from the tool. Commenters' handles are NOT shown (words only). */
export const COMMENTS = [
  { text: 'Hidden SEOs are the best!!', likes: 197 },
  { text: 'I wish there was a way to do the hidden SEOs without the black bar showing up at the top of the video!! 😫😫', likes: 48 },
  { text: 'can you talk about how to know if an email/DM is real?? i feel like i get so much spam that i don’t even know what a real brand reach out is like', likes: 18 },
  { text: 'Does it matter if the SEOs are added when you edit in CapCut versus adding them on TikTok right before posting?', likes: 13 },
  { text: 'These are super helpful thank you!!', likes: 12 },
  { text: 'Love these tips thank you!!!', likes: 10 },
] as const;

/**
 * More real videos from the creator niche, for a feed of "videos from your niche": TikTok search
 * (search_tiktok: "how to get brand deals content creator", "how to grow on instagram 2026",
 * "influencer marketing tips creators"), covers downloaded from TikTok's public oEmbed. Views are the
 * counts the search returned, as TikTok shows them.
 */
export const NICHE = [
  { platform: 'tiktok', handle: '@kristeenagreen', thumb: 'talk/machine/niche/kristeena.jpg', title: 'HOW TO GET PR FROM BRANDS', views: 264900, viewsLabel: '264.9K' },
  { platform: 'tiktok', handle: '@_milaholmes_', thumb: 'talk/machine/niche/mila.jpg', title: 'the business side of influencer marketing', views: 585100, viewsLabel: '585.1K' },
  { platform: 'tiktok', handle: '@bran__flakezz', thumb: 'talk/machine/niche/bran.jpg', title: 'how I get paid as an influencer', views: 102100, viewsLabel: '102.1K' },
  { platform: 'tiktok', handle: '@kitmedialab', thumb: 'talk/machine/niche/kit.jpg', title: '2026 Instagram algorithm updates', views: 92800, viewsLabel: '92.8K' },
  { platform: 'tiktok', handle: '@raya.pitches', thumb: 'talk/machine/niche/raya.jpg', title: 'How to land paid brand deals', views: 84600, viewsLabel: '84.6K' },
  { platform: 'tiktok', handle: '@vicky.owens', thumb: 'talk/machine/niche/vicky.jpg', title: 'EXACTLY how Instagram works in July 2026', views: 82200, viewsLabel: '82.2K' },
  { platform: 'tiktok', handle: '@danielllestrada', thumb: 'talk/machine/niche/danielle.jpg', title: 'Content creator tips you need to know', views: 72800, viewsLabel: '72.8K' },
  { platform: 'tiktok', handle: '@themekhicarter', thumb: 'talk/machine/niche/mekhi.jpg', title: 'How to get Brand Deals', views: 56700, viewsLabel: '56.7K' },
] as const;
export const NICHE_SOURCE = src('search_tiktok + TikTok oEmbed', 'three searches in the creator niche, 2026-10-12');

/**
 * What he gives Claude: an audience, a product and a voice, as his Brand Studio holds them, in the
 * creator niche.
 * - audience: who Mysocial is for, from its Brand Studio product card ("Creators, experts and
 *   founder-led brands …", list_brand_products, MySocial product).
 * - product: that product card (name "Mysocial", tagline verbatim). His other product card ("Elite
 *   Standards") is NOT launched: never show it.
 * - voice: his Brand Studio identity holds 42 source documents; these are titles of some that define how
 *   he writes and speaks (get_brand_identity, document names tidied into words).
 */
export const BRAND = {
  identity: 'Mustafa Alfredji',
  documents: 42,
  voiceDocs: ['Communication style & tone', 'Conversational script style', 'Hooks strategy', 'Power words', 'Poetic impact', 'Visual sentences'],
  audience: 'Creators, experts and founder-led brands',
  product: { name: 'Mysocial', tagline: 'Your social content and audience, understood by your AI.' },
  source: src('get_brand_identity + list_brand_products', 'identity 538d86e4; product card bf734907'),
} as const;

/**
 * The idea that ends up written and saved: a real idea in his Mysocial (list_content_ideas, idea 1392,
 * ai_generated, planned for 2026-10-05), in the creator niche. ILLUSTRATIVE as the output of this flow
 * (it was not written from VIDEO); say so in a comment. Show only `IDEA.hook` as text, never invent more.
 */
export const IDEA = { hook: 'Before you write your next LinkedIn post, look at the ones that started conversations.', format: 'talking head' } as const;
