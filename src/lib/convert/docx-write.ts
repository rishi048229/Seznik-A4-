import type JSZip from 'jszip';

import type { BBox, DocBlock, OcrDoc } from '@/lib/ocr/types';

/**
 * An editable Word file (.docx, Office Open XML) from the shared OCR document model (headings, paragraphs,
 * lists, tables, "Label: value" fields). Written by hand with JSZip, so it runs on the phone as well as in
 * the browser: A4 pages (on their side for wide pages), Calibri for English, Nirmala UI for Hindi, page breaks
 * between source pages, and pictures between the words where the caller cut them out.
 */

const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    // Characters XML 1.0 does not allow.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

function run(text: string, opts: { bold?: boolean; size?: number } = {}) {
  const props = `${opts.bold ? '<w:b/><w:bCs/>' : ''}${opts.size ? `<w:sz w:val="${opts.size * 2}"/><w:szCs w:val="${opts.size * 2}"/>` : ''}`;
  // Keep line breaks inside a block as soft breaks.
  const pieces = text.split('\n');
  const words = (piece: string) => piece.split('\t').map((t) => `<w:t xml:space="preserve">${esc(t)}</w:t>`).join('<w:tab/>');
  return pieces.map((piece, i) => `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}${i ? '<w:br/>' : ''}${words(piece)}</w:r>`).join('');
}

const para = (content: string, pPr = '') => `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${content}</w:p>`;

function tableXml(rows: string[][], header: boolean) {
  const width = Math.max(1, ...rows.map((r) => r.length));
  // Wide columns for long cells, narrow ones for numbers.
  const share = Array.from({ length: width }, (_, c) => Math.min(40, Math.max(6, ...rows.map((r) => (r[c] ?? '').length))));
  const all = share.reduce((sum, n) => sum + n, 0);
  const colW = share.map((n) => Math.floor((9638 * n) / all));
  const grid = `<w:tblGrid>${colW.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;
  const border = (side: string) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="888888"/>`;
  const tblPr = `<w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(border).join('')}</w:tblBorders><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>`;
  const body = rows
    .map((row, r) => {
      const isHead = header && r === 0;
      const cells = Array.from({ length: width }, (_, c) => {
        const shade = isHead ? '<w:shd w:val="clear" w:color="auto" w:fill="ECECEC"/>' : '';
        return `<w:tc><w:tcPr><w:tcW w:w="${colW[c]}" w:type="dxa"/>${shade}</w:tcPr>${para(run(row[c] ?? '', { bold: isHead }), '<w:spacing w:after="0"/>')}</w:tc>`;
      }).join('');
      return `<w:tr>${isHead ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${cells}</w:tr>`;
    })
    .join('');
  // Word needs a paragraph after a table.
  return `<w:tbl>${tblPr}${grid}${body}</w:tbl>${para('', '<w:spacing w:after="0"/>')}`;
}

/** A point with its own number or letter ("4. …", "(b) …"): the words line up beside it. */
const POINT = /^(\(?\d{1,3}[.)]|\(?[a-z][.)]|\(?[ivx]{1,5}[.)]|•)\s+(?=\S)/;
const HANGING = '<w:pStyle w:val="ListParagraph"/><w:tabs><w:tab w:val="left" w:pos="454"/></w:tabs><w:ind w:left="454" w:hanging="454"/>';

function blockXml(block: DocBlock): string {
  switch (block.kind) {
    case 'heading':
      return para(run(block.text), `<w:pStyle w:val="Heading${block.level}"/>`);
    case 'list':
      return block.items.map((item, i) => para(run(`${block.ordered ? `${i + 1}.` : '•'}\t${item}`), HANGING)).join('');
    case 'table':
      return block.rows.length ? tableXml(block.rows, block.header) : '';
    case 'field':
      return para(`${run(`${block.label}: `, { bold: true })}${run(block.value)}`);
    default:
      if (POINT.test(block.text)) return para(run(block.text.replace(POINT, '$1\t')), HANGING);
      return block.text.trim() ? para(run(block.text)) : '';
  }
}

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Nirmala UI"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-IN" w:bidi="hi-IN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="34"/><w:szCs w:val="34"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="100"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="80"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="60"/></w:pPr></w:style>
<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
</w:styles>`;

/**
 * A picture to put between the words: its page, its place there in the page's own units, and the file.
 * `pt`: its size in points, when those units are something else (pixels of a page read by OCR).
 */
export type DocxPicture = { page: number; bbox: BBox; pt?: { w: number; h: number }; bytes: Uint8Array; type: 'image/jpeg' | 'image/png' };

/** Where in reading order something at `box` belongs: after what is above it in its column. */
export function readingSpot(boxes: BBox[], box: BBox): number {
  const beside = (b: BBox) => Math.min(b.x + b.w, box.x + box.w) - Math.max(b.x, box.x) > 0;
  const above = (b: BBox) => b.y + b.h / 2 < box.y + Math.min(box.h / 2, 12);
  let last = -1;
  boxes.forEach((b, i) => {
    if (beside(b) && above(b)) last = i;
  });
  if (last >= 0) return last + 1;
  const next = boxes.findIndex((b) => !above(b));
  return next < 0 ? boxes.length : next;
}

const EMU = 12700;
const MARGIN_PT = 56.7;

function pictureXml(picture: DocxPicture, id: number, pageW: number, wide: boolean) {
  const room = (wide ? 841.9 : 595.3) - 2 * MARGIN_PT;
  const tall = (wide ? 595.3 : 841.9) - 2 * MARGIN_PT - 20;
  const size = picture.pt ?? picture.bbox;
  const k = Math.min(1, room / size.w, tall / size.h);
  const cx = Math.round(size.w * k * EMU);
  const cy = Math.round(size.h * k * EMU);
  const middle = (picture.bbox.x + picture.bbox.w / 2) / pageW;
  const align = middle > 0.44 && middle < 0.56 ? 'center' : middle > 0.7 ? 'right' : 'left';
  const drawing = `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Picture ${id}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="Picture ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdPic${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  return para(drawing, `<w:jc w:val="${align}"/>`);
}

