/**
 * Jobs, in the Home design language ("Search First" + "Printer Card"): a large title, the printer strip,
 * a green "Printing now" card while a sent job prints, the print inbox (pages sent from the website or another device)
 * and the print history as clean list cards with drawn A4 thumbnails.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { FadeIn } from '@/components/fade-in';
import { A4Sheet, artForKind, type SheetArt } from '@/components/home/a4-sheet';
import { SectionHeader } from '@/components/home/section-header';
import { PlusTag } from '@/components/plus-tag';
import { PrinterPhoto } from '@/components/printer-photo';
import { ScreenErrorBoundary } from '@/components/screen-error-boundary';
import { ThemedText } from '@/components/themed-text';
import { StoryIcon } from '@/components/story-icon';
import { PAGE_MARGIN } from '@/constants/layout';
import { BottomTabInset, BrandFonts, Colors, MaxContentWidth, themedStyles } from '@/constants/theme';
import { Alert, showError, toast } from '@/lib/dialog';
import { openSaved } from '@/lib/open-recent';
import { isPaid } from '@/lib/plan';
import { kindLabel } from '@/lib/printables/kind';
import { familyLabel, printerFamily } from '@/lib/printer/models';
import type { PrintJob } from '@/lib/printer/types';
import { batteryLabel, usePrinterStatus } from '@/lib/printer/use-printer';
import { dismissRemoteJob, printRemoteJob, useRemotePrintInbox, type InboxState } from '@/lib/remote-print/inbox';
import { loadJobs } from '@/lib/storage/jobs';
import { printJobPlan, type PrintJob as RemoteJob } from '@/lib/sync/core';
import { describeSync, useSync } from '@/lib/sync/manager';

const STATUS: Record<PrintJob['status'], { label: string; tone: 'ok' | 'wait' | 'info' }> = {
  sent: { label: 'Printed', tone: 'ok' },
  needs_printer: { label: 'Not printed', tone: 'wait' },
  queued: { label: 'Waiting', tone: 'info' },
};

const STEP: Record<NonNullable<InboxState['active']>['step'], string> = {
  downloading: 'Getting the pages…',
  preparing: 'Getting it ready…',
  printing: 'Printing…',
};

/** "10:12" today, "Yesterday", or a short date. */
function whenLabel(at: number) {
  const date = new Date(at);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (at >= startOfToday) return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  if (at >= startOfToday - 86_400_000) return 'Yesterday';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
}

/** What a sent job looks like as a page. */
function artForRemote(job: RemoteJob): SheetArt {
  const plan = printJobPlan(job);
  if (plan.kind === 'bill') return 'invoice';
  if (plan.kind === 'design') return 'notice';
  return 'pdf';
}

