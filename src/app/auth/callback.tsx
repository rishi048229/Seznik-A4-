import { type Href, router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';

/**
 * Google's sign-in ends on the website's return page, which opens a4app://auth/callback. The sign-in itself
 * finishes in the screen that opened the browser; this only gives the link somewhere to land.
 */
export default function AuthCallbackScreen() {
  useEffect(() => {
    // Back to the sign-in screen that is finishing; a cold start (nothing under this) goes to the account.
    const id = setTimeout(() => (router.canGoBack() ? router.back() : router.replace('/account' as Href)), 1500);
    return () => clearTimeout(id);
  }, []);
  return (
    <Screen title="Signing you in…" tabBar={false} back={false}>
      <ActivityIndicator />
      <ThemedText type="small" themeColor="textSecondary">
        One moment.
      </ThemedText>
    </Screen>
  );
}
