/** The working sections of Home: the week's prints, one tool, designs, converters, folders and bills. */
import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Sketch } from '@/components/canvas/thumb';
import { CloudFolder } from '@/components/cloud-folder';
import { FileMark } from '@/components/file-mark';
import { SectionHeader } from '@/components/home/section-header';
import { StoryIcon } from '@/components/story-icon';
import { ThemedText } from '@/components/themed-text';
import { bleed } from '@/constants/layout';
import { BrandFonts, Colors, Spacing, themedStyles } from '@/constants/theme';
import { billTotals, money } from '@/lib/bills/gst';
import { loadBills, loadBusiness } from '@/lib/bills/store';
import { loadIndex } from '@/lib/canvas/store';
import type { DocSummary } from '@/lib/canvas/types';
import { kindOfFile } from '@/lib/cloud-files';
import { filesByFolder, FOLDER_ART, foldersOf } from '@/lib/cloud-folders';
import { CONVERT_SOURCES } from '@/lib/convert/tools';
import { homeCard, printsText, weekOf } from '@/lib/home-board';
import { cloudFiles } from '@/lib/storage/cloud-files';
import { cloudFolders } from '@/lib/storage/cloud-folders';
import { useVisits } from '@/lib/tools/visits';
import { useUiPrefs } from '@/lib/ui-prefs';

const go = (path: string) => router.push(path as Href);
const BAR_H = 64;

/** The last seven days of printing on this phone, and one tool for this person. */
export function WeekAndDaily({ times }: { times: number[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const sheet = homeCard(useVisits(), 'app');
  const days = weekOf(times);
  const top = Math.max(1, ...days.map((d) => d.count));
  const day = days.find((d) => d.key === picked);
  const total = days.reduce((sum, d) => sum + d.count, 0);
  return (
    <View style={styles.pair}>
      <View style={[styles.card, styles.week]}>
        <View style={styles.weekHead}>
          <Text maxFontSizeMultiplier={1.2} style={styles.total}>
            {day ? day.count : total}
          </Text>
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2} style={styles.flex}>
            {day ? (day.today ? 'printed today' : `on ${day.name}`) : 'printed in 7 days'}
          </ThemedText>
        </View>
        <View style={styles.bars}>
          {days.map((d, i) => (
            <AnimatedPressable key={d.key} accessibilityLabel={`${d.name}: ${printsText(d.count)}`} onPress={() => setPicked(picked === d.key ? null : d.key)} style={styles.barSlot}>
              <Bar share={d.count / top} index={i} faded={!!picked && picked !== d.key} />
              <Text maxFontSizeMultiplier={1.1} style={[styles.letter, d.today && styles.letterToday]}>
                {d.letter}
              </Text>
            </AnimatedPressable>
          ))}
        </View>
      </View>
      <AnimatedPressable accessibilityLabel={`${sheet.label}: ${sheet.title}. ${sheet.hint}`} onPress={() => go(sheet.href)} style={styles.daily}>
        <StoryIcon story={sheet.icon} size={46} onGreen />
        <View>
          <Text maxFontSizeMultiplier={1.15} style={styles.dailySmall}>
            {sheet.label}
          </Text>
          <Text maxFontSizeMultiplier={1.15} numberOfLines={2} style={styles.dailyTitle}>
            {sheet.title}
          </Text>
        </View>
      </AnimatedPressable>
    </View>
  );
}

function Bar({ share, index, faded }: { share: number; index: number; faded: boolean }) {
  const { reduceMotion } = useUiPrefs();
  const grown = useSharedValue(reduceMotion ? share : 0);
  useEffect(() => {
    grown.set(reduceMotion ? share : withDelay(120 + index * 45, withTiming(share, { duration: 520, easing: Easing.out(Easing.cubic) })));
  }, [grown, index, reduceMotion, share]);
  // Scaled, not resized, so growing does not lay the page out again.
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: Math.max(0.001, grown.get()) }] }));
  return (
    <View style={styles.track}>
      {share ? <Animated.View style={[styles.bar, faded && styles.faded, style]} /> : <View style={styles.none} />}
    </View>
  );
}

/** Pick what you have; the converters open with it chosen. */
export function ConvertCard() {
  return (
    <View style={[styles.card, styles.convert]}>
      <SectionHeader title="Convert a file" caption="Pick what you have, see what it can become" action="All tools" onAction={() => go('/pdf-tools')} />
      <View style={styles.kinds}>
        {CONVERT_SOURCES.map((s) => (
          <AnimatedPressable key={s.id} accessibilityLabel={`Convert: ${s.label}`} onPress={() => go(`/pdf-tools?from=${s.id}`)} style={styles.kind}>
            <FileMark title={s.sample} size={38} />
            <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={styles.kindText}>
              {s.label}
            </Text>
          </AnimatedPressable>
        ))}
      </View>
    </View>
  );
}

/** Designs saved on the canvas, to carry on with. */
export function DesignsRow() {
  const [designs, setDesigns] = useState<DocSummary[]>([]);
  useFocusEffect(
    useCallback(() => {
      let here = true;
      void loadIndex().then((list) => here && setDesigns(list));
      return () => {
        here = false;
      };
    }, []),
  );
  if (!designs.length) return null;
  return (
    <>
      <SectionHeader title="Carry on designing" action="All designs" onAction={() => go('/canvas')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed.row} contentContainerStyle={[styles.row, bleed.content]}>
        {designs.slice(0, 8).map((d) => (
          <AnimatedPressable key={d.id} accessibilityLabel={`Design: ${d.name}`} onPress={() => go(`/canvas/editor?id=${d.id}`)} style={styles.design}>
            <View style={styles.designArt}>
              <Sketch boxes={d.sketch} bg={d.bg} w={d.w} h={d.h} width={Math.min(98, (128 * d.w) / d.h)} />
            </View>
            <ThemedText type="smallBold" numberOfLines={1}>
              {d.name}
            </ThemedText>
          </AnimatedPressable>
        ))}
      </ScrollView>
    </>
  );
}

