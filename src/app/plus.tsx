import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { GlassCard } from '@/components/glass-card';
import { PlanCards, PlanCompare } from '@/components/plan-cards';
import { PlusScene } from '@/components/plus-scene';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { Alert, confirm, showError, toast } from '@/lib/dialog';
import { isPaid, isUnlimited, PLAN_NAMES, PLUS_ON_SALE, PLUS_SOON, rupeesOf } from '@/lib/plan';
import { PLUS_SCENES } from '@/lib/plus-scenes';
import { PLUS_TOUR } from '@/lib/plus-tour';
import type { BillingInfo, MeResponse } from '@/lib/sync/core/types';
import { syncController, useSync } from '@/lib/sync/manager';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day = (at: number) => {
  const d = new Date(at);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};
const mb = (bytes: number) => Math.round(bytes / 1024 / 1024);

/**
 * Plans: the one screen every "See Professional" in the app opens.
 *
 * BILLING: Professional is not sold in the app yet (src/lib/plan.ts PLUS_ON_SALE). Digital features in a Play app are
 * sold through Google Play Billing only: when that is added, fill in `buy`. Never link to the website's payment from
 * here. A plan bought on the website shows here, and its autopay can be stopped here.
 */
export default function PlusScreen() {
  const sync = useSync();
  const plan = sync.user?.plan ?? null;
  const paid = isPaid(plan);
  const [checking, setChecking] = useState(false);
  const [bill, setBill] = useState<BillingInfo | null>(null);
  const [me, setMe] = useState<MeResponse | null>(null);
  const load = useCallback(() => Promise.all([syncController().billing(), syncController().me()]), []);
  useEffect(() => {
    if (!paid) return;
    let on = true;
    load()
      .then(([b, m]) => {
        if (!on) return;
        setBill(b);
        setMe(m);
      })
      .catch(() => undefined); // Offline: the plan still shows, without its dates.
    return () => {
      on = false;
    };
  }, [load, paid]);

  const auto = bill?.autopay ?? null;
  const end = bill?.payments[0]?.until ?? bill?.until ?? null;
  const said =
    auto?.status === 'on' && end
      ? `Autopay is on. The next payment of ${rupeesOf(auto.amount)} is on ${day(end)}.`
      : auto?.status === 'late'
        ? 'The last payment did not go through. It is tried again. Please check your UPI app, card or bank balance.'
        : end
          ? `${auto ? 'Autopay is stopped. ' : ''}Your plan stays on until ${day(end)}.`
          : 'Everything in your plan is turned on.';

  async function checkPlan() {
    if (checking) return;
    setChecking(true);
    const now = await syncController()
      .me()
      .catch(() => null);
    setChecking(false);
    if (!now) Alert.alert('Could not check', 'Check your internet connection and try again.');
    else if (isPaid(now.plan)) Alert.alert('You have Professional', 'Everything in it is turned on for your account.');
    else Alert.alert('You are on Starter', 'Your account does not have Professional yet.');
  }

  async function stopAutopay() {
    const sure = await confirm({
      title: 'Stop autopay?',
      message: `No more money is taken. ${end ? `Professional stays on until ${day(end)}, then you move to Starter.` : 'Your plan stays on until the end of the time you paid for.'} Your work stays with you.`,
      confirmLabel: 'Stop autopay',
      cancelLabel: 'Keep it on',
      tone: 'danger',
    });
    if (!sure) return;
    try {
      await syncController().billingCancel();
      toast({ message: 'Autopay is stopped.', tone: 'success' });
      const [b] = await load();
      setBill(b);
    } catch (cause) {
      showError('Could not stop autopay', cause, 'Check your internet connection and try again.');
    }
  }

  /** Google Play Billing goes here. */
  function buy() {
    Alert.alert('Coming soon', PLUS_SOON);
  }

  const have = (text: string, onBlack = false) => (
    <View style={[styles.have, onBlack && styles.haveOnBlack]}>
      <AppIcon name="checkmark-circle" size={20} color={Colors.light.primary} />
      <ThemedText type="smallBold" style={onBlack && styles.ink}>{text}</ThemedText>
    </View>
  );

  return (
    <Screen title="Plans" subtitle={paid ? 'Your plan and what is included.' : 'Printing is free. Professional is for work every day.'} tabBar={false}>
      {paid ? (
        <GlassCard radius={22} style={styles.status}>
          <View style={styles.statusTop}>
            <AppIcon name="checkmark-circle" size={28} color={Colors.light.primary} />
            <View style={styles.flex}>
              <ThemedText type="smallBold">You have {PLAN_NAMES[plan ?? 'free']}</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {said}
              </ThemedText>
            </View>
          </View>
          {me ? (
            <View style={styles.meters}>
              <Meter label="Cloud storage" used={mb(me.usage.bytes)} of={mb(me.usage.quotaBytes)} unit=" MB" />
              {me.farPrints && !isUnlimited(me.farPrints.limit) ? <Meter label="Far prints this month" used={me.farPrints.used} of={me.farPrints.limit} /> : null}
            </View>
          ) : null}
          {auto && auto.status !== 'stopped' ? <PrimaryButton label="Stop autopay" variant="secondary" onPress={() => void stopAutopay()} /> : null}
        </GlassCard>
      ) : null}

      {plan === 'business' ? null : (
        <PlanCards
          starter={
            paid ? (
              <ThemedText type="caption" themeColor="textSecondary">
                You go back to Starter if Professional ends. Your work stays with you.
              </ThemedText>
            ) : (
              have('Your plan now')
            )
          }
          pro={
            paid ? (
              have('You have Professional', true)
            ) : PLUS_ON_SALE ? (
              <PrimaryButton label="Get Professional" icon="star" onPress={buy} />
            ) : (
              <View style={styles.soon}>
                <ThemedText type="smallBold" style={styles.ink}>Coming soon</ThemedText>
                <ThemedText type="caption" style={styles.soft}>
                  {PLUS_SOON}
                </ThemedText>
              </View>
            )
          }
        />
      )}

      <Tour />
      <PlanCompare />

      {paid ? null : <PrimaryButton label={checking ? 'Checking…' : 'Check my plan again'} icon="refresh" variant="ghost" disabled={checking} onPress={() => void checkPlan()} />}
    </Screen>
  );
}

