import type { PrintSettings } from '@/lib/printer/settings';
import type { PrintKind } from '@/lib/printer/types';

export type PreviewPayload = {
  title: string;
  kind: PrintKind;
  html?: string;
  uri?: string;
  mimeType?: string;
  mirroredDefault?: boolean;
  pageCount?: number;
  /** Print settings to start from for this item (e.g. Scan → sharp text). */
  preset?: Partial<PrintSettings>;
};

let current: PreviewPayload | null = null;

export function setPreview(payload: PreviewPayload) {
  current = payload;
}

export function getPreview(): PreviewPayload | null {
  return current;
}
