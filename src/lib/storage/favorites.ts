import AsyncStorage from '@/lib/sync/synced-storage';

const KEY = 'a4.print.favorites';

export async function loadFavorites(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

export async function toggleFavorite(id: string): Promise<string[]> {
  const current = await loadFavorites();
  const next = current.includes(id) ? current.filter((item) => item !== id) : [id, ...current];
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
