/**
 * Everything the launch film states about Mustafa, from his own Mysocial
 * content memory (workspace "musti", profile 1). Nothing here is invented:
 * each fact names the MCP tool it came from and when it was pulled, so a
 * number on screen can be traced back and refreshed.
 *
 * Refresh by re-running the named tool and updating the value. Media for the
 * posts is pulled by scripts/pull-assets.mjs into public/posts/.
 */
export type Source = { tool: string; pulled: string; note?: string };

const PULLED = '2026-09-24';
const src = (tool: string, note?: string): Source => ({ tool, pulled: PULLED, note });

export const creator = {
  name: 'Mustafa Alfredji',
  /** On-screen headline in LinkedIn chrome. Mysocial co-founder (LinkedIn post p_JL42WguNG8SKWV7u0_AT). */
  headline: 'Co-founder, Mysocial',
  avatar: 'posts/avatar.jpg',
} as const;

/** The four channels connected in his workspace. YouTube is NOT connected. */
export const channels = [
  { vendor: 'instagram', name: 'Instagram', handle: '@mustafaalfredji', followers: 34261 },
  { vendor: 'tiktok', name: 'TikTok', handle: '@memusti', followers: 19595 },
  { vendor: 'threads', name: 'Threads', handle: '@mustafaalfredji', followers: 4860 },
  { vendor: 'linkedin', name: 'LinkedIn', handle: 'Mustafa Alfredji', followers: 2711 },
] as const;
export const channelsSource = src('list_channels', 'follower counts as of the 2026-09-23 sync');

/** What the audience model was built from, and what it says. */
export const audience = {
  postsRead: 3786,
  commentsRead: 13930,
  /** The channel-level segment, confidence "high". */
  segment: 'Self-aware high-standard realists',
  /** Territory labels of two of his segments — what he writes about. */
  territories: ['peaceful romantic relationships', 'firm boundaries and self-respect'],
  source: src('get_audience', 'include segments; model built 2026-09-21'),
} as const;

/**
 * His top post, per Mysocial: #1 from get_top_performing_posts_with_patterns
 * (sortBy top = percentile within its own channel, range last_90_days).
 * By raw views the 2026-05-17 reel "Attractive is common. Self-control is
 * elite." (3,682,124) is bigger, but it is outside the 90-day window — so the
 * film says "top post · last 90 days", never "best post ever".
 */
export const topPost = {
  vendor: 'instagram',
  postId: '18266702299306576',
  publishedAt: '2026-08-31',
  caption: 'Words are cute. Effort is cuter.',
  views: 2164673,
  source: src('get_top_performing_posts_with_patterns'),
} as const;

/**
 * His Hit DNA for Instagram images (report built 2026-09-21): the three
 * strands, names verbatim, each with its evidence posts and the multiple of
 * the channel's median views (25,979) each one reached. Evidence `key`s are
 * files pulled into public/posts/.
 */
export const hitDna = {
  vendor: 'instagram',
  format: 'images',
  hits: 13,
  medianViews: 25979,
  strands: [
    {
      name: 'Nervous System Safety vs. Chaotic Romance',
      hits: 3,
      evidence: [
        { key: 'ig-butterflies', hook: 'She doesn’t need butterflies. She needs her nervous system to relax.', multiple: 52.73 },
        { key: 'ig-grocery', hook: 'Marry the person who makes a grocery run feel like a date.', multiple: 37.04 },
        { key: 'ig-deepsleep', hook: 'The right person doesn’t give you butterflies. They give you deep sleep.', multiple: 11.8 },
      ],
    },
    {
      name: 'Pattern Recognition as Strategic Armor',
      hits: 3,
      evidence: [
        { key: 'ig-pattern', hook: 'A woman with pattern recognition will let you lie once.', multiple: 16.08 },
        { key: 'ig-cold', hook: 'People kept calling her cold…', multiple: 15 },
        { key: 'ig-hardtofool', hook: 'She’s a 10, but her favorite hobby is losing interest…', multiple: 3.58 },
      ],
    },
    {
      name: 'Spiritual Retaliation & Divine Protection',
      hits: 3,
      evidence: [
        { key: 'ig-pray', hook: 'Imagine betraying someone who was privately asking God to bless you.', multiple: 12.01 },
        { key: 'ig-fightback', hook: 'Be careful with a woman who doesn’t fight back.', multiple: 6.12 },
        { key: 'ig-divinely', hook: 'Divinely protected people don’t need revenge.', multiple: 2.15 },
      ],
    },
  ],
  source: src('get_hit_dna', 'vendor instagram, format images, built 2026-09-21'),
} as const;

