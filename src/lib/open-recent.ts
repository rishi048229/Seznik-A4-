import { File } from 'expo-file-system';

import { showError, toast } from '@/lib/dialog';
import { openPreview } from '@/lib/open-preview';
import type { PreviewPayload } from '@/lib/preview-session';
import { recentHtml, type RecentItem } from '@/lib/storage/recents';

/** Is the file a list row points at still there? Android clears picked files out of the cache by itself. */
function stillThere(uri: string) {
  if (!uri.startsWith('file:')) return true;
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

/** Opens a file from a history list, or says that it is gone (the preview would wait for it forever). */
export function openSaved(payload: PreviewPayload) {
  if (!payload.html && !(payload.uri && stillThere(payload.uri))) {
    toast({ message: 'This page is no longer on the phone. Make or pick it again to print it.', tone: 'warning' });
    return;
  }
  openPreview(payload, false);
}

/** Opens a page from "Continue editing" / "Your pages". */
export async function openRecent(item: RecentItem) {
  try {
    const html = await recentHtml(item);
    openSaved({ title: item.title, kind: item.kind, html, uri: item.uri, mimeType: item.mimeType, mirroredDefault: item.kind === 'tattoo' });
  } catch (error) {
    showError('Could not open this page', error, 'Try again.');
  }
}
