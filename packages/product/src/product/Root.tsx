import React from 'react';
import { Composition } from 'remotion';
import raw from '../../product.config.json';
import { ProductFilm } from './Film';
import { buildBeats, parseProduct } from './config.mjs';
import type { ProductConfig } from './config.mjs';

const config = parseProduct(raw);
const durationFor = (c: ProductConfig) => buildBeats(c).reduce((n, beat) => n + beat.frames, 0);

export const ProductRoot: React.FC = () => <>
  <Composition id="Product-Reel" component={ProductFilm} width={1080} height={1920} fps={30} durationInFrames={durationFor(config)} defaultProps={{ config }} calculateMetadata={({ props }) => ({ durationInFrames: durationFor(props.config) })} />
  <Composition id="Product-Wide" component={ProductFilm} width={1920} height={1080} fps={30} durationInFrames={durationFor(config)} defaultProps={{ config }} calculateMetadata={({ props }) => ({ durationInFrames: durationFor(props.config) })} />
</>;
