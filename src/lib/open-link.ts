import { openBrowserAsync, WebBrowserPresentationStyle } from 'expo-web-browser';

import { Alert } from '@/lib/dialog';

/** Opens a web page inside the app, and says so when the phone could not open it. */
export async function openLink(url: string) {
  try {
    await openBrowserAsync(url, { presentationStyle: WebBrowserPresentationStyle.AUTOMATIC });
  } catch {
    Alert.alert('Could not open the page', `Open this address in your browser: ${url}`);
  }
}
