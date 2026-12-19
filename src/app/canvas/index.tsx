import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Alert } from '@/lib/dialog';

import { SizeSheet } from '@/components/canvas/sheets';
import { Sketch } from '@/components/canvas/thumb';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Radius, Spacing, themedStyles } from '@/constants/theme';
import { PAGE_PRESETS, type PagePreset } from '@/lib/canvas/pages';
import { sketchOf } from '@/lib/canvas/ops';
import { deleteDoc, duplicateDoc, loadIndex } from '@/lib/canvas/store';
import { TEMPLATE_CATEGORIES, TEMPLATES, blankDoc } from '@/lib/canvas/templates';
import type { DocSummary } from '@/lib/canvas/types';

const POPULAR = ['a4', 'a4-land', 'a5', 'a6', 'card', 'square', 'story', 'label-75x50', 'label-100x150', 'banner'];

const open = (query: string) => router.push(`/canvas/editor?${query}` as Href);

function ago(ms: number) {
  const mins = Math.round((Date.now() - ms) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

export default function CanvasHub() {
  const [designs, setDesigns] = useState<DocSummary[]>([]);
  const [sizeOpen, setSizeOpen] = useState(false);
  const reload = useCallback(() => void loadIndex().then(setDesigns), []);
  useFocusEffect(reload);
  const popular = POPULAR.map((id) => PAGE_PRESETS.find((p) => p.id === id)).filter((p): p is PagePreset => !!p);
  const [sizeDoc] = useState(() => blankDoc('a4'));

  function manage(item: DocSummary) {
    Alert.alert(item.name, undefined, [
      { text: 'Open', onPress: () => open(`id=${item.id}`) },
      {
        text: 'Duplicate',
        onPress: () => void duplicateDoc(item.id).then(reload),
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Delete this design?', 'It cannot be brought back.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => void deleteDoc(item.id).then(reload) },
          ]),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  return (
    <Screen title="Canvas" eyebrow="Design" subtitle="Make your own ad, poster, card or label, then print it on A4." tabBar={false} backdrop="flat">
      <PrimaryButton label="Start a blank A4 design" icon="add-circle" onPress={() => open('preset=a4')} />

      <Section title="Page size" caption="Pick the paper, label or card you are designing">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
          {popular.map((preset) => (
            <Pressable key={preset.id} accessibilityRole="button" accessibilityLabel={`${preset.label}, ${preset.w} by ${preset.h} millimetres`} onPress={() => open(`preset=${preset.id}`)} style={styles.preset}>
              <View style={styles.presetArt}>
                <View style={[styles.presetPage, presetBox(preset)]} />
              </View>
              <Text style={styles.presetName} numberOfLines={1}>
                {preset.label}
              </Text>
              <Text style={styles.presetSize}>
                {preset.w} × {preset.h} mm
              </Text>
            </Pressable>
          ))}
          <Pressable accessibilityRole="button" accessibilityLabel="More sizes and custom size" onPress={() => setSizeOpen(true)} style={styles.preset}>
            <View style={styles.presetArt}>
              <Ionicons name="resize" size={28} color={Colors.light.text} />
            </View>
            <Text style={styles.presetName}>More sizes</Text>
            <Text style={styles.presetSize}>or your own</Text>
          </Pressable>
        </ScrollView>
      </Section>

      {designs.length > 0 ? (
        <Section title="Your designs" caption="Saved automatically on this phone">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {designs.map((item) => (
              <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.name}. Hold for options.`} onPress={() => open(`id=${item.id}`)} onLongPress={() => manage(item)} style={styles.card}>
                <View style={styles.cardArt}>
                  <Sketch boxes={item.sketch} bg={item.bg} w={item.w} h={item.h} width={Math.min(96, 118 * (item.w / item.h))} />
                </View>
                <Text style={styles.cardName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.cardSub} numberOfLines={1}>
                  {item.pageCount > 1 ? `${item.pageCount} pages · ` : ''}
                  {ago(item.updatedAt)}
                </Text>
                <Pressable accessibilityLabel={`Options for ${item.name}`} onPress={() => manage(item)} hitSlop={8} style={styles.more}>
                  <Ionicons name="ellipsis-horizontal" size={16} color={Colors.light.textSecondary} />
                </Pressable>
              </Pressable>
            ))}
          </ScrollView>
        </Section>
      ) : null}

      {TEMPLATE_CATEGORIES.map((category) => (
        <Section key={category} title={category} caption="Tap to start from this">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {TEMPLATES.filter((t) => t.category === category).map((template) => (
              <TemplateCard key={template.id} id={template.id} label={template.label} blurb={template.blurb} />
            ))}
          </ScrollView>
        </Section>
      ))}

      <SizeSheet
        visible={sizeOpen}
        doc={sizeDoc}
        onClose={() => setSizeOpen(false)}
        onDone={(w, h, presetId) => {
          setSizeOpen(false);
          open(presetId === 'custom' ? `preset=custom&w=${Math.round(w)}&h=${Math.round(h)}` : `preset=${presetId}`);
        }}
      />
    </Screen>
  );
}

function presetBox(preset: PagePreset) {
  const max = 50;
  const k = max / Math.max(preset.w, preset.h);
  return { width: Math.max(10, preset.w * k), height: Math.max(10, preset.h * k) };
}

function TemplateCard({ id, label, blurb }: { id: string; label: string; blurb: string }) {
  const template = useMemo(() => TEMPLATES.find((t) => t.id === id)!, [id]);
  const doc = useMemo(() => template.build(), [template]);
  const width = Math.min(104, 124 * (doc.w / doc.h));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}. ${blurb}`} onPress={() => open(`template=${id}`)} style={styles.card}>
      <View style={styles.cardArt}>
        <Sketch boxes={sketchOf(doc.pages[0])} bg={doc.pages[0].bg} w={doc.w} h={doc.h} width={width} />
      </View>
      <Text style={styles.cardName} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.cardSub} numberOfLines={2}>
        {blurb}
      </Text>
    </Pressable>
  );
}

function Section({ title, caption, children }: { title: string; caption: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View>
        <ThemedText type="subheading">{title}</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {caption}
        </ThemedText>
      </View>
      {children}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    section: { gap: Spacing.two },
    rail: { gap: Spacing.two, paddingRight: Spacing.three, paddingVertical: 2 },
    preset: { width: 104, gap: 3 },
    presetArt: { height: 88, borderRadius: Radius.md, backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border, alignItems: 'center', justifyContent: 'center' },
    presetPage: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: Colors.light.borderStrong, borderRadius: 2 },
    presetName: { fontFamily: BrandFonts.semibold, fontSize: 13, color: Colors.light.text },
    presetSize: { fontFamily: BrandFonts.regular, fontSize: 11, color: Colors.light.textSecondary },
    card: { width: 132, gap: 3 },
    cardArt: { height: 148, borderRadius: Radius.md, backgroundColor: Colors.light.surfaceRaised, borderWidth: 1, borderColor: Colors.light.border, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    cardName: { fontFamily: BrandFonts.semibold, fontSize: 13, color: Colors.light.text },
    cardSub: { fontFamily: BrandFonts.regular, fontSize: 11, color: Colors.light.textSecondary },
    more: { position: 'absolute', right: 4, top: 4, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.light.surface },
  })
);
