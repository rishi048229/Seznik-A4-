import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { FadeIn } from '@/components/fade-in';
import { Screen } from '@/components/screen';
import { TemplateThumb, type ThumbSpec } from '@/components/template-picker';
import { ThemedText } from '@/components/themed-text';
import { Brand, Colors, MaxContentWidth, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import { TEMPLATE_GROUPS, TEMPLATES, type TemplateId, templateHtml } from '@/lib/printables/templates';

/** Drawn miniatures so each blank page is recognisable at a glance. */
const THUMBS: Record<TemplateId, ThumbSpec> = {
  'daily-planner': { header: 'left', layout: 'two-col', rules: true },
  'weekly-planner': { header: 'left', layout: 'grid' },
  'monthly-planner': { header: 'left', layout: 'table' },
  checklist: { header: 'left', layout: 'table' },
  'habit-tracker': { header: 'band', layout: 'table' },
  'meal-plan': { header: 'left', layout: 'table' },
  budget: { header: 'bar', layout: 'table' },
  receipt: { header: 'center', layout: 'table', border: 'thin' },
  quotation: { header: 'bar', layout: 'table' },
  'delivery-challan': { header: 'band', layout: 'table', border: 'thin' },
  attendance: { header: 'left', layout: 'table' },
  'stock-register': { header: 'band', layout: 'table' },
  'visitor-log': { header: 'left', layout: 'table' },
  lined: { header: 'none', layout: 'single' },
  graph: { header: 'none', layout: 'grid', landscape: false },
  cornell: { header: 'left', layout: 'sidebar-left', rules: true },
  timetable: { header: 'center', layout: 'table' },
  'marks-sheet': { header: 'left', layout: 'table', border: 'thin' },
  letter: { header: 'none', layout: 'letter' },
  notes: { header: 'left', layout: 'single', rules: true },
};

const COLUMNS = 3;
const GAP = Spacing.two;

export default function TemplatesScreen() {
  const { width } = useWindowDimensions();
  const content = Math.min(width, MaxContentWidth) - Spacing.four * 2;
  const cell = Math.floor((content - GAP * (COLUMNS - 1)) / COLUMNS);
  const thumb = cell - 16;

  return (
    <Screen
      title="Templates"
      eyebrow="Blank pages"
      subtitle={`${TEMPLATES.length} ready pages to fill in by hand: planners, registers, bills and study sheets.`}
      tabBar={false}>
      {TEMPLATE_GROUPS.map((group, groupIndex) => (
        <FadeIn key={group} delay={groupIndex * 60} style={styles.group}>
          <ThemedText type="subheading" accessibilityRole="header">
            {group}
          </ThemedText>
          <View style={styles.grid}>
            {TEMPLATES.filter((item) => item.group === group).map((item) => (
              <AnimatedPressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`${item.name}. ${item.blurb}`}
                onPress={() => openPreview({ title: item.name, kind: 'template', html: templateHtml(item.id) })}
                style={[styles.cell, { width: cell }]}>
                <View style={styles.paper}>
                  <TemplateThumb spec={THUMBS[item.id]} width={thumb} />
                </View>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {item.name}
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
                  {item.blurb}
                </ThemedText>
              </AnimatedPressable>
            ))}
          </View>
        </FadeIn>
      ))}
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  group: {
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
  },
  cell: {
    gap: 2,
  },
  paper: {
    padding: 8,
    borderRadius: 16,
    backgroundColor: Brand.mint,
    borderWidth: 1,
    borderColor: Colors.light.border,
    alignItems: 'center',
    marginBottom: 4,
  },
})
);
