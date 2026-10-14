import type {ProductConfig} from '../product/config.mjs';
export type Scene = {headline: string; body: string; seconds: number; steps?: string[]};
export type Project = {
  version: 1; id: string; title: string; mode: 'product' | 'explainer' | 'talking-head'; format: 'vertical' | 'wide' | 'square';
  config: ProductConfig;
  scenes?: Scene[];
  recording?: {src: string; seconds: number; objectPosition?: string; captions: {text: string; startMs: number; endMs: number}[]};
};
