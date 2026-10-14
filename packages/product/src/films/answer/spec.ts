import { readFrames, revealFrames } from '../../lib/read';

/**
 * An answer film's spec (MS-881): one search question answered beat by beat, faceless, in the
 * house look, as a 9:16 Short (Answer.tsx) and a 16:9 chaptered cut (AnswerWide.tsx). A family's
 * film is a spec file (example.link-tools.ts), nothing else: the scenes, the timing and the
 * voice-over script all read from here.
 *
 * Truth rule (mysocial-remotion SKILL.md): every beat names its `source`, a file in this repo or
 * an MCP tool and the date it was pulled. A figure without a source has no beat; use `line` or
 * `steps` instead. Every length is computed from the words with readFrames / revealFrames
 * (lib/read.ts), never typed in.
 *
 * The spine (what-moved-people.md, done faceless): frame 0 is the question verbatim; the answer's
 * first beat lands within 3 s; the Mysocial mark is on screen by `brandAt`; each beat carries one
 * specific thing; one escalation about two-thirds in (`night` on a line beat); the close is the
 * outcome and where to go (`page`).
 */

/** Where words or a figure come from: a repo path (optionally with the part), or an MCP tool and date. */
export type Source = string;

export type BeatBase = {
  /** On-screen text: the one thing the viewer reads on this beat. Reading time is budgeted from it. */
  words: string;
  /** The voice line (scripts/tts.mjs). Defaults to `words`. */
  say?: string;
  /**
   * Frame override: start this beat on this film frame instead of right after the previous one.
   * For aligning beats to a voice take's word times later; the previous beat holds or cuts to
   * meet it. Must increase from beat to beat; the question is always frame 0.
   */
  from?: number;
  source: Source;
};

/** The title card: `words` is the question verbatim (big stacked lowercase type, complete on frame 0). */
export type QuestionBeat = BeatBase & {
  kind: 'question';
  /** A phrase of the question set in the mark's gradient (the frame's one accent), e.g. "deep link". */
  accent?: string;
};

/** One sentence, kinetic type. `night` makes it the film's one dark beat (the escalation). */
export type LineBeat = BeatBase & { kind: 'line'; night?: boolean };

/** One sourced figure: `value` exactly as it should read ("1", "8×", "2,164"), `unit` beside it, `label` under it (defaults to `words`). */
export type NumberBeat = BeatBase & { kind: 'number'; value: string; unit?: string; label?: string };

/** A headline (`title`, defaults to `words`) and rows that land one by one with a check. */
export type StepsBeat = BeatBase & { kind: 'steps'; title?: string; steps: string[] };

export type Bar = { label: string; value: number; source: Source; /** How the value reads on screen; defaults to the number with separators. */ text?: string };

/** A headline (`title`, defaults to `words`) over horizontal bars; the largest bar carries the accent. */
export type BarsBeat = BeatBase & { kind: 'bars'; title?: string; bars: Bar[] };

/**
 * The end: `line` (defaults to `words`) is the outcome; then the mark locks, "Mysocial" and the
 * page pill land. `cta`: 'the page' shows only the page; 'free' adds "Free."; any other text is
 * shown as written.
 */
export type CloseBeat = BeatBase & { kind: 'close'; line?: string; cta: 'the page' | 'free' | (string & {}) };

export type Beat = QuestionBeat | LineBeat | NumberBeat | StepsBeat | BarsBeat | CloseBeat;

/** A YouTube chapter of the wide cut: starts where beat `atBeat` starts. The first is at beat 0. */
export type Chapter = { title: string; atBeat: number };

export type AnswerSpec = {
  /** The composition suffix and the take slug: "link-tools" → Answer-LinkTools, takes/link-tools-vo.mp3. */
  id: string;
  /** The keyword family (keyword-system.md). */
  family: string;
  /** The search phrase verbatim; the opening title and the first beat's words. */
  question: string;
  /** The answer in at most 8 words: the first beat after the question carries it; the caption's first line. */
  hook: string;
  /** The owner page the close sends people to. */
  page: string;
  /** Seconds by which the Mysocial mark is on screen (default 5). */
  brandAt?: number;
  beats: Beat[];
  chapters?: Chapter[];
};

/* ------------------------------------------------------------------ timing */

export const FPS = 30;
/** A speed-ramped entrance (craft.md): about 8 frames. */
export const IN = 8;
/** readFrames is a ceiling (craft.md): about 70% for one-liners and headlines … */
export const HEADLINE = 0.7;
/** … and about 50% for a line the viewer saw set up (a title the rows then explain). */
export const SEEN = 0.5;
/** The question holds its full reading time, but the answer must land within 3 s. */
export const QUESTION_MAX = 3 * FPS;
/** The number's odometer lands here; its label follows. */
export const NUMBER_LAND = 28;
/** The close: the dots lock this long after the line leaves; the card then holds at least this long. */
export const LOCK = 21;
export const END_HOLD = 45;
/** Rows and bars never arrive faster than this. */
export const MIN_GAP = 14;
export const BAR_GROW = 20;

