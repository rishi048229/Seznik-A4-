import { requireOptionalNativeModule } from 'expo-modules-core';

export type Box = [x: number, y: number, width: number, height: number];

export type OcrWord = { text: string; box: Box };
export type OcrLine = { text: string; box: Box; confidence: number; words: OcrWord[] };
export type OcrBlock = { text: string; box: Box; lines: OcrLine[] };

export type OcrResult = {
  text: string;
  /** Size of the image the boxes refer to. */
  width: number;
  height: number;
  /** Pages in the source (1 for images). */
  pageCount: number;
  blocks: OcrBlock[];
};

export type OcrScript = 'latin' | 'devanagari';

export type SavedImage = { uri: string; width: number; height: number };

export type ExtractedElement = SavedImage & {
  /** Where it sat in the source image. */
  x: number;
  y: number;
  sourceWidth: number;
  sourceHeight: number;
};

export type ScanResult = {
  /** One JPEG per page, cropped and cleaned by the scanner. */
  pages: string[];
  /** The same pages as one PDF. */
  pdf: string | null;
  pageCount: number;
};

export type StencilMode = 'lines' | 'outline' | 'solid';

export type StencilOptions = {
  mode?: StencilMode;
  /** 1 (only the strongest lines) to 5 (every detail). */
  detail?: number;
  /** 1 (thin) to 5 (thick). */
  thickness?: number;
  clean?: boolean;
  page?: number;
};

/** A worksheet with its handwriting found. See src/lib/handwriting/clean-page.ts for what `map` holds. */
export type CleanedPage = {
  /** JPEG of the page in even light, handwriting still on it. */
  page: string;
  /** PNG of the same size. */
  map: string;
  width: number;
  height: number;
  /** Dots of handwriting found, by ink number. */
  found: number[];
};

type NativeVision = {
  recognizeText(uri: string, options: { script: OcrScript; page: number }): Promise<OcrResult>;
  scanDocuments(options: { pageLimit: number; gallery: boolean }): Promise<ScanResult | null>;
  removeBackground(uri: string, options: { background: string; page: number }): Promise<SavedImage>;
  extractSubjects(uri: string, options: { background: string; page: number }): Promise<ExtractedElement[]>;
  extractPdfImages(uri: string): Promise<SavedImage[]>;
  makeStencil(uri: string, options: Required<StencilOptions>): Promise<SavedImage>;
  /** Not in apps from before January 2027. */
  cleanPage?(uri: string, maxSide: number): Promise<CleanedPage>;
};

const native = requireOptionalNativeModule<NativeVision>('A4Vision');

function need() {
  if (!native) {
    throw new Error('Text reading and scanning need the latest Seznik A4 app. Install the new version and try again.');
  }
  return native;
}

/** On-device vision (Google ML Kit). Nothing leaves the phone. */
export const vision = {
  isAvailable() {
    return native != null;
  },
  /** Reads printed text from a photo or one PDF page. */
  recognizeText(uri: string, options: { script?: OcrScript; page?: number } = {}) {
    return need().recognizeText(uri, { script: options.script ?? 'latin', page: options.page ?? 0 });
  },
  /** Opens Google's document scanner (edge detection, crop, shadow and colour clean-up). Null if cancelled. */
  scanDocuments(options: { pageLimit?: number; gallery?: boolean } = {}) {
    return need().scanDocuments({ pageLimit: options.pageLimit ?? 20, gallery: options.gallery ?? true });
  },
  /** Keeps the person or object and replaces the background ('transparent' or '#RRGGBB'). */
  removeBackground(uri: string, options: { background?: string; page?: number } = {}) {
    return need().removeBackground(uri, { background: options.background ?? 'transparent', page: options.page ?? 0 });
  },
  /** Cuts every person or object out of the picture separately. */
  extractSubjects(uri: string, options: { background?: string; page?: number } = {}) {
    return need().extractSubjects(uri, { background: options.background ?? 'transparent', page: options.page ?? 0 });
  },
  /** Photos stored inside a PDF. */
  extractPdfImages(uri: string) {
    return need().extractPdfImages(uri);
  },
  /** Turns a photo into a black-on-white tattoo stencil. */
  makeStencil(uri: string, options: StencilOptions = {}) {
    return need().makeStencil(uri, {
      mode: options.mode ?? 'lines',
      detail: options.detail ?? 3,
      thickness: options.thickness ?? 2,
      clean: options.clean ?? true,
      page: options.page ?? 0,
    });
  },
  /** Whether this app can find handwriting natively. Older ones do it in JavaScript, which is much slower. */
  canCleanPage() {
    return native?.cleanPage != null;
  },
  /** Finds the handwriting on a photographed worksheet. */
  cleanPage(uri: string, maxSide: number) {
    const module = need();
    if (!module.cleanPage) throw new Error('This needs the latest Seznik A4 app.');
    return module.cleanPage(uri, maxSide);
  },
};
