import { requireOptionalNativeModule } from 'expo';
import { Share } from 'react-native';

/**
 * Copies text. Uses expo-clipboard when the installed app has it (builds made after it was added); an older
 * build that got this code over the air has no clipboard module, so it opens the share sheet instead, where
 * Android offers "Copy". Resolves to how it was handled.
 */
export async function copyText(text: string): Promise<'copied' | 'shared' | 'failed'> {
  if (requireOptionalNativeModule('ExpoClipboard')) {
    try {
      // Loaded only when the native side exists: importing expo-clipboard without it throws.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Clipboard = require('expo-clipboard') as typeof import('expo-clipboard');
      await Clipboard.setStringAsync(text);
      return 'copied';
    } catch {
      // Fall through to sharing.
    }
  }
  try {
    await Share.share({ message: text });
    return 'shared';
  } catch {
    return 'failed';
  }
}
