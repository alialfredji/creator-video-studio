import { Beat } from '../lib';

/**
 * The beats of "Claude social media machine", without their graphics, so a scene preview can resolve
 * the whole timeline while bundling only its own scene. edit.tsx adds the graphics. Each beat starts on
 * the phrase named in `from`; the camera moves (16 frames) wherever the layout changes.
 *
 * His A-roll (2026-10-12, 42.5 s, his own edit), word for word:
 *
 *   hook         full   "This is how you turn Claude"
 *   machine      split  "into a social media machine."
 *   connect      split  "First, connect to Mysocial MCP."
 *   give         split  "Now give Claude a video from your niche"
 *   breakdown    split  "and ask it to break it down."
 *   transcript   split  "Here's the transcript,"
 *   comments     split  "here is the comments,"
 *   performance  split  "and here is how it performed compared to that creator's usual posts."
 *   ask          zoom   "Then ask, what can I learn from this"
 *   version      split  "and how would I make my own version?"
 *   inputs       split  "Give it your audience, your product, and your voice."
 *   script       split  "It can turn that research into a script"
 *   save         split  "and save the idea in Mysocial."
 *   devices      split  "Available both on your phone and on your desktop,"
 *   notes        split  "like your shared notes app."
 *   cta          split  "If you wanna try it, start with Mysocial through the link in our bio." + the end card
 */
export type TimelineBeat = Omit<Beat, 'graphic'>;

export const TIMELINE: TimelineBeat[] = [
  { id: 'hook', from: 'This is how you', layout: 'full' },
  { id: 'machine', from: 'into a social media' },
  { id: 'connect', from: 'First, connect' },
  { id: 'give', from: 'Now give Claude' },
  { id: 'breakdown', from: 'and ask it to break' },
  { id: 'transcript', from: "Here's the transcript" },
  { id: 'comments', from: 'here is the comments' },
  { id: 'performance', from: 'and here is how' },
  { id: 'ask', from: 'Then ask', layout: 'zoom' },
  { id: 'version', from: 'and how would I' },
  { id: 'inputs', from: 'Give it your audience' },
  { id: 'script', from: 'It can turn that' },
  { id: 'save', from: 'and save the idea' },
  { id: 'devices', from: 'Available both on' },
  { id: 'notes', from: 'like your shared' },
  { id: 'cta', from: 'If you wanna try' },
];
