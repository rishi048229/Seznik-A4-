import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Colors, Glass, Spacing, byScheme, themedStyles } from '@/constants/theme';
import { loadNoticePrefs, recordNoticeAnswer, turnNoticesBackOn } from '@/lib/printer/notice-store';
import {
  OFFICIAL_LABELS,
  THERMAL_NOTICE,
  noticeFor,
  officialKindOf,
  type OfficialHint,
  type OfficialKind,
  type OfficialMeta,
} from '@/lib/printer/thermal-notice';

type Pending = {
  kind: OfficialKind | 'official' | null;
  mode: 'official' | 'first';
  resolve: (print: boolean) => void;
};

const STORE_HREF = `/store/${THERMAL_NOTICE.productId}` as Href;

/**
 * The thermal-paper notice before printing. Screens that print call `await notice.ask(hint)` and render
 * `notice.element`; the answer is true when printing should go ahead.
 *   const notice = useThermalNotice();
 *   if (!(await notice.ask(payload.official))) return;
 */
export function useThermalNotice() {
  const [pending, setPending] = useState<Pending | null>(null);
  const [dontShow, setDontShow] = useState(false);

  async function ask(hint: OfficialHint, meta?: OfficialMeta | null): Promise<boolean> {
    const kind = officialKindOf(hint, meta);
    const mode = noticeFor(await loadNoticePrefs(), kind);
    if (!mode) return true;
    setDontShow(false);
    return new Promise<boolean>((resolve) => setPending({ kind, mode, resolve }));
  }

  function answer(choice: 'print' | 'cancel' | 'buy') {
    const current = pending;
    if (!current) return;
    setPending(null);
    if (choice === 'print') {
      void recordNoticeAnswer(current.mode === 'official' ? current.kind : null, current.mode === 'official' && dontShow);
      current.resolve(true);
      return;
    }
    current.resolve(false);
    if (choice === 'buy') router.push(STORE_HREF);
  }

  const element = (
    <Modal visible={pending !== null} transparent animationType="fade" statusBarTranslucent onRequestClose={() => answer('cancel')}>
      <Pressable style={styles.scrim} onPress={() => answer('cancel')} accessibilityLabel="Close">
        {pending ? (
          <Animated.View entering={FadeInDown.duration(240)} style={styles.card}>
            <Pressable accessibilityRole="none" onPress={() => undefined}>
              <NoticeBody mode={pending.mode} kind={pending.kind} />
              {pending.mode === 'official' ? (
                <AnimatedPressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: dontShow }}
                  accessibilityLabel={THERMAL_NOTICE.dontShowLabel}
                  onPress={() => setDontShow((value) => !value)}
                  style={styles.check}>
                  <AppIcon name={dontShow ? 'checkbox' : 'square-outline'} size={24} color={dontShow ? Colors.light.primaryInk : Colors.light.textSecondary} />
                  <ThemedText type="small" style={styles.flex}>
                    {THERMAL_NOTICE.dontShowLabel}
                  </ThemedText>
                </AnimatedPressable>
              ) : null}
              <View style={styles.actions}>
                <PrimaryButton label={pending.mode === 'first' ? THERMAL_NOTICE.firstPrintLabel : THERMAL_NOTICE.printLabel} icon="print" onPress={() => answer('print')} />
                <PrimaryButton label={THERMAL_NOTICE.buyLabel} icon="cart" variant="secondary" onPress={() => answer('buy')} />
                <PrimaryButton label={THERMAL_NOTICE.cancelLabel} variant="ghost" onPress={() => answer('cancel')} />
              </View>
            </Pressable>
          </Animated.View>
        ) : null}
      </Pressable>
    </Modal>
  );

  return { ask, element };
}

function NoticeBody({ mode, kind }: { mode: 'official' | 'first'; kind: OfficialKind | 'official' | null }) {
  return (
    <View style={styles.body}>
      <View style={styles.iconWrap}>
        <AppIcon name="time" size={28} color={byScheme('#8A4B00', '#FFC56B')} live />
      </View>
      {kind && mode === 'official' ? (
        <ThemedText type="label" style={styles.kind}>
          {OFFICIAL_LABELS[kind]}
        </ThemedText>
      ) : null}
      <ThemedText type="subheading" accessibilityRole="header">
        {mode === 'first' ? THERMAL_NOTICE.firstTitle : THERMAL_NOTICE.title}
      </ThemedText>
      <ThemedText type="small">{mode === 'first' ? THERMAL_NOTICE.firstMessage : THERMAL_NOTICE.message}</ThemedText>
      {THERMAL_NOTICE.tips.map((tip) => (
        <View key={tip} style={styles.tip}>
          <AppIcon name="checkmark-circle" size={16} color={Colors.light.primaryInk} />
          <ThemedText type="caption" themeColor="textSecondary" style={styles.flex}>
            {tip}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

/**
 * The same notice as a card, for the printer help (Connect) and settings: what thermal paper is,
 * the long-life paper link, and a button to show the notices again after "don't show again".
 */
export function ThermalPaperCard({ showReset = true }: { showReset?: boolean }) {
  const [reset, setReset] = useState(false);
  return (
    <Animated.View entering={FadeIn.duration(220)} style={styles.inline}>
      <NoticeBody mode="official" kind={null} />
      <View style={styles.inlineActions}>
        <PrimaryButton label={THERMAL_NOTICE.buyLabel} icon="cart" variant="secondary" onPress={() => router.push(STORE_HREF)} />
        {showReset ? (
          <PrimaryButton
            label={reset ? 'Notices are on again' : 'Show print notices again'}
            icon={reset ? 'checkmark-circle' : 'refresh'}
            variant="ghost"
            disabled={reset}
            onPress={() => void turnNoticesBackOn().then(() => setReset(true))}
          />
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    scrim: {
      flex: 1,
      backgroundColor: 'rgba(8, 12, 10, 0.55)',
      justifyContent: 'flex-end',
      padding: Spacing.three,
    },
    card: {
      borderRadius: 28,
      backgroundColor: Colors.light.surface,
      padding: Spacing.four,
      boxShadow: Glass.shadow,
      marginBottom: Spacing.three,
    },
    body: {
      gap: 8,
    },
    iconWrap: {
      width: 52,
      height: 52,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: byScheme('#FFF1D6', '#3A2A10'),
      marginBottom: 4,
    },
    kind: {
      color: byScheme('#8A4B00', '#FFC56B'),
    },
    tip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    check: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minHeight: 48,
      marginTop: Spacing.two,
    },
    actions: {
      gap: 8,
      marginTop: Spacing.three,
    },
    flex: {
      flex: 1,
    },
    inline: {
      borderRadius: 24,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
      padding: Spacing.three,
      gap: Spacing.two,
    },
    inlineActions: {
      gap: 8,
    },
  })
);
