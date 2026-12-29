import { type Href, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppIcon } from '@/components/app-icon';
import { StoryIcon } from '@/components/story-icon';
import { Alert, choose, prompt, showError, withLoading } from '@/lib/dialog';

import { SizeSheet } from '@/components/canvas/sheets';
import { TemplateBrowser, TemplateCard, TemplatePreview, UpgradeSheet } from '@/components/canvas/template-browser';
import { useCanvasFonts } from '@/components/canvas/text-layout';
import { Sketch } from '@/components/canvas/thumb';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { PickTabs } from '@/components/tool-picker';
import { EmptyState } from '@/components/empty-state';
import { bleed } from '@/constants/layout';
import { BrandFonts, Colors, Radius, Spacing, themedStyles } from '@/constants/theme';
import { PAGE_PRESETS, type PagePreset } from '@/lib/canvas/pages';
import { canUsePremium } from '@/lib/canvas/plan';
import { PROFESSION_KEY, PROFESSIONS, professionByKey, templatesFor } from '@/lib/canvas/professions';
import { deleteDoc, duplicateDoc, loadIndex, saveDoc } from '@/lib/canvas/store';
import { pickSvgFile } from '@/lib/canvas/svg-file';
import { SVG_PRINT_WIDTHS, sizeLabel, svgPrintDoc, type SvgPrintSize } from '@/lib/canvas/svg-print';
import { blankDoc, templateById, type CanvasTemplate } from '@/lib/canvas/templates';
import type { DocSummary } from '@/lib/canvas/types';
import { syncController, useSync } from '@/lib/sync/manager';
import { Text } from '@/components/canvas/ui';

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

/** Asks where the SVG should go on the page; null when the person backs out. */
async function askSvgSize(naturalMm: { w: number; h: number } | null, aspect: number): Promise<SvgPrintSize | null> {
  const options: { value: string; label: string; hint?: string; icon?: string }[] = [];
  if (naturalMm) options.push({ value: 'file', label: `Its own size · ${sizeLabel(naturalMm.w, naturalMm.h)}`, icon: 'document' });
  for (const mm of SVG_PRINT_WIDTHS) options.push({ value: `w${mm}`, label: `${mm / 10} cm wide`, hint: sizeLabel(mm, mm / aspect), icon: 'resize' });
  options.push({ value: 'fit', label: 'As big as the page', icon: 'expand' });
  options.push({ value: 'tile', label: 'Stickers: fill the page with copies', icon: 'grid' });
  options.push({ value: 'custom', label: 'Exact width…', icon: 'create' });
  const picked = await choose({ title: 'Print size', message: 'You can change the size in the editor too: mm, cm or inches.', options });
  if (!picked) return null;
  if (picked === 'file') return { kind: 'file' };
  if (picked === 'fit') return { kind: 'fit' };
  const askWidth = async (title: string) => {
    const answer = await prompt({ title, message: 'In millimetres (10 mm = 1 cm, 25.4 mm = 1 inch).', initialValue: '50', keyboardType: 'decimal-pad', validate: (v) => (Number(v) >= 3 && Number(v) <= 200 ? null : 'Type a width from 3 to 200 mm.') });
    return answer ? Number(answer) : null;
  };
  if (picked === 'tile') {
    const mm = await askWidth('Sticker width');
    return mm ? { kind: 'tile', mm } : null;
  }
  if (picked === 'custom') {
    const mm = await askWidth('Width on paper');
    return mm ? { kind: 'width', mm } : null;
  }
  return { kind: 'width', mm: Number(picked.slice(1)) };
}

type Tab = 'you' | 'all' | 'mine' | 'sizes';
const TABS: { id: Tab; title: string }[] = [
  { id: 'you', title: 'For you' },
  { id: 'all', title: 'All templates' },
  { id: 'mine', title: 'My designs' },
  { id: 'sizes', title: 'Page sizes' },
];

