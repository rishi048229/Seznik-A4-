import Constants from 'expo-constants';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { type Href, router, useFocusEffect } from 'expo-router';
import * as Updates from 'expo-updates';
import { openBrowserAsync, WebBrowserPresentationStyle } from 'expo-web-browser';

import { Alert, choose, confirm, showError, toast } from '@/lib/dialog';
import { SeznikMark, SeznikWordmark } from '@/components/brand-logo';
import { GlassCard } from '@/components/glass-card';
import { ListRow } from '@/components/list-row';
import { ToggleRow } from '@/components/print-controls';
import { Screen } from '@/components/screen';
import { SyncBanner } from '@/components/sync-banner';
import { ThemedText } from '@/components/themed-text';
import { ThemeSwitcher } from '@/components/theme-ripple';
import { Spacing, themedStyles } from '@/constants/theme';
import { turnNoticesBackOn } from '@/lib/printer/notice-store';
import { batteryLabel, usePrinterStatus } from '@/lib/printer/use-printer';
import { loadSettings, paperLabel, saveSettings } from '@/lib/storage/settings';
import { LEGAL_PAGES, websiteUrl } from '@/lib/sync/config';
import { describeSync, useSync } from '@/lib/sync/manager';
import { setSimpleView, useUiPrefs } from '@/lib/ui-prefs';

export default function ProfileScreen() {
  const [paper, setPaper] = useState('A4 / 210×297mm');
  const status = usePrinterStatus();
  const prefs = useUiPrefs();
  const sync = useSync();
  const battery = batteryLabel(status.info);

  useFocusEffect(
    useCallback(() => {
      void loadSettings().then((settings) => setPaper(paperLabel(settings.paper)));
    }, [])
  );

  return (
    <Screen title="Me" subtitle="Your printer, settings and help.">
      <GlassCard radius={26} style={styles.brand}>
        <SeznikMark size={52} />
        <View style={styles.flex}>
          <SeznikWordmark height={18} />
          <ThemedText type="small" themeColor="textSecondary">
            A4 Print · version {Constants.expoConfig?.version ?? '—'}
          </ThemedText>
          <ThemedText type="smallBold" themeColor="primaryDark">
            Here for you.
          </ThemedText>
        </View>
      </GlassCard>

      <SyncBanner />
      <ListRow
        title="Storage & sync"
        subtitle={describeSync(sync)}
        icon="cloud"
        onPress={() => router.push('/account' as Href)}
      />
      <ListRow
        title="Printer"
        subtitle={status.connected ? `${status.name ?? 'Printer'} · connected` : 'Not connected'}
        value={status.connected && battery ? battery : undefined}
        icon="print"
        onPress={() => router.push('/connect' as Href)}
      />
      <ListRow
        title="Buy paper & rolls"
        subtitle="Shop from us · delivered, order on WhatsApp"
        icon="bag-handle"
        onPress={() => router.push('/store' as Href)}
      />
      <ListRow
        title="Thermal paper notices"
        subtitle="The reminder before official prints that thermal paper fades"
        icon="time"
        onPress={() =>
          void confirm({
            title: 'Show print notices again?',
            message: 'Turns the thermal-paper reminder back on for every kind of document you switched it off for.',
            confirmLabel: 'Turn on',
          }).then((yes) => {
            if (yes) void turnNoticesBackOn().then(() => toast({ message: 'Print notices are on', tone: 'success' }));
          })
        }
      />
      <ListRow
        title="Paper size"
        value={paper}
        icon="document-text"
        onPress={() =>
          void choose<'a4' | 'letter' | 'square'>({
            title: 'Paper size',
            message: 'Used when the app lays out pages for you.',
            options: [
              { value: 'a4', label: 'A4', hint: '210 × 297 mm', icon: 'document-text' },
              { value: 'letter', label: 'Letter', hint: '216 × 279 mm', icon: 'document' },
              { value: 'square', label: 'Square', hint: '216 × 216 mm', icon: 'square' },
            ],
          }).then((picked) => {
            if (picked) void saveSettings({ paper: picked }).then((s) => setPaper(paperLabel(s.paper)));
          })
        }
      />

      <GlassCard radius={20} strong style={styles.themeCard}>
        <ThemedText type="smallBold">Theme</ThemedText>
        <ThemeSwitcher />
        <ThemedText type="caption" themeColor="textSecondary">
          Auto follows your phone&apos;s light or dark setting.
        </ThemedText>
      </GlassCard>

      <GlassCard radius={20} strong style={styles.toggleCard}>
        <ToggleRow
          title="Simple view"
          hint={
            prefs.simple && !prefs.simpleChosen
              ? 'On because your phone asks for less motion or transparency.'
              : 'High contrast, solid backgrounds, no animation. Good outdoors.'
          }
          icon="contrast"
          value={prefs.simple}
          onChange={setSimpleView}
        />
      </GlassCard>

      <ListRow
        title="App updates"
        value={Updates.isEmbeddedLaunch || !Updates.createdAt ? 'Built-in' : Updates.createdAt.toLocaleDateString()}
        icon="cloud-download"
        onPress={() => void checkForAppUpdate()}
      />
      <ListRow
        title="Help"
        icon="help-circle"
        onPress={() =>
          Alert.alert(
            'Quick help',
            '1. Turn the printer on, then open Printer to connect.\n2. Tap + to print a PDF, photo, scan, label or site plan.\n3. Check the preview: it shows exactly what will print.\n4. Tattoos print mirrored on tattoo paper by themselves.'
          )
        }
      />
      {websiteUrl() ? (
        <ListRow
          title="Privacy & terms"
          subtitle="Privacy policy, terms, deleting your data"
          icon="shield-checkmark"
          onPress={() => void openLegal()}
        />
      ) : null}
      <ListRow
        title="About"
        icon="information-circle"
        onPress={() =>
          Alert.alert('A4 Print by Seznik', 'Print documents, photos, site plans, labels and temporary tattoos on A4. No ink, no cables. Here for you.')
        }
      />
    </Screen>
  );
}

/** Privacy policy, terms and account deletion live on the website (one source of truth for app and web). */
async function openLegal() {
  const site = websiteUrl();
  if (!site) return;
  const picked = await choose<string>({
    title: 'Privacy & terms',
    options: LEGAL_PAGES.map((p) => ({ value: p.path, label: p.label, icon: 'document-text' as const })),
  });
  if (picked) await openBrowserAsync(`${site}${picked}`, { presentationStyle: WebBrowserPresentationStyle.AUTOMATIC });
}

/** Checks the local update server (app.json updates.url) and restarts into a new update. */
async function checkForAppUpdate() {
  if (!Updates.isEnabled) {
    Alert.alert('App updates', 'Updates work in the installed APK, not in the development build.');
    return;
  }
  try {
    const result = await Updates.checkForUpdateAsync();
    if (!result.isAvailable) {
      Alert.alert('Up to date', 'This phone already has the newest version.');
      return;
    }
    await Updates.fetchUpdateAsync();
    const restart = await confirm({
      title: 'Update ready',
      message: 'A new version is downloaded. Restart the app to use it?',
      confirmLabel: 'Restart now',
      cancelLabel: 'Later',
    });
    if (restart) void Updates.reloadAsync();
  } catch (error) {
    showError('Could not check for updates', error, 'Try again in a moment.');
  }
}

const styles = themedStyles(() =>
  StyleSheet.create({
  brand: {
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
    gap: 6,
  },
  themeCard: {
    padding: Spacing.three,
    gap: Spacing.two + 2,
  },
  toggleCard: {
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
})
);
