import type { AnswerSpec } from './spec';

/**
 * The link-tools family (keyword-system.md, worked example): "how to create a deep link for
 * instagram". Every line below is taken from our own pages, named in `source`; nothing is
 * measured or promised that the pages don't say. The page's own unsourced figures (70%, 3-8×) are
 * left out on purpose: no figure without a source goes on screen.
 *
 * This file is data only (a type import, no runtime imports), so scripts/tts.mjs can load it with
 * Node's type stripping to read the voice lines. A second family's film is a copy of this file with
 * its own facts, registered in Root.tsx; nothing else changes.
 */

const POST_IG = 'services/website/src/content/blog/en/how-to-deep-link-to-the-instagram-app.mdx';
const POST_LINKTWIN = 'services/website/src/content/blog/en/free-linktwin-alternative.mdx';
const PAGE_SMARTLINK = 'services/website/src/pages/smartlink/index.astro (copy in services/website/src/features/smart-links/locales/en.json)';

export const LINK_TOOLS: AnswerSpec = {
  id: 'link-tools',
  family: 'link-tools',
  question: 'how to create a deep link for instagram',
  hook: 'Smart links open the app, not a browser.',
  page: 'https://mysocial.io/smartlink/',
  brandAt: 5,
  beats: [
    {
      kind: 'question',
      words: 'how to create a deep link for instagram',
      say: 'How to create a deep link for Instagram.',
      accent: 'deep link',
      source: 'docs/organic-content-machine/keyword-system.md (worked example, the link-tools family: the how-to question of the family)',
    },
    {
      kind: 'line',
      words: 'Smart links open the app, not a browser.',
      say: 'Use a smart link. It opens the Instagram app, not a browser.',
      source: `${PAGE_SMARTLINK}: seo.description "a short link that opens in the YouTube, Instagram or TikTok app, not a browser"; ${POST_IG}: quick answer 2 "Use a deep linking tool like Mysocial SmartLink"`,
    },
    {
      kind: 'line',
      words: 'From TikTok, YouTube or email, a normal link opens a browser.',
      say: 'From TikTok, YouTube or email, a normal link opens a browser.',
      source: `${POST_IG}: quick answer 1 "When you share an Instagram link on YouTube, TikTok, email, or any other platform, the link opens in an in-app browser"`,
    },
    {
      kind: 'line',
      words: 'Logged out: no follow, no like, no comment.',
      say: 'Logged out. No follow, no like, no comment.',
      source: `${POST_IG}: quick answer 1 "The viewer sees Instagram's mobile website where they are not logged in. They cannot follow you, like, or comment"`,
    },
    {
      kind: 'steps',
      words: 'Five steps.',
      say: 'Five steps. Open Smart Link. Paste the Instagram URL. Copy the deep link. Replace your links. Test from several source apps.',
      steps: ['Open Smart Link', 'Paste the Instagram URL', 'Copy the deep link', 'Replace your links', 'Test from several source apps'],
      source: `${POST_IG}: the Steps block "How to create an Instagram deep link" (Open Mysocial SmartLink · Paste your Instagram URL · Copy the deep link · Replace all your Instagram links · Test from multiple source apps)`,
    },
    {
      kind: 'line',
      words: 'No tool can guarantee an app open on every device: test yours.',
      say: 'No tool can guarantee an app open on every device, so test yours.',
      source: `${POST_LINKTWIN}: quick answer 4 "No tool can guarantee an app open on every device … Test the actual Instagram Story, bio or message placement"`,
    },
    {
      kind: 'line',
      words: 'It works for profiles, posts, Reels and Stories highlights.',
      say: 'It works for profiles, posts, Reels and Stories highlights.',
      source: `${POST_IG}: quick answer 2 "It works for profiles, posts, Reels, and Stories highlights"`,
    },
    {
      kind: 'line',
      words: 'Opens in the app on iPhone and Android. Browser everywhere else.',
      say: 'It opens in the app on iPhone and Android. Browser everywhere else.',
      source: `${PAGE_SMARTLINK}: generator.opens "Opens in the app on iPhone and Android. Browser everywhere else."`,
    },
    {
      kind: 'number',
      words: 'One link a day, free, without an account.',
      say: 'One link a day, free, without an account.',
      value: '1',
      unit: 'link a day',
      label: 'free, without an account',
      source: `${POST_LINKTWIN}: quick answer 1 "Create one link per day without an account" and "The anonymous generator allows one new link per day"`,
    },
    {
      kind: 'line',
      words: 'Signed in: unlimited free links, no click cap.',
      say: 'Signed in, unlimited free links, no click cap.',
      source: `${POST_LINKTWIN}: quick answer 1 "sign in for unlimited free Smart Links with no click cap" (retargeting pixels are the paid part)`,
    },
    {
      kind: 'line',
      words: 'And every click is tracked.',
      say: 'And every click is tracked.',
      night: true,
      source: `${PAGE_SMARTLINK}: seo.description "Tracks every click."; ${POST_IG}: "Track Every Deep Link Click … every click is tracked"`,
    },
    {
      kind: 'close',
      words: 'Your link opens the app.',
      say: 'Your link opens the app. Make yours at mysocial.io/smartlink. Free.',
      cta: 'free',
      source: `${PAGE_SMARTLINK}: faq a6 "Creating deeplinks and basic click tracking is completely free"; ${POST_LINKTWIN}: "Mysocial Smart Links is a free option"`,
    },
  ],
  // YouTube needs the first at 00:00, at least three, each at least 10 s long.
  chapters: [
    { title: 'The answer', atBeat: 0 },
    { title: 'Make one in five steps', atBeat: 4 },
    { title: 'Free, unlimited, tracked', atBeat: 8 },
  ],
};
