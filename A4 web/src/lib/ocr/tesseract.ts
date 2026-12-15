import type { Worker as TessWorker } from 'tesseract.js';

import type { TesseractPageLike } from '@/lib/ocr';

/*
 * Tesseract.js, loaded only when someone reads a page. Recognition runs in its own web worker;
 * the engine (WebAssembly) and the language data come from the jsDelivr CDN on first use
 * (about 10–20 MB with Hindi) and are cached by the browser after that.
 */

export type OcrLangCode = 'eng' | 'hin';

export type OcrProgress = { label: string; fraction: number };

let worker: Promise<TessWorker> | null = null;
let workerLangs = '';
let listener: ((progress: OcrProgress) => void) | null = null;

const STEPS: Record<string, string> = {
  'loading tesseract core': 'Loading the reading engine…',
  'initializing tesseract': 'Starting the reading engine…',
  'initialized tesseract': 'Starting the reading engine…',
  'loading language traineddata': 'Downloading language data…',
  'loading language traineddata (from cache)': 'Loading language data…',
  'initializing api': 'Getting ready…',
  'initialized api': 'Getting ready…',
  'recognizing text': 'Reading text…',
};

function getWorker(langs: OcrLangCode[]) {
  const key = langs.join('+');
  if (worker && workerLangs === key) return worker;
  if (worker) {
    const old = worker;
    void old.then((item) => item.terminate()).catch(() => undefined);
  }
  workerLangs = key;
  const created = (async () => {
    const { createWorker, PSM } = await import('tesseract.js');
    const created = await createWorker(langs, undefined, {
      logger: (message) => listener?.({ label: STEPS[message.status] ?? 'Working…', fraction: message.progress ?? 0 }),
    });
    // tesseract.js reads the page as ONE block by default, which drops big headings and mixes columns.
    // Automatic page layout finds headings, columns and tables; the shared engine does the rest.
    await created.setParameters({ tessedit_pageseg_mode: PSM.AUTO });
    return created;
  })();
  worker = created;
  created.catch(() => {
    if (worker === created) worker = null;
  });
  return created;
}

export type TesseractRead = {
  page: TesseractPageLike;
  /** Small skew Tesseract straightened before reading; the boxes refer to the straightened image. */
  rotateRadians: number;
  confidence: number;
};

/** Reads one image (a canvas is fastest). */
export async function readImage(image: HTMLCanvasElement | Blob, langs: OcrLangCode[], onProgress?: (progress: OcrProgress) => void): Promise<TesseractRead> {
  listener = onProgress ?? null;
  try {
    const ready = await getWorker(langs.length ? langs : ['eng']);
    const result = await ready.recognize(image, { rotateAuto: true }, { blocks: true, text: true });
    return { page: result.data, rotateRadians: result.data.rotateRadians ?? 0, confidence: result.data.confidence / 100 };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (/fetch|network|load/i.test(message)) {
      throw new Error('Could not download the reading engine. Check the connection and try again.');
    }
    throw error instanceof Error ? error : new Error(message);
  } finally {
    listener = null;
  }
}

/** Frees the worker (and its memory) when leaving the page. */
export function stopOcr() {
  const current = worker;
  worker = null;
  workerLangs = '';
  void current?.then((item) => item.terminate()).catch(() => undefined);
}