/**
 * What the chat scene's answer recommends: a new post in his strongest strand
 * (hitDna.strands[0]), in the format all three of its hits used.
 * check_if_idea_already_posted: duplicateRiskScore 37, recommendation "safe_to_post".
 */
export const nextIdea = {
  hook: 'Some people feel like a rollercoaster. The right one feels like a Sunday morning.',
  format: 'text card',
  duplicateRiskScore: 37,
  source: src('check_if_idea_already_posted'),
} as const;

/**
 * The wall the scan scene sweeps: his real posts across every connected channel.
 * `aspect` is the stored media's width / height. Views are each post's own
 * (search_posts detail:full, top by views per channel/format; read_post_brief for
 * the TikToks). LinkedIn reports no views, so its tile shows reactions.
 */
export type WallTile = {
  key: string;
  vendor: (typeof channels)[number]['vendor'];
  aspect: number;
  media?: string;
  text?: string;
  views?: number;
  reactions?: number;
};
const ig = (key: string, views: number, aspect = 3 / 4): WallTile => ({ key, vendor: 'instagram', aspect, media: `posts/${key}.jpg`, views });
const tt = (key: string, views: number, media = `posts/${key}-cover.jpg`, aspect = 9 / 16): WallTile => ({ key, vendor: 'tiktok', aspect, media, views });

export const wall: Record<string, WallTile> = {
  'ig-effort': ig('ig-effort', 2164673),
  'ig-butterflies': ig('ig-butterflies', 1370776),
  'ig-grocery': ig('ig-grocery', 1081304),
  'ig-pattern': ig('ig-pattern', 417794),
  'ig-cold': ig('ig-cold', 395275),
  'ig-pray': ig('ig-pray', 313147),
  'ig-deepsleep': ig('ig-deepsleep', 307689),
  'ig-rude': ig('ig-rude', 280043),
  'ig-facecard': ig('ig-facecard', 220795),
  'ig-empathy': ig('ig-empathy', 206039),
  'ig-nervous': ig('ig-nervous', 186229),
  'ig-save': ig('ig-save', 173497),
  'ig-fightback': ig('ig-fightback', 160961),
  'ig-jealous': ig('ig-jealous', 98169),
  'ig-hardtofool': ig('ig-hardtofool', 92993),
  'ig-privacy': ig('ig-privacy', 72391),
  'ig-secure': ig('ig-secure', 64253),
  'ig-attachment': ig('ig-attachment', 4844),
  'threads-effort': { key: 'threads-effort', vendor: 'threads', aspect: 1576 / 998, media: 'posts/threads-effort.jpg', views: 1554201 },
  'threads-database': { key: 'threads-database', vendor: 'threads', aspect: 880 / 1168, media: 'posts/threads-database.jpg', views: 22322 },
  'threads-deepsleep': {
    key: 'threads-deepsleep',
    vendor: 'threads',
    aspect: 300 / 250,
    text: 'The right person doesn’t give you butterflies.\nThey give you deep sleep.',
    views: 1176422,
  },
  /** His top LinkedIn post by likes (p100 on channel, 24.78x channel avg): the Startup Of The Year finalist photo with co-founder Ali Alfredji. */
  'li-finalist': { key: 'li-finalist', vendor: 'linkedin', aspect: 1179 / 786, media: 'posts/li-finalist.jpg', reactions: 131 },
  'li-artist': {
    key: 'li-artist',
    vendor: 'linkedin',
    aspect: 300 / 250,
    text: 'AI doesn’t make everyone an artist.\nBut using AI doesn’t make you not an artist either.',
    reactions: 32,
  },
  'tt-selfcontrol': tt('tt-selfcontrol', 805686),
  'tt-rightperson': tt('tt-rightperson', 1225),
  'tt-loneliest': tt('tt-loneliest', 541),
  'tt-beautiful': tt('tt-beautiful', 1343, 'posts/tt-beautiful.jpg', 3 / 4),
};
export const wallSource = src('search_posts', 'detail full; LinkedIn text = post 7493626620793053184, shown without its third-party screenshot');

