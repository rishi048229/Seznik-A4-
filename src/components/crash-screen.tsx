import { useEffect } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { Alert } from '@/lib/dialog';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { thermalPrinter } from 'thermal-printer';

/** Shown instead of closing the app when a screen throws while drawing. */
export function CrashScreen({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  const report = `Seznik A4 screen error\n${error.name}: ${error.message}\n\n${error.stack ?? ''}`;
  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.inner}>
        <ThemedText type="heading">Something went wrong</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          This screen hit a problem. Your files are safe. Try again, or share the report with the team.
        </ThemedText>
        <ScrollView style={styles.box} contentContainerStyle={styles.boxContent}>
          <ThemedText type="code" selectable>
            {report}
          </ThemedText>
        </ScrollView>
        <PrimaryButton label="Try again" icon="refresh" onPress={() => void retry()} />
        <PrimaryButton
          label="Go back"
          icon="chevron-back"
          variant="secondary"
          onPress={() => {
            // Leave the failing screen first, then redraw the app from where we land.
            try {
              if (router.canGoBack()) router.back();
              else router.replace('/');
            } catch {
              // The navigator is not mounted yet: a plain retry is all that is left.
            }
            void retry();
          }}
        />
        <PrimaryButton label="Share report" icon="share-social" variant="secondary" onPress={() => void Share.share({ message: report })} />
      </View>
    </SafeAreaView>
  );
}

/** If the app crashed last time, says so once and offers to share the details. */
export function useLastCrashReport() {
  useEffect(() => {
    const report = thermalPrinter.takeLastCrash();
    if (!report) return;
    Alert.alert('Seznik A4 closed unexpectedly', 'Last time the app closed because of an error. Share the report so we can fix it?', [
      { text: 'Not now', style: 'cancel' },
      { text: 'Share report', onPress: () => void Share.share({ message: report }) },
    ]);
  }, []);
}

const styles = themedStyles(() =>
  StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  inner: {
    flex: 1,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  box: {
    flex: 1,
    backgroundColor: Colors.light.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  boxContent: {
    padding: Spacing.three,
  },
})
);
