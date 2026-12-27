import AsyncStorage from '@react-native-async-storage/async-storage';
import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { GlassCard } from '@/components/glass-card';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { PLUS_ON_SALE, PLUS_PERKS } from '@/constants/plus';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { Alert, toast } from '@/lib/dialog';
import { syncController, useSync } from '@/lib/sync/manager';

/** Saved when someone asks to hear about Plus, so the screen remembers (and a later build can act on it). */
const NOTIFY_KEY = 'a4.plus.notify.v1';

const isPaid = (plan?: string | null) => plan === 'plus' || plan === 'business';

/**
 * Seznik Plus: the one screen every "Upgrade" / "See Plus" in the app opens. Until Play Billing is wired
 * (src/constants/plus.ts PLUS_ON_SALE), it explains Plus and offers "Notify me".
 */
export default function PlusScreen() {
  const sync = useSync();
  const signedIn = sync.configured && sync.mode === 'cloud' && !!sync.user;
  const plan = sync.user?.plan ?? null;
  const [notify, setNotify] = useState(false);
  const [checking, setChecking] = useState(false);

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(NOTIFY_KEY)
        .then((raw) => setNotify(raw === '1'))
        .catch(() => undefined);
    }, [])
  );

  async function toggleNotify() {
    const next = !notify;
    setNotify(next);
    await AsyncStorage.setItem(NOTIFY_KEY, next ? '1' : '0').catch(() => undefined);
    toast({ message: next ? 'We’ll let you know here when Plus is available.' : 'Okay, no reminder.', tone: next ? 'success' : undefined });
  }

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
            <ThemedText type="smallBold">Your account has {plan === 'business' ? 'Business' : 'Plus'}</ThemedText>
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
              <AppIcon name={perk.icon} size={20} color={Colors.light.primaryInk} />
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
              Plus is not on sale in the app yet. Everything in the Free plan keeps working, and nothing you make is lost.
            </ThemedText>
            <PrimaryButton
              label={notify ? 'We’ll notify you' : 'Notify me'}
              icon={notify ? 'notifications' : 'notifications-outline'}
              variant={notify ? 'secondary' : 'primary'}
              onPress={() => void toggleNotify()}
            />
          </GlassCard>
        )
      ) : null}

      {signedIn ? (
        <PrimaryButton label={checking ? 'Checking…' : 'I already have Plus, check again'} icon="refresh" variant="ghost" disabled={checking} onPress={() => void checkPlan()} />
      ) : sync.configured ? (
        <PrimaryButton label="Sign in" icon="log-in" variant="ghost" onPress={() => router.push('/auth' as Href)} />
      ) : null}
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
      width: 40,
      height: 40,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.backgroundElement,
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
