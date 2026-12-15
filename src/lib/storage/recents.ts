import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';

import type { PrintKind } from '@/lib/printer/types';
import { notifyLocalChange, notifyLocalDelete } from '@/lib/sync/hooks';

export type RecentItem = {
  id: string;
  title: string;
  kind: PrintKind;
  uri?: string;
  html?: string;
  /** Large pages (embedded photos) are kept in a file instead of AsyncStorage. */
  htmlFile?: string;
  mimeType?: string;
  at: number;
};

const KEY = 'a4.print.recents';
const MAX = 20;
/** Android keeps each AsyncStorage value in one ~2 MB SQLite row: stay well under it. */
const INLINE_HTML_LIMIT = 60_000;

function folder() {
  const dir = new Directory(Paths.document, 'recents');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

async function writeList(next: RecentItem[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(next.slice(0, MAX)));
}

export async function addRecent(item: RecentItem) {
  let entry = item;
  if (item.html && item.html.length > INLINE_HTML_LIMIT) {
    try {
      const file = new File(folder(), `${item.id.replace(/[^\w-]+/g, '_')}.html`);
      await file.write(item.html);
      entry = { ...item, html: undefined, htmlFile: file.uri };
    } catch {
      entry = { ...item, html: undefined };
    }
  }
  const items = await loadRecents();
  const next = [entry, ...items.filter((existing) => existing.id !== entry.id)];
  for (const dropped of next.slice(MAX)) {
    if (dropped.htmlFile) {
      try {
        new File(dropped.htmlFile).delete();
      } catch {
        // Already gone.
      }
    }
  }
  await writeList(next);
  // Only small pages (kept inline) travel to the cloud; big ones stay on this phone.
  if (entry.html) notifyLocalChange('recents', entry.id);
  for (const dropped of next.slice(MAX)) if (dropped.html) notifyLocalDelete('recents', dropped.id);
}

/** Cloud sync: adds or replaces a recent print without telling the sync engine. */
export async function putRecentFromSync(item: RecentItem) {
  const items = await loadRecents();
  const next = [item, ...items.filter((existing) => existing.id !== item.id)].sort((a, b) => b.at - a.at);
  await writeList(next);
}

/** Cloud sync: removes a recent print without telling the sync engine. */
export async function removeRecentFromSync(id: string) {
  const items = await loadRecents();
  await writeList(items.filter((item) => item.id !== id));
}

export async function loadRecents(): Promise<RecentItem[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw) as RecentItem[];
  } catch {
    // An older build may have stored pages too big to read back: start the list again.
    await AsyncStorage.removeItem(KEY).catch(() => undefined);
    return [];
  }
}

/** The page HTML of a recent item, wherever it is kept. */
export async function recentHtml(item: RecentItem): Promise<string | undefined> {
  if (item.html) return item.html;
  if (!item.htmlFile) return undefined;
  try {
    return await new File(item.htmlFile).text();
  } catch {
    return undefined;
  }
}
