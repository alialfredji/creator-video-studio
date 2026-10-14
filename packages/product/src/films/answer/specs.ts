import { AnswerSpec } from './spec';
import { LINK_TOOLS } from './example.link-tools';

/**
 * Every family with an answer film. Root.tsx registers `Answer-<Id>` (9:16) and `AnswerWide-<Id>`
 * (16:9) for each spec here, so a new family is its spec file plus one line in this list; nothing
 * in Root.tsx or the scenes changes.
 */
export const SPECS: AnswerSpec[] = [LINK_TOOLS];

/** "link-tools" → "LinkTools": the composition id suffix. */
export const compositionId = (id: string) =>
  id
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');
