import Constants from 'expo-constants';
import { openBrowserAsync, WebBrowserPresentationStyle } from 'expo-web-browser';
import { StyleSheet, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { GlassCard } from '@/components/glass-card';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, Glass, themedStyles } from '@/constants/theme';
import { showError } from '@/lib/dialog';
import { LEGAL_PAGES } from '@/lib/help';
import { websiteUrl } from '@/lib/sync/config';

const ICONS: Partial<Record<(typeof LEGAL_PAGES)[number]['path'], AppIconName>> = { '/privacy': 'shield-checkmark', '/contact': 'call', '/refunds': 'card', '/user-policy': 'people' };

/** Every policy, one tap away. The pages themselves are on the website, so the app and the website always agree. */
export default function PoliciesScreen() {
  const site = websiteUrl();
  const open = (path: string) => () =>
    void openBrowserAsync(`${site}${path}`, { presentationStyle: WebBrowserPresentationStyle.AUTOMATIC }).catch((cause: unknown) => showError('Could not open the page', cause, `Open ${site}${path} in your browser.`));
  return (
    <Screen title="Policies" eyebrow="Help" subtitle="Each page opens from our website." tabBar={false}>
      <GlassCard radius={22} tint="solid" style={styles.card}>
        {(site ? LEGAL_PAGES : []).map((page, i) => (
          <AnimatedPressable key={page.path} accessibilityRole="link" accessibilityLabel={`${page.label}. ${page.text}`} onPress={open(page.path)} style={[styles.row, i > 0 && styles.line]}>
            <AppIcon name={ICONS[page.path] ?? 'document-text'} size={22} color={Colors.light.primary} />
            <View style={styles.flex}>
              <ThemedText type="smallBold">{page.label}</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {page.text}
              </ThemedText>
            </View>
            <AppIcon name="chevron-forward" size={17} color={Colors.light.textSecondary} />
          </AnimatedPressable>
        ))}
      </GlassCard>
      <ThemedText type="caption" themeColor="textSecondary" style={styles.version}>
        Seznik A4 · Version {Constants.expoConfig?.version ?? '—'}
      </ThemedText>
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: { paddingHorizontal: 16, paddingVertical: 4 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 10 },
    line: { borderTopWidth: 1, borderTopColor: Glass.border },
    version: { textAlign: 'center' },
  }),
);