const read = (text: string, share: number) => Math.ceil(readFrames(text, FPS) * share);

export const numberLabel = (b: NumberBeat) => b.label ?? b.words;
export const stepsTitle = (b: StepsBeat) => b.title ?? b.words;
export const barsTitle = (b: BarsBeat) => b.title ?? b.words;
export const closeLine = (b: CloseBeat) => b.line ?? b.words;
/** "https://mysocial.io/smartlink/" → "mysocial.io/smartlink", the way the end card shows it. */
export const pageLabel = (page: string) => page.replace(/^https?:\/\//, '').replace(/\/$/, '');
export const closeCta = (b: CloseBeat) => (b.cta === 'the page' ? '' : b.cta === 'free' ? 'Free.' : b.cta);

export type Timing =
  | { kind: 'question'; frames: number }
  | { kind: 'line'; land: number; frames: number }
  | { kind: 'number'; land: number; labelAt: number; frames: number }
  | { kind: 'steps'; titleAt: number; rows: number[]; frames: number }
  | { kind: 'bars'; titleAt: number; bars: number[]; frames: number }
  | { kind: 'close'; land: number; leave: number; lock: number; name: number; pill: number; cta: number; frames: number };

/** Every moment of a beat, in its own frames, from its words. Scenes animate to these; the film cuts on `frames`. */
export const beatTiming = (b: Beat, spec: AnswerSpec): Timing => {
  switch (b.kind) {
    case 'question':
      return { kind: 'question', frames: Math.min(QUESTION_MAX, readFrames(b.words, FPS)) };
    case 'line':
      return { kind: 'line', land: IN, frames: IN + read(b.words, HEADLINE) };
    case 'number': {
      const labelAt = NUMBER_LAND + 6;
      return { kind: 'number', land: NUMBER_LAND, labelAt, frames: labelAt + IN + read(`${b.value} ${b.unit ?? ''} ${numberLabel(b)}`, HEADLINE) };
    }
    case 'steps': {
      // The title lands, holds half its reading time, then each row arrives at reading speed (revealFrames,
      // at least MIN_GAP) and the last one holds its headline reading time.
      const rows: number[] = [];
      let at = IN + read(stepsTitle(b), SEEN);
      b.steps.forEach((s, i) => {
        rows.push(at);
        at += i < b.steps.length - 1 ? Math.max(MIN_GAP, revealFrames(s, FPS)) : 0;
      });
      const last = b.steps[b.steps.length - 1] ?? '';
      return { kind: 'steps', titleAt: IN, rows, frames: (rows[rows.length - 1] ?? at) + IN + read(last, HEADLINE) };
    }
    case 'bars': {
      const bars: number[] = [];
      let at = IN + read(barsTitle(b), SEEN);
      b.bars.forEach((bar, i) => {
        bars.push(at);
        at += i < b.bars.length - 1 ? Math.max(MIN_GAP, revealFrames(bar.label, FPS)) : 0;
      });
      const all = b.bars.map((bar) => `${bar.label} ${bar.text ?? bar.value}`).join(' ');
      return { kind: 'bars', titleAt: IN, bars, frames: (bars[bars.length - 1] ?? at) + BAR_GROW + read(all, HEADLINE) };
    }
    case 'close': {
      const leave = IN + read(closeLine(b), HEADLINE);
      const lock = leave + LOCK;
      const cta = closeCta(b);
      const ctaAt = lock + 30;
      return { kind: 'close', land: IN, leave, lock, name: lock + 8, pill: lock + 20, cta: ctaAt, frames: ctaAt + Math.max(END_HOLD, read(`${pageLabel(spec.page)} ${cta}`, HEADLINE)) };
    }
  }
};

export const beatFrames = (b: Beat, spec: AnswerSpec) => beatTiming(b, spec).frames;

export type TimedBeat = { beat: Beat; index: number; start: number; frames: number; /** The length its words ask for, before any `from` override. */ natural: number };

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Throws on a spec the film can't honour. Called by durationFor and the film, so a bad spec never renders quietly. */
export const checkSpec = (spec: AnswerSpec) => {
  const fail = (msg: string) => {
    throw new Error(`AnswerSpec "${spec.id}": ${msg}`);
  };
  if (!spec.beats.length) fail('no beats');
  const first = spec.beats[0];
  if (first.kind !== 'question') fail('the first beat is the question (the title card)');
  if (first.words !== spec.question) fail('the question beat\'s words must be the search phrase verbatim (spec.question)');
  if (first.from) fail('the question starts on frame 0');
  if (spec.beats[spec.beats.length - 1].kind !== 'close') fail('the last beat is the close');
  if (wordCount(spec.hook) > 8) fail(`the hook is at most 8 words ("${spec.hook}" is ${wordCount(spec.hook)})`);
  if (spec.beats.length < 2) fail('the question needs an answer beat');
  spec.beats.forEach((b, i) => {
    if (!b.source) fail(`beat ${i} (${b.kind}) has no source`);
    if (!b.words) fail(`beat ${i} (${b.kind}) has no words`);
    if (b.kind === 'steps' && b.steps.length === 0) fail(`beat ${i}: steps without steps`);
    if (b.kind === 'bars') {
      if (b.bars.length === 0) fail(`beat ${i}: bars without bars`);
      b.bars.forEach((bar, k) => {
        if (!bar.source) fail(`beat ${i} bar ${k} ("${bar.label}") has no source`);
      });
    }
    if (/MySocial/.test([b.words, b.say ?? ''].join(' '))) fail(`beat ${i}: write "Mysocial", never "MySocial"`);
    if (/\breads (your|every|all|the) /i.test([b.words, b.say ?? ''].join(' '))) fail(`beat ${i}: Mysocial analyzes, it never "reads" (copy rule 2026-09-24)`);
  });
  let last = -1;
  spec.beats.forEach((b, i) => {
    if (b.from == null) return;
    if (b.from <= last) fail(`beat ${i}: from ${b.from} does not increase`);
    last = b.from;
  });
  (spec.chapters ?? []).forEach((c, i) => {
    if (c.atBeat < 0 || c.atBeat >= spec.beats.length) fail(`chapter ${i} ("${c.title}") points at beat ${c.atBeat}, which does not exist`);
    if (i === 0 && c.atBeat !== 0) fail('the first chapter starts at beat 0 (YouTube wants 00:00)');
    if (i > 0 && c.atBeat <= (spec.chapters ?? [])[i - 1].atBeat) fail(`chapter ${i} ("${c.title}") does not come after the one before`);
  });
};

/**
 * Where each beat starts and how long it runs. Beats follow one another; a beat with `from` starts
 * there instead, and the beat before it holds or cuts to meet it (the voice is the timeline).
 */
export const timeline = (spec: AnswerSpec): TimedBeat[] => {
  checkSpec(spec);
  const out: TimedBeat[] = [];
  let at = 0;
  spec.beats.forEach((beat, index) => {
    const natural = beatFrames(beat, spec);
    const start = beat.from ?? at;
    out.push({ beat, index, start, frames: natural, natural });
    at = start + natural;
  });
  out.forEach((t, i) => {
    const next = out[i + 1];
    if (next && next.beat.from != null) t.frames = Math.max(1, next.start - t.start);
  });
  const answer = out[1];
  if (answer && answer.start + IN > QUESTION_MAX) {
    throw new Error(`AnswerSpec "${spec.id}": the answer lands on frame ${answer.start + IN}, after 3 s; shorten the question or move the first answer beat`);
  }
  return out;
};

/** The film's length in frames: the sum of the beats' computed lengths (any `from` overrides included). */
export const durationFor = (spec: AnswerSpec) => {
  const t = timeline(spec);
  const last = t[t.length - 1];
  return last.start + last.frames;
};

const stamp = (frames: number) => {
  const s = Math.floor(frames / FPS);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/** The wide cut's chapters with their start frames and YouTube timestamps ("00:00 The answer"). */
export const chapterTimes = (spec: AnswerSpec) => {
  const t = timeline(spec);
  return (spec.chapters ?? []).map((c) => ({ title: c.title, atBeat: c.atBeat, start: t[c.atBeat].start, stamp: stamp(t[c.atBeat].start) }));
};

/** What the voice says on a beat: `say`, else the words the viewer reads, in sentence form. */
export const sayLine = (b: Beat, spec: AnswerSpec): string => {
  if (b.say) return b.say;
  switch (b.kind) {
    case 'number':
      return `${b.value} ${b.unit ?? ''}, ${numberLabel(b)}`.replace(/\s+,/g, ',').trim();
    case 'steps':
      return [stepsTitle(b), ...b.steps].map((s) => s.replace(/[.:]$/, '')).join('. ') + '.';
    case 'bars':
      return [barsTitle(b), ...b.bars.map((bar) => `${bar.label}: ${bar.text ?? bar.value}`)].join('. ') + '.';
    case 'close':
      return `${closeLine(b)} ${closeCta(b)} ${pageLabel(spec.page)}.`.replace(/\s+/g, ' ').trim();
    default:
      return b.words;
  }
};
