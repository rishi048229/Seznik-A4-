import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { attempt } from '@/lib/attempt';
import { confirm } from '@/lib/dialog';
import { leftText, noun, plusText, resetText, usageLine, type ToolKind, type ToolUsage } from '@/lib/convert/usage';
import { consumeTool, fetchToolUsage, toolsAccess } from '@/lib/convert/usage-client';
import { isPaid, isUnlimited } from '@/lib/plan';
import { useSync } from '@/lib/sync/manager';

/**
 * Today's PDF & Convert numbers on a phone screen, and `charge()`: counts one use the first time a result is
 * printed or shared (looking at it is free). Without a connection the uses are counted on this phone; limit reached → a dialog with the Plus numbers.
 */
export function useToolsUsage(tool?: string) {
  const sync = useSync();
  const access = sync.ready ? toolsAccess(sync) : 'loading';
  const [usage, setUsage] = useState<ToolUsage | null>(null);

  const refresh = useCallback(async () => {
    const result = await attempt(() => fetchToolUsage(tool));
    if (result.ok) setUsage(result.value);
  }, [tool]);

  useFocusEffect(
    useCallback(() => {
      if (access !== 'loading') void refresh();
    }, [access, refresh]),
  );

  const charge = useCallback(async (kind: ToolKind, count = 1): Promise<boolean> => {
    const r = await consumeTool(kind, count, tool);
    if (r.ok) {
      setUsage(r.usage);
      return true;
    }
    if (r.reason === 'signin') {
      const go = await confirm({ title: 'Sign in to continue', message: `${r.message} Your files stay on this phone.`, confirmLabel: 'Sign in' });
      if (go) router.push('/auth' as Href);
      return false;
    }
    if (r.reason === 'limit') {
      setUsage(r.usage);
      const c = r.usage[kind];
      const free = !isPaid(r.usage.plan);
      const plus = free ? ` ${plusText(r.usage, kind)}.` : '';
      const upgrade = await confirm({
        title: `That’s today’s ${noun(kind, 2)}`,
        message: `${r.message} (${c.used} of ${c.limit} used). ${resetText(r.usage)}.${plus} Your file is still here.`,
        confirmLabel: free ? 'See Professional' : 'OK',
        cancelLabel: 'Later',
      });
      if (upgrade && free) router.push('/plus' as Href);
      return false;
    }
    await confirm({ title: 'Could not continue', message: r.message, confirmLabel: 'OK', cancelLabel: 'Close' });
    return false;
  }, [tool]);

  return { access, usage, refresh, charge };
}

/**
 * Charges once per result: `pay(key)` asks the server only the first time for a given key. Single-flight:
 * taps while a count is still on its way share the same request, so a slow server never charges twice.
 */
export function useChargeOnce(charge: (kind: ToolKind, count?: number) => Promise<boolean>, kind: ToolKind) {
  const paid = useRef<string | null>(null);
  const inflight = useRef<{ key: string; promise: Promise<boolean> } | null>(null);
  return useCallback(
    async (key: string, count = 1) => {
      if (paid.current === key) return true;
      if (inflight.current?.key === key) return inflight.current.promise;
      const promise = charge(kind, count).then(
        (ok) => {
          if (ok) paid.current = key;
          if (inflight.current?.key === key) inflight.current = null;
          return ok;
        },
        () => {
          if (inflight.current?.key === key) inflight.current = null;
          return false;
        },
      );
      inflight.current = { key, promise };
      return promise;
    },
    [charge, kind],
  );
}

export function UsageStrip({ usage, kind }: { usage: ToolUsage | null; kind: ToolKind }) {
  if (!usage) return null;
  const c = usage[kind];
  const fraction = c.limit ? c.remaining / c.limit : 0;
  return (
    <View style={styles.strip} accessibilityRole="summary" accessibilityLabel={usageLine(usage, kind)}>
      <View style={styles.stripTop}>
        <AppIcon name={kind === 'convert' ? 'swap-horizontal' : 'create'} size={18} color={Colors.light.text} />
        <ThemedText type="smallBold" style={styles.flex}>
          {leftText(c, kind)}
        </ThemedText>
        {usage.offline || usage.device ? (
          <ThemedText type="caption" themeColor="textSecondary">
            {usage.offline ? 'offline' : 'this phone'}
          </ThemedText>
        ) : null}
      </View>
      {isUnlimited(c.limit) ? null : (
        <View style={styles.bar}>
          <View style={[styles.fill, { width: `${Math.max(0, Math.min(1, fraction)) * 100}%` }, fraction < 0.2 && styles.fillLow]} />
        </View>
      )}
      {!isPaid(usage.plan) ? (
        <ThemedText type="caption" themeColor="textSecondary">
          {plusText(usage, kind)} · {resetText(usage)}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    strip: { gap: 6, padding: Spacing.three, borderRadius: 18, backgroundColor: Colors.light.backgroundElement },
    stripTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    flex: { flex: 1 },
    bar: { height: 8, borderRadius: 4, backgroundColor: Colors.light.backgroundSelected, overflow: 'hidden' },
    fill: { height: 8, borderRadius: 4, backgroundColor: Colors.light.primary },
    fillLow: { backgroundColor: Colors.light.danger },
  }),
);
