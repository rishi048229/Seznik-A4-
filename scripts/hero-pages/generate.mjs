#!/usr/bin/env node
/**
 * Draws the pages the website's hero prints: real Canvas templates, 1000 px wide, saved to "A4 web/public/pages".
 *
 *   node scripts/hero-pages/generate.mjs
 *
 * To print another template there, add its id here and in "A4 web/src/pages/site/home/hero-pages.ts".
 */
import { Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { build } from 'esbuild';

const IDS = [
  'bonafide-certificate', 'gov-circular', 'tender-notice',
  'affidavit', 'legal-notice', 'vakalatnama-cover',
  'police-public-notice', 'lost-article-report',
  'project-report', 'resume-pro',
  'price-list', 'festive-offer',
];
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'A4 web/public/pages');
const WIDTH = 1000;
const MM = 96 / 25.4;
const CHROME = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean).find((p) => existsSync(p));
if (!CHROME) throw new Error('No Chrome or Edge found. Set CHROME_PATH.');

const work = mkdtempSync(path.join(tmpdir(), 'hero-pages-'));
const outfile = path.join(work, 'templates.mjs');
await build({
  stdin: { contents: "export { TEMPLATES, templatePreviewDoc } from '@/lib/canvas/templates'; export { pageSnippet } from '@/lib/canvas/html';", resolveDir: ROOT, loader: 'ts' },
  bundle: true, platform: 'node', format: 'esm', outfile, alias: { '@': path.join(ROOT, 'src') }, logLevel: 'error',
});
const { TEMPLATES, templatePreviewDoc, pageSnippet } = await import(pathToFileURL(outfile).href);

const port = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(work, 'profile')}`, '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
try {
  let page;
  for (let i = 0; i < 60 && !page; i += 1) {
    await new Promise((r) => setTimeout(r, 250));
    page = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => undefined);
  }
  if (!page) throw new Error('The browser did not start.');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, no) => ((ws.onopen = ok), (ws.onerror = no)));
  let last = 0;
  const waiting = new Map();
  ws.onmessage = (m) => {
    const { id, result, error } = JSON.parse(m.data);
    const w = waiting.get(id);
    waiting.delete(id);
    if (w) error ? w.no(new Error(error.message)) : w.ok(result);
  };
  const send = (method, params = {}) => new Promise((ok, no) => (waiting.set(++last, { ok, no }), ws.send(JSON.stringify({ id: last, method, params }))));
  await send('Page.enable');
  mkdirSync(OUT, { recursive: true });
  for (const id of IDS) {
    const template = TEMPLATES.find((t) => t.id === id);
    if (!template) throw new Error(`No template called ${id}`);
    const doc = templatePreviewDoc(template);
    const { html, css } = pageSnippet(doc, 0);
    const width = Math.round(doc.w * MM);
    const height = Math.round(doc.h * MM);
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: WIDTH / width, mobile: false });
    const { frameTree } = await send('Page.getFrameTree');
    await send('Page.setDocumentContent', { frameId: frameTree.frame.id, html: `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#fff}${css}</style>${html}` });
    await send('Runtime.evaluate', { expression: 'new Promise((r) => setTimeout(r, 250)).then(() => document.fonts.ready).then(() => Promise.all([...document.images].map((i) => i.decode().catch(() => 0)))).then(() => 1)', awaitPromise: true });
    const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 78 });
    const image = Buffer.from(data, 'base64');
    writeFileSync(path.join(OUT, `${id}.webp`), image);
    console.log(id, `${doc.w}x${doc.h} mm`, `${(image.length / 1024).toFixed(0)} KB`);
  }
  ws.close();
} finally {
  await new Promise((done) => (chrome.once('exit', done), chrome.kill()));
  try {
    rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch {
    /* the browser can hold its profile a moment longer; a leftover temp folder is harmless */
  }
}
