import type { GlyphName } from '../../lib/BrandGlyph';
import { readFrames } from '../../lib/read';

export const FPS = 30;
export const FRAMES = 270;
export const POSTER_FRAME = 150;

/**
 * Conceptual product examples, explicitly requested in the homepage brief.
 * These are not a customer's measured outcomes, audience shares or quotes.
 * The user requested founders, skilled creators, social coaches/managers,
 * earning more through social media, growing to 10,000 followers, and AI.
 * The approved MS-636 stills establish these exact segment names and goals.
 */
export const PROVENANCE = {
  type: 'User-authorized conceptual feature demonstration',
  source: 'Homepage visual brief, 2026-10-04; approved MS-636 business examples',
  visualReferences: [
    'packages/assets/marketing/home-intelligence/stills/performance.png',
    'packages/assets/marketing/home-intelligence/stills/audience-segments.png',
    'services/video/src/films/home-topic-map/Film.tsx',
  ],
  boundary: 'No identity, quote, quantitative result, measured performance, segment share or demographic is presented.',
} as const;

export type InsightIcon = 'growth' | 'business' | 'ai' | 'comments';
export const CHANNELS: ReadonlyArray<{ name: GlyphName; label: string }> = [
  { name: 'youtube', label: 'YouTube' },
  { name: 'instagram', label: 'Instagram' },
  { name: 'tiktok', label: 'TikTok' },
  { name: 'linkedin', label: 'LinkedIn' },
  { name: 'threads', label: 'Threads' },
];

export const SEGMENTS: ReadonlyArray<{ name: string; goal: string; icon: InsightIcon }> = [
  { name: 'Growth-focused creators', goal: 'Grow an engaged audience', icon: 'growth' },
  { name: 'Creator business builders', goal: 'Earn more from content', icon: 'business' },
  { name: 'AI-powered operators', goal: 'Create faster with AI', icon: 'ai' },
];

export const TOPICS: ReadonlyArray<{ name: string; icon: InsightIcon }> = [
  { name: 'Growing to 10k', icon: 'growth' },
  { name: 'Pricing your services', icon: 'business' },
  { name: 'AI for content', icon: 'ai' },
];

export const READING_BUDGET = {
  completeFromFrame: 104,
  completeThroughFrame: 238,
  heldFrames: 135,
  audienceRows: SEGMENTS.map(segment => ({ text: `${segment.name}. ${segment.goal}`, requiredFrames: readFrames(`${segment.name}. ${segment.goal}`, FPS) })),
  performanceRows: TOPICS.map(topic => ({ text: topic.name, requiredFrames: readFrames(topic.name, FPS) })),
} as const;

export const COPY = {
  audience: { title: 'Audience', mode: 'Segments', source: 'Posts + comments' },
  performance: { title: 'Performance', mode: 'All channels', selected: 'Strongest topic', footer: 'Find what works across channels' },
} as const;
