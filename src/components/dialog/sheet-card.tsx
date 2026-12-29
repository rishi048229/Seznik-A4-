import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, isAppIconName, type AppIconName } from '@/components/app-icon';
import { AnimatedPressable } from '@/components/animated-pressable';
import { BrandFonts, Colors, Glass, Radius, themedStyles } from '@/constants/theme';
import type { SheetChoice } from '@/lib/dialog-types';

import { DialogButton } from './parts';

type SheetProps = {
  title?: string;
  message?: string;
  choices: SheetChoice[];
  columns: number;
  cancelLabel: string;
  onChoose: (index: number) => void;
  onCancel: () => void;
};

/** True for an Ionicons name ("print", "trash-outline"); anything else (an emoji) is drawn as text. */
function isIconName(value: string): value is AppIconName {
  return /^[a-z0-9-]+$/.test(value) && isAppIconName(value);
}

/** A bottom sheet of choices: rows, or a grid of chips when `columns` > 1 (stickers, emoji). */
export function SheetCard({ title, message, choices, columns, cancelLabel, onChoose, onCancel }: SheetProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const grid = columns > 1;

  return (
    <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 12) + 10 }]} accessibilityViewIsModal accessibilityLabel={title}>
      <View style={styles.handle} accessible={false} />
      {title ? (
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>
          {title}
        </Text>
      ) : null}
      {message ? (
        <Text maxFontSizeMultiplier={1.3} style={styles.message}>
          {message}
        </Text>
      ) : null}

      <ScrollView style={{ maxHeight: height * 0.55 }} contentContainerStyle={grid ? styles.grid : styles.list} showsVerticalScrollIndicator={false}>
        {choices.map((choice, position) =>
          grid ? (
            <Pressable
              key={choice.index}
              accessibilityRole="button"
              accessibilityLabel={choice.label}
              onPress={() => onChoose(choice.index)}
              style={({ pressed }) => [styles.chip, { width: `${100 / columns}%` }, pressed && styles.pressed]}>
              <View style={styles.chipInner}>
                <Text maxFontSizeMultiplier={1.2} style={styles.chipText}>
                  {choice.icon ?? choice.label}
                </Text>
              </View>
            </Pressable>
          ) : (
            <AnimatedPressable
              key={choice.index}
              accessibilityLabel={choice.hint ? `${choice.label}. ${choice.hint}` : choice.label}
              onPress={() => onChoose(choice.index)}
              style={[styles.row, position < choices.length - 1 && styles.rowDivider]}>
              {choice.icon ? (
                <View style={styles.rowIcon}>
                  {isIconName(choice.icon) ? (
                    <AppIcon name={choice.icon} size={22} color={choice.destructive ? Colors.light.danger : Colors.light.primaryInk} />
                  ) : (
                    <Text style={styles.emoji}>{choice.icon}</Text>
                  )}
                </View>
              ) : null}
              <View style={styles.rowText}>
                <Text maxFontSizeMultiplier={1.3} style={[styles.rowLabel, choice.destructive && styles.rowLabelDanger]}>
                  {choice.label}
                </Text>
                {choice.hint ? (
                  <Text maxFontSizeMultiplier={1.3} style={styles.rowHint}>
                    {choice.hint}
                  </Text>
                ) : null}
              </View>
            </AnimatedPressable>
          )
        )}
      </ScrollView>

      <View style={styles.cancel}>
        <DialogButton label={cancelLabel} emphasis="secondary" style="cancel" onPress={onCancel} />
      </View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    sheet: {
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
      paddingTop: 10,
      paddingHorizontal: 18,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderBottomWidth: 0,
      borderColor: Glass.solidBorder,
      boxShadow: Glass.shadowStrong,
      gap: 6,
    },
    handle: {
      alignSelf: 'center',
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: Colors.light.borderStrong,
      marginBottom: 10,
    },
    title: {
      fontFamily: BrandFonts.bold,
      fontSize: 20,
      lineHeight: 26,
      letterSpacing: -0.3,
      color: Colors.light.text,
    },
    message: {
      fontFamily: BrandFonts.medium,
      fontSize: 15,
      lineHeight: 22,
      color: Colors.light.textSecondary,
      marginBottom: 4,
    },
    list: {
      marginTop: 6,
      borderRadius: Radius.md,
      backgroundColor: Colors.light.surfaceRaised,
      borderWidth: 1,
      borderColor: Colors.light.border,
      overflow: 'hidden',
    },
    row: {
      minHeight: 56,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    rowDivider: {
      borderBottomWidth: 1,
      borderBottomColor: Colors.light.border,
    },
    rowIcon: {
      width: 32,
      alignItems: 'center',
    },
    emoji: {
      fontSize: 22,
    },
    rowText: {
      flex: 1,
      gap: 2,
    },
    rowLabel: {
      fontFamily: BrandFonts.semibold,
      fontSize: 16,
      lineHeight: 21,
      color: Colors.light.text,
    },
    rowLabelDanger: {
      color: Colors.light.danger,
    },
    rowHint: {
      fontFamily: BrandFonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: Colors.light.textSecondary,
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginTop: 6,
    },
    chip: {
      padding: 4,
    },
    chipInner: {
      minHeight: 56,
      borderRadius: Radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.surfaceRaised,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    chipText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 26,
      color: Colors.light.text,
    },
    pressed: {
      opacity: 0.6,
    },
    cancel: {
      marginTop: 8,
    },
  })
);
