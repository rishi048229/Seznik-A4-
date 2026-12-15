import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { type Href, router } from 'expo-router';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { FadeIn } from '@/components/fade-in';
import { GlassCard } from '@/components/glass-card';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { USE_CASE_TINTS, USE_CASES } from '@/constants/use-cases';

type Props = {
  /** Section heading. */
  title?: string;
  /** Stagger offset for the entrance, to follow the cards above it. */
  delay?: number;
  style?: StyleProp<ViewStyle>;
};

const CARD_WIDTH = 220;

/** Compact, horizontally scrolling "what can it print" cards for Home. Each opens /use-cases at that card. */
export function UseCaseStrip({ title = 'What people print', delay = 0, style }: Props) {
  return (
    <View style={[styles.root, style]}>
      <View style={styles.head}>
        <ThemedText type="subheading">{title}</ThemedText>
        <AnimatedPressable
          accessibilityLabel="See all use cases"
          onPress={() => router.push('/use-cases' as Href)}
          style={styles.seeAll}>
          <ThemedText type="smallBold" themeColor="primaryDark">
            See all
          </ThemedText>
          <AppIcon name="chevron-forward" size={16} color={Colors.light.primaryDark} />
        </AnimatedPressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        style={styles.scroll}>
        {USE_CASES.map((item, index) => {
          const tint = USE_CASE_TINTS[item.tint];
          return (
            <FadeIn key={item.id} delay={delay + index * 40}>
              <AnimatedPressable
                accessibilityLabel={`${item.title}. ${item.pitch}`}
                onPress={() => router.push(`/use-cases?focus=${item.id}` as Href)}
                style={styles.cardPress}>
                <GlassCard radius={22} style={styles.card}>
                  <View style={[styles.icon, { backgroundColor: tint.wash, borderColor: tint.border }]}>
                    <AppIcon name={item.icon} size={24} color={tint.ink} accent={tint.ink} />
                  </View>
                  <View style={styles.copy}>
                    <ThemedText type="caption" themeColor="primaryDark" numberOfLines={1}>
                      {item.who}
                    </ThemedText>
                    <ThemedText type="smallBold" numberOfLines={1}>
                      {item.title}
                    </ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
                      {item.pitch}
                    </ThemedText>
                  </View>
                </GlassCard>
              </AnimatedPressable>
            </FadeIn>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  root: {
    gap: 10,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  seeAll: {
    minHeight: 44,
    minWidth: 44,
    paddingLeft: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  scroll: {
    marginHorizontal: -Spacing.four,
    flexGrow: 0,
  },
  row: {
    gap: 10,
    paddingHorizontal: Spacing.four,
    paddingBottom: 6,
  },
  cardPress: {
    width: CARD_WIDTH,
  },
  card: {
    padding: 14,
    gap: 10,
    minHeight: 150,
  },
  icon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    gap: 2,
  },
})
);
