import { type Href, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { PageCanvas } from '@/components/canvas/page-canvas';
import { useCanvasFonts } from '@/components/canvas/text-layout';
import { ThemedText } from '@/components/themed-text';
import { bleed } from '@/constants/layout';
import { BrandFonts, Colors, Radius, Spacing, themedStyles } from '@/constants/theme';
import { sectionTemplates, templatePreviewDoc, type TemplateCategory } from '@/lib/canvas/templates';

const CARD_W = 112;
const ART_H = 150;

/**
 * A row of ready-made, prefilled templates for a section (Kids, Study, Office, Legal, Labels…),
 * each drawn from the template itself. Tapping one opens its large preview in Canvas, where it can
 * be used (Plus ones show the upgrade there).
 */
export function SectionTemplates({ categories, title = 'Ready-made templates', caption }: { categories: readonly TemplateCategory[]; title?: string; caption?: string }) {
  const provider = useCanvasFonts();
  const list = sectionTemplates(categories);
  if (list.length === 0) return null;
  const plus = list.filter((tpl) => tpl.premium).length;
  return (
    <View style={styles.block}>
      <View style={styles.head}>
        <View style={styles.flex}>
          <ThemedText type="subheading">{title}</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {caption ?? `Filled with sample text to change · ${plus ? `${plus} Plus designs · ` : ''}edit anything in Canvas`}
          </ThemedText>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="See every template" onPress={() => router.push('/canvas' as Href)} hitSlop={8} style={styles.all}>
          <Text style={styles.allText}>See all</Text>
          <AppIcon name="chevron-forward" size={14} color={Colors.light.primaryDark} />
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed.row} contentContainerStyle={styles.row}>
        {list.map((tpl) => {
          const doc = templatePreviewDoc(tpl);
          const pageW = Math.min(CARD_W - 14, (ART_H - 14) * (doc.w / doc.h));
          return (
            <Pressable
              key={tpl.id}
              accessibilityRole="button"
              accessibilityLabel={`${tpl.label}. ${tpl.blurb}${tpl.premium ? '. Plus template' : ''}`}
              onPress={() => router.push(`/canvas?preview=${tpl.id}` as Href)}
              style={styles.card}>
              <View style={styles.art}>
                <View style={styles.page}>
                  <PageCanvas doc={doc} width={pageW} provider={provider} />
                </View>
                {tpl.premium ? (
                  <View style={styles.plus}>
                    <AppIcon name="star" size={9} color="#3B2500" />
                    <Text style={styles.plusText}>PLUS</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.name} numberOfLines={1}>
                {tpl.label}
              </Text>
              <Text style={styles.sub} numberOfLines={2}>
                {tpl.blurb}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    block: { gap: Spacing.two },
    head: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
    all: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 4 },
    allText: { fontFamily: BrandFonts.semibold, fontSize: 13, color: Colors.light.primaryDark },
    row: { gap: Spacing.two, ...bleed.content },
    card: { width: CARD_W, gap: 2 },
    art: { height: ART_H, borderRadius: Radius.md, backgroundColor: Colors.light.surfaceRaised, borderWidth: 1, borderColor: Colors.light.border, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    page: { borderWidth: StyleSheet.hairlineWidth, borderColor: '#9AA39E', backgroundColor: '#FFFFFF' },
    plus: { position: 'absolute', top: 6, left: 6, flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: '#F4C152', borderRadius: Radius.pill, paddingHorizontal: 6, paddingVertical: 1.5 },
    plusText: { fontFamily: BrandFonts.bold, fontSize: 9, letterSpacing: 0.5, color: '#3B2500' },
    name: { fontFamily: BrandFonts.semibold, fontSize: 12.5, color: Colors.light.text, marginTop: 2 },
    sub: { fontFamily: BrandFonts.regular, fontSize: 11, color: Colors.light.textSecondary },
  })
);
