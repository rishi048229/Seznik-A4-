import AsyncStorage from '@/lib/sync/synced-storage';

export type PaperId = 'a4' | 'letter' | 'square';
export type UnitId = 'mm' | 'inch';

export type AppSettings = {
  paper: PaperId;
  unit: UnitId;
};

export const PAPER_OPTIONS: { id: PaperId; label: string; pageCss: string }[] = [
  { id: 'a4', label: 'A4 / 210×297mm', pageCss: 'A4' },
  { id: 'letter', label: 'Letter / 216×279mm', pageCss: 'Letter' },
  { id: 'square', label: '216×216mm', pageCss: '216mm 216mm' },
];

const KEY = 'a4.print.settings';
const DEFAULTS: AppSettings = { paper: 'a4', unit: 'mm' };

export async function loadSettings(): Promise<AppSettings> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return DEFAULTS;
  try {
    return { ...DEFAULTS, ...(JSON.parse(raw) as AppSettings) };
  } catch {
    return DEFAULTS;
  }
}

export async function saveSettings(next: Partial<AppSettings>) {
  const current = await loadSettings();
  const merged = { ...current, ...next };
  await AsyncStorage.setItem(KEY, JSON.stringify(merged));
  return merged;
}

export function paperLabel(id: PaperId) {
  return PAPER_OPTIONS.find((item) => item.id === id)?.label ?? 'A4 / 210×297mm';
}
