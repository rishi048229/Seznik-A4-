/**
 * Canvas studio document model. Everything is in millimetres on the page; rotation is degrees
 * about the element's centre. Pure data: no React, no Skia, so it can be saved, tested and turned
 * into print HTML anywhere.
 */
import type { Symbology } from '@/lib/printables/barcodes';

export type FontKey = 'switzer' | 'roboto' | 'serif' | 'mono' | 'casual' | 'condensed';
export type Align = 'left' | 'center' | 'right';
export type ImageMode = 'color' | 'gray' | 'bw';
export type PatternKind = 'none' | 'dots' | 'grid' | 'lines' | 'checks';

type Base = {
  id: string;
  /** Top-left of the unrotated box. */
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  opacity: number;
  locked?: boolean;
};

export type TextEl = Base & {
  type: 'text';
  text: string;
  font: FontKey;
  /** Points. */
  size: number;
  bold: boolean;
  italic: boolean;
  color: string;
  align: Align;
  /** Multiplier, 1 = the font's own line height. */
  lineHeight: number;
  /** Em. */
  letterSpacing: number;
  shadow: boolean;
};

/** 'rect' | 'round' | 'ellipse' | 'line' or the key of an icon in icons.ts. */
export type ShapeEl = Base & {
  type: 'shape';
  kind: string;
  /** '' = no fill. */
  fill: string;
  /** '' = no outline. */
  stroke: string;
  /** mm. */
  strokeW: number;
  /** mm, for 'round'. */
  radius: number;
  dash: boolean;
};

export type ImageEl = Base & {
  type: 'image';
  uri: string;
  /** A library flash design: the uri is resolved from it each time the design is opened. */
  tattooId?: string;
  fit: 'cover' | 'contain';
  mode: ImageMode;
  /** -1 … 1 */
  brightness: number;
  /** 0.4 … 2.5 */
  contrast: number;
  /** 0 … 1, for mode 'bw'. */
  threshold: number;
  /** Natural width ÷ height. */
  aspect: number;
};

export type QrLevel = 'L' | 'M' | 'Q' | 'H';

/**
 * A QR code or a barcode. The symbol always fills the element's box exactly (a QR code keeps the
 * box square), and the quiet margin is part of the box, so the selection frame is the symbol.
 */
export type CodeEl = Base & {
  type: 'code';
  kind: 'qr' | 'barcode';
  value: string;
  color: string;
  /** Barcode type. Missing = 'code39' (designs saved before the choice existed). */
  symbology?: Symbology;
  /** QR error correction. Missing = 'M'. */
  ec?: QrLevel;
  /** Barcode: print the number under the bars. Missing = true. */
  showText?: boolean;
  /** Blank margin inside the box: 0 none, 1 small, 2 normal. Missing = 1. */
  quiet?: 0 | 1 | 2;
};

export type DrawEl = Base & {
  type: 'draw';
  /** Each stroke: x,y,x,y… in mm inside the element's box. */
  strokes: number[][];
  color: string;
  /** mm. */
  width: number;
};

export type El = TextEl | ShapeEl | ImageEl | CodeEl | DrawEl;
export type ElType = El['type'];

export type Page = {
  id: string;
  bg: string;
  pattern: PatternKind;
  patternColor: string;
  /** mm between pattern marks. */
  patternGap: number;
  elements: El[];
};

export type Doc = {
  id: string;
  name: string;
  /** Page size in mm; every page of a design shares it. */
  w: number;
  h: number;
  presetId: string;
  pages: Page[];
  createdAt: number;
  updatedAt: number;
};

export type DocSummary = {
  id: string;
  name: string;
  w: number;
  h: number;
  pageCount: number;
  updatedAt: number;
  /** Sketch of the first page, so lists need no rendering. */
  sketch: SketchBox[];
  bg: string;
};

export type SketchBox = { x: number; y: number; w: number; h: number; kind: ElType; color: string };

let counter = 0;
export function uid(prefix = 'e') {
  counter += 1;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

export function round1(value: number) {
  return Math.round(value * 10) / 10;
}
export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
