import { type Href, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { GlassCard } from '@/components/glass-card';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { syncController, useSync } from '@/lib/sync/manager';

/** Shown once, the first time the app opens: where should your data live? */
export default function WelcomeScreen() {
  const sync = useSync();

  async function stayOffline() {
    await syncController().chooseOffline();
    router.replace('/' as Href);
  }

  return (
    <Screen title="Where should your data live?" subtitle="You can change this any time in Me › Storage & sync." tabBar={false} back={false}>
      <GlassCard radius={24} style={styles.card}>
        <View style={styles.icon}>
          <AppIcon name="phone-portrait" size={26} color={Colors.light.text} />
        </View>
        <ThemedText type="subheading">Keep everything on this phone</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          No account, nothing leaves your phone. Bills, designs and settings stay here. If you lose the phone, they are gone.
        </ThemedText>
        <PrimaryButton label="Use this phone only" variant="secondary" onPress={() => void stayOffline()} />
      </GlassCard>

      <GlassCard radius={24} style={styles.card}>
        <View style={styles.icon}>
          <AppIcon name="cloud" size={26} color={Colors.light.text} />
        </View>
        <ThemedText type="subheading">Sign in to sync across devices</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Your bills, designs and settings are saved to your account and appear on the website and your other phones. The app keeps working without internet.
        </ThemedText>
        {sync.configured ? (
          <PrimaryButton label="Sign in or create account" onPress={() => router.push('/auth' as Href)} />
        ) : (
          <ThemedText type="smallBold" themeColor="textSecondary">
            Cloud sync is not set up yet.
          </ThemedText>
        )}
      </GlassCard>
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    card: { padding: Spacing.three, gap: Spacing.two },
    icon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.light.card },
  }),
);
