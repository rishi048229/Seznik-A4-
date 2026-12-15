import { File, Paths } from 'expo-file-system';

/**
 * The chosen theme, stored in a tiny file so it can be read synchronously while the theme module
 * loads (AsyncStorage is async, which would flash the light theme first).
 */
export type ThemeMode = 'system' | 'light' | 'dark';

function file() {
  return new File(Paths.document, 'theme-mode.txt');
}

export function readThemeMode(): ThemeMode {
  try {
    const f = file();
    if (!f.exists) return 'system';
    const value = f.textSync().trim();
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

export function saveThemeMode(mode: ThemeMode) {
  try {
    const f = file();
    if (!f.exists) f.create();
    f.writeSync(mode);
  } catch {
    // Not saved: the app still switches for this session.
  }
}