/**
 * What Mysocial extracted from four of those posts — shown as the scan passes
 * them. Each value is verbatim from that post's saved analysis:
 * hook / viralPattern / psychology entryState → exitState (read_post_brief,
 * detail full) and the TikTok's own transcript (read_post_transcript).
 */
export type Extracted = { label: 'Hook' | 'Transcript' | 'Pattern' | 'Emotion'; value: string };
export const extracted: Record<string, Extracted[]> = {
  'tt-selfcontrol': [
    { label: 'Transcript', value: '“…being desired and still being selective…”' },
    { label: 'Emotion', value: 'seeking validation → grounded pride' },
  ],
  'ig-effort': [
    { label: 'Pattern', value: 'Relatable Pain Point + Universal Visual Metaphor' },
    { label: 'Emotion', value: 'feeling breadcrumbed → validated humor' },
  ],
  'threads-database': [
    { label: 'Hook', value: 'You prepared one story. Unfortunately, she has a database.' },
    { label: 'Emotion', value: 'casual browsing → amused agreement' },
  ],
  'li-finalist': [
    { label: 'Emotion', value: 'passive networking → inspired and supportive' },
    { label: 'Pattern', value: 'High-status milestone + unvarnished personal celebration + public gratitude.' },
  ],
};
export const extractedSource = src('read_post_brief', 'refs p_L8J5F_gcLezvnwhdaiwW, p_P7c7b6Mtx6Zi8wUsR7Xd, p_6N7Q3gkMaMtEKq4t6xbA, p_JL42WguNG8SKWV7u0_AT');

/**
 * His best LinkedIn post, shown in LinkedIn's own post chrome in the Found
 * frame (read_post_brief detail full, ref p_JL42WguNG8SKWV7u0_AT, 2024-01-17):
 * 4,070 impressions, 131 likes, 51 comments, 22.9x his channel median. The
 * caption also thanks his co-founder by name; the film shows only the hook.
 */
export const linkedinTopPost = {
  key: 'li-finalist',
  hook: 'Mysocial is a finalist in the category ”Startup Of The Year” at Malmö Näringslivs Gala.',
  publishedAt: '2024-01-17',
  impressions: 4070,
  likes: 131,
  comments: 51,
  source: src('read_post_brief', 'ref p_JL42WguNG8SKWV7u0_AT, detail full'),
} as const;

/** Instagram follower count per day, 2026-08-25 → 2026-09-23 (get_channel_analytics, channelId 1, days 28). */
export const instagramFollowersSeries = [
  32083, 32164, 32387, 32478, 32597, 32615, 32850, 32944, 33222, 33277, 33471, 33582, 33749, 33782, 33836, 33848, 33858,
  33944, 33969, 34042, 34102, 34125, 34139, 34164, 34185, 34224, 34261,
];

/**
 * His Instagram followers over the year, one point per stored snapshot, from
 * 2025-10-03 to 2026-09-23 (get_channel_analytics, channelId 1, days 365,
 * pulled 2026-09-25). It ends on the 2026-09-23 sync so it agrees with the
 * follower counts in `channels`. The store has no snapshots from 2025-11-21
 * to 2026-02-10 or from 2026-04-03 to 2026-05-30, so a chart plotted by date
 * draws straight across those gaps. The Oct–Apr stretch is flat
 * (8,166 → 8,089), so four of its points stand for it.
 */
