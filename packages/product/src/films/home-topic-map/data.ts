import universe from '../../data/topic-universe.json';
import { layoutUniverse, MAP, RAMP_OPACITIES } from '../../lib/TopicUniverse';

/**
 * Real map_topics snapshot used by the approved launch film. No new counts,
 * results or demographic data are invented for the homepage loop.
 */
export const SOURCE = {
  tool: universe.source,
  built: universe.built,
  snapshot: 'services/video/src/data/topic-universe.json',
  layout: 'services/video/src/lib/TopicUniverse.ts',
  coverage: 'services/connect-web/app/pages/DashboardPage/components/TopicsPanel/lib/hex-style.js',
  creator: 'Mustafa Alfredji',
} as const;

export const TOPIC_LABELS = [
  'ai tools and workflows',
  'content strategy and growth',
  'creator economy and content creation',
] as const;

export const TOPIC_CLUSTERS = layoutUniverse([...TOPIC_LABELS]).filter((c) =>
  TOPIC_LABELS.some((label) => label === c.label),
);

export const FOCUS_KEYWORDS = ['ai content', 'creator growth', 'brand deals'] as const;
export const FOCUS_HEXES = FOCUS_KEYWORDS.map((label) => {
  const hex = TOPIC_CLUSTERS.flatMap((c) => c.hexes).find((h) => h.label === label);
  if (!hex) throw new Error(`Sourced homepage keyword missing: ${label}`);
  return hex;
});

/** Same stable coverage depth as the product, intentionally not performance. */
export const coveragePaint = (posts: number | null) => {
  if (!posts) return { fill: MAP.gapFill, opacity: 1, stroke: MAP.inkFaint };
  const tier = posts >= 8 ? 3 : posts >= 4 ? 2 : posts >= 2 ? 1 : 0;
  return { fill: MAP.primary, opacity: RAMP_OPACITIES[tier], stroke: 'none' };
};

/** UI labels, not data claims. All names and the post count come from above. */
export const COPY = {
  title: 'Topics',
  mode: 'Coverage',
  lighter: 'Light coverage',
  deeper: 'Deep coverage',
  covered: 'Covered',
} as const;

export const HOME_TOPIC_FRAMES = 270;
export const HOME_TOPIC_FPS = 30;
