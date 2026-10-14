/** Homepage motion examples explicitly authorized in the 2026-10-04 brief. */
export const FPS = 30;
export const FRAMES = 270;

export const SOURCE = {
  kind: 'User-authorized conceptual business content',
  brief: 'Founders, skilled creators, social-media coaches and managers: grow an audience, use AI for content, earn from social media.',
  goalBoundary: 'Grow to 10,000 followers is a requested content goal, never an achieved result.',
  productGrounding: 'docs/design/problem-intelligence-grounding/README.md',
  capabilities: 'services/connect-api/ssr/features/feature-content-memory/lib/platform-capabilities.lib.js',
  repurpose: 'services/connect-api/ssr/features/feature-mcp/skills/make-next-post/SKILL.md',
} as const;

export const CHANNELS = [
  { name: 'YouTube', glyph: 'youtube' },
  { name: 'Instagram', glyph: 'instagram' },
  { name: 'TikTok', glyph: 'tiktok' },
  { name: 'LinkedIn', glyph: 'linkedin' },
  { name: 'Threads', glyph: 'threads' },
] as const;

export const CONTENT = {
  title: 'Content intelligence',
  artifact: 'Connected context',
  topic: 'Use AI for content',
  ready: 'AI-ready',
  formats: 'Videos · Images · Carousels · Posts',
  layers: [
    { label: 'Captions', value: 'Audience growth', detail: 'What you wrote', icon: 'caption' },
    { label: 'Transcripts', value: 'AI content workflows', detail: 'What you said', icon: 'transcript' },
    { label: 'Visual context', value: 'Video, image & carousel', detail: 'What you showed', icon: 'visual' },
  ],
} as const;

export const REPURPOSE = {
  title: 'Repurpose in your voice',
  source: 'Source content',
  sourceTopic: 'Use AI for content',
  draftType: 'LinkedIn post draft',
  voice: 'In your voice',
  editable: 'Editable draft',
  draftLines: [
    'Use AI to build on one idea.',
    'Start with a useful video.',
    'Turn it into a post or carousel.',
    'Keep your own voice.',
  ],
} as const;
