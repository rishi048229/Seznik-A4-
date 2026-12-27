/**
 * Home header (design "Search First"): date and greeting on the left, print-inbox bell and avatar on the right,
 * then the search field and space chips. The search row is sticky on Home (see the screen), so it lives in
 * its own component.
 */
import { type Href, router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, themedStyles } from '@/constants/theme';

function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 5) return 'Good evening';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function dateLine(now = new Date()) {
  return now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function initialsOf(name?: string | null) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '';
  return ((parts[0][0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '')).toUpperCase();
}

type HeaderProps = {
  /** First name, when we know it. */
  name: string | null;
  initials: string;
  plus: boolean;
  /** Pages waiting in the print inbox. */
  waiting: number;
};

export function HomeHeader({ name, initials, plus, waiting }: HeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        <ThemedText style={styles.date}>{dateLine()}</ThemedText>
        <ThemedText accessibilityRole="header" style={styles.hello} numberOfLines={2}>
          {name ? `${greeting()}, ${name}` : greeting()}
        </ThemedText>
      </View>
      <View style={styles.headerRight}>
        <AnimatedPressable
          accessibilityLabel={waiting ? `Print inbox, ${waiting} waiting` : 'Jobs and print inbox'}
          onPress={() => router.push('/jobs' as Href)}
          style={styles.round}>
          <AppIcon name="notifications-outline" size={21} color={Colors.light.text} />
          {waiting ? (
            <View style={styles.dot}>
              <ThemedText style={styles.dotText}>{waiting > 9 ? '9+' : waiting}</ThemedText>
            </View>
          ) : null}
        </AnimatedPressable>
        <AnimatedPressable accessibilityLabel="Your account" onPress={() => router.push('/profile' as Href)} style={[styles.avatarRing, plus && styles.avatarRingPlus]}>
          <View style={styles.avatar}>
            {initials ? <ThemedText style={styles.avatarText}>{initials}</ThemedText> : <AppIcon name="person" size={20} color={Colors.light.onPrimary} />}
          </View>
        </AnimatedPressable>
      </View>
    </View>
  );
}

export type SpaceChip = { key: string; label: string; color: string; href: string };

export const SPACE_CHIPS: SpaceChip[] = [
  { key: 'legal', label: 'Legal', color: '#0B7A3B', href: '/agreements' },
  { key: 'canvas', label: 'Canvas', color: '#2F6FB2', href: '/canvas' },
  { key: 'study', label: 'Study', color: '#3D6BE0', href: '/study' },
  { key: 'kids', label: 'Kids', color: '#E2683C', href: '/kids' },
  { key: 'office', label: 'Office', color: '#6B4FD8', href: '/office' },
  { key: 'pdf', label: 'PDF', color: '#C93D26', href: '/pdf-tools' },
  { key: 'tattoo', label: 'Tattoo', color: '#7C4DFF', href: '/tattoos' },
];

/** The search field and the space chips. Sticky on Home; `compact` once the greeting has scrolled away. */
export function HomeSearch({ compact }: { compact?: boolean }) {
  return (
    <View style={[styles.searchWrap, compact && styles.searchWrapCompact]}>
      {/* Two buttons side by side in one field, not one inside the other: a screen reader reaches both. */}
      <View style={[styles.search, compact && styles.searchCompact]}>
        <AnimatedPressable accessibilityRole="search" accessibilityLabel="Search tools, templates and files" onPress={() => router.push('/search' as Href)} style={styles.searchMain}>
          <AppIcon name="search" size={20} color={Colors.light.textSecondary} />
          <ThemedText style={styles.searchText} numberOfLines={1}>
            Search tools, templates, files
          </ThemedText>
        </AnimatedPressable>
        <View style={styles.searchDivider} />
        <AnimatedPressable accessibilityLabel="Scan a paper" onPress={() => router.push('/scan' as Href)} style={styles.searchIcon}>
          <AppIcon name="scan" size={20} color={Colors.light.text} />
        </AnimatedPressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsBleed} contentContainerStyle={styles.chips}>
        {SPACE_CHIPS.map((chip) => (
          <AnimatedPressable key={chip.key} accessibilityLabel={`Open ${chip.label}`} hitSlop={{ top: 4, bottom: 4 }} onPress={() => router.push(chip.href as Href)} style={styles.chip}>
            <View style={[styles.chipDot, { backgroundColor: chip.color }]} />
            <ThemedText style={styles.chipText}>{chip.label}</ThemedText>
          </AnimatedPressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      paddingTop: 6,
    },
    headerText: {
      flex: 1,
      gap: 4,
    },
    date: {
      fontFamily: BrandFonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: Colors.light.textSecondary,
    },
    hello: {
      fontFamily: BrandFonts.bold,
      fontSize: 28,
      lineHeight: 33,
      letterSpacing: -0.7,
      color: Colors.light.text,
    },
    headerRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    round: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    dot: {
      position: 'absolute',
      top: 4,
      right: 3,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 4,
      borderRadius: 9,
      backgroundColor: Colors.light.danger,
      borderWidth: 2,
      borderColor: Colors.light.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dotText: {
      fontFamily: BrandFonts.bold,
      fontSize: 10,
      lineHeight: 12,
      color: '#FFFFFF',
    },
    avatarRing: {
      width: 46,
      height: 46,
      borderRadius: 23,
      padding: 2,
      borderWidth: 2,
      borderColor: Colors.light.border,
    },
    avatarRingPlus: {
      borderColor: Colors.light.primary,
    },
    avatar: {
      flex: 1,
      borderRadius: 999,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.primaryDeep,
    },
    avatarText: {
      fontFamily: BrandFonts.bold,
      fontSize: 14,
      lineHeight: 18,
      color: '#FFFFFF',
    },
    searchWrap: {
      gap: 12,
      paddingTop: 14,
      paddingBottom: 10,
      backgroundColor: Colors.light.background,
    },
    searchWrapCompact: {
      paddingTop: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: Colors.light.borderStrong,
    },
    search: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      height: 54,
      paddingLeft: 16,
      paddingRight: 6,
      borderRadius: 18,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
      boxShadow: '0 6px 18px -10px rgba(0, 84, 38, 0.28)',
    },
    searchCompact: {
      height: 46,
      borderRadius: 15,
    },
    searchMain: {
      flex: 1,
      alignSelf: 'stretch',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    searchText: {
      flex: 1,
      fontFamily: BrandFonts.medium,
      fontSize: 15,
      lineHeight: 20,
      color: Colors.light.muted,
    },
    searchDivider: {
      width: 1,
      height: 22,
      backgroundColor: Colors.light.border,
    },
    searchIcon: {
      width: 42,
      height: 42,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    // Chips scroll to the screen edges instead of being cut at the page padding.
    chipsBleed: {
      marginHorizontal: -24,
    },
    chips: {
      gap: 8,
      paddingHorizontal: 24,
      paddingVertical: 1,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      height: 36,
      paddingHorizontal: 14,
      borderRadius: 999,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    chipDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
    },
    chipText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 14,
      lineHeight: 18,
      color: Colors.light.text,
    },
  })
);
