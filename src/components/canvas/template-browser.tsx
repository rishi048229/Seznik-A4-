/**
 * Canvas templates on the phone: search, audience and category filters, a Premium filter,
 * real page thumbnails with a Plus badge, a full-screen preview with pinch-to-zoom, and the
 * upgrade sheet a Free account sees when it taps "Use" on a premium template.
 */
import { Canvas, Group, Rect, type SkTypefaceFontProvider } from '@shopify/react-native-skia';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { PLUS_ON_SALE } from '@/lib/plan';
import { bleed } from '@/constants/layout';
import { BrandFonts, Colors, currentScheme, Radius, Spacing, themedStyles } from '@/constants/theme';
import { PREMIUM_PERKS } from '@/lib/canvas/plan';
import { AUDIENCES, TEMPLATE_CATEGORIES, filterTemplates, templatePreviewDoc, type Audience, type CanvasTemplate } from '@/lib/canvas/templates';
import type { Doc } from '@/lib/canvas/types';

import { PageCanvas, PageLayer } from './page-canvas';
import { Text, TextInput } from './ui';

const PAGE_SIZE = 12;

type BrowserProps = {
  provider: SkTypefaceFontProvider | null;
  /** Plus or Business: premium templates open straight away. */
  premiumOk: boolean;
  onPreview: (tpl: CanvasTemplate) => void;
  onUse: (tpl: CanvasTemplate) => void;
};

