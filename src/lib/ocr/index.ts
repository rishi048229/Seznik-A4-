/*
 * Shared OCR engine (pure TypeScript, no React Native or DOM imports): the phone feeds it ML Kit
 * results, the website Tesseract.js results. Both get the same layout analysis, entities and print HTML.
 */
export * from './types';
export { analyzeLayout, joinLines, listMarker, type LayoutOptions } from './layout';
export { fromMlKit, fromTesseract, linesFromMlKit, linesFromTesseract, type MlKitResultLike, type TesseractPageLike } from './adapters';
export { docEntities, ENTITY_LABELS, findEntities, formatRupees, gstinValid, repairGstin } from './entities';
export {
  addColumn,
  addRow,
  appendPages,
  blockPlainText,
  convertBlock,
  docFromText,
  docHasHindi,
  docTables,
  docTablesCsv,
  docToMarkdown,
  docToText,
  insertBlock,
  moveBlock,
  newBlock,
  newId,
  normalizeRows,
  removeBlock,
  removeColumn,
  removeRow,
  replacePage,
  rowsToCsv,
  setCell,
  tableToMarkdown,
  toEditableDoc,
  updateBlock,
} from './doc';
export { ocrDocHtml, type OcrPrintMode, type OcrPrintOptions } from './html';
export { detectLang, union } from './geometry';