export default function JobsScreen() {
  const insets = useSafeAreaInsets();
  // null until read, so "No print jobs yet" does not flash first.
  const [history, setHistory] = useState<PrintJob[] | null>(null);
  const jobs = history ?? [];
  const inbox = useRemotePrintInbox();
  const printer = usePrinterStatus();

  useFocusEffect(
    useCallback(() => {
      void loadJobs().then(setHistory, () => setHistory([]));
    }, [])
  );

  function clearAll() {
    Alert.alert('Clear print history?', 'Your files stay on this phone. Only this list is cleared.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () =>
          void AsyncStorage.removeItem('a4.print.jobs').then(
            () => setHistory([]),
            (error: unknown) => showError('Could not clear the list', error, 'Try again.')
          ),
      },
    ]);
  }

  const activeJob = inbox.active ? (inbox.jobs.find((job) => job.id === inbox.active?.id) ?? null) : null;
  const waiting = inbox.available ? inbox.jobs.filter((job) => job.id !== inbox.active?.id) : [];

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.pad, { paddingBottom: BottomTabInset + 24 }]}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <ThemedText style={styles.eyebrow}>Print activity</ThemedText>
              <ThemedText accessibilityRole="header" style={styles.title}>
                Jobs
              </ThemedText>
            </View>
            <CloudButton />
          </View>

          <ScreenErrorBoundary>
            <View style={styles.body}>
              <FadeIn delay={30}>
                <PrinterStrip printer={printer} />
              </FadeIn>

              {inbox.active ? (
                <FadeIn>
                  <PrintingNow title={activeJob?.title ?? 'Sent job'} step={STEP[inbox.active.step]} art={activeJob ? artForRemote(activeJob) : 'pdf'} printerName={familyLabel(printerFamily(printer.model as never, printer.name)) ?? printer.name} />
                </FadeIn>
              ) : null}

              <FadeIn delay={60}>
                <InboxSection inbox={inbox} jobs={waiting} connected={printer.connected} />
              </FadeIn>

              <FadeIn delay={90}>
                <SectionHeader title="History" action={jobs.length ? 'Clear' : undefined} onAction={clearAll} />
              </FadeIn>
              {history === null ? null : jobs.length === 0 ? (
                <View style={styles.emptyCard}>
                  <A4Sheet art="pdf" width={44} />
                  <View style={styles.flex}>
                    <ThemedText type="smallBold">No print jobs yet</ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      Tap + to print a file, a photo or a tattoo. Everything you print is listed here.
                    </ThemedText>
                  </View>
                </View>
              ) : (
                <View style={styles.listCard}>
                  {jobs.map((job, index) => (
                    <HistoryRow key={job.id} job={job} first={index === 0} />
                  ))}
                </View>
              )}
            </View>
          </ScreenErrorBoundary>
        </View>
      </ScrollView>
    </View>
  );
}

/** Round cloud button (opens Storage & sync), like the SyncPill. Hidden while Cloud is not set up and unused. */
function CloudButton() {
  const sync = useSync();
  if (!sync.ready || (!sync.configured && sync.mode === 'offline')) return null;
  // On the free plan everything is on this phone only: a phone, never a cloud.
  const cloud = sync.mode === 'cloud' && isPaid(sync.user?.plan);
  const bad = cloud && (sync.sync.status === 'error' || sync.sync.status === 'signed-out');
  return (
    <AnimatedPressable onPress={() => router.push('/account' as Href)} accessibilityLabel={`Storage and sync: ${describeSync(sync)}`} style={styles.round}>
      <AppIcon name={cloud ? (bad ? 'cloud-offline' : 'cloud-done') : 'phone-portrait'} size={20} color={bad ? Colors.light.danger : Colors.light.text} />
    </AnimatedPressable>
  );
}

/** The printer in one line: photo, name, battery, and Connect / Manage. */
function PrinterStrip({ printer }: { printer: ReturnType<typeof usePrinterStatus> }) {
  const family = printer.connected ? printerFamily(printer.model as never, printer.name) : null;
  const name = printer.connected ? (familyLabel(family) ?? printer.name ?? 'Printer') : 'No printer';
  const battery = batteryLabel(printer.info);
  return (
    <AnimatedPressable accessibilityLabel={printer.connected ? `${name} connected${battery ? `, battery ${battery}` : ''}. Open printer` : 'Connect your printer'} onPress={() => router.push('/connect' as Href)} style={styles.strip}>
      {family === 'a4-lite' || family === 'a4-hd' ? (
        <PrinterPhoto family={family} width={64} height={44} />
      ) : (
        <View style={styles.stripIcon}>
          <StoryIcon name="print" size={34} />
        </View>
      )}
      <View style={styles.flex}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {name}
        </ThemedText>
        <View style={styles.statusLine}>
          <View style={[styles.statusDot, !printer.connected && styles.statusDotOff]} />
          <ThemedText type="caption" themeColor={printer.connected ? 'primaryDark' : 'textSecondary'} numberOfLines={1}>
            {printer.connected ? (battery ? `Ready · ${battery}` : 'Ready') : 'Not connected'}
          </ThemedText>
        </View>
      </View>
      <View style={[styles.stripBtn, !printer.connected && styles.stripBtnPrimary]}>
        <ThemedText style={[styles.stripBtnText, !printer.connected && styles.stripBtnTextPrimary]}>{printer.connected ? 'Manage' : 'Connect'}</ThemedText>
      </View>
    </AnimatedPressable>
  );
}