function Meter({ label, used, of, unit = '' }: { label: string; used: number; of: number; unit?: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${used} of ${of}${unit}`} style={styles.meter}>
      <View style={styles.meterText}>
        <ThemedText type="caption" themeColor="textSecondary">
          {label}
        </ThemedText>
        <ThemedText type="caption" style={styles.bold}>
          {used.toLocaleString('en-IN')} of {of.toLocaleString('en-IN')}
          {unit}
        </ThemedText>
      </View>
      <View style={styles.bar}>
        <View style={[styles.fill, { width: `${Math.min(100, of ? (used / of) * 100 : 0)}%` }]} />
      </View>
    </View>
  );
}

/** The five scenes. They play one after another once; tapping one stays on it. */
function Tour() {
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState({ i: 0, auto: true });
  const [step, setStep] = useState(0);
  const now = PLUS_TOUR[at.i];
  const said = PLUS_SCENES[now.id].steps[step] ?? PLUS_SCENES[now.id].steps[0];
  const show = (i: number, auto: boolean) => {
    setStep(0);
    setAt({ i, auto });
  };
  return (
    <GlassCard radius={22} tint="solid" style={styles.tour}>
      <View accessibilityRole="tablist" style={styles.tabs}>
        {PLUS_TOUR.map((f, i) => {
          const on = i === at.i;
          return (
            <AnimatedPressable key={f.id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={f.tab} onPress={() => show(i, false)} style={[styles.tab, on && styles.tabOn]}>
              <AppIcon name={f.icon} size={20} color={on ? '#04140A' : Colors.light.textSecondary} />
              <ThemedText maxFontSizeMultiplier={1.1} numberOfLines={1} style={[styles.tabText, on && styles.tabTextOn]}>
                {f.tab}
              </ThemedText>
            </AnimatedPressable>
          );
        })}
      </View>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width ? <PlusScene key={`${now.id}${at.auto}`} id={now.id} width={width} onStep={setStep} onEnd={() => at.auto && at.i < PLUS_TOUR.length - 1 && show(at.i + 1, true)} /> : null}
      </View>
      <View style={styles.said}>
        <ThemedText type="subheading">{said.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {said.text}
        </ThemedText>
      </View>
    </GlassCard>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1, gap: 2 },
    status: { gap: Spacing.two, padding: Spacing.three },
    statusTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
    have: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 52, borderRadius: 16, borderWidth: 1, borderColor: Colors.light.borderStrong },
    haveOnBlack: { borderColor: '#3D3D3D' },
    meters: { gap: 12, paddingTop: 6, paddingBottom: 4 },
    meter: { gap: 6 },
    meterText: { flexDirection: 'row', justifyContent: 'space-between' },
    bold: { fontWeight: '700' },
    bar: { height: 7, borderRadius: 7, overflow: 'hidden', backgroundColor: Colors.light.border },
    fill: { height: 7, borderRadius: 7, backgroundColor: '#00B451' },
    tour: { gap: 12, padding: 12 },
    tabs: { flexDirection: 'row', gap: 2 },
    tab: { flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 14 },
    tabOn: { backgroundColor: '#00B451' },
    tabText: { fontSize: 11, lineHeight: 14, fontWeight: '600', color: Colors.light.textSecondary },
    tabTextOn: { color: '#04140A' },
    said: { minHeight: 74, paddingHorizontal: 4, gap: 2 },
    ink: { color: '#F2F2F2' },
    soft: { color: '#B4B4B4' },
    soon: { gap: 4, padding: Spacing.three, borderRadius: 16, backgroundColor: 'rgba(0, 180, 81, 0.18)' },
  }),
);
