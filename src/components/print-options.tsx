import { type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Colors, themedStyles } from '@/constants/theme';

export type EditorTab = {
  id: string;
  icon: AppIconName;
  label: string;
  /** How it stands now, read out by a screen reader. */
  value: string;
  /** Not the usual choice: marked with a dot, so it is noticed before paper is spent. */
  changed?: boolean;
  pane: () => ReactNode;
};

/**
 * Print settings as in a photo editor: a bar of icons, and the choices of the picked one just above it. The page stays
 * in view and nothing scrolls. `openId` null folds the choices away, so the page gets their room too.
 */
export function EditorBar({ tabs, openId, onOpen }: { tabs: EditorTab[]; openId: string | null; onOpen: (id: string | null) => void }) {
  const open = tabs.find((tab) => tab.id === openId);
  return (
    <View>
      {open ? (
        <ScrollView key={open.id} style={styles.pane} contentContainerStyle={styles.paneBody} bounces={false} nestedScrollEnabled keyboardShouldPersistTaps="handled">
          {open.pane()}
        </ScrollView>
      ) : null}
      <View accessibilityRole="tablist" style={styles.tabs}>
        {tabs.map((tab) => {
          const on = tab.id === open?.id;
          return (
            <AnimatedPressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${tab.label}: ${tab.value}`}
              onPress={() => onOpen(on ? null : tab.id)}
              style={styles.tab}>
              <View style={[styles.mark, on && styles.markOn]} />
              <View>
                <AppIcon name={tab.icon} size={24} selected={on} color={on ? Colors.light.primaryDark : Colors.light.textSecondary} accent={Colors.light.primaryInk} />
                {tab.changed ? <View style={styles.dot} /> : null}
              </View>
              <ThemedText type="caption" numberOfLines={1} maxFontSizeMultiplier={1.15} style={on ? styles.labelOn : styles.label}>
                {tab.label}
              </ThemedText>
            </AnimatedPressable>
          );
        })}
      </View>
    </View>
  );
}

type Pick = { id: string; icon: AppIconName; label: string; on: boolean; onPress: () => void; /** An on/off button, or one that opens a page, instead of one choice from the row. */ role?: 'switch' | 'button' };

/** Choices side by side, each an icon over its name. */
export function PickRow({ items, label }: { items: Pick[]; label: string }) {
  return (
    <View accessibilityLabel={label} style={styles.picks}>
      {items.map((item) => (
        <AnimatedPressable
          key={item.id}
          accessibilityRole={item.role ?? 'radio'}
          accessibilityState={item.role === 'button' ? undefined : item.role === 'switch' ? { checked: item.on } : { selected: item.on }}
          accessibilityLabel={item.label}
          onPress={item.onPress}
          style={[styles.pick, item.on && styles.pickOn]}>
          <AppIcon name={item.icon} size={26} selected={item.on} color={Colors.light.text} accent={Colors.light.primaryInk} />
          <ThemedText type="caption" numberOfLines={2} maxFontSizeMultiplier={1.15} style={[styles.pickLabel, item.on && styles.labelOn]}>
            {item.label}
          </ThemedText>
        </AnimatedPressable>
      ))}
    </View>
  );
}

/** A name on the left, its control on the right. */
export function PaneRow({ title, children, end = false }: { title: string; children: ReactNode; /** The control keeps its own width, at the end. */ end?: boolean }) {
  return (
    <View style={styles.row}>
      <ThemedText type="smallBold" style={end ? styles.fill : styles.rowTitle}>
        {title}
      </ThemedText>
      {end ? children : <View style={styles.fill}>{children}</View>}
    </View>
  );
}

export function PaneHint({ children }: { children: ReactNode }) {
  return (
    <ThemedText type="caption" themeColor="textSecondary" style={styles.hint} accessibilityLiveRegion="polite">
      {children}
    </ThemedText>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    // One height for every tab, so the page above does not jump; only long choices (page numbers) take more.
    pane: { maxHeight: 264, flexGrow: 0 },
    paneBody: { minHeight: 164, justifyContent: 'center', gap: 12, paddingBottom: 12 },
    // A little into the margins: six names must fit on a narrow phone.
    tabs: { flexDirection: 'row', marginHorizontal: -10, borderTopWidth: 1, borderTopColor: Colors.light.border },
    tab: { flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 3 },
    mark: { position: 'absolute', top: -1, width: 32, height: 3, borderRadius: 2 },
    markOn: { backgroundColor: Colors.light.primarySolid },
    dot: { position: 'absolute', top: -2, right: -6, width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.light.primarySolid },
    label: { color: Colors.light.textSecondary },
    labelOn: { color: Colors.light.primaryDark },
    picks: { flexDirection: 'row', gap: 8 },
    pick: {
      flex: 1,
      minHeight: 76,
      paddingVertical: 8,
      paddingHorizontal: 3,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: Colors.light.border,
      backgroundColor: Colors.light.surface,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
    },
    pickOn: { borderColor: Colors.light.primarySolid },
    pickLabel: { textAlign: 'center', color: Colors.light.text },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    rowTitle: { width: 74 },
    fill: { flex: 1 },
    hint: { textAlign: 'center' },
  })
);
