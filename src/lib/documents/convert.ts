import { File, Paths } from 'expo-file-system';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';

import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';
import type { PreviewPayload } from '@/lib/preview-session';

function extensionOf(name: string) {
  const parts = name.toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() ?? '' : '';
}

function xmlTagTexts(xml: string, tag: string) {
  const matches = xml.matchAll(new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, 'g'));
  return [...matches].map((match) => match[1]).filter(Boolean);
}

async function readBytes(uri: string) {
  const file = new File(uri);
  return file.bytes();
}

async function readText(uri: string) {
  const file = new File(uri);
  return file.text();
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

async function convertDocx(uri: string) {
  const zip = await JSZip.loadAsync(await readBytes(uri));
  const xml = await zip.file('word/document.xml')?.async('string');
  if (!xml) throw new Error('Could not read Word document');
  const paragraphs = xml.split(/<w:p[\s>]/).map((block) => xmlTagTexts(block, 'w:t').join(''));
  const body = paragraphs
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
  return wrapPrintHtml(body || '<p>Empty document</p>');
}

async function convertXlsx(uri: string) {
  const workbook = XLSX.read(await readBytes(uri), { type: 'array' });
  const sheets = workbook.SheetNames.map((sheetName) => {
    const html = XLSX.utils.sheet_to_html(workbook.Sheets[sheetName]);
    return `<h2>${escapeHtml(sheetName)}</h2>${html}`;
  });
  return wrapPrintHtml(sheets.join('') || '<p>Empty spreadsheet</p>');
}

async function convertPptx(uri: string) {
  const zip = await JSZip.loadAsync(await readBytes(uri));
  const slides = Object.keys(zip.files)
    .filter((path) => /ppt\/slides\/slide\d+\.xml$/.test(path))
    .sort();
  const pages = [];
  for (const [index, path] of slides.entries()) {
    const xml = await zip.file(path)?.async('string');
    const texts = xml ? xmlTagTexts(xml, 'a:t') : [];
    pages.push(
      `<section><h2>Slide ${index + 1}</h2>${
        texts.length
          ? texts.map((line) => `<p>${escapeHtml(line)}</p>`).join('')
          : '<p>No text on this slide</p>'
      }</section>`
    );
  }
  return wrapPrintHtml(pages.join('') || '<p>Empty presentation</p>');
}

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
    if (ext === 'docx' || mime.includes('wordprocessingml')) {
      return { ...base, html: await convertDocx(params.uri) };
    }
    if (ext === 'xlsx' || mime.includes('spreadsheetml')) {
      return { ...base, html: await convertXlsx(params.uri) };
    }
    if (ext === 'pptx' || mime.includes('presentationml')) {
      return { ...base, html: await convertPptx(params.uri) };
    }
    if (['doc', 'xls', 'ppt'].includes(ext)) {
      return {
        ...base,
        html: wrapPrintHtml(
          `<p><strong>${escapeHtml(params.name)}</strong></p><p>This older Office format will print when a printer is connected. Convert to .docx, .xlsx, or .pptx for a richer preview.</p>`
        ),
      };
    }
    if (ext === 'pdf') {
      return convertPdf(params.uri, params.name);
    }
    const text = await readText(params.uri);
    return { ...base, html: wrapPrintHtml(`<pre>${escapeHtml(text)}</pre>`) };
  } catch {
    if (ext === 'pdf' || mime.includes('pdf')) {
      return convertPdf(params.uri, params.name);
    }
    return {
      ...base,
      html: wrapPrintHtml(
        `<p><strong>${escapeHtml(params.name)}</strong></p><p>This file is loaded and ready to send to the printer.</p>`
      ),
    };
  }
}
