import * as ImagePicker from 'expo-image-picker';
import { Linking } from 'react-native';

import { confirm } from '@/lib/dialog';

export type PermissionKind = 'photos' | 'camera';

const WORDS: Record<PermissionKind, { name: string; allow: string }> = {
  photos: { name: 'photos', allow: 'Allow access to your photos' },
  camera: { name: 'camera', allow: 'Allow the camera' },
};

/**
 * Asks for photo or camera access in our own words first (only the first time, while Android has
 * not asked yet), then lets the system ask. If it was blocked for good, a clear dialog sends the
 * user to Settings. The system prompt itself cannot be restyled; this is everything around it.
 *
 * `purpose` finishes the sentence "We need your photos …", e.g. "to add your own tattoo design".
 */
export async function ensurePermission(kind: PermissionKind, purpose: string): Promise<boolean> {
  const words = WORDS[kind];
  const read = kind === 'camera' ? ImagePicker.getCameraPermissionsAsync : ImagePicker.getMediaLibraryPermissionsAsync;
  const ask = kind === 'camera' ? ImagePicker.requestCameraPermissionsAsync : ImagePicker.requestMediaLibraryPermissionsAsync;

  const current = await read();
  if (current.granted) return true;

  if (current.canAskAgain) {
    if (current.status === 'undetermined') {
      const go = await confirm({
        title: `${words.allow}?`,
        message: `We need your ${words.name} ${purpose}. Only what you pick is used. Android will ask you to confirm next.`,
        confirmLabel: 'Continue',
        cancelLabel: 'Not now',
      });
      if (!go) return false;
    }
    const asked = await ask();
    if (asked.granted) return true;
    // Said no this time: respect it. (If Android will not ask again, the next try explains Settings.)
    if (asked.canAskAgain) return false;
  }

  const open = await confirm({
    title: `Turn on ${words.name} access`,
    message: `${words.allow} in Settings ${purpose}. Open Settings, tap Permissions, then switch it on.`,
    confirmLabel: 'Open Settings',
    cancelLabel: 'Not now',
  });
  if (open) void Linking.openSettings();
  return false;
}