/** Cloud files as their coloured folders, the last used first. */
export function FoldersRow({ plus }: { plus: boolean }) {
  const { width } = useWindowDimensions();
  const files = useSyncExternalStore(cloudFiles.subscribe, cloudFiles.get, cloudFiles.get);
  const records = useSyncExternalStore(cloudFolders.subscribe, cloudFolders.get, cloudFolders.get);
  useEffect(() => {
    void cloudFiles.load();
    void cloudFolders.load();
  }, []);
  if (!plus && !files.length) return null;
  const folders = foldersOf(records);
  const inside = filesByFolder(files, folders, kindOfFile);
  const shown = [...folders].sort((a, b) => (inside[b.id][0]?.addedAt ?? 0) - (inside[a.id][0]?.addedAt ?? 0)).slice(0, 6);
  const size = Math.min(150, width * 0.36);
  return (
    <>
      <SectionHeader title="Your folders" action="Cloud files" onAction={() => go('/files')} />
      {/* A folder's papers stand a little above it, so the row leaves room for them. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed.row} contentContainerStyle={[styles.row, bleed.content]}>
        {shown.map((f) => (
          <AnimatedPressable key={f.id} accessibilityLabel={`${f.label}, ${inside[f.id].length} files`} onPress={() => go('/files')} style={{ width: size, height: (size * FOLDER_ART.height) / FOLDER_ART.width }}>
            <CloudFolder folder={f} files={inside[f.id]} count={inside[f.id].length} width={size} />
          </AnimatedPressable>
        ))}
      </ScrollView>
    </>
  );
}

type Month = { count: number; total: number; due: number };

/** This month's bills. Only for people who make bills. */
export function BillsCard() {
  const [month, setMonth] = useState<Month | null>(null);
  useFocusEffect(
    useCallback(() => {
      let here = true;
      void Promise.all([loadBills(), loadBusiness()]).then(([bills, business]) => {
        if (!here) return;
        const now = new Date();
        const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const mine = bills.filter((b) => b.type !== 'estimate' && b.date.startsWith(prefix));
        const sums = mine.map((b) => ({ total: billTotals(b, business.state).total, bill: b }));
        const due = sums.reduce((all, x) => all + (x.bill.status === 'paid' ? 0 : Math.max(0, x.total - (x.bill.status === 'partial' ? x.bill.paid : 0))), 0);
        setMonth(bills.length ? { count: mine.length, total: sums.reduce((all, x) => all + x.total, 0), due } : null);
      });
      return () => {
        here = false;
      };
    }, []),
  );
  if (!month) return null;
  return (
    <AnimatedPressable accessibilityLabel={`Bills this month: ${month.count}, ${money(month.total)}, ${money(month.due)} to collect`} onPress={() => go('/bills')} style={[styles.card, styles.bills]}>
      <StoryIcon name="receipt" size={42} />
      <View style={styles.flex}>
        <ThemedText type="caption" themeColor="textSecondary">
          {month.count} {month.count === 1 ? 'bill' : 'bills'} this month
        </ThemedText>
        <Text maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit style={styles.billTotal}>
          {money(month.total)}
        </Text>
        {month.due > 0 ? <ThemedText type="caption">{money(month.due)} still to collect</ThemedText> : null}
      </View>
      <AppIcon name="chevron-forward" size={16} color={Colors.light.muted} />
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    pair: { flexDirection: 'row', gap: 12 },
    card: { padding: 16, borderRadius: 22, backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border },
    week: { flex: 1.35, gap: 12 },
    weekHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    total: { fontFamily: BrandFonts.bold, fontSize: 30, lineHeight: 34, letterSpacing: -0.8, color: Colors.light.text },
    bars: { flexDirection: 'row' },
    barSlot: { flex: 1, alignItems: 'center', gap: 5 },
    track: { height: BAR_H, justifyContent: 'flex-end' },
    bar: { width: 12, height: BAR_H, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: Colors.light.primarySolid, transformOrigin: 'bottom' },
    faded: { opacity: 0.35 },
    none: { width: 12, height: 4, borderRadius: 2, backgroundColor: Colors.light.borderStrong },
    letter: { fontFamily: BrandFonts.semibold, fontSize: 11.5, lineHeight: 15, color: Colors.light.textSecondary },
    letterToday: { color: Colors.light.text },
    daily: { flex: 1, justifyContent: 'space-between', gap: 10, padding: 16, borderRadius: 22, backgroundColor: Colors.light.primarySolid },
    dailySmall: { fontFamily: BrandFonts.semibold, fontSize: 12, lineHeight: 16, color: Colors.light.onPrimary },
    dailyTitle: { fontFamily: BrandFonts.bold, fontSize: 17, lineHeight: 21, letterSpacing: -0.3, color: Colors.light.onPrimary },
    convert: { gap: 14, paddingTop: 6 },
    kinds: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
    kind: { width: '25%', alignItems: 'center', gap: 6 },
    kindText: { fontFamily: BrandFonts.semibold, fontSize: 12, lineHeight: 16, color: Colors.light.text },
    row: { gap: 12 },
    design: { width: 124, gap: 6 },
    designArt: { height: 152, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border },
    bills: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
    billTotal: { fontFamily: BrandFonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.5, color: Colors.light.text },
  }),
);