const sectXml = (wide: boolean) =>
  `<w:sectPr><w:pgSz ${wide ? 'w:w="16838" w:h="11906" w:orient="landscape"' : 'w:w="11906" w:h="16838"'}/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>`;

/** Starts a page with this piece of the document. */
function onNewPage(xml: string) {
  if (!xml.startsWith('<w:p>')) return `${para('', '<w:pageBreakBefore/><w:spacing w:after="0" w:line="20" w:lineRule="exact"/>')}${xml}`;
  if (!xml.startsWith('<w:p><w:pPr>')) return xml.replace('<w:p>', '<w:p><w:pPr><w:pageBreakBefore/></w:pPr>');
  return xml.replace(/^<w:p><w:pPr>(<w:pStyle [^>]*\/>)?/, (start) => `${start}<w:pageBreakBefore/>`);
}

/** The OCR/text document as .docx bytes. `pageBreaks` starts each source page on a new Word page. */
export async function docToDocx(doc: OcrDoc, options: { pageBreaks?: boolean; pictures?: DocxPicture[] } = {}): Promise<Uint8Array> {
  const pictures = options.pictures ?? [];
  const pages = new Map<number, { box: BBox | null; xml: string }[]>();
  const pageOf = (p: number) => pages.get(p) ?? pages.set(p, []).get(p)!;
  const isWide = (p: number) => !!options.pageBreaks && (doc.pages[p]?.width ?? 0) > (doc.pages[p]?.height ?? 0) * 1.05;
  for (const block of doc.blocks) {
    const xml = blockXml(block);
    if (xml) pageOf(options.pageBreaks || pictures.length ? (block.src?.page ?? 0) : 0).push({ box: block.src?.bbox ?? null, xml });
  }
  const nowhere: BBox = { x: 0, y: 0, w: 0, h: 0 };
  pictures.forEach((picture, i) => {
    const page = pageOf(picture.page);
    page.splice(readingSpot(page.map((b) => b.box ?? nowhere), picture.bbox), 0, { box: picture.bbox, xml: pictureXml(picture, i + 1, doc.pages[picture.page]?.width || 595, isWide(picture.page)) });
  });
  const parts: string[] = [];
  let wide: boolean | null = null;
  for (const [p, blocks] of [...pages].sort((a, b) => a[0] - b[0])) {
    const next = isWide(p);
    if (wide !== null && next !== wide) parts.push(para('', `<w:spacing w:after="0" w:line="20" w:lineRule="exact"/>${sectXml(wide)}`));
    blocks.forEach((b, i) => parts.push(i === 0 && options.pageBreaks && next === wide ? onNewPage(b.xml) : b.xml));
    wide = next;
  }
  if (!parts.length) parts.push(para(run('(No text was found in this PDF.)')));
  const sect = sectXml(wide ?? false);
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${parts.join('')}${sect}</w:body></w:document>`;
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(doc.title)}</dc:title><dc:creator>Seznik A4</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`;

  const mod = await import('jszip');
  const Zip = ((mod as unknown as { default?: typeof JSZip }).default ?? mod) as unknown as typeof JSZip;
  const zip = new Zip();
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`
  );
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`
  );
  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${pictures.map((p, i) => `<Relationship Id="rIdPic${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image${i + 1}.${p.type === 'image/png' ? 'png' : 'jpg'}"/>`).join('')}</Relationships>`
  );
  zip.file('word/document.xml', document);
  pictures.forEach((p, i) => zip.file(`word/media/image${i + 1}.${p.type === 'image/png' ? 'png' : 'jpg'}`, p.bytes));
  zip.file('word/styles.xml', STYLES);
  zip.file('docProps/core.xml', core);
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

export const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
