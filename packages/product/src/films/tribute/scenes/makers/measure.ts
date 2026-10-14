/**
 * BR Sonoma Bold's own metrics, so a line can be centred exactly without measuring the DOM.
 *
 * Advance widths and the kerning pairs our lines use, in em, read from
 * services/website/public/fonts/br-sonoma/BRSonoma-Bold.otf with fontTools (hmtx and GPOS pair
 * adjustments; units per em 1000) on 2026-10-12. Lines are laid out like look.tsx's Line: one span per
 * word, letter-spacing -0.035em after every character, 0.25em between words, and the full stop's slot
 * (0.05em margin + the dot) after the last word.
 */
const ADV: Record<string, number> = {
  a: 0.595, b: 0.648, c: 0.607, d: 0.648, e: 0.612, f: 0.409, g: 0.646, h: 0.626, i: 0.268, j: 0.268,
  k: 0.597, l: 0.268, m: 0.944, n: 0.626, o: 0.617, p: 0.648, q: 0.648, r: 0.425, s: 0.521, t: 0.418,
  u: 0.619, v: 0.578, w: 0.87, x: 0.568, y: 0.573, z: 0.523,
  A: 0.711, B: 0.663, C: 0.756, D: 0.701, E: 0.597, F: 0.585, G: 0.772, H: 0.727, I: 0.294, J: 0.624,
  K: 0.693, L: 0.553, M: 0.925, N: 0.743, O: 0.783, P: 0.644, Q: 0.783, R: 0.669, S: 0.618, T: 0.589,
  U: 0.697, V: 0.688, W: 1.018, X: 0.67, Y: 0.637, Z: 0.607,
  '’': 0.285, "'": 0.233, '.': 0.283, ',': 0.283,
};
const KERN: Record<string, number> = {
  So: 0.011, at: -0.008, ea: 0.003, et: -0.003, 'e’': -0.005, ha: -0.001, ke: -0.035, of: -0.006, ot: -0.003,
  re: -0.009, rs: 0.005, rt: 0.014, 's.': 0.017, st: 0.003, to: -0.009, ts: 0.003, '’s': -0.033,
};

export const TRACKING = -0.035;
export const WORD_GAP = 0.25;
export const STOP_GAP = 0.05;

/** One word's width in em, as Chrome sets it (advances, kerning, and letter-spacing after every character). */
export const wordEm = (word: string) => {
  let w = 0;
  for (let i = 0; i < word.length; i++) {
    const c = word[i];
    const adv = ADV[c];
    if (adv === undefined) throw new Error(`measure: no advance for "${c}" in "${word}"`);
    w += adv + TRACKING;
    if (i > 0) w += KERN[word[i - 1] + c] ?? 0;
  }
  return w;
};

/** A row's width in em: its words (a final "." left off when the stop is a dot), the gaps, and the dot slot. */
export const rowEm = (words: string[], stopD: number, withStop: boolean) => {
  const last = words.length - 1;
  const ws = words.map((w, i) => (i === last && withStop && w.endsWith('.') ? w.slice(0, -1) : w));
  return ws.reduce((s, w) => s + wordEm(w), 0) + WORD_GAP * last + (withStop ? STOP_GAP + stopD : 0);
};
