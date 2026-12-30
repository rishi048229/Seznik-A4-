import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { Segmented, SettingGroup, controlStyles } from '@/components/print-controls';
import { ThemedText } from '@/components/themed-text';
import { Colors, themedStyles } from '@/constants/theme';
import { MAX_PAGE_BUTTONS, NO_PAGES, pagesInRange, togglePage } from '@/lib/printer/page-range';

const MODES = [
  { value: 'all', label: 'All pages' },
  { value: 'some', label: 'Choose pages' },
];

/** Which pages of a file with more than one page to print: all, or the ones tapped or typed. `page` is the one on show. */
export function PagePicker({ count, page, range, onChange }: { count: number; page: number; range: string; onChange: (range: string) => void }) {
  const some = range.trim().toLowerCase() !== 'all';
  const chosen = pagesInRange(count, range);
  return (
    <SettingGroup title="Pages to print" note={some ? (chosen.length ? `${chosen.length} of ${count} pages` : 'Choose at least one page.') : `All ${count} pages`}>
      <Segmented options={MODES} value={some ? 'some' : 'all'} onChange={(mode) => onChange(mode === 'all' ? 'all' : some ? range : String(page))} />
      {some && count <= MAX_PAGE_BUTTONS ? (
        <ScrollView style={styles.scroll} nestedScrollEnabled contentContainerStyle={styles.grid}>
          {Array.from({ length: count }, (_, i) => i + 1).map((n) => {
            const on = chosen.includes(n);
            return (
              <AnimatedPressable
                key={n}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`Page ${n}`}
                onPress={() => onChange(togglePage(count, range, n))}
                style={[styles.chip, on && styles.chipOn]}>
                <ThemedText type="smallBold" style={on ? styles.onInk : undefined}>
                  {n}
                </ThemedText>
              </AnimatedPressable>
            );
          })}
        </ScrollView>
      ) : null}
      {some ? (
        <View>
          <TextInput
            value={range === NO_PAGES ? '' : range}
            onChangeText={(text) => onChange(text.trim() ? text : NO_PAGES)}
            placeholder="Or type them: 1-3, 5"
            placeholderTextColor={Colors.light.textSecondary}
            keyboardType="numbers-and-punctuation"
            accessibilityLabel="Pages to print"
            style={controlStyles.input}
          />
        </View>
      ) : null}
    </SettingGroup>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    scroll: { maxHeight: 220 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
      minWidth: 48,
      height: 48,
      paddingHorizontal: 8,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: Colors.light.borderStrong,
      backgroundColor: Colors.light.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chipOn: { backgroundColor: Colors.light.primarySolid, borderColor: Colors.light.primarySolid },
    onInk: { color: Colors.light.onPrimary },
  })
);