export function TemplateBrowser({ provider, premiumOk, onPreview, onUse }: BrowserProps) {
  const [query, setQuery] = useState('');
  const [audience, setAudience] = useState<Audience | ''>('');
  const [category, setCategory] = useState('All');
  const [premium, setPremium] = useState(false);
  const [shown, setShown] = useState(PAGE_SIZE);
  const [width, setWidth] = useState(0);
  const list = filterTemplates({ query, audience, category, premium });
  const cols = width > 640 ? 4 : width > 420 ? 3 : 2;
  const cardW = width > 0 ? Math.floor((width - Spacing.two * (cols - 1)) / cols) : 0;
  const reset = (fn: () => void) => {
    fn();
    setShown(PAGE_SIZE);
  };

  return (
    <View style={styles.wrap} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      <View style={styles.search}>
        <AppIcon name="search" size={18} color={Colors.light.textSecondary} />
        <TextInput
          value={query}
          onChangeText={(v) => reset(() => setQuery(v))}
          placeholder="Search: notice, affidavit, certificate…"
          placeholderTextColor={Colors.light.muted}
          style={styles.searchInput}
          accessibilityLabel="Search templates"
          returnKeyType="search"
        />
        {query ? (
          <Pressable accessibilityLabel="Clear search" onPress={() => reset(() => setQuery(''))} hitSlop={8}>
            <AppIcon name="close-circle" size={18} color={Colors.light.muted} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed.row} contentContainerStyle={styles.chips}>
        <Chip label="Everyone" on={audience === ''} onPress={() => reset(() => setAudience(''))} />
        {AUDIENCES.map((a) => (
          <Chip key={a.key} label={a.label} on={audience === a.key} onPress={() => reset(() => setAudience(audience === a.key ? '' : a.key))} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed.row} contentContainerStyle={styles.chips}>
        <Chip label="Premium" icon="star" on={premium} onPress={() => reset(() => setPremium(!premium))} premium />
        {['All', ...TEMPLATE_CATEGORIES].map((c) => (
          <Chip key={c} label={c} on={category === c} onPress={() => reset(() => setCategory(c))} />
        ))}
      </ScrollView>

      <ThemedText type="caption" themeColor="textSecondary">
        {list.length === 0 ? 'No template matches. Try another word or clear a filter.' : `${list.length} template${list.length === 1 ? '' : 's'}`}
      </ThemedText>

      <View style={styles.grid}>
        {cardW > 0
          ? list.slice(0, shown).map((tpl) => <TemplateCard key={tpl.id} tpl={tpl} width={cardW} provider={provider} locked={!!tpl.premium && !premiumOk} onPreview={onPreview} onUse={onUse} />)
          : null}
      </View>
      {list.length > shown ? <PrimaryButton label={`Show more (${list.length - shown})`} icon="chevron-down" variant="secondary" onPress={() => setShown(shown + PAGE_SIZE * 2)} /> : null}
    </View>
  );
}

function Chip({ label, on, onPress, icon, premium }: { label: string; on: boolean; onPress: () => void; icon?: 'star'; premium?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} hitSlop={{ top: 5, bottom: 5 }} style={[styles.chip, premium && styles.chipPremium, on && (premium ? styles.chipPremiumOn : styles.chipOn)]}>
      {icon ? <AppIcon name={icon} size={13} color={on ? '#FFFFFF' : goldChip().ink} /> : null}
      <Text style={[styles.chipText, premium && styles.chipPremiumText, on && (premium ? styles.chipPremiumTextOn : styles.chipTextOn)]}>{label}</Text>
    </Pressable>
  );
}

export function TemplateCard({ tpl, width, provider, locked, onPreview, onUse }: { tpl: CanvasTemplate; width: number; provider: SkTypefaceFontProvider | null; locked: boolean; onPreview: BrowserProps['onPreview']; onUse: BrowserProps['onUse'] }) {
  const doc = templatePreviewDoc(tpl);
  const artH = Math.round(width * 1.25);
  const pageW = Math.min(width - 16, (artH - 16) * (doc.w / doc.h));
  return (
    <View style={[styles.card, { width }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Preview ${tpl.label}`} onPress={() => onPreview(tpl)} style={[styles.cardArt, { height: artH }]}>
        <View style={styles.pageShadow}>
          <PageCanvas doc={doc} width={pageW} provider={provider} />
        </View>
        {locked ? (
          <View style={styles.plusBadge}>
            <AppIcon name="star" size={10} color="#3B2500" />
            <Text style={styles.plusText}>PRO</Text>
          </View>
        ) : null}
        {doc.pages.length > 1 ? (
          <View style={styles.pagesBadge}>
            <Text style={styles.pagesText}>{doc.pages.length} pages</Text>
          </View>
        ) : null}
      </Pressable>
      <Text style={styles.cardName} numberOfLines={1}>
        {tpl.label}
      </Text>
      <Text style={styles.cardSub} numberOfLines={2}>
        {tpl.blurb}
      </Text>
      <View style={styles.cardActions}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Preview ${tpl.label}`} onPress={() => onPreview(tpl)} hitSlop={{ top: 4, bottom: 4 }} style={styles.ghostBtn}>
          <AppIcon name="eye" size={15} color={Colors.light.text} />
          <Text style={styles.ghostText}>Preview</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Use ${tpl.label}`} onPress={() => onUse(tpl)} hitSlop={{ top: 4, bottom: 4 }} style={styles.useBtn}>
          {locked ? <AppIcon name="lock-closed" size={13} color={Colors.light.onPrimary} /> : null}
          <Text style={styles.useText}>Use</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ---- full-screen preview with pinch and pan ------------------------------------------------

const GAP_MM = 8;
const MAX_ZOOM = 6;

function clampPan(v: number, content: number, view: number) {
  'worklet';
  if (content <= view) return (view - content) / 2;
  return Math.min(0, Math.max(view - content, v));
}

export function TemplatePreview({ tpl, provider, locked, onClose, onUse }: { tpl: CanvasTemplate | null; provider: SkTypefaceFontProvider | null; locked: boolean; onClose: () => void; onUse: (tpl: CanvasTemplate) => void }) {
  return (
    <Modal visible={!!tpl} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={styles.flex}>
        {tpl ? <PreviewBody tpl={tpl} provider={provider} locked={locked} onClose={onClose} onUse={onUse} /> : null}
      </GestureHandlerRootView>
    </Modal>
  );
}

function PreviewBody({ tpl, provider, locked, onClose, onUse }: { tpl: CanvasTemplate; provider: SkTypefaceFontProvider | null; locked: boolean; onClose: () => void; onUse: (tpl: CanvasTemplate) => void }) {
  const doc = templatePreviewDoc(tpl);
  const window = useWindowDimensions();
  const [view, setView] = useState({ w: window.width, h: window.height * 0.7 });
  return (
    <SafeAreaView style={styles.previewRoot} edges={['top', 'bottom']}>
      <View style={styles.previewTop}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close preview" onPress={onClose} hitSlop={8} style={styles.closeBtn}>
          <AppIcon name="close" size={24} color="#FFFFFF" />
        </Pressable>
        <View style={styles.flex}>
          <Text style={styles.previewTitle} numberOfLines={1}>
            {tpl.label}
          </Text>
          <Text style={styles.previewSub} numberOfLines={1}>
            {tpl.category} · {Math.round(doc.w)}×{Math.round(doc.h)} mm{doc.pages.length > 1 ? ` · ${doc.pages.length} pages` : ''}
          </Text>
        </View>
        {locked ? (
          <View style={styles.plusBadgeInline}>
            <AppIcon name="star" size={11} color="#3B2500" />
            <Text style={styles.plusText}>PRO</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.flex} onLayout={(e) => setView({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        <ZoomPages key={`${view.w}x${view.h}`} doc={doc} provider={provider} viewW={view.w} viewH={view.h} />
      </View>
      <View style={styles.previewBottom}>
        <Text style={styles.previewHint}>Pinch to zoom · drag to move · double-tap to zoom in</Text>
        <PrimaryButton label={locked ? 'Use this template (Professional)' : 'Use this template'} icon={locked ? 'lock-closed' : 'arrow-forward-circle'} onPress={() => onUse(tpl)} />
      </View>
    </SafeAreaView>
  );
}

/** All pages stacked, drawn by Skia at the current zoom, so text stays sharp when zoomed in. */
function ZoomPages({ doc, provider, viewW, viewH }: { doc: Doc; provider: SkTypefaceFontProvider | null; viewW: number; viewH: number }) {
  const pad = 16;
  const fit = Math.max(0.1, Math.min((viewW - pad * 2) / doc.w, (viewH - pad * 2) / doc.h));
  const contentW = doc.w * fit;
  const contentH = (doc.h * doc.pages.length + GAP_MM * (doc.pages.length - 1)) * fit;
  const scale = useSharedValue(1);
  const tx = useSharedValue((viewW - contentW) / 2);
  const restY = contentH <= viewH ? (viewH - contentH) / 2 : 0;
  const ty = useSharedValue(restY);
  const start = useSharedValue({ s: 1, x: 0, y: 0, fx: 0, fy: 0 });

  const pan = Gesture.Pan()
    .averageTouches(true)
    .onStart(() => {
      'worklet';
      start.set({ s: scale.get(), x: tx.get(), y: ty.get(), fx: 0, fy: 0 });
    })
    .onUpdate((e) => {
      'worklet';
      const s = scale.get();
      const st = start.get();
      tx.set(clampPan(st.x + e.translationX, contentW * s, viewW));
      ty.set(clampPan(st.y + e.translationY, contentH * s, viewH));
    });
  const pinch = Gesture.Pinch()
    .onStart((e) => {
      'worklet';
      start.set({ s: scale.get(), x: tx.get(), y: ty.get(), fx: e.focalX, fy: e.focalY });
    })
    .onUpdate((e) => {
      'worklet';
      const st = start.get();
      const s = Math.min(MAX_ZOOM, Math.max(1, st.s * e.scale));
      const k = s / st.s;
      tx.set(clampPan(st.fx - (st.fx - st.x) * k, contentW * s, viewW));
      ty.set(clampPan(st.fy - (st.fy - st.y) * k, contentH * s, viewH));
      scale.set(s);
    });
  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((e) => {
      'worklet';
      const s0 = scale.get();
      const s = s0 > 1.2 ? 1 : 2.5;
      const k = s / s0;
      tx.set(clampPan(e.x - (e.x - tx.get()) * k, contentW * s, viewW));
      ty.set(s === 1 ? restY : clampPan(e.y - (e.y - ty.get()) * k, contentH * s, viewH));
      scale.set(s);
    });
  const gesture = Gesture.Simultaneous(pan, pinch, doubleTap);
  const transform = useDerivedValue(() => [{ translateX: tx.get() }, { translateY: ty.get() }, { scale: scale.get() * fit }]);

  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.flex} collapsable={false}>
        <Canvas style={styles.flex} pointerEvents="none">
          <Group transform={transform}>
            {doc.pages.map((_, i) => (
              <Group key={i} transform={[{ translateY: i * (doc.h + GAP_MM) }]}>
                <Rect x={0} y={0} width={doc.w} height={doc.h} color="#FFFFFF" />
                <PageLayer doc={doc} pageIndex={i} provider={provider} />
              </Group>
            ))}
          </Group>
        </Canvas>
      </View>
    </GestureDetector>
  );
}

// ---- upgrade sheet -------------------------------------------------------------------------

export function UpgradeSheet({
  tpl,
  signedIn,
  checking,
  onClose,
  onSignIn,
  onCheck,
  noun = 'template',
  title,
  text,
}: {
  /** Anything with a name: a canvas template or a premium design of a picker. */
  tpl: { label: string } | null;
  signedIn: boolean;
  checking: boolean;
  onClose: () => void;
  onSignIn: () => void;
  onCheck: () => void;
  /** "template" or "design". */
  noun?: string;
  /** For a feature instead of a template: its own heading and sentence. */
  title?: string;
  text?: string;
}) {
  const insets = useSafeAreaInsets();
  const seePlus = () => {
    onClose();
    router.push('/plus' as Href);
  };
  return (
    <Modal visible={!!tpl} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close">
        <Pressable style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]} onPress={() => undefined}>
          {/* Scrolls at large font sizes; the bottom inset keeps "Not now" above the navigation bar. */}
          <ScrollView contentContainerStyle={styles.sheetBody} showsVerticalScrollIndicator={false} bounces={false}>
            <View style={styles.sheetBadge}>
              <AppIcon name="star" size={14} color="#3B2500" />
              <Text style={styles.sheetBadgeText}>PROFESSIONAL</Text>
            </View>
            <ThemedText type="subheading">{title ?? (tpl ? `“${tpl.label}” is a premium ${noun}` : `Premium ${noun}`)}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {text ? (PLUS_ON_SALE ? text : `${text} Professional is coming soon.`) : PLUS_ON_SALE ? `You can look at every ${noun} for free. Premium ones open with Professional.` : `You can look at every ${noun} for free. Premium ones open with Professional, which is coming soon.`}
            </ThemedText>
            <View style={styles.perks}>
              {PREMIUM_PERKS.map((perk) => (
                <View key={perk} style={styles.perk}>
                  <AppIcon name="checkmark-circle" size={18} color={Colors.light.primary} />
                  <ThemedText type="small" style={styles.flex}>
                    {perk}
                  </ThemedText>
                </View>
              ))}
            </View>
            <PrimaryButton label="See what Professional has" icon="star" onPress={seePlus} />
            {signedIn ? (
              // Before Plus is on sale there is nothing to check for.
              PLUS_ON_SALE ? <PrimaryButton label={checking ? 'Checking…' : 'I have upgraded, check again'} icon="refresh" variant="secondary" disabled={checking} onPress={onCheck} /> : null
            ) : (
              <>
                <ThemedText type="caption" themeColor="textSecondary">
                  Already on Professional? Sign in with your Seznik account so we can see your plan.
                </ThemedText>
                <PrimaryButton label="Sign in" icon="log-in" variant="secondary" onPress={onSignIn} />
              </>
            )}
            <PrimaryButton label="Not now" variant="secondary" onPress={onClose} />
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const GOLD = '#F4C152';
/** The Plus filter chip: pale gold on light, deep gold on dark. */
const goldChip = () => (currentScheme() === 'dark' ? { ink: '#F4C152', fill: '#33290F', line: '#6B5420' } : { ink: '#8A5A00', fill: '#FFF6DC', line: '#EBC66A' });

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    wrap: { gap: Spacing.two },
    search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.light.surface, borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.light.border, paddingHorizontal: 14, minHeight: 46 },
    searchInput: { flex: 1, fontFamily: BrandFonts.regular, fontSize: 15, color: Colors.light.text, paddingVertical: 8 },
    chips: { gap: 6, ...bleed.content },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, minHeight: 34, borderRadius: Radius.pill, backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border },
    chipOn: { backgroundColor: Colors.light.primarySolid, borderColor: Colors.light.primarySolid },
    chipPremium: { backgroundColor: goldChip().fill, borderColor: goldChip().line },
    chipPremiumOn: { backgroundColor: '#8A5A00', borderColor: '#8A5A00' },
    chipText: { fontFamily: BrandFonts.medium, fontSize: 13, color: Colors.light.text },
    chipPremiumTextOn: { color: '#FFFFFF' },
    chipPremiumText: { color: goldChip().ink },
    chipTextOn: { color: Colors.light.onPrimary },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
    card: { gap: 3, marginBottom: Spacing.one },
    cardArt: { borderRadius: Radius.md, backgroundColor: Colors.light.surfaceRaised, borderWidth: 1, borderColor: Colors.light.border, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    pageShadow: { borderWidth: StyleSheet.hairlineWidth, borderColor: '#9AA39E', backgroundColor: '#FFFFFF' },
    plusBadge: { position: 'absolute', top: 6, right: 6, flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: GOLD, borderRadius: Radius.pill, paddingHorizontal: 7, paddingVertical: 2 },
    plusBadgeInline: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: GOLD, borderRadius: Radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
    plusText: { fontFamily: BrandFonts.bold, fontSize: 10, letterSpacing: 0.6, color: '#3B2500' },
    pagesBadge: { position: 'absolute', bottom: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: Radius.pill, paddingHorizontal: 7, paddingVertical: 2 },
    pagesText: { fontFamily: BrandFonts.medium, fontSize: 10, color: '#FFFFFF' },
    cardName: { fontFamily: BrandFonts.semibold, fontSize: 13, color: Colors.light.text, marginTop: 2 },
    cardSub: { fontFamily: BrandFonts.regular, fontSize: 11, color: Colors.light.textSecondary, minHeight: 28 },
    cardActions: { flexDirection: 'row', gap: 6, marginTop: 2 },
    ghostBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 36, borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.light.borderStrong },
    ghostText: { fontFamily: BrandFonts.medium, fontSize: 12, color: Colors.light.text },
    useBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 36, borderRadius: Radius.pill, backgroundColor: Colors.light.primarySolid },
    useText: { fontFamily: BrandFonts.semibold, fontSize: 12, color: Colors.light.onPrimary },
    previewRoot: { flex: 1, backgroundColor: '#1C1F1E' },
    previewTop: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
    closeBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' },
    previewTitle: { fontFamily: BrandFonts.semibold, fontSize: 16, color: '#FFFFFF' },
    previewSub: { fontFamily: BrandFonts.regular, fontSize: 12, color: 'rgba(255,255,255,0.7)' },
    previewBottom: { padding: Spacing.three, gap: Spacing.two },
    previewHint: { fontFamily: BrandFonts.regular, fontSize: 12, color: 'rgba(255,255,255,0.7)', textAlign: 'center' },
    scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    sheet: { maxHeight: '85%', backgroundColor: Colors.light.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: Spacing.four, paddingHorizontal: Spacing.four },
    sheetBody: { gap: Spacing.two },
    sheetBadge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: GOLD, borderRadius: Radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
    sheetBadgeText: { fontFamily: BrandFonts.bold, fontSize: 11, letterSpacing: 0.8, color: '#3B2500' },
    perks: { gap: 8, marginVertical: Spacing.one },
    perk: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  })
);