export const instagramFollowersYear = {
  handle: '@mustafaalfredji',
  points: [
    ['2025-10-03', 8166], ['2025-11-21', 8139], ['2026-02-10', 8113], ['2026-04-03', 8089],
    ['2026-05-30', 19055], ['2026-06-03', 19578], ['2026-06-04', 19703], ['2026-06-06', 19865], ['2026-06-08', 20361],
    ['2026-06-09', 20508], ['2026-06-11', 20649], ['2026-06-12', 20751], ['2026-06-13', 20895], ['2026-06-16', 21421],
    ['2026-06-17', 21460], ['2026-06-18', 21744], ['2026-07-02', 23073], ['2026-07-03', 23244], ['2026-07-04', 23626],
    ['2026-07-05', 24283], ['2026-07-08', 24968], ['2026-07-09', 25801], ['2026-07-10', 26159], ['2026-07-14', 27184],
    ['2026-07-19', 28211], ['2026-07-21', 28613], ['2026-07-26', 29278], ['2026-08-03', 29961], ['2026-08-04', 30128],
    ['2026-08-05', 30507], ['2026-08-07', 30685], ['2026-08-08', 30814], ['2026-08-09', 30910], ['2026-08-11', 31015],
    ['2026-08-14', 31102], ['2026-08-16', 31248], ['2026-08-17', 31368], ['2026-08-18', 31452], ['2026-08-19', 31466],
    ['2026-08-20', 31517], ['2026-08-22', 31657], ['2026-08-23', 31869], ['2026-08-25', 32083], ['2026-08-26', 32164],
    ['2026-08-27', 32387], ['2026-08-28', 32478], ['2026-08-29', 32597], ['2026-08-30', 32615], ['2026-08-31', 32850],
    ['2026-09-01', 32944], ['2026-09-03', 33222], ['2026-09-04', 33277], ['2026-09-05', 33471], ['2026-09-07', 33582],
    ['2026-09-08', 33749], ['2026-09-10', 33782], ['2026-09-11', 33836], ['2026-09-12', 33848], ['2026-09-13', 33858],
    ['2026-09-14', 33944], ['2026-09-15', 33969], ['2026-09-16', 34042], ['2026-09-17', 34102], ['2026-09-18', 34125],
    ['2026-09-19', 34139], ['2026-09-20', 34164], ['2026-09-21', 34185], ['2026-09-22', 34224], ['2026-09-23', 34261],
  ] as Array<[string, number]>,
  /** Every account together, 2026-09-24 (the same pull): 61,577 followers, +43,266 in the tool's 365-day window. Not on screen. */
  combined: { followers: 61577, growth: 43266 },
  source: { tool: 'get_channel_analytics', pulled: '2026-09-25', note: 'channelId 1 (instagram), days 365; ends at the 2026-09-23 snapshot' } as Source,
};

/**
 * The images that travel: his three most-shared Instagram images, most shared
 * first (search_posts ranking top, metric shares, pulled 2026-09-25; the top
 * eight posts across every format run down to 24,614 shares, so no image
 * above 28,184 is missing), each with Mysocial's read of why it works
 * (read_post_brief `mechanism`, verbatim).
 */
export const imagesThatTravel = {
  posts: [
    { key: 'ig-effort', ref: 'p_P7c7b6Mtx6Zi8wUsR7Xd', shares: 59762, read: 'Relatable Pain Point + Universal Visual Metaphor' },
    { key: 'ig-grocery', ref: 'p_AtrtdWqtQQ_oWPt8qjek', shares: 43653, read: 'Contrasting a high-intensity ideal (vacations, big dates) with an unavoidable low-intensity reality (errands, routines) to reframe true value.' },
    { key: 'ig-butterflies', ref: 'p_KfiaNHPLj_vVHp0e2tFh', shares: 28184, read: 'Popular Trope vs. Somatic Reality Reframe' },
  ],
  source: { tool: 'search_posts + read_post_brief', pulled: '2026-09-25', note: 'ranking top, metric shares; mechanism per post ref' } as Source,
};

/**
 * Why his LinkedIn finalist post worked, as Mysocial read it
 * (read_post_brief p_JL42WguNG8SKWV7u0_AT, detail full, pulled 2026-09-25):
 * the viral pattern (Mustafa's "humble bragging"), and the audience psychology
 * it met, verbatim.
 */
export const linkedinPsychology = {
  pattern: 'High-status milestone + unvarnished personal celebration + public gratitude.',
  hiddenWound: 'Cynicism toward overly polished corporate announcements.',
  hiddenDesire: 'To see authentic, approachable founders succeed.',
  /** The word in the hook that carries it (psychology.travelWord). */
  travelWord: 'finalist',
  /** The feeling it gave (psychology.emotionalDriver). */
  emotionalDriver: 'Vicarious excitement and pride',
  /** What the audience is tired of, the pattern it rejected (psychology.rejectedPattern). */
  rejectedPattern: 'Stiff corporate press releases',
  source: { tool: 'read_post_brief', pulled: '2026-09-25', note: 'ref p_JL42WguNG8SKWV7u0_AT, detail full, analysis.psychology' } as Source,
};

