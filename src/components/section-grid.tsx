import { StyleSheet, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { FadeIn } from '@/components/fade-in';
import { GlassCard } from '@/components/glass-card';
import { ThemedText } from '@/components/themed-text';
import { Brand, themedStyles, byScheme } from '@/constants/theme';

/** Soft wash + ink pairs; each section gets one so the home screen reads in groups. */
export const SectionTones = themedStyles(() => ({
  mint: { wash: Brand.mint, ink: Brand.greenInk, ring: byScheme('rgba(0,150,68,0.2)', 'rgba(91,222,147,0.2)') },
  peach: { wash: Brand.peachSoft, ink: byScheme('#933517', '#FFA88F'), ring: byScheme('rgba(255,120,90,0.32)', 'rgba(255,168,143,0.22)') },
  sky: { wash: byScheme('#DCEBFA', '#142536'), ink: byScheme('#174F8C', '#7DB7F2'), ring: byScheme('rgba(23,79,140,0.18)', 'rgba(125,183,242,0.2)') },
  lilac: { wash: byScheme('#E9E1F8', '#221C33'), ink: byScheme('#4E338F', '#B9A2F0'), ring: byScheme('rgba(78,51,143,0.18)', 'rgba(185,162,240,0.2)') },
  rose: { wash: byScheme('#FBE3EC', '#33202A'), ink: byScheme('#9B2457', '#F29CBE'), ring: byScheme('rgba(155,36,87,0.18)', 'rgba(242,156,190,0.2)') },
  sun: { wash: byScheme('#FFEDC2', '#2E2512'), ink: byScheme('#7A4A00', '#F2C063'), ring: byScheme('rgba(180,120,0,0.24)', 'rgba(242,192,99,0.2)') },
}));

export type SectionTone = keyof typeof SectionTones;

export type SectionItem = {
  key: string;
  label: string;
  icon: AppIconName;
  onPress: () => void;
  /** Small tag on the icon, e.g. "New". */
  tag?: string;
};

type Props = {
  title: string;
  caption?: string;
  tone: SectionTone;
  items: SectionItem[];
  delay?: number;
};

/** A titled group of small round icons, four to a row (payments-app style). */
export function SectionGrid({ title, caption, tone, items, delay = 0 }: Props) {
  const colors = SectionTones[tone];
  return (
    <FadeIn delay={delay}>
      <GlassCard radius={26} style={styles.card}>
        <View style={styles.head}>
          <View style={[styles.dot, { backgroundColor: colors.ink }]} />
          <ThemedText type="smallBold" style={styles.title}>
            {title}
          </ThemedText>
          {caption ? (
            <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1} style={styles.caption}>
              {caption}
            </ThemedText>
          ) : null}
        </View>
        <View style={styles.grid}>
          {items.map((item) => (
            <AnimatedPressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              onPress={item.onPress}
              style={styles.cell}>
              <View style={[styles.bubble, { backgroundColor: colors.wash, borderColor: colors.ring }]}>
                <AppIcon name={item.icon} size={24} color={colors.ink} accent={colors.ink} />
                {item.tag ? (
                  <View style={[styles.tag, { backgroundColor: colors.ink }]}>
                    <ThemedText style={styles.tagText}>{item.tag}</ThemedText>
                  </View>
                ) : null}
              </View>
              <ThemedText type="caption" numberOfLines={2} style={styles.label}>
                {item.label}
              </ThemedText>
            </AnimatedPressable>
          ))}
        </View>
      </GlassCard>
    </FadeIn>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  card: {
    paddingTop: 14,
    paddingBottom: 6,
    paddingHorizontal: 8,
    gap: 10,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  title: {
    fontSize: 15,
  },
  caption: {
    flex: 1,
    textAlign: 'right',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '25%',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
    paddingBottom: 10,
    paddingHorizontal: 2,
  },
  bubble: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    position: 'absolute',
    top: -4,
    right: -8,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: Brand.white,
  },
  tagText: {
    color: Brand.white,
    fontSize: 9,
    lineHeight: 12,
    fontWeight: '700',
  },
  label: {
    textAlign: 'center',
    fontSize: 11.5,
    lineHeight: 14,
    minHeight: 28,
  },
})
);