/** Deep green card while a sent job is downloading or printing. */
function PrintingNow({ title, step, art, printerName }: { title: string; step: string; art: SheetArt; printerName: string | null }) {
  return (
    <View style={styles.now} accessibilityLiveRegion="polite" accessibilityLabel={`Printing now: ${title}. ${step}`}>
      <View style={styles.nowTop}>
        <ThemedText style={styles.nowEyebrow} numberOfLines={1}>
          {printerName ? `Printing now on ${printerName}` : 'Printing now'}
        </ThemedText>
        <View style={styles.livePill}>
          <View style={styles.liveDot} />
          <ThemedText style={styles.livePillText}>Live</ThemedText>
        </View>
      </View>
      <View style={styles.nowRow}>
        <A4Sheet art={art} width={52} />
        <View style={styles.flex}>
          <ThemedText style={styles.nowTitle} numberOfLines={2}>
            {title}
          </ThemedText>
          <ThemedText style={styles.nowSub} numberOfLines={1}>
            {step}
          </ThemedText>
        </View>
        <ActivityIndicator color="#FFFFFF" />
      </View>
    </View>
  );
}

function InboxSection({ inbox, jobs, connected }: { inbox: InboxState; jobs: RemoteJob[]; connected: boolean }) {
  // Locked only on the Free plan. (Plus without a connection to the account right now shows the empty inbox.)
  const paid = isPaid(useSync().user?.plan);
  if (!paid) {
    return (
      <View style={styles.section}>
        <SectionHeader title="Print inbox" />
        <AnimatedPressable accessibilityLabel="Print from anywhere, a Plus feature. Send pages from the Seznik website to this phone." onPress={() => router.push('/plus' as Href)} style={styles.hintCard}>
          <View style={styles.hintIcon}>
            <StoryIcon name="cloud-download" size={34} />
          </View>
          <View style={styles.flex}>
            <ThemedText type="smallBold">Print from anywhere</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              With Plus, pages you send from the website land here, ready to print.
            </ThemedText>
          </View>
          <PlusTag />
          <AppIcon name="chevron-forward" size={18} color={Colors.light.textSecondary} />
        </AnimatedPressable>
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <SectionHeader title="Print inbox" badge={jobs.length ? `${jobs.length} waiting` : undefined} caption="Pages you send from the website or another device land here." />
      {jobs.length ? (
        <View style={styles.listCard}>
          {jobs.map((job, index) => (
            <InboxRow key={job.id} job={job} first={index === 0} connected={connected} blocked={!!inbox.active} />
          ))}
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <View style={styles.hintIcon}>
            <StoryIcon name="checkmark-done" size={34} />
          </View>
          <View style={styles.flex}>
            <ThemedText type="smallBold">{inbox.active ? 'Nothing else waiting' : 'All caught up'}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {inbox.autoPrint ? 'Auto-print is on: sent pages print as soon as they arrive.' : 'New pages appear here while the app is open.'}
            </ThemedText>
          </View>
        </View>
      )}
    </View>
  );
}

function InboxRow({ job, first, connected, blocked }: { job: RemoteJob; first: boolean; connected: boolean; blocked: boolean }) {
  const plan = printJobPlan(job);
  // A job this app cannot print needs no printer: Print takes it and tells the sender why it failed.
  const needsPrinter = plan.kind !== 'unsupported' && !connected;
  const sender = job.sourceName?.trim() || (plan.kind === 'pdf' ? 'another device' : 'your account');
  const title = job.title.trim() || (plan.kind === 'design' ? 'Document' : plan.kind === 'bill' ? 'Bill' : 'Sent pages');
  const details = [
    plan.kind === 'unsupported' ? 'Needs a newer app' : `${job.pageCount} ${job.pageCount === 1 ? 'page' : 'pages'}`,
    job.copies > 1 ? `${job.copies} copies` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  async function print() {
    try {
      await printRemoteJob(job);
      toast({ message: `${title} printed. The sender can see it is done.`, tone: 'success' });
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
          : undefined
      );
    }
  }

  return (
    <View style={[styles.row, !first && styles.rowDivider]}>
      <A4Sheet art={artForRemote(job)} width={36} />
      <View style={styles.flex}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {title}
        </ThemedText>
        <View style={styles.metaLine}>
          <View style={styles.fromChip}>
            <AppIcon name={plan.kind === 'pdf' ? 'globe-outline' : 'sparkles'} size={11} color={Colors.light.primaryDark} />
            <ThemedText style={styles.fromChipText} numberOfLines={1}>
              From {sender}
            </ThemedText>
          </View>
        </View>
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
          {details} · {whenLabel(job.createdAt)}
        </ThemedText>
      </View>
      <AnimatedPressable accessibilityLabel={`Dismiss ${title}`} disabled={blocked} hitSlop={{ top: 4, bottom: 4, left: 4 }} onPress={() => void dismissRemoteJob(job)} style={[styles.dismiss, blocked && styles.dim]}>
        <AppIcon name="close" size={18} color={Colors.light.textSecondary} />
      </AnimatedPressable>
      {needsPrinter ? (
        <AnimatedPressable accessibilityLabel="Connect printer" hitSlop={{ top: 4, bottom: 4, right: 6 }} onPress={() => router.push('/connect' as Href)} style={styles.printPill}>
          <ThemedText style={styles.printPillText}>Connect</ThemedText>
        </AnimatedPressable>
      ) : (
        <AnimatedPressable accessibilityLabel={`Print ${title}`} disabled={blocked} hitSlop={{ top: 4, bottom: 4, right: 6 }} onPress={() => void print()} style={[styles.printPill, blocked && styles.dim]}>
          <ThemedText style={styles.printPillText}>Print</ThemedText>
        </AnimatedPressable>
      )}
    </View>
  );
}

function HistoryRow({ job, first }: { job: PrintJob; first: boolean }) {
  const status = STATUS[job.status];
  const canReprint = job.uriOrHtml.startsWith('file:') || job.uriOrHtml.startsWith('content:');
  const meta = [kindLabel(job.kind), `${job.copies} ${job.copies === 1 ? 'copy' : 'copies'}`, job.mirrored ? 'mirrored' : null, whenLabel(job.createdAt)].filter(Boolean).join(' · ');
  return (
    <AnimatedPressable
      accessibilityLabel={`${job.title}. ${status.label}. ${canReprint ? 'Tap to print again.' : 'The page is not kept. Make it again to print it.'}`}
      disabled={!canReprint}
      onPress={() => openSaved({ title: job.title, kind: job.kind, uri: job.uriOrHtml, mirroredDefault: Boolean(job.mirrored), preset: { orientation: job.orientation ?? 'portrait' } })}
      style={[styles.row, !first && styles.rowDivider, !canReprint && styles.dim]}>
      <A4Sheet art={artForKind(job.kind)} width={36} />
      <View style={styles.flex}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {job.title}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
          {meta}
        </ThemedText>
        {canReprint ? null : (
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
            Page not kept. Make it again to print it.
          </ThemedText>
        )}
      </View>
      <View style={[styles.badge, status.tone === 'ok' ? styles.badgeOk : status.tone === 'wait' ? styles.badgeWait : styles.badgeInfo]}>
        {status.tone === 'ok' ? <AppIcon name="checkmark" size={12} color={Colors.light.primaryDark} /> : null}
        <ThemedText style={[styles.badgeText, status.tone === 'ok' && styles.badgeOkText]}>{status.label}</ThemedText>
      </View>
      {canReprint ? (
        <View style={styles.reprint}>
          <AppIcon name="print-outline" size={18} color={Colors.light.text} />
        </View>
      ) : null}
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: Colors.light.background,
    },
    pad: {
      alignItems: 'center',
      paddingHorizontal: PAGE_MARGIN,
    },
    inner: {
      width: '100%',
      maxWidth: MaxContentWidth,
    },
    flex: {
      flex: 1,
      gap: 2,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingTop: 6,
    },
    headerText: {
      flex: 1,
      gap: 4,
    },
    eyebrow: {
      fontFamily: BrandFonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: Colors.light.textSecondary,
    },
    title: {
      fontFamily: BrandFonts.bold,
      fontSize: 28,
      lineHeight: 33,
      letterSpacing: -0.7,
      color: Colors.light.text,
    },
    round: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    body: {
      gap: 16,
      paddingTop: 18,
    },
    section: {
      gap: 12,
    },
    strip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 12,
      borderRadius: 20,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    stripIcon: {
      width: 64,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statusLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    statusDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: Colors.light.primary,
    },
    statusDotOff: {
      backgroundColor: Colors.light.muted,
    },
    stripBtn: {
      height: 34,
      paddingHorizontal: 14,
      borderRadius: 999,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.surfaceRaised,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    stripBtnPrimary: {
      backgroundColor: Colors.light.primarySolid,
      borderColor: Colors.light.primarySolid,
    },
    stripBtnText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 13,
      lineHeight: 17,
      color: Colors.light.text,
    },
    stripBtnTextPrimary: {
      color: '#FFFFFF',
    },
    now: {
      gap: 14,
      padding: 18,
      borderRadius: 24,
      overflow: 'hidden',
      backgroundColor: '#0B7A3B',
      experimental_backgroundImage: 'radial-gradient(circle at 85% 0%, rgba(120, 255, 180, 0.28), transparent 55%), linear-gradient(160deg, #13924A 0%, #0B7A3B 45%, #00652D 100%)',
      boxShadow: '0 18px 36px -18px rgba(0, 101, 45, 0.7)',
    },
    nowTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    nowEyebrow: {
      flexShrink: 1,
      fontFamily: BrandFonts.semibold,
      fontSize: 11.5,
      lineHeight: 16,
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: 'rgba(255,255,255,0.78)',
    },
    livePill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: 26,
      paddingHorizontal: 10,
      borderRadius: 999,
      backgroundColor: 'rgba(255,255,255,0.16)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.22)',
    },
    liveDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: '#7CF5B0',
    },
    livePillText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 12,
      lineHeight: 16,
      color: '#FFFFFF',
    },
    nowRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    nowTitle: {
      fontFamily: BrandFonts.bold,
      fontSize: 19,
      lineHeight: 24,
      letterSpacing: -0.3,
      color: '#FFFFFF',
    },
    nowSub: {
      fontFamily: BrandFonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: 'rgba(255,255,255,0.8)',
    },
    listCard: {
      borderRadius: 20,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
      overflow: 'hidden',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    rowDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: Colors.light.border,
    },
    metaLine: {
      flexDirection: 'row',
      marginVertical: 2,
    },
    fromChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      flexShrink: 1,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
      backgroundColor: Colors.light.backgroundElement,
    },
    fromChipText: {
      flexShrink: 1,
      fontFamily: BrandFonts.semibold,
      fontSize: 11.5,
      lineHeight: 15,
      color: Colors.light.primaryDark,
    },
    dismiss: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.surfaceRaised,
    },
    printPill: {
      height: 36,
      paddingHorizontal: 16,
      borderRadius: 999,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.primarySolid,
    },
    printPillText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 13.5,
      lineHeight: 18,
      color: '#FFFFFF',
    },
    dim: {
      opacity: 0.5,
    },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      paddingHorizontal: 9,
      paddingVertical: 3,
      borderRadius: 999,
    },
    badgeOk: {
      backgroundColor: Colors.light.backgroundElement,
    },
    badgeWait: {
      backgroundColor: Colors.light.accentSoft,
    },
    badgeInfo: {
      backgroundColor: Colors.light.surfaceRaised,
    },
    badgeText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 12,
      lineHeight: 16,
      color: Colors.light.text,
    },
    badgeOkText: {
      color: Colors.light.primaryDark,
    },
    reprint: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.surfaceRaised,
    },
    emptyCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      padding: 16,
      borderRadius: 20,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    hintCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: 20,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    hintIcon: {
      width: 34,
      height: 34,
      alignItems: 'center',
      justifyContent: 'center',
    },
  })
);
