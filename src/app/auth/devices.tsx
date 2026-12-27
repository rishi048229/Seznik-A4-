import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ErrorText, authMessage, useAction } from '@/components/auth-ui';
import { GlassCard } from '@/components/glass-card';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing, themedStyles } from '@/constants/theme';
import { confirm } from '@/lib/dialog';
import type { DeviceInfo } from '@/lib/sync/core/types';
import { syncController } from '@/lib/sync/manager';

const PLATFORM: Record<string, string> = { android: 'Android phone', ios: 'iPhone', web: 'Web browser' };

function seen(at?: number) {
  if (!at) return 'Never';
  const minutes = Math.max(0, Math.round((Date.now() - at) / 60_000));
  if (minutes < 2) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`;
  return `${Math.round(minutes / 60 / 24)} d ago`;
}

/** Every device signed in to this account, with a way to sign one out. */
export default function DevicesScreen() {
  const controller = syncController();
  const { busy, error, run } = useAction();
  const [devices, setDevices] = useState<DeviceInfo[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const mine = controller.deviceId();

  function load() {
    controller.devices().then(
      (list) => {
        setDevices(list);
        setLoadError(null);
      },
      (cause) => setLoadError(authMessage(cause)),
    );
  }

  useFocusEffect(
    useCallback(() => {
      syncController()
        .devices()
        .then(
          (list) => {
            setDevices(list);
            setLoadError(null);
          },
          (cause) => setLoadError(authMessage(cause)),
        );
    }, []),
  );

  async function revoke(device: DeviceInfo) {
    const ok = await confirm({
      title: 'Sign out this device?',
      message: `${device.name || PLATFORM[device.platform] || 'This device'} will be signed out. It can sign in again any time. This can take up to 15 minutes to reach a device that is online.`,
      confirmLabel: 'Sign it out',
      cancelLabel: 'Keep it',
      tone: 'danger',
    });
    if (!ok) return;
    await run(async () => {
      await controller.revokeDevice(device.deviceId);
      load();
    });
  }

  return (
    <Screen title="My devices" subtitle="Where you are signed in." tabBar={false}>
      <ErrorText message={error ?? loadError} />
      {loadError ? <PrimaryButton label="Try again" icon="refresh" variant="secondary" onPress={load} /> : null}
      {devices === null && !loadError ? (
        <ThemedText type="small" themeColor="textSecondary">
          Loading…
        </ThemedText>
      ) : null}
      {devices?.map((device) => (
        <GlassCard key={device.deviceId} radius={20} style={styles.card}>
          <View style={styles.row}>
            <View style={styles.text}>
              <ThemedText type="smallBold">
                {device.name || PLATFORM[device.platform] || 'Device'}
                {device.deviceId === mine ? ' · this device' : ''}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {PLATFORM[device.platform] ?? device.platform} · last active {seen(device.lastSeenAt)}
              </ThemedText>
            </View>
            {device.deviceId === mine ? null : <PrimaryButton label="Sign out" variant="ghost" disabled={busy} onPress={() => void revoke(device)} />}
          </View>
        </GlassCard>
      ))}
      {devices?.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No other devices.
        </ThemedText>
      ) : null}
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    card: { padding: Spacing.three },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
    text: { flex: 1, gap: 2 },
  }),
);