export default function CanvasHub() {
  const [tab, setTab] = useState<Tab>('you');
  const params = useLocalSearchParams<{ preview?: string }>();
  const provider = useCanvasFonts();
  const sync = useSync();
  const signedIn = sync.configured && sync.mode === 'cloud' && !!sync.user;
  const premiumOk = canUsePremium(sync.user?.plan);
  // A premium template opened by link on a Free account lands here, on its preview.
  const [previewing, setPreviewing] = useState<CanvasTemplate | null>(() => templateById(params.preview) ?? null);
  const [upgradeFor, setUpgradeFor] = useState<CanvasTemplate | null>(null);
  const [checking, setChecking] = useState(false);
  const [designs, setDesigns] = useState<DocSummary[]>([]);
  const [sizeOpen, setSizeOpen] = useState(false);
  const reload = useCallback(() => void loadIndex().then(setDesigns), []);
  useFocusEffect(reload);
  const popular = POPULAR.map((id) => PAGE_PRESETS.find((p) => p.id === id)).filter((p): p is PagePreset => !!p);
  const [sizeDoc] = useState(() => blankDoc('a4'));

  function startTemplate(tpl: CanvasTemplate) {
    setPreviewing(null);
    if (tpl.premium && !premiumOk) {
      setUpgradeFor(tpl);
      return;
    }
    open(`template=${tpl.id}`);
  }

  async function checkPlan() {
    if (checking) return;
    setChecking(true);
    // Refreshes the saved plan, so an upgrade made on the website shows up here.
    const me = await syncController()
      .me()
      .catch(() => null);
    setChecking(false);
    const tpl = upgradeFor;
    if (tpl && me && canUsePremium(me.plan)) {
      setUpgradeFor(null);
      open(`template=${tpl.id}`);
    } else if (me) {
      // The sheet is a window of its own and would hide the message.
      setUpgradeFor(null);
      Alert.alert('Still on the Free plan', 'Your account does not have Plus yet.');
    } else {
      setUpgradeFor(null);
      Alert.alert('Could not check', 'Check your internet connection and try again.');
    }
  }

  async function printSvg() {
    let picked: Awaited<ReturnType<typeof pickSvgFile>> = null;
    try {
      picked = await pickSvgFile();
    } catch (error) {
      Alert.alert('Could not use this SVG', error instanceof Error ? error.message : 'The file could not be read.');
      return;
    }
    if (!picked) return;
    const { imported, name } = picked;
    const size = await askSvgSize(imported.naturalMm, imported.vb[2] / imported.vb[3]);
    if (!size) return;
    const doc = svgPrintDoc(imported, size, name);
    try {
      await withLoading('Opening…', () => saveDoc(doc));
      open(`id=${doc.id}`);
    } catch (error) {
      showError('Could not open this SVG', error, 'Free some space on the phone and try again.');
    }
  }

  function manage(item: DocSummary) {
    Alert.alert(item.name, undefined, [
      { text: 'Open', onPress: () => open(`id=${item.id}`) },
      {
        text: 'Duplicate',
        onPress: () => void duplicateDoc(item.id).then(reload, (error: unknown) => showError('Could not copy the design', error, 'Try again.')),
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Delete this design?', 'It cannot be brought back.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => void deleteDoc(item.id).then(reload, (error: unknown) => showError('Could not delete the design', error, 'Try again.')) },
          ]),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  return (
    <Screen title="Canvas" eyebrow="Design" tabBar={false} backdrop="flat">
      <View style={styles.start}>
        <PrimaryButton label="Blank A4" icon="add-circle" compact onPress={() => open('preset=a4')} style={styles.startBtn} />
        <PrimaryButton label="SVG or logo" icon="color-wand" compact variant="secondary" onPress={() => void printSvg()} style={styles.startBtn} />
      </View>
      <PickTabs tabs={TABS} value={tab} onChange={(id) => setTab(id as Tab)} />

      {tab === 'sizes' ? (
      <Section title="Page size" caption="Pick the paper, label or card you are designing">
        <View style={styles.sizes}>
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
              <AppIcon name="resize" size={28} color={Colors.light.text} />
            </View>
            <Text style={styles.presetName}>More sizes</Text>
            <Text style={styles.presetSize}>or your own</Text>
          </Pressable>
        </View>
      </Section>
      ) : null}

      {tab === 'mine' && designs.length === 0 ? <EmptyState icon="color-palette" title="No designs yet" message="Start a blank page or use a template. Your designs are saved here by themselves." /> : null}
      {tab === 'mine' && designs.length > 0 ? (
        <Section title="Your designs" caption="Saved automatically on this phone">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed.row} contentContainerStyle={styles.rail}>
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
                  <AppIcon name="ellipsis-horizontal" size={16} color={Colors.light.textSecondary} />
                </Pressable>
              </Pressable>
            ))}
          </ScrollView>
        </Section>
      ) : null}

      {tab === 'you' ? <ForYou provider={provider} premiumOk={premiumOk} onPreview={setPreviewing} onUse={startTemplate} /> : null}

      {tab === 'all' ? (
      <Section title="Templates" caption={premiumOk ? 'Your plan opens every template, premium included' : 'Preview any template. Premium ones (★ Plus) open on Seznik Plus'}>
        <TemplateBrowser provider={provider} premiumOk={premiumOk} onPreview={setPreviewing} onUse={startTemplate} />
      </Section>
      ) : null}

      <TemplatePreview tpl={previewing} provider={provider} locked={!!previewing?.premium && !premiumOk} onClose={() => setPreviewing(null)} onUse={startTemplate} />
      <UpgradeSheet
        tpl={upgradeFor}
        signedIn={signedIn}
        checking={checking}
        onClose={() => setUpgradeFor(null)}
        onSignIn={() => {
          setUpgradeFor(null);
          router.push('/auth' as Href);
        }}
        onCheck={() => void checkPlan()}
      />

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

