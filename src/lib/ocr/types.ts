/* The normalized OCR model shared by the phone (ML Kit) and the website (Tesseract.js). Pure data, no platform code. */

/** A box in the pixels of the image that was read. */
export type BBox = { x: number; y: number; w: number; h: number };

/** 'hi' covers any Devanagari text (Hindi, Marathi…); 'mixed' has both scripts. */
export type OcrLang = 'en' | 'hi' | 'mixed';

export type OcrWord = {
  text: string;
  bbox: BBox;
  /** 0–1. ML Kit has no per-word score, so words carry their line's. */
  confidence: number;
};

export type OcrLine = {
  text: string;
  bbox: BBox;
  /** 0–1. */
  confidence: number;
  words: OcrWord[];
  /** The engine's own paragraph/block id: a hint that two lines belong together. */
  group?: number;
  /** Text size in pixels, steadier than the box height (which grows with descenders). Defaults to bbox.h. */
  size?: number;
};

export type OcrBlockKind = 'heading' | 'paragraph' | 'list' | 'table' | 'field';

export type OcrTable = {
  /** Row-major cell text. Every row has the same number of columns. */
  rows: string[][];
  /** Where each cell's text sat (null for empty cells). */
  boxes: (BBox | null)[][];
  /** First row looks like column titles. */
  header: boolean;
};

export type OcrListItem = { text: string; marker: string };

export type OcrBlock = {
  id: string;
  kind: OcrBlockKind;
  bbox: BBox;
  /** The lines (or line pieces, for tables) the block was built from, in reading order. */
  lines: OcrLine[];
  /** Clean text of the block (paragraph lines joined, list items on their own lines…). */
  text: string;
  lang: OcrLang;
  /** 0–1, weighted by characters. */
  confidence: number;
  /** 0 = left (or only) column, 1 = right column. */
  column: number;
  /** heading: 1 (largest) … 3. */
  level?: 1 | 2 | 3;
  /** list */
  ordered?: boolean;
  items?: OcrListItem[];
  /** table */
  table?: OcrTable;
  /** field ("Name: …") */
  label?: string;
  value?: string;
};

export type OcrEngine = 'mlkit' | 'tesseract';

export type OcrPage = {
  width: number;
  height: number;
  /** In reading order. */
  blocks: OcrBlock[];
  engine: OcrEngine;
  /** 0–1 for the whole page. */
  confidence: number;
  /** Page number in the source (0-based). */
  index: number;
  /** Two-column text was found somewhere on the page. */
  columns: 1 | 2;
};

/* ---------- Editable document ---------- */

/** Where a block came from: page, box and typical line height (pixels), for "keep original layout". */
export type DocSource = { page: number; bbox: BBox; lineH?: number };

type DocBase = { id: string; src?: DocSource; lang?: OcrLang; confidence?: number };

export type DocHeading = DocBase & { kind: 'heading'; text: string; level: 1 | 2 | 3 };
export type DocParagraph = DocBase & { kind: 'paragraph'; text: string };
export type DocList = DocBase & { kind: 'list'; ordered: boolean; items: string[] };
export type DocTable = DocBase & { kind: 'table'; rows: string[][]; header: boolean };
export type DocField = DocBase & { kind: 'field'; label: string; value: string };

export type DocBlock = DocHeading | DocParagraph | DocList | DocTable | DocField;
export type DocBlockKind = DocBlock['kind'];

/** What people edit and print. Small enough to autosave as JSON. */
export type OcrDoc = {
  version: 1;
  title: string;
  /** Size of each source page, for "keep original layout". */
  pages: { width: number; height: number }[];
  blocks: DocBlock[];
};

/* ---------- Entities ---------- */

export type EntityKind = 'phone' | 'email' | 'url' | 'date' | 'amount' | 'gstin' | 'pan' | 'ifsc' | 'pin';

export type OcrEntity = {
  kind: EntityKind;
  /** As it appears on the page. */
  text: string;
  /** Normalized: digits-only phone, ISO date, number for amounts, upper-case codes. */
  value: string;
  /** tel:, mailto: or https: link when the entity can be opened. */
  href?: string;
  /** GSTIN check digit matched (only set for GSTINs). */
  verified?: boolean;
  /** The document block it was found in. */
  blockId?: string;
};
