import type { PhotoEdit } from '@/lib/photo-edit';
import type { PrintSettings } from '@/lib/printer/settings';
import type { OfficialHint, OfficialMeta } from '@/lib/printer/thermal-notice';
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
  /** Official papers (legal, certificates, ID photos…) get the "thermal prints fade" notice before printing. */
  official?: OfficialHint;
  /** Template / design metadata (audience, category) the notice reads when there is no explicit hint. */
  officialMeta?: OfficialMeta | null;
  /** The photo editor changed this picture: the untouched one and what was done, so it can be edited again. */
  edited?: { from: string; mimeType?: string; edit: PhotoEdit };
};

let current: PreviewPayload | null = null;

export function setPreview(payload: PreviewPayload) {
  current = payload;
}

/** The photo editor is done: the preview under it shows this picture. `from` is the untouched one. */
export function setEditedPhoto(uri: string, from: string, edit: PhotoEdit | null) {
  if (!current) return;
  const mimeType = current.edited ? current.edited.mimeType : current.mimeType;
  current = edit ? { ...current, uri, mimeType: 'image/jpeg', edited: { from, mimeType, edit } } : { ...current, uri: from, mimeType, edited: undefined };
}

export function getPreview(): PreviewPayload | null {
  return current;
}
