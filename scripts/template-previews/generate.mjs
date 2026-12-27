#!/usr/bin/env node
/**
 * Makes the phone app's template thumbnails from the real document renderers.
 *
 *   node scripts/template-previews/generate.mjs            # every entry
 *   node scripts/template-previews/generate.mjs rent bill  # only these kinds
 *
 * Bundles src/lib/printables/template-previews.ts with esbuild, renders every entry's sample
 * document in headless Chrome (or Edge) over the DevTools protocol, and saves a small WebP per
 * entry to assets/template-previews/. Then writes src/components/template-preview-images.ts,
 * the require() map the app's pickers read. Run it after changing a design or adding one.
 */
import { Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT_DIR = path.join(ROOT, 'assets/template-previews');
const MAP_FILE = path.join(ROOT, 'src/components/template-preview-images.ts');
const PX_PER_MM = 96 / 25.4;
/** Thumbnail width in px: portrait pages, and wide ones (certificates, card and receipt crops). */
const THUMB_W = { tall: 300, wide: 400 };
const QUALITY = 72;

const BROWSERS = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

async function loadPreviews(work) {
  const outfile = path.join(work, 'previews.mjs');
  await build({
    stdin: {
      contents: "export { allPreviewEntries, previewDoc, previewKey } from '@/lib/printables/template-previews';",
      resolveDir: ROOT,
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile,
    alias: { '@': path.join(ROOT, 'src') },
    logLevel: 'error',
  });
  return import(pathToFileURL(outfile).href);
}

/** A minimal DevTools-protocol client over Node's built-in WebSocket. */
async function openBrowser(work) {
  const exe = BROWSERS.find((p) => existsSync(p));
  if (!exe) throw new Error('No Chrome or Edge found. Set CHROME_PATH.');
  const port = 9400 + Math.floor(Math.random() * 400);
  const proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(work, 'profile')}`, '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 60 && !target; i += 1) {
    await new Promise((r) => setTimeout(r, 250));
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      target = list.find((t) => t.type === 'page');
    } catch {
      /* not up yet */
    }
  }
  if (!target) throw new Error('The browser did not start.');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let id = 0;
  const waiting = new Map();
  const events = new Map();
  ws.onmessage = (message) => {
    const data = JSON.parse(message.data);
    if (data.id && waiting.has(data.id)) {
      const { resolve, reject } = waiting.get(data.id);
      waiting.delete(data.id);
      if (data.error) reject(new Error(data.error.message));
      else resolve(data.result);
    } else if (data.method && events.has(data.method)) {
      events.get(data.method)();
      events.delete(data.method);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      id += 1;
      waiting.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const once = (method) => new Promise((resolve) => events.set(method, resolve));
  return {
    send,
    once,
    close: () =>
      new Promise((resolve) => {
        ws.close();
        proc.once('exit', resolve);
        proc.kill();
      }),
  };
}

async function shoot(cdp, doc) {
  const width = Math.round(doc.width * PX_PER_MM);
  const height = Math.round(doc.height * PX_PER_MM);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const { frameTree } = await cdp.send('Page.getFrameTree');
  const loaded = cdp.once('Page.loadEventFired');
  await cdp.send('Page.setDocumentContent', { frameId: frameTree.frame.id, html: doc.html });
  await Promise.race([loaded, new Promise((r) => setTimeout(r, 1500))]);
  await cdp.send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => true)', awaitPromise: true });
  const thumb = doc.width > doc.height ? THUMB_W.wide : THUMB_W.tall;
  const { data } = await cdp.send('Page.captureScreenshot', {
    format: 'webp',
    quality: QUALITY,
    clip: { x: 0, y: 0, width, height, scale: thumb / width },
  });
  return Buffer.from(data, 'base64');
}

function writeMap(keys) {
  const lines = keys
    .sort()
    .map((key) => `  '${key}': require('../../assets/template-previews/${key}.webp'),`)
    .join('\n');
  writeFileSync(
    MAP_FILE,
    `// Generated by scripts/template-previews/generate.mjs. Do not edit by hand: run the script.
// Real thumbnails of every design picker entry, rendered from the documents themselves.

export const TEMPLATE_PREVIEW_IMAGES: Record<string, number> = {
${lines}
};
`
  );
}

async function main() {
  const only = new Set(process.argv.slice(2));
  const work = mkdtempSync(path.join(tmpdir(), 'tpl-previews-'));
  const { allPreviewEntries, previewDoc, previewKey } = await loadPreviews(work);
  mkdirSync(OUT_DIR, { recursive: true });
  const entries = allPreviewEntries();
  const cdp = await openBrowser(work);
  await cdp.send('Page.enable');
  let bytes = 0;
  try {
    for (const { kind, value } of entries) {
      if (only.size && !only.has(kind)) continue;
      const key = previewKey(kind, value);
      const image = await shoot(cdp, previewDoc(kind, value));
      writeFileSync(path.join(OUT_DIR, `${key}.webp`), image);
      bytes += image.length;
      process.stdout.write(`${key} ${(image.length / 1024).toFixed(1)} KB\n`);
    }
  } finally {
    await cdp.close();
  }
  // Drop thumbnails of entries that no longer exist, then rebuild the map from what is on disk.
  const wanted = new Set(entries.map(({ kind, value }) => previewKey(kind, value)));
  for (const file of readdirSync(OUT_DIR)) {
    if (file.endsWith('.webp') && !wanted.has(file.slice(0, -5))) rmSync(path.join(OUT_DIR, file));
  }
  const onDisk = readdirSync(OUT_DIR)
    .filter((file) => file.endsWith('.webp'))
    .map((file) => file.slice(0, -5));
  writeMap(onDisk);
  // The browser can hold its profile a moment after exiting; a leftover temp folder is harmless.
  try {
    rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch {
    /* ignore */
  }
  console.log(`\n${onDisk.length} thumbnails · this run ${(bytes / 1024).toFixed(0)} KB · map: ${path.relative(ROOT, MAP_FILE)}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
