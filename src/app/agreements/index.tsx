import { type Href, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { AGREEMENT_DOCS, AGREEMENT_GROUPS, type AgreementDoc } from '@/lib/printables/agreements';

export default function AgreementsScreen() {
  return (
    <Screen
      title="Agreements & letters"
      eyebrow="Documents"
      subtitle="Rent agreements, affidavits, NOCs, receipts and letters in proper format. Fill in what you know; the rest prints as lines to write on."
      tabBar={false}>
      {AGREEMENT_GROUPS.map((group, index) => (
        <Animated.View key={group.id} entering={FadeIn.duration(Motion.enterMs).delay(index * 60)} style={styles.group}>
          <View style={styles.groupHead}>
            <AppIcon name={group.icon} size={18} color={Colors.light.textSecondary} />
            <ThemedText type="label" themeColor="textSecondary">
              {group.title}
            </ThemedText>
          </View>
          {AGREEMENT_DOCS.filter((doc) => doc.group === group.id).map((doc) => (
            <DocTile key={doc.id} doc={doc} />
          ))}
        </Animated.View>
      ))}
      <ThemedText type="caption" themeColor="textSecondary" style={styles.note}>
        These are common formats for everyday use, not legal advice. For property sale, court or high-value matters, ask a lawyer or notary.
      </ThemedText>
    </Screen>
  );
}

function DocTile({ doc }: { doc: AgreementDoc }) {
  return (
    <AnimatedPressable
      onPress={() => router.push(`/agreements/${doc.id}` as Href)}
      style={styles.tile}
      accessibilityLabel={`${doc.title}. ${doc.hint}`}>
      <View style={styles.tileIcon}>
        <AppIcon name={doc.icon} size={26} color={Colors.light.text} />
      </View>
      <View style={styles.flex}>
        <ThemedText type="subheading">{doc.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {doc.hint}
        </ThemedText>
      </View>
      <AppIcon name="chevron-forward" size={20} color={Colors.light.textSecondary} />
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  group: { gap: Spacing.two },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tile: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 22,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Glass.solidBorder,
    boxShadow: Glass.shadow,
  },
  tileIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.light.backgroundElement,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
  note: { paddingHorizontal: Spacing.one },
})
);
