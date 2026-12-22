import { type Href, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Colors, Glass, Radius, Spacing, themedStyles } from '@/constants/theme';
import { showError, toast } from '@/lib/dialog';
import { dismissRemoteJob, printRemoteJob, startRemotePrintInbox, useRemotePrintInbox } from '@/lib/remote-print/inbox';
import { printJobPlan, type PrintJob } from '@/lib/sync/core';
import { addConnectionListener, thermalPrinter } from 'thermal-printer';

/**
 * Print from anywhere: a card at the top of every screen when a job sent from the website, another phone or an
 * AI app (a bill through Seznik) is waiting. Print / Dismiss; "Connect printer" first when no printer is connected.
 * Tapping Print is the person's approval; with auto-print on, jobs print without asking.
 */
export function RemotePrintCard() {
  const inbox = useRemotePrintInbox();
  const insets = useSafeAreaInsets();
  const [connected, setConnected] = useState(() => thermalPrinter.isConnected());

  useEffect(() => {
    startRemotePrintInbox();
    const sub = addConnectionListener((change) => setConnected(change.connected));
    return () => sub.remove();
  }, []);

  const job = inbox.available ? inbox.jobs.find((j) => j.id === inbox.active?.id) ?? (inbox.autoPrint && connected ? null : inbox.jobs[0]) : null;
  if (!job) return null;
  const busy = inbox.active?.id === job.id ? inbox.active.step : null;
  const card = describe(job, inbox.jobs.length - 1);
  // A job this app cannot print needs no printer: Print takes it and tells the sender why it failed.
  const needsPrinter = card.kind !== 'unsupported' && !connected;

  async function print() {
    try {
      await printRemoteJob(job!);
      toast({ message: `${card.title} printed. The sender can see it is done.`, tone: 'success' });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      showError(
        'Could not print',
        error,
        'Try again.',
        /connect/i.test(message)
          ? [
              { text: 'Not now', style: 'cancel' },
              { text: 'Connect printer', onPress: () => router.push('/connect' as Href) },
            ]
          : undefined,
      );
    }
  }

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { top: insets.top + 8 }]}>
      <Animated.View key={job.id} entering={FadeInUp.duration(260)} exiting={FadeOutUp.duration(200)} style={styles.card} accessibilityLiveRegion="polite">
        <View style={styles.head}>
          <View style={styles.badge}>
            <AppIcon name={card.kind === 'bill' ? 'receipt' : card.kind === 'design' ? 'document-text' : 'cloud-download'} size={20} color={Colors.light.white} />
          </View>
          <View style={styles.text}>
            <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
              {busy === 'downloading' ? 'Getting the pages…' : busy === 'preparing' ? 'Getting the bill ready…' : busy === 'printing' ? 'Printing…' : card.from}
            </ThemedText>
            <ThemedText type="smallBold" numberOfLines={1}>
              {card.title}
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
              {card.details}
            </ThemedText>
          </View>
          {busy ? <ActivityIndicator color={Colors.light.primaryInk} /> : null}
        </View>
        {busy ? null : (
          <View style={styles.row}>
            <PrimaryButton label="Dismiss" variant="secondary" onPress={() => void dismissRemoteJob(job)} style={styles.flex} />
            {needsPrinter ? (
              <PrimaryButton label="Connect printer" icon="bluetooth" onPress={() => router.push('/connect' as Href)} style={styles.flex} />
            ) : (
              <PrimaryButton label="Print" icon="print" onPress={() => void print()} style={styles.flex} />
            )}
          </View>
        )}
      </Animated.View>
    </View>
  );
}

/** The card's words: who sent it, what it is, pages / copies. */
function describe(job: PrintJob, more: number) {
  const plan = printJobPlan(job);
  const sender = job.sourceName?.trim();
  const copies = job.copies > 1 ? `${job.copies} copies` : null;
  const waiting = more > 0 ? `+${more} more waiting` : null;
  const join = (parts: (string | null)[]) => parts.filter(Boolean).join(' · ');
  if (plan.kind === 'pdf') {
    return {
      kind: plan.kind,
      from: `Sent from ${sender || 'another device'}`,
      title: job.title,
      details: join([`${job.pageCount} page${job.pageCount === 1 ? '' : 's'}`, copies, waiting]),
    };
  }
  // No PDF: the phone renders the synced item. The server names it, e.g. "INV-0042 · Sharma Traders".
  return {
    kind: plan.kind,
    from: sender ? `From ${sender}` : 'From your Seznik account',
    title: job.title.trim() || (plan.kind === 'design' ? 'Document' : 'Bill'),
    details:
      plan.kind === 'unsupported'
        ? join(['Needs a newer A4 app', waiting])
        : join([plan.kind === 'design' ? 'Document' : 'Bill', job.pageCount > 1 ? `${job.pageCount} pages` : null, copies, waiting]),
  };
}

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: {
      position: 'absolute',
      left: 0,
      right: 0,
      alignItems: 'center',
      paddingHorizontal: Spacing.three,
      zIndex: 1050,
    },
    card: {
      width: '100%',
      maxWidth: 480,
      gap: 12,
      padding: 14,
      borderRadius: Radius.lg,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Glass.solidBorder,
      boxShadow: Glass.shadowStrong,
    },
    head: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    badge: {
      width: 40,
      height: 40,
      borderRadius: 14,
      backgroundColor: Colors.light.primaryInk,
      alignItems: 'center',
      justifyContent: 'center',
    },
    text: {
      flex: 1,
      gap: 1,
    },
    row: {
      flexDirection: 'row',
      gap: Spacing.two,
    },
    flex: {
      flex: 1,
    },
  }),
);
