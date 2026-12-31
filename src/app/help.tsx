import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { GlassCard } from '@/components/glass-card';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, Glass, themedStyles } from '@/constants/theme';
import { STORE_WHATSAPP } from '@/constants/store';
import { showError } from '@/lib/dialog';
import { HELP_EMAIL, HELP_FAQ, helpMessage, HELP_STEPS, PRIORITY_NOTE, type HelpLink } from '@/lib/help';
import { isPaid } from '@/lib/plan';
import { useSync } from '@/lib/sync/manager';

const open = (url: string, otherwise: string) => () => void Linking.openURL(url).catch((cause: unknown) => showError('Could not open it', cause, otherwise));
const chat = (paid: boolean) => open(`https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(helpMessage(paid))}`, `Write to us on WhatsApp: +${STORE_WHATSAPP}`);
const mail = (paid: boolean) => open(`mailto:${HELP_EMAIL}?subject=${encodeURIComponent('Help with Seznik A4')}&body=${encodeURIComponent(helpMessage(paid))}`, `Write to ${HELP_EMAIL}`);

/** Help inside the app (works without internet). The website's Support page has the same words: src/lib/help.ts. */
export default function HelpScreen() {
  const paid = isPaid(useSync().user?.plan);
  return (
    <Screen title="Help & support" eyebrow="Help" subtitle={paid ? PRIORITY_NOTE : 'Tap a line to read more.'} tabBar={false} footer={<PrimaryButton label="Chat on WhatsApp" icon="logo-whatsapp" onPress={chat(paid)} />}>
      <Group title="Fix it in a few steps" items={HELP_STEPS.map((s, i) => ({ title: `${i + 1}. ${s.title}`, text: s.body, link: s.link }))} />
      <Group title="Questions people ask" items={HELP_FAQ.map((f) => ({ title: f.q, text: f.a, link: f.link }))} />
      <GlassCard radius={22} tint="solid" style={styles.card}>
        <Go icon="chatbubble-ellipses" title="Email us" text={HELP_EMAIL} onPress={mail(paid)} />
        <View style={styles.line}>
          <Go icon="shield-checkmark" title="Policies and contact" text="Privacy, terms, refunds, address" onPress={() => router.push('/policies' as Href)} />
        </View>
      </GlassCard>
    </Screen>
  );
}

type Item = { title: string; text: string; link?: HelpLink };

function Group({ title, items }: { title: string; items: Item[] }) {
  const [shown, setShown] = useState<string | null>(null);
  return (
    <GlassCard radius={22} tint="solid" style={styles.card}>
      <ThemedText type="subheading" style={styles.title}>
        {title}
      </ThemedText>
      {items.map((item) => {
        const on = shown === item.title;
        const to = item.link?.app;
        return (
          <View key={item.title} style={styles.line}>
            <AnimatedPressable accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={item.title} onPress={() => setShown(on ? null : item.title)} style={styles.row}>
              <ThemedText type="smallBold" style={styles.flex}>
                {item.title}
              </ThemedText>
              <View style={on ? styles.turned : undefined}>
                <AppIcon name="chevron-down" size={18} color={Colors.light.textSecondary} />
              </View>
            </AnimatedPressable>
            {on ? (
              <View style={styles.answer}>
                <ThemedText type="small" themeColor="textSecondary">
                  {item.text}
                </ThemedText>
                {to ? <PrimaryButton label={item.link!.label} variant="secondary" compact onPress={() => router.push(to as Href)} /> : null}
              </View>
            ) : null}
          </View>
        );
      })}
    </GlassCard>
  );
}

function Go({ icon, title, text, onPress }: { icon: AppIconName; title: string; text: string; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityRole="button" accessibilityLabel={`${title}. ${text}`} onPress={onPress} style={styles.row}>
      <AppIcon name={icon} size={22} color={Colors.light.primary} />
      <View style={styles.flex}>
        <ThemedText type="smallBold">{title}</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {text}
        </ThemedText>
      </View>
      <AppIcon name="chevron-forward" size={17} color={Colors.light.textSecondary} />
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: { paddingHorizontal: 16, paddingVertical: 6 },
    title: { paddingVertical: 12 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingVertical: 8 },
    line: { borderTopWidth: 1, borderTopColor: Glass.border },
    answer: { gap: 12, paddingBottom: 16, alignItems: 'flex-start' },
    turned: { transform: [{ rotate: '180deg' }] },
  }),
);
