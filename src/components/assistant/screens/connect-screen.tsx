import { type Href, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { ConnectForm, DEFAULT_PROVIDERS } from '@/components/assistant/connect-form';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { getStatus } from '@/lib/assistant/phone-client';
import { isProviderId, type Provider } from '@/lib/assistant/types';
import { toast } from '@/lib/dialog';

/** Connect, change or reconnect the AI key. Opened from Settings and from a "key rejected" error. */
export default function AssistantConnectScreen() {
  const { provider } = useLocalSearchParams<{ provider?: string }>();
  const [providers, setProviders] = useState<Provider[]>(DEFAULT_PROVIDERS);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getStatus().then(
      (status) => {
        if (!alive) return;
        if (status.providers.length) setProviders(status.providers);
        setCurrent(status.connection ? `${status.connection.keyPreview}` : null);
      },
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, []);

  return (
    <Screen title="Connect your AI" eyebrow="Assistant" subtitle="Use your own key. Seznik has no AI account of its own." tabBar={false}>
      {current ? (
        <ThemedText type="small" themeColor="textSecondary">
          A new key replaces the one connected now ({current}). Your chats are kept.
        </ThemedText>
      ) : null}
      <ConnectForm
        providers={providers}
        initialProvider={isProviderId(provider) ? provider : undefined}
        onSaved={(status) => {
          const name = status.providers.find((p) => p.id === status.connection?.provider)?.name ?? 'Your AI';
          toast({ message: `${name} connected`, tone: 'success' });
          if (router.canGoBack()) router.back();
          else router.replace('/assistant' as Href);
        }}
      />
    </Screen>
  );
}
