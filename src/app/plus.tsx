import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { GlassCard } from '@/components/glass-card';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { StoryIcon } from '@/components/story-icon';
import { PLUS_ON_SALE, PLUS_PERKS } from '@/constants/plus';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { Alert } from '@/lib/dialog';
import { isPaid, PLAN_NAMES } from '@/lib/plan';
import { syncController, useSync } from '@/lib/sync/manager';


/**
 * Seznik Plus: the one screen every "Upgrade" / "See Plus" in the app opens. Until Play Billing is wired
 * (src/lib/plan.ts PLUS_ON_SALE), it explains Plus.
 */
export default function PlusScreen() {
  const sync = useSync();
  const plan = sync.user?.plan ?? null;
  const [checking, setChecking] = useState(false);

  async function checkPlan() {
    if (checking) return;
    setChecking(true);
    const me = await syncController()
      .me()
      .catch(() => null);
    setChecking(false);
    if (!me) Alert.alert('Could not check', 'Check your internet connection and try again.');
    else if (isPaid(me.plan)) Alert.alert('You have Plus', 'Everything in Plus is turned on for your account.');
    else Alert.alert('Still on the Free plan', 'Your account does not have Plus yet.');
  }

  /** Google Play Billing goes here (see src/constants/plus.ts). */
  function buyPlus() {
    Alert.alert('Coming soon', 'Plus is not on sale in the app yet.');
  }

  return (
    <Screen title="Seznik Plus" eyebrow="Plans" subtitle="More of everything, on every device." tabBar={false}>
      {isPaid(plan) ? (
        <GlassCard radius={22} style={styles.status}>
          <AppIcon name="checkmark-circle" size={28} color={Colors.light.primary} />
          <View style={styles.flex}>
            <ThemedText type="smallBold">Your account has {PLAN_NAMES[plan ?? 'free']}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              Everything below is already turned on.
            </ThemedText>
          </View>
        </GlassCard>
      ) : null}

      <GlassCard radius={22} tint="solid" style={styles.perks}>
        {PLUS_PERKS.map((perk) => (
          <View key={perk.title} style={styles.perk}>
            <View style={styles.perkIcon}>
              <StoryIcon name={perk.icon} size={34} />
            </View>
            <View style={styles.flex}>
              <ThemedText type="smallBold">{perk.title}</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {perk.text}
              </ThemedText>
            </View>
          </View>
        ))}
      </GlassCard>

      {!isPaid(plan) ? (
        PLUS_ON_SALE ? (
          <PrimaryButton label="Get Plus" icon="star" onPress={buyPlus} />
        ) : (
          <GlassCard radius={22} style={styles.soon}>
            <View style={styles.soonBadge}>
              <ThemedText type="smallBold" style={styles.soonText}>
                Coming soon
              </ThemedText>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              Plus is not on sale in the app yet. On the Free plan everything keeps working on this phone, with or without internet, and nothing you make is lost.
            </ThemedText>
          </GlassCard>
        )
      ) : null}

      {isPaid(plan) ? null : <PrimaryButton label={checking ? 'Checking…' : 'Check my plan again'} icon="refresh" variant="ghost" disabled={checking} onPress={() => void checkPlan()} />}
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1, gap: 2 },
    status: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three },
    perks: { gap: Spacing.three, padding: Spacing.three },
    perk: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
    perkIcon: {
      width: 34,
      height: 34,
      alignItems: 'center',
      justifyContent: 'center',
    },
    soon: { gap: Spacing.three, padding: Spacing.three },
    soonBadge: {
      alignSelf: 'flex-start',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: Colors.light.backgroundSelected,
    },
    soonText: { color: Colors.light.primaryInk },
  })
);
