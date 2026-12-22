import { type Href, router, useFocusEffect } from 'expo-router';
import { type ReactNode, useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ChatScreen } from '@/components/assistant/chat-screen';
import { ConnectForm } from '@/components/assistant/connect-form';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { GlassCard } from '@/components/glass-card';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { friendlyAssistantError } from '@/lib/assistant/messages';
import { attempt } from '@/lib/assistant/attempt';
import { errorCode, getStatus } from '@/lib/assistant/phone-client';
import type { Status } from '@/lib/assistant/types';
import { syncController, useSync } from '@/lib/sync/manager';

type Load = { phase: 'loading' } | { phase: 'ready'; status: Status } | { phase: 'error'; code: string };

/**
 * Seznik Assistant: an AI chat that makes and edits bills, on the user's own Claude, Gemini or ChatGPT key.
 * Signed out → sign in. Free → upgrade panel. No AI connected → connect. Connected → the chat.
 */
export default function AssistantScreen() {
  const sync = useSync();
  const signedIn = sync.configured && sync.mode === 'cloud' && !!sync.user;
  const [load, setLoad] = useState<Load>({ phase: 'loading' });

  const reload = useCallback(async () => {
    const result = await attempt(getStatus);
    if (result.ok) {
      setLoad({ phase: 'ready', status: result.value });
      return;
    }
    const code = errorCode(result.error);
    // A failed refresh keeps the chat that is already open.
    setLoad((current) => (current.phase === 'ready' ? current : { phase: 'error', code }));
  }, []);

  // Fresh status each time the screen shows (after connecting, changing the model, or upgrading).
  useFocusEffect(
    useCallback(() => {
      if (signedIn) void reload();
    }, [signedIn, reload]),
  );

  if (!sync.ready) return <Loading />;

  if (!signedIn) {
    return (
      <Shell>
        <Panel icon="person-circle" title="Sign in to use the assistant" body="The assistant works with your Seznik account, so the bills it makes are saved to your bill book and sync to this phone.">
          {sync.configured ? <PrimaryButton label="Sign in" icon="log-in" onPress={() => router.push('/auth' as Href)} /> : (
            <ThemedText type="smallBold" themeColor="textSecondary">
              Cloud is not set up in this build.
            </ThemedText>
          )}
        </Panel>
      </Shell>
    );
  }

  if (load.phase === 'loading') return <Loading />;

  if (load.phase === 'error') {
    const friendly = friendlyAssistantError(load.code);
    return (
      <Shell>
        <Panel icon="cloud-offline" title={friendly.title} body={friendly.message}>
          {load.code === 'unauthorized' ? (
            <PrimaryButton label="Sign in" icon="log-in" onPress={() => router.push('/auth' as Href)} />
          ) : (
            <PrimaryButton
              label="Try again"
              icon="refresh"
              onPress={() => {
                setLoad({ phase: 'loading' });
                void reload();
              }}
            />
          )}
        </Panel>
      </Shell>
    );
  }

  const status = load.status;

  if (!status.configured) {
    return (
      <Shell>
        <Panel icon="pause-circle" title="Assistant is off" body="The assistant is switched off on the server right now. Please try again later." />
      </Shell>
    );
  }

  if (!status.allowed) return <UpgradePanel onCheck={reload} />;

  if (!status.connection) {
    return (
      <Shell subtitle="Connect your own AI to start.">
        <ThemedText type="small" themeColor="textSecondary">
          The assistant runs on your own Claude, Gemini or ChatGPT account. It makes and edits GST bills, finds customers, and puts each bill in the chat with a Print button.
        </ThemedText>
        <ConnectForm providers={status.providers} onSaved={(next) => setLoad({ phase: 'ready', status: next })} />
      </Shell>
    );
  }

  return (
    <ChatScreen
      status={status}
      onUsage={(usage) => setLoad({ phase: 'ready', status: { ...status, usage: { ...status.usage, used: usage.used, limit: usage.limit } } })}
      onStale={() => void reload()}
    />
  );
}

function Loading() {
  return (
    <Shell>
      <ActivityIndicator color={Colors.light.primaryInk} />
    </Shell>
  );
}

function Shell({ children, subtitle }: { children: ReactNode; subtitle?: string }) {
  return (
    <Screen title="Assistant" eyebrow="Seznik" subtitle={subtitle} tabBar={false}>
      {children}
    </Screen>
  );
}

function Panel({ icon, title, body, children }: { icon: AppIconName; title: string; body: string; children?: ReactNode }) {
  return (
    <GlassCard radius={24} tint="solid" style={styles.panel}>
      <AppIcon name={icon} size={30} color={Colors.light.primaryInk} />
      <ThemedText type="subheading">{title}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {body}
      </ThemedText>
      {children}
    </GlassCard>
  );
}

const PERKS: { icon: AppIconName; text: string }[] = [
  { icon: 'chatbubbles', text: 'Make and edit GST bills by chatting' },
  { icon: 'print', text: 'Every bill shows up with a Print button' },
  { icon: 'key', text: 'Runs on your own Claude, Gemini or ChatGPT key' },
  { icon: 'calendar', text: '200 messages a month' },
];

function UpgradePanel({ onCheck }: { onCheck: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);

  async function check() {
    if (busy) return;
    setBusy(true);
    // Refreshes the saved plan too, so an upgrade made on the website shows up here.
    await attempt(() => syncController().me());
    await attempt(onCheck);
    setBusy(false);
  }

  return (
    <Shell>
      <GlassCard tint="green" radius={28} style={styles.hero}>
        <ThemedText type="label" style={styles.onGreenSoft}>
          Plus feature
        </ThemedText>
        <ThemedText type="subheading" style={styles.onGreen}>
          Seznik Assistant
        </ThemedText>
        <ThemedText type="small" style={styles.onGreenSoft}>
          Tell it what you sold. It writes the bill, saves it to your bill book and hands it to your printer.
        </ThemedText>
      </GlassCard>
      <GlassCard radius={22} tint="solid" style={styles.panel}>
        {PERKS.map((perk) => (
          <View key={perk.text} style={styles.perk}>
            <AppIcon name={perk.icon} size={20} color={Colors.light.primaryInk} />
            <ThemedText type="small" style={styles.flex}>
              {perk.text}
            </ThemedText>
          </View>
        ))}
        <ThemedText type="caption" themeColor="textSecondary">
          Your account is on the Free plan. Upgrade to Plus or Business to use the assistant.
        </ThemedText>
      </GlassCard>
      <PrimaryButton label={busy ? 'Checking…' : 'I have upgraded, check again'} icon="refresh" variant="secondary" disabled={busy} onPress={() => void check()} />
    </Shell>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    panel: { padding: Spacing.three, gap: Spacing.two },
    hero: { padding: Spacing.four, gap: Spacing.two },
    onGreen: { color: Colors.light.white },
    onGreenSoft: { color: 'rgba(255,255,255,0.92)' },
    perk: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
    flex: { flex: 1 },
  }),
);
