// Frozen words, product copy and facts for cut 3 of Answer-LinkTools (MS-881). Every string and
// figure a scene puts on screen comes from here, with its source. Scene agents read this file and
// never edit it; the coordinator owns it. Cut 2's words are in cut2/ for reference.

/** The search phrase, verbatim: the title on frame 0 and the thumbnail. */
export const QUESTION = 'how to create a deep link for instagram'; // keyword family link-tools/instagram/other
export const QUESTION_ACCENT = 'deep link';

/** The creator in the story: Mustafa's own Instagram, from his public media kit (mysocial.io/mediakit/musti, pulled 2026-10-11; films/talk/media-kit/data.ts). */
export const CREATOR = {
  name: 'Mustafa Alfredji',
  handle: 'mustafaalfredji', // Instagram @mustafaalfredji (kit channels; scoreboard 2026-10-01)
  followersText: '35K', // kit, 30-day column, 2026-10-11
  postsText: '92', // posts published in the 8 weeks to 2026-09-21 is not a profile count; use the grid count only if the kit shows one, else show no count
  avatar: 'talk/kit/channels/instagram.jpg', // his real Instagram avatar
  kitAvatar: 'talk/kit/avatar.jpg',
  /** His real post images (public/posts/*.jpg, pulled from content memory for the launch film). Use for the profile grid; never a third party's. */
  grid: ['posts/ig-effort.jpg', 'posts/ig-grocery.jpg', 'posts/ig-attachment.jpg', 'posts/ig-butterflies.jpg', 'posts/ig-pattern.jpg', 'posts/ig-cold.jpg', 'posts/ig-deepsleep.jpg', 'posts/ig-divinely.jpg', 'posts/ig-empathy.jpg'],
} as const;

/** The destination in the story: our own YouTube video (SocialCrawl youtube/video, 2026-10-13; oEmbed for title and channel). */
export const VIDEO = {
  id: 'bYUIw4CwhP8',
  title: '5 Tips on how to gain more YouTube subscribers',
  channel: 'Mysocial | Influencer Manager',
  channelSubscribersText: '453 subscribers', // docs/organic-content-machine/scoreboard.md, 2026-10-01
  viewsText: '1.7K views', // 1,698 views on 2026-10-13
  likesText: '79', // likes on 2026-10-13
  durationText: '4:44', // 284 s
  publishedText: '2017', // published 2017-05-22; show only if the layout needs a date line
  thumb: 'answer/link-tools/yt-bYUIw4CwhP8.jpg', // our thumbnail, downloaded 2026-10-13
  url: 'youtube.com/watch?v=bYUIw4CwhP8',
} as const;

/** Beat words, verbatim, with sources (facts file: docs/organic-content-machine/families/link-tools--instagram--other/facts.md). */
export const WORDS = {
  problem1: 'Your Instagram link opens YouTube inside Instagram.', // IG deep-link post, quick answer 1 ("the link opens in an in-app browser")
  problem2: 'Logged out: no like, no subscribe.', // the product's own copy: "a normal link strands people in a logged-out browser" (SmartLinksPanel SignalHint); SmartLinksVisuals "Sign in to subscribe or like this video"
  answer: 'A smart link opens the YouTube app.', // /smartlink copy (seo.description: "opens in the YouTube, Instagram or TikTok app, not a browser")
  stepsTitle: 'Three steps.', // the generator flow: paste, make, copy (features/smart-links/locales/en.json generator.*)
  steps: ['Paste the YouTube link', 'Make it open the app', 'Copy your smart link'], // generator placeholder / button / resultLabel+copy
  place1: 'Put it in your bio.', // IG deep-link post, quick answer 3 ("your TikTok bio, YouTube video descriptions, email newsletters…")
  place2: 'And in your story.', // same
  destinations: 'YouTube, Instagram, TikTok, Snapchat, Spotify: it opens the app.', // smartlink-feature.md §1 pitch; /smartlink FAQ a3 (YouTube, Instagram, TikTok, Snapchat, Twitter/X, Facebook, Twitch); Spotify album route in smartlink-feature.md
  tracked: 'Every click, and whether the app opened.', // smartlink-feature.md: "tracks every click including whether the app actually opened"
  close: 'Your link opens the app.', // /smartlink FAQ
  value: 'Free. Unlimited when you sign in.', // free-linktwin-alternative.mdx quick answer 1; product-overview.md: Smart Links included from Free
  page: 'mysocial.io/smartlink',
} as const;

/** The product's own copy, so the UI on screen is the UI that exists. */
export const UI = {
  generator: {
    placeholder: 'Paste a YouTube, Instagram or TikTok link',
    button: 'Make it open the app',
    resultLabel: 'Your smart link',
    copy: 'Copy link',
    copied: 'Copied',
    opens: 'Opens in the app on iPhone and Android. Browser everywhere else.',
  },
  app: {
    tabs: ['Deep links', 'Smart Links'],
    windows: ['60 min', '48 hours', '7 days', '30 days'],
    clicksLabel: 'clicks · last 7 days', // SmartLinksPanel StatsLabel
    fromInAppBrowsers: 'came from in-app browsers',
    openedTheApp: 'opened the app',
    inAppHint: 'Traffic from inside Instagram, TikTok and similar — where a normal link strands people in a logged-out browser.',
    openedHint: 'Of those in-app clicks, how many landed in the native app instead of a browser tab.',
  },
  /** YouTube's own chrome labels (mobile web, logged out, and the app). Draw the chrome as YouTube draws it; the marks through BrandGlyph. */
  youtube: {
    signInToLike: 'Sign in to like this video', // YouTube's logged-out dialog
    signInToSubscribe: 'Sign in to subscribe to this channel',
    signIn: 'Sign in',
    subscribe: 'Subscribe',
    subscribed: 'Subscribed',
    like: 'Like',
    share: 'Share',
  },
  /** Instagram's own chrome labels. */
  instagram: {
    editProfile: 'Edit profile',
    followers: 'followers',
    following: 'following',
    posts: 'posts',
    linkSticker: 'LINK', // the story link sticker's label
    bioLinkLabel: 'Link',
  },
  /** The short link shape (to.mysocial.io/s/<key>, docs/smartlink-feature.md). The key is a placeholder, not a claim. */
  shortLink: 'to.mysocial.io/s/k7x2',
} as const;

/**
 * Analytics for the tracking scene. ILLUSTRATIVE until Mustafa supplies his own Smart Links dashboard
 * figures (asked 2026-10-13): the shape mirrors the product's own onboarding visual
 * (SmartLinksVisuals: a 7-day click series, "48,291 clicks · last 7 days", two signal percentages).
 * The render ships only when `illustrative` is false or Mustafa has approved the figures on screen.
 */
export const ANALYTICS = {
  illustrative: true,
  window: '7 days',
  totalText: '48,291',
  series: [4120, 5310, 6480, 6020, 7890, 8660, 9811], // one point per day, left to right
  inAppShareText: '62%',
  appOpenRateText: '91%',
} as const;

/** Where each scene sits in the film (frames at 30 fps). The coordinator assembles in this order. */
export const PLAN = [
  { scene: 'Hook', len: 72 },
  { scene: 'Problem', len: 240 },
  { scene: 'OpensApp', len: 120 },
  { scene: 'Generator', len: 120 },
  { scene: 'Place', len: 120 },
  { scene: 'Destinations', len: 96 },
  { scene: 'Analytics', len: 150 },
  { scene: 'Close', len: 150 },
] as const;
