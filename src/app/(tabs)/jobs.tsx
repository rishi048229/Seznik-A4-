import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { Alert } from '@/lib/dialog';
import { SyncPill } from '@/components/sync-pill';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { EmptyState } from '@/components/empty-state';
import { FadeIn } from '@/components/fade-in';
import { FileMark } from '@/components/file-mark';
import { GlassCard } from '@/components/glass-card';
import { PrinterPill } from '@/components/printer-pill';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import type { PrintJob } from '@/lib/printer/types';
import { kindLabel } from '@/lib/printables/kind';
import { loadJobs } from '@/lib/storage/jobs';

const STATUS: Record<PrintJob['status'], { label: string; tone: 'ok' | 'wait' | 'info' }> = {
  sent: { label: 'Printed', tone: 'ok' },
  needs_printer: { label: 'Not printed', tone: 'wait' },
  queued: { label: 'Waiting', tone: 'info' },
};

export default function JobsScreen() {
  const [jobs, setJobs] = useState<PrintJob[]>([]);

  useFocusEffect(
    useCallback(() => {
      void loadJobs().then(setJobs);
    }, [])
  );

  function clearAll() {
    Alert.alert('Clear print history?', 'Your files stay on this phone. Only this list is cleared.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => void AsyncStorage.removeItem('a4.print.jobs').then(() => setJobs([])),
      },
    ]);
  }

  return (
    <Screen
      title="Jobs"
      subtitle="Everything you've printed. Tap one to print it again."
      headerRight={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <SyncPill />
          {jobs.length ? (
            <AnimatedPressable onPress={clearAll} style={styles.clear}>
              <ThemedText type="smallBold" themeColor="primaryDark">
                Clear
              </ThemedText>
            </AnimatedPressable>
          ) : null}
        </View>
      }>
      <PrinterPill />

      {jobs.length === 0 ? (
        <EmptyState icon="time" title="No print jobs yet" message="Tap + to print a file, a photo or a tattoo." />
      ) : (
        jobs.map((job, index) => {
          const status = STATUS[job.status];
          const canReprint = job.uriOrHtml.startsWith('file:') || job.uriOrHtml.startsWith('content:');
          return (
            <FadeIn key={job.id} delay={Math.min(index, 8) * 30}>
              <AnimatedPressable
                accessibilityLabel={`${job.title}. ${status.label}. ${canReprint ? 'Tap to print again.' : ''}`}
                disabled={!canReprint}
                onPress={() =>
                  openPreview(
                    { title: job.title, kind: job.kind, uri: job.uriOrHtml, mirroredDefault: Boolean(job.mirrored) },
                    false
                  )
                }>
                <GlassCard radius={20} style={styles.job}>
                  <FileMark kind={job.kind} title={job.title} size={22} />
                  <View style={styles.copy}>
                    <ThemedText type="smallBold" numberOfLines={1}>
                      {job.title}
                    </ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                      {kindLabel(job.kind)} · {job.copies} {job.copies === 1 ? 'copy' : 'copies'}
                      {job.mirrored ? ' · mirrored' : ''} · {new Date(job.createdAt).toLocaleDateString()}
                    </ThemedText>
                  </View>
                  <View style={[styles.badge, status.tone === 'ok' ? styles.badgeOk : status.tone === 'wait' ? styles.badgeWait : styles.badgeInfo]}>
                    <ThemedText type="caption" style={status.tone === 'ok' ? styles.badgeOkText : styles.badgeText}>
                      {status.label}
                    </ThemedText>
                  </View>
                  {canReprint ? <AppIcon name="print" size={20} color={Colors.light.textSecondary} /> : null}
                </GlassCard>
              </AnimatedPressable>
            </FadeIn>
          );
        })
      )}
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  clear: {
    minHeight: 48,
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  job: {
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeOk: {
    backgroundColor: Colors.light.backgroundElement,
  },
  badgeWait: {
    backgroundColor: Colors.light.accentSoft,
  },
  badgeInfo: {
    backgroundColor: Colors.light.background,
  },
  badgeOkText: {
    color: Colors.light.primaryDark,
    fontFamily: 'Switzer-Semibold',
  },
  badgeText: {
    color: Colors.light.text,
    fontFamily: 'Switzer-Semibold',
  },
})
);
