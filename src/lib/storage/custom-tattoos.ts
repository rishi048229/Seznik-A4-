import AsyncStorage from '@react-native-async-storage/async-storage';

import { notifyLocalChange } from '@/lib/sync/hooks';

export type CustomTattoo = {
  id: string;
  name: string;
  uri: string;
  createdAt: number;
};

const KEY = 'a4.print.customTattoos';

export async function loadCustomTattoos(): Promise<CustomTattoo[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as CustomTattoo[];
  } catch {
    return [];
  }
}

export async function saveCustomTattoo(tattoo: CustomTattoo) {
  const items = await loadCustomTattoos();
  await AsyncStorage.setItem(KEY, JSON.stringify([tattoo, ...items]));
  notifyLocalChange('documents', `tattoo:${tattoo.id}`);
}

/** Cloud sync: adds or replaces a custom tattoo without telling the sync engine. */
export async function putCustomTattooFromSync(tattoo: CustomTattoo) {
  const items = await loadCustomTattoos();
  await AsyncStorage.setItem(KEY, JSON.stringify([tattoo, ...items.filter((t) => t.id !== tattoo.id)]));
}

export async function removeCustomTattooFromSync(id: string) {
  const items = await loadCustomTattoos();
  await AsyncStorage.setItem(KEY, JSON.stringify(items.filter((t) => t.id !== id)));
}
