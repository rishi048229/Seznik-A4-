/**
 * A tool tile in the Home look: white card, a pastel icon square, a bold label and a short hint.
 * `TintedToolGrid` lays tiles out in equal columns (a short last row keeps the same tile width).
 * Used by the Tattoos tab and the + create panel.
 */
import { Children, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, InkOnLight, themedStyles } from '@/constants/theme';

/** Pastel tile colours, the same set Home's Top tools use. Always light, with dark ink, in both schemes. */
export const TileTints = {
  green: '#D9F1E3',
  blue: '#E4ECFF',
  peach: '#FFE2D9',
  yellow: '#FFF2C6',
  violet: '#EDE4FF',
  teal: '#E1F5F2',
  pink: '#FDE7F1',
  grey: '#ECF0EE',
} as const;

type TileProps = {
  label: string;
  hint?: string;
  icon: AppIconName;
  tint: string;
  onPress: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function TintedToolTile({ label, hint, icon, tint, onPress, accessibilityLabel, style }: TileProps) {
  return (
    <AnimatedPressable accessibilityLabel={accessibilityLabel ?? (hint ? `${label}. ${hint}` : label)} onPress={onPress} style={[styles.tile, style]}>
      <View style={[styles.icon, { backgroundColor: tint }]}>
        <AppIcon name={icon} size={22} color={InkOnLight} />
      </View>
      <ThemedText style={styles.label} numberOfLines={2}>
        {label}
      </ThemedText>
      {hint ? (
        <ThemedText style={styles.hint} numberOfLines={2}>
          {hint}
        </ThemedText>
      ) : null}
    </AnimatedPressable>
  );
}

/** Equal columns; every cell in a row is as tall as the tallest one. */
export function TintedToolGrid({ columns: wanted = 3, gap = 8, children }: { columns?: number; gap?: number; children: ReactNode }) {
  const { width, fontScale } = useWindowDimensions();
  // Three columns leave ~80 dp for a word like "Appointments": on a narrow phone or with large text use two.
  const columns = wanted > 2 && width / Math.min(Math.max(fontScale, 1), 1.3) < 350 ? 2 : wanted;
  const items = Children.toArray(children);
  const rows: ReactNode[][] = [];
  for (let i = 0; i < items.length; i += columns) rows.push(items.slice(i, i + columns));
  return (
    <View style={{ gap }}>
      {rows.map((row, r) => (
        <View key={r} style={[styles.row, { gap }]}>
          {row.map((child, c) => (
            <View key={c} style={styles.cell}>
              {child}
            </View>
          ))}
          {Array.from({ length: columns - row.length }, (_, k) => (
            <View key={`pad-${k}`} style={styles.cell} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
    },
    cell: {
      flex: 1,
    },
    tile: {
      flex: 1,
      gap: 3,
      paddingHorizontal: 8,
      paddingTop: 10,
      paddingBottom: 12,
      borderRadius: 18,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    icon: {
      width: 42,
      height: 42,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 7,
    },
    label: {
      fontFamily: BrandFonts.semibold,
      fontSize: 13,
      lineHeight: 17,
      color: Colors.light.text,
    },
    hint: {
      fontFamily: BrandFonts.medium,
      fontSize: 11.5,
      lineHeight: 15,
      color: Colors.light.textSecondary,
    },
  })
);
