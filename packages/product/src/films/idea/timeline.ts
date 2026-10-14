/**
 * "The Idea": nominal timing (30 fps, 40 s). FROZEN while scene agents work. Each scene owns its window
 * and exports SYNC points (scene-relative frames of its key moments) so the whole film can be fitted to
 * the final music with lib/Warp without re-animating. See TREATMENT.md.
 */
export const FPS = 30;

export type SceneKey = 'nothing' | 'brainstorm' | 'making' | 'machine' | 'idea' | 'memory' | 'next' | 'mark';

/** [first frame, end frame) on the film's nominal clock. */
export const SCENES: Record<SceneKey, readonly [number, number]> = {
  nothing: [0, 75],
  brainstorm: [75, 270],
  making: [270, 450],
  machine: [450, 645],
  idea: [645, 735],
  memory: [735, 990],
  next: [990, 1110],
  mark: [1110, 1200],
};

export const ORDER: SceneKey[] = ['nothing', 'brainstorm', 'making', 'machine', 'idea', 'memory', 'next', 'mark'];
export const sceneLen = (k: SceneKey) => SCENES[k][1] - SCENES[k][0];
export const FILM_FRAMES = SCENES.mark[1];

/** The supers, in order (the drawing carries the story; these are few and short). */
export const SUPERS: Array<{ scene: SceneKey; text: string }> = [
  { scene: 'nothing', text: 'Here’s to the creators.' },
  { scene: 'brainstorm', text: 'Something out of nothing.' },
  { scene: 'making', text: 'Everything that moved people.' },
  { scene: 'machine', text: 'Machines can make anything now.' },
  { scene: 'idea', text: 'Except the idea.' },
  { scene: 'memory', text: 'Mysocial remembers every idea.' },
  { scene: 'memory', text: 'So your AI works for you.' },
  { scene: 'memory', text: 'Not instead of you.' },
  { scene: 'next', text: 'Here’s to what you make next.' },
  { scene: 'mark', text: 'Bring your AI. We bring the memory.' },
];
export const supersOf = (k: SceneKey) => SUPERS.filter((s) => s.scene === k).map((s) => s.text);