/** Measured Instagram audience, last 28 days (get_audience include demographics). */
export const instagramDemographics = {
  gender: { women: 60.13, men: 17.5, other: 22.37 },
  /** Top three countries by share of audience. */
  countries: [
    { code: 'US', name: 'United States', pct: 26.06 },
    { code: 'IN', name: 'India', pct: 11 },
    { code: 'SE', name: 'Sweden', pct: 9.97 },
  ],
  womenPct: 60.13,
  topAge: { range: '25–34', pct: 38.4 },
  topCountry: { name: 'US', pct: 26.06 },
  source: src('get_audience', 'measured, instagram, days 28'),
} as const;

/** The top post's likes (topPost: "Words are cute. Effort is cuter.", tile ig-effort): the power-up's likes and the grow scene's. */
export const topPostLikes = 282881;

/**
 * His topic map: keywords weighted by how far their posts beat his own
 * baseline (views multiple). map_topics, built 2026-09-21 from 3,883 posts,
 * 2,368 keywords in 23 clusters. Only keywords with 8+ posts behind them —
 * the extremes (915×, 899×…) rest on one or two posts and would mislead.
 * Six that move people, four that sit at his average.
 */
export const topicMap = {
  posts: 3883,
  keywords: 2368,
  words: [
    { label: 'divinely protected', weight: 130.75, posts: 8 },
    { label: 'she’s a 10', weight: 84.95, posts: 9 },
    { label: 'effort', weight: 54.75, posts: 34 },
    { label: 'karma', weight: 43.14, posts: 28 },
    { label: 'secure woman', weight: 32.78, posts: 26 },
    { label: 'emotional safety', weight: 21.48, posts: 118 },
    { label: 'burnout', weight: 1.29, posts: 58 },
    { label: 'attachment', weight: 1.25, posts: 40 },
    { label: 'calm', weight: 1.25, posts: 12 },
    { label: 'people pleasing', weight: 1.1, posts: 30 },
  ],
  /** The pair the scene calls out: near-synonyms, 21.48 / 1.25 ≈ 17×. */
  pair: { moves: 'emotional safety', flat: 'calm', apart: 17 },
  source: src('map_topics', 'global, default sort = views multiple, keywords with posts >= 8; built 2026-09-21'),
};

/**
 * Content World (map_content_clusters, lens smart, posts with 20K+ views:
 * 283 posts in 29 groups; read_content_cluster for membership). Three real
 * groups, every post in them with platform, format, hook and views. `media`
 * where we pulled the image; otherwise the card shows its hook as the cover,
 * as the product does when a post has no thumbnail.
 */
export type WorldPost = { vendor: 'instagram' | 'threads' | 'tiktok'; format: 'text' | 'image' | 'video'; hook: string; views: number; media?: string };
const T = (hook: string, views: number): WorldPost => ({ vendor: 'threads', format: 'text', hook, views });
const TI = (hook: string, views: number): WorldPost => ({ vendor: 'threads', format: 'image', hook, views });
const I = (hook: string, views: number, media?: string): WorldPost => ({ vendor: 'instagram', format: 'image', hook, views, media });
const IR = (hook: string, views: number): WorldPost => ({ vendor: 'instagram', format: 'video', hook, views });
const TT = (hook: string, views: number): WorldPost => ({ vendor: 'tiktok', format: 'video', hook, views });

