import { File, Paths } from 'expo-file-system';

import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';
import type { PreviewPayload } from '@/lib/preview-session';

function extensionOf(name: string) {
  const parts = name.toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() ?? '' : '';
}

async function readBytes(uri: string) {
  const file = new File(uri);
  return file.bytes();
}

async function readText(uri: string) {
  // Notepad and Excel also save text in older encodings (UTF-16, Windows): plain .text() would garble those.
  const { decodeText } = await import('@/lib/convert/doc-html');
  return decodeText(await readBytes(uri));
}

function formatSize(bytes?: number) {
  if (!bytes || bytes <= 0) return '';
  if (bytes > 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

async function copyToCache(uri: string, name: string) {
  try {
    const source = new File(uri);
    const safe = name.replace(/[^\w.-]+/g, '_').slice(0, 40) || 'document';
    const dest = new File(Paths.cache, `a4-${Date.now()}-${safe}`);
    await source.copy(dest);
    return dest;
  } catch {
    return new File(uri);
  }
}

async function convertPdf(uri: string, name: string): Promise<PreviewPayload> {
  const file = await copyToCache(uri, name.endsWith('.pdf') ? name : `${name}.pdf`);
  const sizeLabel = formatSize(typeof file.size === 'number' ? file.size : undefined);
  const html = wrapPrintHtml(`
    <div style="border:2px dashed #1E88E5;border-radius:18px;padding:32px;text-align:center;min-height:280px;">
      <div style="display:inline-block;background:#E3F2FD;color:#1565C0;font-weight:800;letter-spacing:1px;padding:8px 14px;border-radius:10px;">PDF</div>
      <h1 style="margin:16px 0 8px;font-size:20px;color:#0F2744;">${escapeHtml(name)}</h1>
      <p style="margin:0;color:#5A7189;">${escapeHtml(sizeLabel || 'A4 document')} · ready to print</p>
      <p style="margin:18px auto 0;max-width:280px;color:#5A7189;">The file is loaded on this phone. Print sends the original PDF to your A4 printer.</p>
    </div>
  `);
  return {
    title: name,
    kind: 'document',
    html,
    uri: file.uri,
    mimeType: 'application/pdf',
  };
}

/** Files the PDF tools can lay out as A4 pages with their pictures, by their ending. */
const OFFICE = new Set(['docx', 'xlsx', 'xls', 'ods', 'csv', 'pptx', 'odt', 'rtf', 'epub', 'md', 'markdown', 'html', 'htm', 'svg']);
const MIME_EXT: [string, string][] = [
  ['wordprocessingml', 'docx'],
  ['spreadsheetml', 'xlsx'],
  ['presentationml', 'pptx'],
  ['opendocument.text', 'odt'],
  ['opendocument.spreadsheet', 'ods'],
  ['rtf', 'rtf'],
  ['epub', 'epub'],
  ['text/csv', 'csv'],
  ['text/html', 'html'],
  ['svg', 'svg'],
];

/** The same converters as PDF & Convert, loaded only when such a file is opened. */
async function officeHtml(uri: string, ext: string): Promise<{ html: string; landscape?: boolean }> {
  if (ext === 'pptx') return (await import('@/lib/convert/pptx')).pptxToHtml(await readBytes(uri));
  if (ext === 'odt' || ext === 'rtf' || ext === 'epub' || ext === 'svg') {
    const open = await import('@/lib/convert/open-docs');
    if (ext === 'odt') return open.odtToHtml(await readBytes(uri));
    if (ext === 'epub') return open.epubToHtml(await readBytes(uri));
    if (ext === 'rtf') return open.rtfToPages(open.rtfText(await readBytes(uri)));
    return open.svgToHtml(await readText(uri));
  }
  const docs = await import('@/lib/convert/documents');
  if (ext === 'docx') return docs.docxToHtml(await readBytes(uri));
  if (ext === 'md' || ext === 'markdown') return { html: await docs.markdownToHtml(await readText(uri)) };
  if (ext === 'html' || ext === 'htm') return { html: (await import('@/lib/convert/doc-html')).htmlToPrintHtml(await readText(uri)) };
  const book = await docs.readSheetBook(ext === 'csv' ? { text: await readText(uri) } : { bytes: await readBytes(uri) });
  return docs.sheetsToHtml(book, { header: true });
}

/** The file as a PDF, so the preview shows the real pages and lets the person choose which to print. */
async function convertOffice(uri: string, name: string, ext: string): Promise<PreviewPayload> {
  const { html, landscape } = await officeHtml(uri, ext);
  const { htmlToPdfFile, safeName } = await import('@/lib/convert/phone-files');
  const pdf = await htmlToPdfFile(html, safeName(name), landscape ?? /size:\s*A4 landscape/.test(html));
  const { pdfInfo } = await import('@/lib/convert/pdf-tools');
  const pageCount = (await pdfInfo(await readBytes(pdf))).pageCount;
  return { title: name, kind: 'document', uri: pdf, mimeType: 'application/pdf', pageCount };
}

/** Its message is written for the person who picked the file. */
class UnreadableFileError extends Error {}

export async function fileToPreview(params: {
  uri: string;
  name: string;
  mimeType?: string | null;
}): Promise<PreviewPayload> {
  const ext = extensionOf(params.name);
  const mime = params.mimeType ?? '';
  const base = {
    title: params.name,
    kind: 'document' as const,
    mimeType: mime || undefined,
  };

  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'heic'].includes(ext)) {
    return { ...base, kind: 'image', uri: params.uri, mimeType: mime || 'image/jpeg' };
  }

  if (mime.includes('pdf') || ext === 'pdf') {
    return convertPdf(params.uri, params.name);
  }

  try {
    if (ext === 'txt' || mime === 'text/plain') {
      const text = await readText(params.uri);
      return { ...base, html: wrapPrintHtml(`<pre>${escapeHtml(text)}</pre>`) };
    }
    const type = OFFICE.has(ext) ? ext : MIME_EXT.find(([part]) => mime.includes(part))?.[1];
    if (type) return await convertOffice(params.uri, params.name, type);
    if (['doc', 'ppt'].includes(ext)) {
      throw new UnreadableFileError(`This is an old Office file (.${ext}). Open it in Word or PowerPoint, save it as .${ext}x or PDF, then try again.`);
    }
    const text = await readText(params.uri);
    return { ...base, html: wrapPrintHtml(`<pre>${escapeHtml(text)}</pre>`) };
  } catch (error) {
    if (error instanceof UnreadableFileError) throw error;
    throw new UnreadableFileError('This file could not be read. It may be damaged or locked with a password. Save it as PDF and try again.');
  }
}
