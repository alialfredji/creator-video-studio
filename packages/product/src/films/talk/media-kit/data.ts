/**
 * Facts for the media-kit film. Every figure here was read from Mustafa's public
 * kit, https://mysocial.io/mediakit/musti ("Figures as of 11 October 2026"), on
 * 2026-10-11 and RE-PULLED at ~17:30 the same day ("Updated 10m ago"): the kit
 * had updated itself since the morning (views 7M → 7.1M, interactions 650K →
 * 655K, the typical-post multiples re-based, e.g. 670× → 607×). Re-pull on the
 * render day. Nothing on screen comes from anywhere else; anything illustrative
 * is marked so.
 *
 * Images (public/talk/kit/) are his own: the kit avatar, his three channel
 * avatars, and thumbnails of his own top posts. Thumbnails of posts where he is
 * shirtless or in bed were left out on purpose (house rule: not for an ad), so
 * some top posts below have `thumb: null` and may only appear as text.
 */
export const PULLED = '2026-10-11';
export const SOURCE = 'https://mysocial.io/mediakit/musti';

export const kit = {
  url: 'mysocial.io/mediakit/musti',
  name: 'Mustafa Alfredji',
  handle: '@musti',
  bio: 'CEO @Mysocial: Social Media Intelligence',
  location: 'Malmö, Sweden',
  audience: '60% women, mostly 25-34',
  updated: 'Updated 10m ago',
  avatar: 'talk/kit/avatar.jpg',
} as const;

/** The cover card's four stats, verbatim. */
export const cover = [
  { label: 'Total audience', text: '61K' },
  { label: 'Avg. views', text: '27K' },
  { label: 'Engagement rate', text: '11.33%' },
  { label: 'Channels', text: '3' },
] as const;

/** The hero strip, all channels, past 29 days. */
export const hero = [
  { key: 'followers', label: 'Followers', value: 61000, text: '61K', delta: '+5.2%', up: true },
  { key: 'views', label: 'Total views', value: 7100000, text: '7.1M', delta: '−55%', up: false },
  { key: 'interactions', label: 'Total interactions', value: 655000, text: '655K', delta: '−57%', up: false },
  { key: 'rate', label: 'Interaction rate', value: 8.8, text: '8.8%', delta: '−1.05 pts', up: false },
] as const;
export const heroCaption = 'Followers across 3 channels · past 29 days';

/**
 * The figures a brand manager reads (Mustafa, 2026-10-11: "brand managers…
 * are looking for… the views that they're gonna get, like average or median…
 * we need to think like brand managers"): reach, expected views per post,
 * engagement. Followers and its change are the hero strip's; "Avg. views" and
 * "Engagement rate" are the kit's cover card, verbatim (no change figure there).
 * The 30-day totals (7.1M views, 655K interactions) are left out on purpose.
 */
export const brandFigures = [
  { key: 'followers', label: 'Followers', text: '61K', delta: '+5.2%', up: true },
  { key: 'avg-views', label: 'Avg. views', text: '27K', delta: '', up: false },
  { key: 'engagement', label: 'Engagement rate', text: '11.33%', delta: '', up: false },
] as const;

/**
 * The page's own chart description: followers "grew from 58K to 61K over the
 * last 30 data points, a change of +3K". So a counter may honestly roll from
 * 58K to 61K as "the kit updating itself" across that window.
 */
export const followersMove = { from: 58000, fromText: '58K', to: 61000, toText: '61K', change: '+3K', window: 'past 29 days' } as const;

/** Per-channel cards as the page shows them (30 d column). Do not add them up: they don't sum to the 61K total. */
export const channels = [
  { vendor: 'instagram', handle: '@mustafaalfredji', followers: '35K', delta: '+1.5K (+4.4%)', note: '+30% in 90 days', avatar: 'talk/kit/channels/instagram.jpg' },
  { vendor: 'tiktok', handle: '@memusti', followers: '20K', delta: '+703 (+3.6%)', note: '', avatar: 'talk/kit/channels/tiktok.jpg' },
  { vendor: 'threads', handle: '@mustafaalfredji', followers: '5.3K', delta: '+955 (+22%)', note: '', avatar: 'talk/kit/channels/threads.jpg' },
] as const;