type CardProps = { provider: ReturnType<typeof useCanvasFonts>; premiumOk: boolean; onPreview: (tpl: CanvasTemplate) => void; onUse: (tpl: CanvasTemplate) => void };

/** "I am a…": asks once, then shows that group's most useful templates first. Kept on this phone. */
function ForYou({ provider, premiumOk, onPreview, onUse }: CardProps) {
  const [key, setKey] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(PROFESSION_KEY)
      .catch(() => null)
      .then((saved) => {
        if (!alive) return;
        setKey(saved);
        setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  const choose = (next: string | null) => {
    setKey(next);
    if (next) void AsyncStorage.setItem(PROFESSION_KEY, next).catch(() => undefined);
    else void AsyncStorage.removeItem(PROFESSION_KEY).catch(() => undefined);
  };
  if (!loaded) return null;
  const who = professionByKey(key);
  if (!who) {
    return (
      <Section title="What do you print most?" caption="Pick one and we show the templates made for you first">
        <View style={styles.who}>
          {PROFESSIONS.map((p) => (
            <Pressable key={p.key} accessibilityRole="button" accessibilityLabel={`${p.label}: ${p.hint}`} onPress={() => choose(p.key)} style={styles.whoCard}>
              <StoryIcon story={p.icon} size={34} align="start" />
              <Text style={styles.whoName} numberOfLines={1}>
                {p.label}
              </Text>
              <Text style={styles.whoHint} numberOfLines={2}>
                {p.hint}
              </Text>
            </Pressable>
          ))}
        </View>
      </Section>
    );
  }
  const list = templatesFor(who.key);
  return (
    <View style={styles.section}>
      <View style={styles.forHead}>
        <View style={styles.forTitle}>
          <ThemedText type="subheading">
            For {who.label.toLowerCase()}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {who.hint}
          </ThemedText>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Change what you print most" onPress={() => choose(null)} hitSlop={8} style={styles.change}>
          <Text style={styles.changeText}>Change</Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed.row} contentContainerStyle={styles.rail}>
        {list.map((tpl) => (
          <TemplateCard key={tpl.id} tpl={tpl} width={140} provider={provider} locked={!!tpl.premium && !premiumOk} onPreview={onPreview} onUse={onUse} />
        ))}
      </ScrollView>
    </View>
  );
}

function presetBox(preset: PagePreset) {
  const max = 50;
  const k = max / Math.max(preset.w, preset.h);
  return { width: Math.max(10, preset.w * k), height: Math.max(10, preset.h * k) };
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
    start: { flexDirection: 'row', gap: Spacing.two },
    startBtn: { flex: 1 },
    sizes: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
    rail: { gap: Spacing.two, ...bleed.content, paddingVertical: 2 },
    preset: { width: 104, gap: 3 },
    presetArt: { height: 88, borderRadius: Radius.md, backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border, alignItems: 'center', justifyContent: 'center' },
    presetPage: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: Colors.light.borderStrong, borderRadius: 2 },
    presetName: { fontFamily: BrandFonts.semibold, fontSize: 13, color: Colors.light.text },
    presetSize: { fontFamily: BrandFonts.regular, fontSize: 11, color: Colors.light.textSecondary },
    card: { width: 132, gap: 3 },
    cardArt: { height: 148, borderRadius: Radius.md, backgroundColor: Colors.light.surfaceRaised, borderWidth: 1, borderColor: Colors.light.border, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    cardName: { fontFamily: BrandFonts.semibold, fontSize: 13, color: Colors.light.text },
    cardSub: { fontFamily: BrandFonts.regular, fontSize: 11, color: Colors.light.textSecondary },
    who: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
    whoCard: { flexBasis: '47%', flexGrow: 1, minHeight: 98, padding: 12, gap: 3, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: Colors.light.surface },
    whoName: { fontFamily: BrandFonts.semibold, fontSize: 14, color: Colors.light.text },
    whoHint: { fontFamily: BrandFonts.regular, fontSize: 11, color: Colors.light.textSecondary },
    forHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
    forTitle: { flex: 1 },
    change: { minHeight: 36, paddingHorizontal: 12, borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.light.border, alignItems: 'center', justifyContent: 'center' },
    changeText: { fontFamily: BrandFonts.semibold, fontSize: 13, color: Colors.light.text },
    more: { position: 'absolute', right: 4, top: 4, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.light.surface },
  })
);
