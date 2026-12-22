import { openBrowserAsync, WebBrowserPresentationStyle } from 'expo-web-browser';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { ProviderMark } from '@/components/assistant/provider-mark';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { friendlyAssistantError } from '@/lib/assistant/messages';
import { attempt } from '@/lib/assistant/attempt';
import { errorCode, saveKey } from '@/lib/assistant/phone-client';
import type { Provider, ProviderId, Status } from '@/lib/assistant/types';

/** Used when the status has no provider list (it always should). */
export const DEFAULT_PROVIDERS: Provider[] = [
  { id: 'anthropic', name: 'Claude', keyUrl: 'https://console.anthropic.com/settings/keys' },
  { id: 'gemini', name: 'Gemini', keyUrl: 'https://aistudio.google.com/apikey' },
  { id: 'openai', name: 'ChatGPT', keyUrl: 'https://platform.openai.com/api-keys' },
];

const MAKER: Record<string, string> = { anthropic: 'Anthropic', gemini: 'Google', openai: 'OpenAI' };

type Props = {
  providers: Provider[];
  initialProvider?: ProviderId;
  /** Called with the new status once the key is checked and saved. */
  onSaved: (status: Status) => void;
};

/** Pick Claude, Gemini or ChatGPT, get a key from that site, paste it, save. */
export function ConnectForm({ providers, initialProvider, onSaved }: Props) {
  const list = providers.length ? providers : DEFAULT_PROVIDERS;
  const [provider, setProvider] = useState<ProviderId>(initialProvider ?? list[0].id);
  const [key, setKey] = useState('');
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const chosen = list.find((p) => p.id === provider) ?? list[0];

  async function save() {
    const value = key.trim();
    if (!value) {
      setError({ title: 'Paste your key', message: `Paste the API key you copied from ${chosen.name}.` });
      return;
    }
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await attempt(() => saveKey({ provider, key: value }));
    setBusy(false);
    if (result.ok) {
      setKey('');
      onSaved(result.value);
      return;
    }
    const friendly = friendlyAssistantError(errorCode(result.error), provider);
    setError({ title: friendly.title, message: friendly.message });
  }

  return (
    <View style={styles.stack}>
      <View style={styles.providers}>
        {list.map((p) => {
          const selected = p.id === provider;
          return (
            <AnimatedPressable
              key={p.id}
              accessibilityLabel={`${p.name} by ${MAKER[p.id] ?? p.name}`}
              accessibilityState={{ selected }}
              onPress={() => {
                setProvider(p.id);
                setError(null);
              }}
              style={[styles.provider, selected && styles.providerOn]}>
              <ProviderMark provider={p.id} size={36} />
              <ThemedText type="smallBold">{p.name}</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {MAKER[p.id] ?? ''}
              </ThemedText>
            </AnimatedPressable>
          );
        })}
      </View>

      <View style={controlStyles.card}>
        <View style={styles.step}>
          <ThemedText type="smallBold">1. Get a {chosen.name} API key</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Sign in to your {MAKER[chosen.id] ?? chosen.name} account, create a key and copy it.
          </ThemedText>
          <PrimaryButton
            label={`Get a ${chosen.name} key`}
            icon="open-outline"
            variant="secondary"
            onPress={() => void openBrowserAsync(chosen.keyUrl, { presentationStyle: WebBrowserPresentationStyle.AUTOMATIC })}
          />
        </View>

        <View style={styles.step}>
          <ThemedText type="smallBold">2. Paste it here</ThemedText>
          <View style={[controlStyles.input, styles.keyRow, error ? styles.inputError : null]}>
            <TextInput
              value={key}
              onChangeText={(v) => {
                setKey(v);
                if (error) setError(null);
              }}
              placeholder="Paste your API key"
              placeholderTextColor={Colors.light.muted}
              secureTextEntry={!shown}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              importantForAutofill="no"
              spellCheck={false}
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={() => void save()}
              style={styles.keyInput}
              accessibilityLabel={`${chosen.name} API key`}
            />
            <AnimatedPressable accessibilityLabel={shown ? 'Hide key' : 'Show key'} onPress={() => setShown((v) => !v)} style={styles.eye}>
              <AppIcon name={shown ? 'eye-off' : 'eye'} size={20} color={Colors.light.textSecondary} />
            </AnimatedPressable>
          </View>
          {error ? (
            <View style={styles.error} accessibilityLiveRegion="polite">
              <ThemedText type="smallBold" style={styles.errorText}>
                {error.title}
              </ThemedText>
              <ThemedText type="small" style={styles.errorText}>
                {error.message}
              </ThemedText>
            </View>
          ) : null}
        </View>

        <PrimaryButton label={busy ? 'Checking the key…' : `Connect ${chosen.name}`} icon="link" disabled={busy} onPress={() => void save()} />

        <View style={styles.note}>
          <AppIcon name="lock-closed" size={16} color={Colors.light.textSecondary} />
          <ThemedText type="caption" themeColor="textSecondary" style={styles.flex}>
            Your key is stored encrypted and never shown again. Your own {chosen.name} account pays for what the assistant uses.
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    stack: { gap: Spacing.three },
    flex: { flex: 1 },
    providers: { flexDirection: 'row', gap: Spacing.two },
    provider: {
      flex: 1,
      alignItems: 'center',
      gap: 4,
      paddingVertical: 14,
      paddingHorizontal: 6,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: Colors.light.border,
      backgroundColor: Colors.light.surface,
    },
    providerOn: {
      borderColor: Colors.light.primaryInk,
      backgroundColor: Colors.light.backgroundElement,
    },
    step: { gap: Spacing.two },
    keyRow: { flexDirection: 'row', alignItems: 'center', paddingRight: 4 },
    keyInput: {
      flex: 1,
      minHeight: 50,
      color: Colors.light.text,
      fontSize: 16,
    },
    eye: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    inputError: { borderColor: Colors.light.danger },
    error: { gap: 2 },
    errorText: { color: Colors.light.danger },
    note: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  }),
);