/**
 * Top posts, verbatim from the kit: title, views, and the page's own multiple
 * of his typical post ("670× typical"). `thumb` is his post image, or null when
 * the image isn't usable in an ad (then show the post as text only).
 */
export const topPosts = [
  { title: 'Attractive is common. Self-control is elite.', views: '808K', multiple: '607×', vendor: 'tiktok', thumb: 'talk/kit/posts/tiktok-7640662762200337686.jpg' },
  { title: 'Some women don’t dislike you because you did something wrong…', views: '347K', multiple: '261×', vendor: 'tiktok', thumb: 'talk/kit/posts/tiktok-7640686022329634070.jpg' },
  { title: 'They had access to you… and still fumbled.', views: '271K', multiple: '203×', vendor: 'tiktok', thumb: 'talk/kit/posts/tiktok-7630840222187621654.jpg' },
  { title: 'The easiest way for a woman to protect herself from a man who…', views: '468K', multiple: '94×', vendor: 'instagram', thumb: 'talk/kit/posts/instagram-18150120508468059.jpg' },
  { title: 'Some women are so divinely protected…', views: '2.4M', multiple: '1824×', vendor: 'tiktok', thumb: null },
  { title: 'Love is not adoption.', views: '782K', multiple: '587×', vendor: 'tiktok', thumb: null },
] as const;

/**
 * His audience, verbatim from the kit's Audience section ("Based on 64 days of
 * Instagram audience data."). The country `delta` is the page's own change
 * figure next to each country (e.g. United Kingdom +7.7%); the page doesn't
 * state its window, so don't put a period on it. No earlier snapshot was pulled,
 * so never draw an "old" value for gender or age: they can only fill to now.
 */
export const audience = {
  basis: 'Based on 64 days of Instagram audience data.',
  gender: [
    { label: 'Women', pct: 60 },
    { label: 'Men', pct: 18 },
    { label: 'Other', pct: 22 },
  ],
  age: [
    { label: '18-24', pct: 16 },
    { label: '25-34', pct: 38 },
    { label: '35-44', pct: 26 },
    { label: '45-54', pct: 12 },
    { label: '55-64', pct: 4 },
    { label: '65+', pct: 3 },
  ],
  countries: [
    { flag: '🇺🇸', name: 'United States', pct: 26, followers: '9.2K', delta: '+1.8%', up: true },
    { flag: '🇮🇳', name: 'India', pct: 11, followers: '3.9K', delta: '−0.6%', up: false },
    { flag: '🇸🇪', name: 'Sweden', pct: 10, followers: '3.5K', delta: '−22%', up: false },
    { flag: '🇬🇧', name: 'United Kingdom', pct: 5, followers: '1.9K', delta: '+7.7%', up: true },
    { flag: '🇵🇭', name: 'Philippines', pct: 4, followers: '1.3K', delta: '−5.3%', up: false },
  ],
  cities: [
    { name: 'New York', pct: 7 },
    { name: 'Malmö', pct: 5 },
    { name: 'London', pct: 5 },
    { name: 'Dubai', pct: 4 },
    { name: 'Stockholm', pct: 4 },
    { name: 'Bangalore', pct: 4 },
  ],
} as const;

/**
 * ILLUSTRATIVE: the shape of the kit's "it tells you who opened it" feature.
 * In the product this is the "Viewers" list in the kit's analytics (connect-web
 * MediakitPanel/VisitorTable.jsx): one row per visitor with When · Company ·
 * Location · Read (which sections) · Time · From. Companies are inferred from
 * the visitor's network and only sometimes resolve; individuals are never
 * identified. There is NO push notification for an open, so never draw one.
 * No real visit was pulled: these rows are generic, with no real company name.
 */
export const openedIllustrative = [
  { who: 'Someone at a brand', where: 'Stockholm, SE', when: '2 min ago', read: '1m 40s', from: 'instagram.com' },
  { who: 'Someone at an agency', where: 'London, GB', when: '1 h ago', read: '52s', from: 'Direct' },
] as const;

/** The product's own words for the feature (the media kit list page and the Viewers list). */
export const viewersCopy = {
  pageLine: 'A live page you send to brands. It updates itself from your channels, and it tells you who opened it.',
  sectionLabel: 'Viewers',
  columns: ['When', 'Company', 'Location', 'Read', 'Time', 'From'],
  disclosure: 'We never identify individuals.',
} as const;
