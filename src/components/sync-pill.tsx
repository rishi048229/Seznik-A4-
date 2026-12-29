import { type Href, router } from 'expo-router';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Colors } from '@/constants/theme';
import { isPaid } from '@/lib/plan';
import { describeSync, useSync } from '@/lib/sync/manager';

/** Small cloud indicator: opens Storage & sync. Hidden while the cloud is not set up and unused. */
export function SyncPill() {
  const sync = useSync();
  if (!sync.ready || (!sync.configured && sync.mode === 'offline')) return null;
  // On the free plan everything is on this phone only: a phone, never a cloud.
  const cloud = sync.mode === 'cloud' && isPaid(sync.user?.plan);
  const bad = cloud && (sync.sync.status === 'error' || sync.sync.status === 'signed-out');
  return (
    <AnimatedPressable onPress={() => router.push('/account' as Href)} accessibilityRole="button" accessibilityLabel={`Storage and sync: ${describeSync(sync)}`}>
      <AppIcon name={cloud ? (bad ? 'cloud-offline' : 'cloud-done') : 'phone-portrait'} size={20} color={bad ? Colors.light.danger : Colors.light.text} />
    </AnimatedPressable>
  );
}