export const contentWorld = {
  groups: [
    {
      label: 'peaceful romantic relationships',
      posts: [
        T('The right person doesn’t give you butterflies.', 1176422),
        T('She doesn’t need butterflies.', 366448),
        I('She doesn’t need butterflies. She needs her nervous system to relax.', 1370776, 'posts/ig-butterflies.jpg'),
        T('Butterflies are adrenaline.', 50042),
        TI('The right person doesn’t give you butterflies. They give you deep sleep.', 30769),
        I('The right person doesn’t give you butterflies. They give you deep sleep.', 307689, 'posts/ig-deepsleep.jpg'),
        I('The right connection will not cost you your nervous system.', 186229, 'posts/ig-nervous.jpg'),
        IR('When you meet the love of your life, how will you know?', 25402),
      ],
    },
    {
      label: 'pattern recognition and intuition',
      posts: [
        T('She’s a 10, but her favorite hobby is losing interest when the pattern gets weird.', 345495),
        T('A woman with pattern recognition will let you lie once.', 318104),
        T('You can’t gaslight a woman who remembers the pattern better than you remember the lie.', 114011),
        T('A woman with a good memory will let you lie once.', 91839),
        T('You can’t manipulate a woman with elite pattern recognition.', 85477),
        T('A kind woman with pattern recognition is dangerous.', 56377),
        T('She has a soft heart.', 52806),
        T('Pattern recognition is what happens when a soft heart finally starts taking notes.', 34677),
        T('A lover girl with boundaries is a terrible woman to take for granted.', 29758),
        I('A woman with pattern recognition will let you lie once.', 417794, 'posts/ig-pattern.jpg'),
        { ...TI('You prepared one story. Unfortunately, she has a database.', 22322), media: 'posts/threads-database.jpg' },
        TT('You can tell when a woman is done.', 46515),
        TT('You can’t manipulate a woman with elite pattern recognition.', 35961),
        IR('You can tell when a woman is done.', 109008),
        IR('You can’t manipulate a woman with elite pattern recognition.', 104878),
        I('She’s a 10, but her favorite hobby is losing interest when the pattern gets weird.', 92993, 'posts/ig-hardtofool.jpg'),
        IR('A woman with pattern recognition will let you lie once, mostly for research purposes.', 77940),
        IR('Intuitive women are not dramatic, they’re early.', 45237),
        IR('Trying to manipulate a woman with ELITE pattern recognition…', 40112),
        IR('What is not meant for you will keep disappointing you.', 31349),
        IR('She’s a 10, but once she sees the pattern. You’re finished.', 24859),
        IR('When you see through someone’s mask, they start hating you.', 24093),
        I('She’s a 10, but once she sees the pattern, you’re finished.', 20532),
      ],
    },
    {
      label: 'divine protection and redirection',
      posts: [
        TT('Some women are so divinely protected… when you hurt them, God handles it.', 2421202),
        T('Be careful with a woman who doesn’t fight back.', 277885),
        IR('Some women are so divinely protected that when you hurt them, God comes in and handles it.', 1938814),
        TT('Disrespect women long enough and life starts disrespecting you back.', 169528),
        TI('Be careful with a woman who doesn’t fight back. She’s not weak. She handed you to God.', 53453),
        T('Good people don’t need revenge.', 22738),
        TT('You didn’t get away with hurting her. God just hasn’t answered yet.', 66644),
        T('She’s so divinely protected.', 21281),
        TT('The most divinely protected women usually have these five traits.', 30913),
        IR('The most divinely protected women usually have these five traits.', 171950),
        I('Be careful with a woman who doesn’t fight back. She’s not weak. She handed you to God.', 160961, 'posts/ig-fightback.jpg'),
        IR('You didn’t get away with hurting her, god just hasn’t answered yet.', 113186),
        IR('Disrespect women long enough and life starts disrespecting you back.', 98590),
        I('Divinely protected people don’t need revenge.', 56047, 'posts/ig-divinely.jpg'),
      ],
    },
  ],
  /** read_content_cluster relatedClusters: peaceful ↔ pattern, pattern ↔ divine. */
  related: [
    [0, 1],
    [1, 2],
  ] as Array<[number, number]>,
  source: src('map_content_clusters', 'lens smart, minViews 20000; memberships via read_content_cluster'),
};

/**
 * The content-gap answer: get_topics absentFromChannel tiktok, covered, 3+
 * posts, sorted by views multiple. 247 topics in total; the first three that
 * have run on Instagram (their cadence lines say "never on linkedin, tiktok").
 */
/**
 * What the audience keeps asking for in the comments and hasn't been given
 * (find_content_gaps, global, pulled 2026-09-25): Mysocial's own label for the
 * gap, and how many different people asked, across how many posts. It sits
 * straight behind his most-shared image (the effort meme). The commenters'
 * own words stay off screen (third parties).
 */
export const commentAsk = {
  label: 'Concrete examples of real effort in dating',
  people: 34,
  posts: 21,
  /** coverage "partial": one of his posts touches it. */
  coveredPosts: 1,
  source: { tool: 'find_content_gaps', pulled: '2026-09-25', note: 'gap "Concrete examples of real effort in dating": distinctCommenters 34, postSpread 21, coveredPosts 1' } as Source,
};

export const tiktokGap = {
  total: 247,
  topics: [
    { label: 'deep sleep', performance: '1.6m views · 4 posts' },
    { label: 'mystery', performance: '363k views · 5 posts' },
    { label: 'lies', performance: '927k views · 15 posts' },
  ],
  source: src('get_topics', 'absentFromChannel tiktok, covered true, minPosts 3, sort views_multiple'),
};
