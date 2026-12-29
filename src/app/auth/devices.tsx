import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ErrorText, authMessage, useAction } from '@/components/auth-ui';
import { GlassCard } from '@/components/glass-card';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { StoryIcon } from '@/components/story-icon';
import { ThemedText } from '@/components/themed-text';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { confirm, toast } from '@/lib/dialog';
import { activityText, agentName, canPrintNow, deviceName, lastSeen } from '@/lib/far-print';
import type { AccountActivity, DeviceInfo } from '@/lib/sync/core/types';
import { syncController } from '@/lib/sync/manager';

const when = (at: number) => new Date(at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** Every phone and browser signed in to this account, live, with its printer; signing them out; and recent activity. */
export default function DevicesScreen() {
  const controller = syncController();
  const { busy, error, run } = useAction();
  const [seen, setSeen] = useState<{ devices: DeviceInfo[]; at: number } | null>(null);
  const [activity, setActivity] = useState<AccountActivity[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const mine = controller.deviceId();

  const load = useCallback(() => {
    syncController().devices().then(
      (devices) => {
        setSeen({ devices, at: Date.now() });
        setLoadError(null);
      },
      (cause) => setLoadError(authMessage(cause)),
    );
    // Extra: a server without it only leaves the list out.
    syncController().accountActivity().then(setActivity, () => undefined);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      const off = syncController().onDevices(load);
      const timer = setInterval(load, 60_000);
      return () => {
        off();
        clearInterval(timer);
      };
    }, [load]),
  );

  async function revoke(device: DeviceInfo) {
    const ok = await confirm({
      title: 'Sign out this device?',
      message: `${deviceName(device)} will be signed out. It can take up to 15 minutes to stop completely. To stop it at once, use “Sign out all others”.`,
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

  async function revokeOthers() {
    const ok = await confirm({ title: 'Sign out all other devices?', message: 'Every other phone and browser is signed out at once. You stay signed in here.', confirmLabel: 'Sign out all others', cancelLabel: 'Cancel', tone: 'danger' });
    if (!ok) return;
    await run(async () => {
      await controller.signOutOthers();
      toast({ message: 'All other devices are signed out', tone: 'success' });
      load();
    });
  }

  const devices = seen ? [...seen.devices].sort((a, b) => Number(b.deviceId === mine) - Number(a.deviceId === mine) || Number(b.online ?? 0) - Number(a.online ?? 0) || (b.lastSeenAt ?? 0) - (a.lastSeenAt ?? 0)) : null;
  return (
    <Screen title="My devices" subtitle={devices ? `Signed in on ${devices.length} ${devices.length === 1 ? 'device' : 'devices'}.` : 'Where you are signed in.'} tabBar={false}>
      <ErrorText message={error ?? loadError} />
      {loadError ? <PrimaryButton label="Try again" icon="refresh" variant="secondary" onPress={load} /> : null}
      {devices === null && !loadError ? (
        <ThemedText type="small" themeColor="textSecondary">
          Loading…
        </ThemedText>
      ) : null}
      {devices?.map((device) => {
        const here = device.deviceId === mine;
        const on = here || device.online === true;
        return (
          <GlassCard key={device.deviceId} radius={20} style={styles.card}>
            <View style={styles.row}>
              <StoryIcon name={canPrintNow(device) ? 'print' : device.platform === 'web' ? 'globe' : 'phone-portrait'} size={38} />
              <View style={styles.text}>
                <ThemedText type="smallBold">
                  {deviceName(device)}
                  {here ? ' · this device' : ''}
                </ThemedText>
                <View style={styles.status}>
                  <View style={[styles.dot, on && styles.dotOn]} />
                  <ThemedText type="caption" themeColor="textSecondary" style={styles.text}>
                    {on ? 'Online now' : `Last active ${lastSeen(device.lastSeenAt, seen!.at)}`}
                    {canPrintNow(device) ? ` · ${device.printer!.name} connected` : ''}
                  </ThemedText>
                </View>
              </View>
              {here ? null : <PrimaryButton label="Sign out" variant="ghost" compact disabled={busy} onPress={() => void revoke(device)} />}
            </View>
          </GlassCard>
        );
      })}
      {devices && devices.length > 1 ? <PrimaryButton label="Sign out all others" icon="log-out" variant="secondary" disabled={busy} onPress={() => void revokeOthers()} /> : null}
      {activity.length ? (
        <GlassCard radius={20} style={styles.card}>
          <ThemedText type="smallBold">Recent activity</ThemedText>
          {activity.slice(0, 10).map((item, i) => (
            <View key={i} style={styles.event}>
              <ThemedText type="small">{activityText(item.action)}</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {[agentName(item.userAgent), when(item.at)].filter(Boolean).join(' · ')}
              </ThemedText>
            </View>
          ))}
          <ThemedText type="caption" themeColor="textSecondary">
            Something you do not know? Sign out all others, then change your password.
          </ThemedText>
        </GlassCard>
      ) : null}
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    card: { padding: Spacing.three, gap: Spacing.two },
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
    text: { flex: 1, gap: 2 },
    status: { flexDirection: 'row', alignItems: 'center', gap: 7 },
    dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: Glass.border },
    dotOn: { backgroundColor: Colors.light.primarySolid },
    event: { gap: 1, paddingTop: Spacing.two, borderTopWidth: 1, borderTopColor: Glass.border },
  }),
);
