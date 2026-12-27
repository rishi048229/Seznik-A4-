import { Image } from 'expo-image';
import { type Href, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Screen } from '@/components/screen';
import { SectionTemplates } from '@/components/section-templates';
import { TEMPLATE_PREVIEW_IMAGES } from '@/components/template-preview-images';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { AGREEMENT_DOCS, AGREEMENT_GROUPS, type AgreementDoc } from '@/lib/printables/agreements';
import { previewKey } from '@/lib/printables/template-previews';

export default function AgreementsScreen() {
  return (
    <Screen
      title="Agreements & letters"
      eyebrow="Documents"
      subtitle="Rent agreements, affidavits, NOCs, RTI, police complaints and letters in proper format. Each has a worked example to start from. Fill in what you know; the rest prints as lines to write on."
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
      <SectionTemplates categories={['Legal']} title="More legal templates" caption="Undertakings, indemnity bonds, legal notices and more, ready to edit in Canvas" />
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
      {TEMPLATE_PREVIEW_IMAGES[previewKey('agreement-doc', doc.id)] ? (
        <Image source={TEMPLATE_PREVIEW_IMAGES[previewKey('agreement-doc', doc.id)]} style={styles.page} contentFit="cover" contentPosition="top" accessibilityIgnoresInvertColors />
      ) : (
        <View style={styles.tileIcon}>
          <AppIcon name={doc.icon} size={26} color={Colors.light.text} />
        </View>
      )}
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
  /** The document's real first page, filled with its example. */
  page: { width: 54, height: 76, borderRadius: 4, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: '#FFFFFF' },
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
