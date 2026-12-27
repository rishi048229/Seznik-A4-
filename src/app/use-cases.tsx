import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { type Href, router, useLocalSearchParams } from 'expo-router';

import { AppIcon } from '@/components/app-icon';
import { Chip } from '@/components/chip';
import { FadeIn } from '@/components/fade-in';
import { GlassCard } from '@/components/glass-card';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles, byScheme } from '@/constants/theme';
import {
  findUseCase,
  NO_INK_BENEFITS,
  USE_CASE_GROUPS,
  USE_CASE_TINTS,
  USE_CASES,
  type UseCase,
  type UseCaseGroup,
} from '@/constants/use-cases';

type Filter = 'all' | UseCaseGroup;

export default function UseCasesScreen() {
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const focused = findUseCase(typeof focus === 'string' ? focus : undefined);
  const [filter, setFilter] = useState<Filter>('all');

  const matching = USE_CASES.filter((item) => filter === 'all' || item.groups.includes(filter));
  // A card opened from the Home strip goes first so it is on screen without scrolling.
  const list =
    focused && matching.includes(focused) ? [focused, ...matching.filter((item) => item !== focused)] : matching;

  return (
    <Screen title="Use cases" eyebrow="Ideas" tabBar={false} backdrop="home">
      <FadeIn delay={30}>
        <GlassCard tint="green" radius={28} style={styles.hero}>
          <View style={styles.heroBadge}>
            <AppIcon name="print" size={40} color={Colors.light.white} accent="#D9FBE6" />
          </View>
          <View style={styles.heroCopy}>
            <ThemedText type="heading" style={styles.onGreen}>
              One printer, a hundred jobs
            </ThemedText>
            <ThemedText type="small" style={styles.onGreenSoft}>
              Stencils, bills, homework, site plans. See what people print, then tap to start.
            </ThemedText>
          </View>
        </GlassCard>
      </FadeIn>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        style={styles.chipScroll}>
        {USE_CASE_GROUPS.map((group) => (
          <Chip
            key={group.key}
            label={group.label}
            selected={filter === group.key}
            onPress={() => setFilter(group.key)}
          />
        ))}
      </ScrollView>

      {list.map((item, index) => (
        <FadeIn key={`${filter}-${item.id}`} delay={60 + index * 40}>
          <UseCaseCard item={item} highlighted={item === focused} />
        </FadeIn>
      ))}

      <FadeIn delay={120}>
        <GlassCard tint="peach" radius={28} style={styles.noInk}>
          <View style={styles.noInkHead}>
            <ThemedText type="label" style={styles.peachEyebrow}>
              Why no ink
            </ThemedText>
            <ThemedText type="subheading">Thermal printing, made portable</ThemedText>
          </View>
          {NO_INK_BENEFITS.map((benefit) => (
            <View key={benefit.title} style={styles.benefit}>
              <View style={styles.benefitIcon}>
                <AppIcon name={benefit.icon} size={20} color={Colors.light.text} accent={byScheme('#9A3F24', '#FFA88F')} />
              </View>
              <View style={styles.flex}>
                <ThemedText type="smallBold">{benefit.title}</ThemedText>
                <ThemedText type="caption" themeColor="neutral">
                  {benefit.body}
                </ThemedText>
              </View>
            </View>
          ))}
        </GlassCard>
      </FadeIn>
    </Screen>
  );
}

function UseCaseCard({ item, highlighted }: { item: UseCase; highlighted: boolean }) {
  const tint = USE_CASE_TINTS[item.tint];
  return (
    <GlassCard tint={highlighted ? 'mint' : 'clear'} strong radius={24} style={[styles.card, highlighted && styles.cardFocused]}>
      <View style={styles.cardHead}>
        <View style={[styles.cardIcon, { backgroundColor: tint.wash, borderColor: tint.border }]}>
          <AppIcon name={item.icon} size={30} color={tint.ink} accent={tint.ink} />
        </View>
        <View style={styles.flex}>
          <ThemedText type="label" themeColor="primaryDark">
            {item.who}
          </ThemedText>
          <ThemedText type="subheading">{item.title}</ThemedText>
        </View>
      </View>

      {highlighted ? (
        <View style={styles.pickedBadge}>
          <ThemedText type="caption" themeColor="primaryDark">
            You tapped this one
          </ThemedText>
        </View>
      ) : null}

      <ThemedText type="small" themeColor="textSecondary">
        {item.pitch}
      </ThemedText>

      <View style={styles.bullets}>
        {item.bullets.map((bullet) => (
          <View key={bullet} style={styles.bullet}>
            <AppIcon name="checkmark-circle" size={18} color={Colors.light.primaryInk} />
            <ThemedText type="small" style={styles.flex}>
              {bullet}
            </ThemedText>
          </View>
        ))}
      </View>

      <View style={styles.actions}>
        {item.actions.map((action, index) => (
          <PrimaryButton
            key={action.route}
            label={action.label}
            variant={index === 0 ? 'primary' : 'secondary'}
            onPress={() => (action.route === '/tattoos' ? router.dismissTo(action.route as Href) : router.push(action.route as Href))}
            style={styles.action}
          />
        ))}
      </View>
    </GlassCard>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  hero: {
    padding: Spacing.four,
    gap: Spacing.three,
    overflow: 'hidden',
  },
  heroBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCopy: {
    gap: 6,
  },
  onGreen: {
    color: Colors.light.white,
  },
  onGreenSoft: {
    color: 'rgba(255,255,255,0.92)',
  },
  chipScroll: {
    marginHorizontal: -Spacing.four,
    flexGrow: 0,
  },
  chips: {
    gap: 8,
    paddingHorizontal: Spacing.four,
    paddingVertical: 4,
  },
  card: {
    padding: Spacing.three,
    gap: 12,
  },
  cardFocused: {
    borderWidth: 2,
    borderColor: Colors.light.primaryInk,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  cardIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickedBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: byScheme('rgba(255,255,255,0.9)', 'rgba(255,255,255,0.12)'),
  },
  bullets: {
    gap: 8,
  },
  bullet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  action: {
    flexGrow: 1,
    flexBasis: 140,
    minHeight: 48,
    paddingHorizontal: Spacing.three,
  },
  noInk: {
    padding: Spacing.four,
    gap: Spacing.three,
    marginTop: Spacing.two,
  },
  noInkHead: {
    gap: 4,
  },
  peachEyebrow: {
    color: byScheme('#9A3F24', '#FFA88F'),
  },
  benefit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  benefitIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: byScheme('rgba(255,255,255,0.85)', 'rgba(255,255,255,0.08)'),
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
    gap: 2,
  },
})
);
