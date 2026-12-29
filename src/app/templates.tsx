import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { Screen } from '@/components/screen';
import { TemplateThumb, type ThumbSpec } from '@/components/template-picker';
import { TEMPLATE_PREVIEW_IMAGES } from '@/components/template-preview-images';
import { ThemedText } from '@/components/themed-text';
import { PickTabs } from '@/components/tool-picker';
import { Motion } from '@/constants/motion';
import { A4_RATIO, Brand, Colors, MaxContentWidth, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import { previewKey } from '@/lib/printables/template-previews';
import { TEMPLATE_GROUPS, TEMPLATES, type TemplateId, templateHtml } from '@/lib/printables/templates';

/** Drawn fallbacks; each page normally shows its real thumbnail (assets/template-previews). */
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
  const [group, setGroup] = useState<string>(TEMPLATE_GROUPS[0]);

  return (
    <Screen
      title="Templates"
      eyebrow="Blank pages"
      tabBar={false}>
      <PickTabs tabs={TEMPLATE_GROUPS.map((g) => ({ id: g, title: g }))} value={group} onChange={setGroup} />
      <Animated.View key={group} entering={FadeIn.duration(Motion.enterMs)} style={styles.group}>
          <View style={styles.grid}>
            {TEMPLATES.filter((item) => item.group === group).map((item) => (
              <AnimatedPressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`${item.name}. ${item.blurb}`}
                onPress={() => openPreview({ title: item.name, kind: 'template', html: templateHtml(item.id) })}
                style={[styles.cell, { width: cell }]}>
                <View style={styles.paper}>
                  {TEMPLATE_PREVIEW_IMAGES[previewKey('blank', item.id)] ? (
                    <Image
                      source={TEMPLATE_PREVIEW_IMAGES[previewKey('blank', item.id)]}
                      style={[styles.real, { width: thumb, height: thumb / A4_RATIO }]}
                      contentFit="contain"
                      accessibilityIgnoresInvertColors
                    />
                  ) : (
                    <TemplateThumb spec={THUMBS[item.id]} width={thumb} />
                  )}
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
      </Animated.View>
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
  real: { borderRadius: 3, backgroundColor: '#FFFFFF', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)' },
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
