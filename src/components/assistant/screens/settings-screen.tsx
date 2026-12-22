import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ProviderMark } from '@/components/assistant/provider-mark';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { friendlyAssistantError, providerName, usageText } from '@/lib/assistant/messages';
import { attempt } from '@/lib/assistant/attempt';
import { errorCode, getStatus, removeKey, setModel } from '@/lib/assistant/phone-client';
import type { Status } from '@/lib/assistant/types';
import { confirm, showError, toast } from '@/lib/dialog';

function errorText(error: unknown, provider?: string) {
  return new Error(friendlyAssistantError(errorCode(error), provider).message);
}

/** The connected AI: model, key, usage. */
export default function AssistantSettingsScreen() {
  const [status, setStatus] = useState<Status | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getStatus().then(
        (next) => {
          if (!alive) return;
          setStatus(next);
          setFailed(false);
        },
        () => alive && setFailed(true),
      );
      return () => {
        alive = false;
      };
    }, []),
  );

  const connection = status?.connection ?? null;

  async function pick(model: string) {
    if (!connection || busy || model === connection.model) return;
    setBusy(model);
    const result = await attempt(() => setModel(model));
    setBusy(null);
    if (result.ok) {
      setStatus(result.value);
      toast({ message: `Now using ${model}. New messages start a new chat.`, tone: 'success' });
    } else showError('Could not change the model', errorText(result.error, connection.provider));
  }

  async function remove() {
    if (!connection) return;
    const name = providerName(connection.provider);
    const ok = await confirm({
      title: `Remove your ${name} key?`,
      message: 'The assistant stops until you connect a key again. Your chats and bills are kept.',
      confirmLabel: 'Remove key',
      tone: 'danger',
    });
    if (!ok) return;
    setBusy('remove');
    const result = await attempt(removeKey);
    setBusy(null);
    if (!result.ok) {
      showError('Could not remove the key', errorText(result.error, connection.provider));
      return;
    }
    toast({ message: 'Key removed', tone: 'success' });
    router.back();
  }

  if (!status) {
    return (
      <Screen title="Assistant settings" eyebrow="Assistant" tabBar={false}>
        {failed ? (
          <ThemedText type="small" themeColor="textSecondary">
            Could not load the settings. Check your internet and open this page again.
          </ThemedText>
        ) : (
          <ActivityIndicator color={Colors.light.primaryInk} />
        )}
      </Screen>
    );
  }

  if (!connection) {
    return (
      <Screen title="Assistant settings" eyebrow="Assistant" tabBar={false}>
        <ThemedText type="small" themeColor="textSecondary">
          No AI is connected.
        </ThemedText>
        <PrimaryButton label="Connect your AI" icon="link" onPress={() => router.replace('/assistant/connect' as Href)} />
      </Screen>
    );
  }

  const name = providerName(connection.provider);

  return (
    <Screen title="Assistant settings" eyebrow="Assistant" tabBar={false}>
      <View style={controlStyles.card}>
        <View style={styles.row}>
          <ProviderMark provider={connection.provider} size={40} />
          <View style={styles.flex}>
            <ThemedText type="subheading">{name}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              Key {connection.keyPreview} · connected {new Date(connection.connectedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </ThemedText>
          </View>
        </View>
        <ThemedText type="caption" themeColor="textSecondary">
          Your key is stored encrypted and never shown again. Your own {name} account pays for what the assistant uses.
        </ThemedText>
      </View>

      <View style={controlStyles.card}>
        <View style={styles.row}>
          <ThemedText type="smallBold" style={styles.flex}>
            Messages this month
          </ThemedText>
          <ThemedText type="smallBold" themeColor="primaryDark">
            {usageText(status.usage) || '0'}
          </ThemedText>
        </View>
        <ThemedText type="caption" themeColor="textSecondary">
          Your plan includes {status.usage.limit} messages a month. The count starts again on the 1st.
        </ThemedText>
      </View>

      <View style={controlStyles.card}>
        <View style={styles.models}>
          <ThemedText type="smallBold">Model</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            Faster models cost less on your {name} account. Changing the model starts a new chat.
          </ThemedText>
          {connection.models.map((model) => {
            const selected = model === connection.model;
            return (
              <AnimatedPressable
                key={model}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={model}
                disabled={!!busy}
                onPress={() => void pick(model)}
                style={[styles.model, selected && styles.modelOn]}>
                <ThemedText type="small" style={styles.flex} numberOfLines={1}>
                  {model}
                </ThemedText>
                {busy === model ? (
                  <ActivityIndicator size="small" color={Colors.light.primaryInk} />
                ) : selected ? (
                  <AppIcon name="checkmark-circle" size={20} color={Colors.light.primaryInk} selected />
                ) : null}
              </AnimatedPressable>
            );
          })}
        </View>
      </View>

      <View style={styles.stack}>
        <PrimaryButton label={`Change ${name} key`} icon="key" variant="secondary" disabled={!!busy} onPress={() => router.push(`/assistant/connect?provider=${connection.provider}` as Href)} />
        <PrimaryButton label="Use a different AI" icon="swap-horizontal" variant="secondary" disabled={!!busy} onPress={() => router.push('/assistant/connect' as Href)} />
        <PrimaryButton label={busy === 'remove' ? 'Removing…' : 'Remove key'} icon="trash" variant="danger" disabled={!!busy} onPress={() => void remove()} />
      </View>
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
    stack: { gap: Spacing.two },
    models: { gap: Spacing.two },
    model: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
      minHeight: 48,
      paddingHorizontal: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: Colors.light.border,
      backgroundColor: Colors.light.surface,
    },
    modelOn: { borderColor: Colors.light.primaryInk, backgroundColor: Colors.light.backgroundElement },
  }),
);
