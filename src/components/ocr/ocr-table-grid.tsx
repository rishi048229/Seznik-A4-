import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Chip } from '@/components/chip';
import { BrandFonts, Colors, Spacing, themedStyles } from '@/constants/theme';
import { addColumn, addRow, normalizeRows, removeColumn, removeRow, setCell } from '@/lib/ocr';

/** Editable table: a TextInput per cell, add or remove rows and columns, first row as titles. */
export function OcrTableGrid({
  rows,
  header,
  onChange,
  onHeader,
}: {
  rows: string[][];
  header: boolean;
  onChange: (rows: string[][]) => void;
  onHeader?: (header: boolean) => void;
}) {
  const grid = normalizeRows(rows);
  const columns = grid[0]?.length ?? 0;
  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator nestedScrollEnabled>
        <View style={styles.table}>
          {grid.map((row, r) => (
            <View key={r} style={[styles.row, header && r === 0 && styles.head]}>
              {row.map((cell, c) => (
                <TextInput
                  key={c}
                  value={cell}
                  multiline
                  onChangeText={(value) => onChange(setCell(grid, r, c, value))}
                  accessibilityLabel={`Row ${r + 1}, column ${c + 1}`}
                  placeholderTextColor={Colors.light.muted}
                  style={[styles.cell, header && r === 0 && styles.headText]}
                />
              ))}
              <AnimatedPressable accessibilityLabel={`Remove row ${r + 1}`} disabled={grid.length <= 1} onPress={() => onChange(removeRow(grid, r))} style={styles.remove}>
                <AppIcon name="close" size={16} color={Colors.light.textSecondary} />
              </AnimatedPressable>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={styles.actions}>
        <Chip label="Add row" icon="add" onPress={() => onChange(addRow(grid))} />
        <Chip label="Add column" icon="add" onPress={() => onChange(addColumn(grid))} />
        {columns > 1 ? <Chip label="Remove last column" icon="remove" onPress={() => onChange(removeColumn(grid, columns - 1))} /> : null}
        {onHeader ? <Chip label="First row is titles" icon="checkmark-circle" selected={header} onPress={() => onHeader(!header)} /> : null}
      </View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: {
      gap: Spacing.two,
    },
    table: {
      borderTopWidth: 1,
      borderLeftWidth: 1,
      borderColor: Colors.light.border,
      borderRadius: 10,
      overflow: 'hidden',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'stretch',
    },
    head: {
      backgroundColor: Colors.light.backgroundElement,
    },
    cell: {
      width: 124,
      minHeight: 44,
      paddingHorizontal: 8,
      paddingVertical: 8,
      borderRightWidth: 1,
      borderBottomWidth: 1,
      borderColor: Colors.light.border,
      color: Colors.light.text,
      fontFamily: BrandFonts.medium,
      fontSize: 14,
    },
    headText: {
      fontFamily: BrandFonts.semibold,
    },
    remove: {
      width: 44,
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRightWidth: 1,
      borderBottomWidth: 1,
      borderColor: Colors.light.border,
    },
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
  })
);
