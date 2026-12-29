/**
 * Home, built from the two chosen lab designs:
 *  - "Search First": date + greeting, the cloud (or Plus) and the shop, then a search field and space chips that pin to the top.
 *  - "Printer Card": one low green card with the printer, and four big actions under it.
 * Then: print inbox, continue editing, the shop, top tools, convert to PDF, spaces, templates for you, tattoo studio
 * and the thermal paper note.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { FadeIn } from '@/components/fade-in';
import { A4Sheet, artForCategory, artForKind, type SheetArt } from '@/components/home/a4-sheet';
import type { CloudState } from '@/components/home/header-buttons';
import { HomeHeader, HomeSearch } from '@/components/home/home-header';
import { ActionRow, PrinterCard } from '@/components/home/printer-card';
import { SectionHeader } from '@/components/home/section-header';
import { ScreenErrorBoundary } from '@/components/screen-error-boundary';
import { ShopShelf } from '@/components/shop/shop-shelf';
import { TattooArt } from '@/components/tattoo-art';
import { ThemedText } from '@/components/themed-text';
import { restIcons } from '@/components/icons/live-turns';
import { StoryIcon } from '@/components/story-icon';
import { openTool, useSuggested } from '@/components/tool-picker';
import { getTattooCatalog } from '@/constants/tattoos/catalog';
import { BottomTabInset, BrandFonts, Colors, MaxContentWidth, Spacing, themedStyles } from '@/constants/theme';
import { PROFESSION_KEY, professionByKey, templatesFor } from '@/lib/canvas/professions';
import { TEMPLATES, type CanvasTemplate } from '@/lib/canvas/templates';
import { showError, toast } from '@/lib/dialog';
import { openRecent } from '@/lib/open-recent';
import { isPaid } from '@/lib/plan';
import { kindLabel } from '@/lib/printables/kind';
import { usePrinterStatus } from '@/lib/printer/use-printer';
import { useQuickActions } from '@/lib/quick-actions';
import { printRemoteJob, useRemotePrintInbox } from '@/lib/remote-print/inbox';
import { CATALOG } from '@/lib/tool-catalog';
import { loadRecents, type RecentItem } from '@/lib/storage/recents';
import { describeSync, useSync } from '@/lib/sync/manager';

const go = (path: string) => () => router.push(path as Href);

/** The tools people use most, in order (Canvas, PDF and converters first). */
const HOME_TOOLS: { key: string; label: string; icon: AppIconName; href: string }[] = [
  { key: 'canvas', label: 'Canvas', icon: 'color-palette', href: '/canvas' },
  { key: 'pdf', label: 'PDF editor', icon: 'create', href: '/pdf-tools/edit' },
  { key: 'convert', label: 'Convert', icon: 'swap-horizontal', href: '/pdf-tools' },
  { key: 'scan', label: 'Scan', icon: 'scan', href: '/scan' },
  { key: 'templates', label: 'Templates', icon: 'grid', href: '/templates' },
  { key: 'labels', label: 'Labels', icon: 'pricetag', href: '/labels' },
  { key: 'photos', label: 'ID photos', icon: 'id-card', href: '/id-photos' },
  { key: 'extract', label: 'Extract', icon: 'text', href: '/extract' },
];

/** Anything the person has opened can move up here; these come first until then. */
const PICKS = HOME_TOOLS.map((t) => t.href);
const SUGGESTABLE = [...HOME_TOOLS, ...CATALOG.filter((t) => !PICKS.includes(t.href))];

const CONVERTERS: { key: string; label: string; icon: AppIconName; href: string }[] = [
  { key: 'word', label: 'Word → PDF', icon: 'wordToPdf', href: '/pdf-tools/word' },
  { key: 'images', label: 'Image → PDF', icon: 'jpgToPdf', href: '/pdf-tools/images' },
  { key: 'markdown', label: 'Markdown → PDF', icon: 'mdToPdf', href: '/pdf-tools/markdown' },
  { key: 'sheet', label: 'Excel → PDF', icon: 'excelToPdf', href: '/pdf-tools/sheet' },
  { key: 'merge', label: 'Merge PDFs', icon: 'merge', href: '/pdf-tools/merge' },
  { key: 'pdf-word', label: 'PDF → Word', icon: 'pdfToWord', href: '/pdf-tools/pdf-word' },
  { key: 'unlock', label: 'Unlock PDF', icon: 'lock', href: '/pdf-tools/unlock' },
];

const SPACES: { key: string; label: string; blurb: string; art: SheetArt; tint: string; ink: string; href: string }[] = [
  { key: 'legal', label: 'Legal & govt', blurb: 'Affidavits, notices, agreements', art: 'legal', tint: '#E3F4EA', ink: '#0B7A3B', href: '/agreements' },
  { key: 'study', label: 'Study', blurb: 'Worksheets, papers, timetables', art: 'study', tint: '#E7EEFF', ink: '#3D6BE0', href: '/study' },
  { key: 'kids', label: 'Kids', blurb: 'Tracing, colouring, charts', art: 'kids', tint: '#FFEDE5', ink: '#C4552C', href: '/kids' },
  { key: 'office', label: 'Office', blurb: 'Letters, certificates, cards', art: 'letter', tint: '#EFEAFF', ink: '#6B4FD8', href: '/office' },
];

function timeAgo(at: number) {
  const minutes = Math.round((Date.now() - at) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

/** A spread of useful templates when no profession is chosen yet: free ones first, a few Plus. */
function defaultTemplates(): CanvasTemplate[] {
  const seen = new Set<string>();
  const picks: CanvasTemplate[] = [];
  for (const tpl of TEMPLATES) {
    if (seen.has(tpl.category)) continue;
    seen.add(tpl.category);
    picks.push(tpl);
    if (picks.length === 6) break;
  }
  return picks;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const sync = useSync();
  const printer = usePrinterStatus();
  const inbox = useRemotePrintInbox();
  const { actions } = useQuickActions();
  // null until read, so the "nothing yet" card does not flash first.
  const [recents, setRecents] = useState<RecentItem[] | null>(null);
  const [profession, setProfession] = useState<string | null>(null);
  const [headerH, setHeaderH] = useState(120);
  const [stuck, setStuck] = useState(false);

  const suggested = useSuggested(SUGGESTABLE, PICKS, 8);

  useFocusEffect(
    useCallback(() => {
      void loadRecents().then(setRecents);
      void AsyncStorage.getItem(PROFESSION_KEY).then(setProfession, () => undefined);
    }, [])
  );

  const featuredTattoos = useMemo(() => {
    const seen = new Set<string>();
    return getTattooCatalog().filter((item) => !seen.has(item.category) && seen.add(item.category));
  }, []);

  const who = professionByKey(profession);
  const templates = useMemo(() => (who ? templatesFor(who.key, 6) : defaultTemplates()), [who]);

  const user = sync.user;
  const fullName = user?.name?.trim() || null;
  const firstName = fullName ? fullName.split(/\s+/)[0] : null;
  const plus = isPaid(user?.plan);
  const status = sync.sync.status;
  const cloudState: CloudState = !plus
    ? 'free'
    : sync.mode === 'connecting' || status === 'syncing'
      ? 'busy'
      : status === 'waiting' || sync.sync.pending > 0
        ? 'waiting'
        : status === 'error' || status === 'signed-out'
          ? 'problem'
          : 'ok';
  const waiting = inbox.available ? inbox.jobs.length : 0;
  const byKey = Object.fromEntries(actions.map((action) => [action.key, action]));

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    restIcons();
    const next = event.nativeEvent.contentOffset.y > headerH - 4;
    if (next !== stuck) setStuck(next);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        stickyHeaderIndices={[1]}
        onScroll={onScroll}
        scrollEventThrottle={32}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: BottomTabInset + 24 }}>
        <View style={styles.pad} onLayout={(e: LayoutChangeEvent) => setHeaderH(e.nativeEvent.layout.height)}>
          <View style={styles.inner}>
            <HomeHeader name={firstName} cloud={{ state: cloudState, line: describeSync(sync) }} />
          </View>
        </View>

        {/* React Native moves the style of a sticky child onto its own wrapper and gives the child `flex: 1`, so
            this outer view may only carry a background: padding or alignItems here would shrink and shift the bar. */}
        <View style={styles.stickyBg}>
          <View style={styles.pad}>
            <View style={styles.inner}>
              <HomeSearch stuck={stuck} />
            </View>
          </View>
        </View>

        <View style={styles.pad}>
          <ScreenErrorBoundary>
            <View style={[styles.inner, styles.body]}>
              <FadeIn delay={40}>
                <PrinterCard printer={printer} />
              </FadeIn>

              <FadeIn delay={80}>
                <ActionRow
                  actions={[
                    { key: 'print', label: 'Print', icon: 'print', primary: true, onPress: () => byKey.document?.run() },
                    { key: 'scan', label: 'Scan', icon: 'scan', onPress: go('/scan') },
                    { key: 'pdf', label: 'PDF', icon: 'document-text', onPress: go('/pdf-tools') },
                    { key: 'canvas', label: 'Canvas', icon: 'color-palette', onPress: go('/canvas') },
                  ]}
                />
              </FadeIn>

              {waiting ? (
                <FadeIn delay={110}>
                  <InboxSection jobs={inbox.jobs} activeId={inbox.active?.id ?? null} connected={printer.connected} />
                </FadeIn>
              ) : null}

              <FadeIn delay={130}>
                <SectionHeader title="Continue editing" action={recents?.length ? 'Jobs' : undefined} onAction={go('/jobs')} />
              </FadeIn>
              {recents?.length ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.carousel}>
                  {recents.slice(0, 8).map((item, index) => (
                    <FadeIn key={item.id} delay={150 + index * 30}>
                      <AnimatedPressable
                        accessibilityLabel={`${item.title}, ${kindLabel(item.kind)}, ${timeAgo(item.at)}`}
                        onPress={() => void openRecent(item)}
                        style={styles.recent}>
                        <View style={styles.recentArt}>
                          <A4Sheet art={artForKind(item.kind)} width={88} />
                          <View style={styles.kindTag}>
                            <ThemedText style={styles.kindTagText}>{kindLabel(item.kind)}</ThemedText>
                          </View>
                        </View>
                        <ThemedText type="smallBold" numberOfLines={1}>
                          {item.title}
                        </ThemedText>
                        <ThemedText type="caption" themeColor="textSecondary">
                          {timeAgo(item.at)}
                        </ThemedText>
                      </AnimatedPressable>
                    </FadeIn>
                  ))}
                </ScrollView>
              ) : recents ? (
                <View style={styles.emptyCard}>
                  <A4Sheet art="pdf" width={44} />
                  <View style={styles.flex}>
                    <ThemedText type="smallBold">Your pages show up here</ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      {plus ? 'Print or save something and pick up where you left off.' : 'Print or save something and pick up where you left off. Files stay on this phone.'}
                    </ThemedText>
                  </View>
                </View>
              ) : null}

              <ShopShelf connected={printer.connected} />

              <SectionHeader title="Suggested for you" action="All tools" onAction={go('/search')} />
              <View style={styles.toolGrid}>
                {suggested.map((tool) => (
                  <AnimatedPressable key={tool.key} accessibilityLabel={tool.label} onPress={() => openTool(tool.href)} style={styles.tool}>
                    <View style={styles.toolTile}>
                      <StoryIcon name={tool.icon} size={42} />
                    </View>
                    <ThemedText maxFontSizeMultiplier={1.15} style={styles.toolLabel} numberOfLines={1}>
                      {tool.label}
                    </ThemedText>
                  </AnimatedPressable>
                ))}
              </View>

              <SectionHeader title="Convert to PDF" caption="Word, images, Markdown and more, right on your phone" action="All" onAction={go('/pdf-tools')} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.pills}>
                {CONVERTERS.map((c) => (
                  <AnimatedPressable key={c.key} accessibilityLabel={c.label} onPress={go(c.href)} style={styles.pill}>
                    <StoryIcon name={c.icon} size={40} />
                    <ThemedText style={styles.pillText}>{c.label}</ThemedText>
                  </AnimatedPressable>
                ))}
              </ScrollView>

              <SectionHeader title="Explore by space" action="Search" onAction={go('/search')} />
              <View style={styles.spaces}>
                {SPACES.map((space) => (
                  <AnimatedPressable key={space.key} accessibilityLabel={`${space.label}: ${space.blurb}`} onPress={go(space.href)} style={[styles.space, { backgroundColor: space.tint }]}>
                    <ThemedText style={[styles.spaceTitle, { color: space.ink }]} numberOfLines={1}>
                      {space.label}
                    </ThemedText>
                    <ThemedText style={styles.spaceBlurb} numberOfLines={2}>
                      {space.blurb}
                    </ThemedText>
                    <View style={styles.spaceArt}>
                      <A4Sheet art={space.art} width={58} style={styles.spaceSheetBack} />
                      <A4Sheet art={space.art} width={64} style={styles.spaceSheetFront} />
                    </View>
                  </AnimatedPressable>
                ))}
              </View>

              <SectionHeader title={who ? `Templates for ${who.label.toLowerCase()}` : 'Popular templates'} action="See all" onAction={go('/canvas')} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.carousel}>
                {templates.map((tpl) => (
                  <AnimatedPressable key={tpl.id} accessibilityLabel={`Template: ${tpl.label}${tpl.premium ? ', Plus' : ''}`} onPress={go(`/canvas?preview=${tpl.id}`)} style={styles.tpl}>
                    <View style={styles.tplArt}>
                      <A4Sheet art={artForCategory(tpl.category)} width={72} />
                      {tpl.premium ? (
                        <View style={styles.plusBadge}>
                          <ThemedText style={styles.plusBadgeText}>Plus</ThemedText>
                        </View>
                      ) : null}
                    </View>
                    <ThemedText type="caption" style={styles.tplLabel} numberOfLines={2}>
                      {tpl.label}
                    </ThemedText>
                  </AnimatedPressable>
                ))}
              </ScrollView>

              <View style={styles.studio}>
                <AnimatedPressable accessibilityLabel="Tattoo studio: stencils at true size" onPress={go('/tattoos')} style={styles.studioHead}>
                  <View style={styles.flex}>
                    <ThemedText style={styles.studioEyebrow}>Tattoo studio</ThemedText>
                    <ThemedText style={styles.studioTitle}>Stencils at true size</ThemedText>
                    <ThemedText type="caption" style={styles.studioSub}>
                      Flash library, photo to stencil, mirror and print
                    </ThemedText>
                  </View>
                  <View style={styles.studioGo}>
                    <AppIcon name="arrow-forward" size={18} color="#FFFFFF" />
                  </View>
                </AnimatedPressable>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.studioBleed} contentContainerStyle={styles.studioRow}>
                  {featuredTattoos.map((item) => (
                    <AnimatedPressable key={item.id} accessibilityLabel={item.name} onPress={go(`/tattoo/${item.id}`)} style={styles.studioTile}>
                      <TattooArt design={item} size={60} />
                      <ThemedText type="caption" numberOfLines={1} style={styles.studioTileText}>
                        {item.name}
                      </ThemedText>
                    </AnimatedPressable>
                  ))}
                </ScrollView>
              </View>

              <AnimatedPressable accessibilityLabel="Thermal paper can fade. Make a photocopy of papers you must keep. Opens scan" onPress={go('/scan')} style={styles.note}>
                <View style={styles.noteIcon}>
                  <StoryIcon name="information-circle" size={34} />
                </View>
                <View style={styles.flex}>
                  <ThemedText style={styles.noteTitle}>For records you must keep</ThemedText>
                  <ThemedText style={styles.noteText}>
                    Thermal paper can fade over time. For court, office and government papers, keep a photocopy or a scan.
                  </ThemedText>
                  <ThemedText style={styles.noteLink}>Scan a paper ›</ThemedText>
                </View>
              </AnimatedPressable>
            </View>
          </ScreenErrorBoundary>
        </View>
      </ScrollView>
    </View>
  );
}

function InboxSection({ jobs, activeId, connected }: { jobs: ReturnType<typeof useRemotePrintInbox>['jobs']; activeId: string | null; connected: boolean }) {
  const print = async (job: (typeof jobs)[number]) => {
    if (!connected) {
      router.push('/connect' as Href);
      return;
    }
    try {
      await printRemoteJob(job);
      toast({ message: `${job.title.trim() || 'Sent pages'} printed. The sender can see it is done.`, tone: 'success' });
    } catch (error) {
      showError('Could not print', error, 'Try again.');
    }
  };
  return (
    <View style={styles.section}>
      <SectionHeader title="Print inbox" badge={`${jobs.length} waiting`} action="See all" onAction={go('/jobs')} />
      <View style={styles.listCard}>
        {jobs.slice(0, 3).map((job, index) => {
          const title = job.title.trim() || 'Sent pages';
          return (
          <View key={job.id} style={[styles.inboxRow, index > 0 && styles.rowDivider]}>
            <A4Sheet art="pdf" width={34} />
            <View style={styles.flex}>
              <ThemedText type="smallBold" numberOfLines={1}>
                {title}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                From {job.sourceName?.trim() || 'your account'} · {job.pageCount} {job.pageCount === 1 ? 'page' : 'pages'}
              </ThemedText>
            </View>
            <PrintButton title={title} busy={activeId === job.id} disabled={activeId !== null} label={connected ? 'Print' : 'Connect'} onPress={() => void print(job)} />
          </View>
          );
        })}
      </View>
    </View>
  );
}

function PrintButton({ title, label, busy, disabled, onPress }: { title: string; label: string; busy: boolean; disabled: boolean; onPress: () => void }): ReactNode {
  return (
    <AnimatedPressable accessibilityLabel={`${label}: ${title}`} disabled={disabled} hitSlop={6} onPress={onPress} style={[styles.printBtn, disabled && styles.printBtnBusy]}>
      <ThemedText style={styles.printBtnText}>{busy ? 'Printing…' : label}</ThemedText>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: Colors.light.background,
    },
    pad: {
      alignItems: 'center',
      paddingHorizontal: Spacing.four,
    },
    stickyBg: {
      backgroundColor: Colors.light.background,
    },
    inner: {
      width: '100%',
      maxWidth: MaxContentWidth,
    },
    body: {
      gap: 16,
      paddingTop: 6,
    },
    section: {
      gap: 12,
    },
    flex: {
      flex: 1,
    },
    bleed: {
      marginHorizontal: -Spacing.four,
    },
    carousel: {
      gap: 12,
      paddingHorizontal: Spacing.four,
    },
    recent: {
      width: 132,
      gap: 4,
    },
    recentArt: {
      height: 168,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 6,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    kindTag: {
      position: 'absolute',
      top: 8,
      left: 8,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
      backgroundColor: Colors.light.surfaceRaised,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    kindTagText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 11,
      lineHeight: 14,
      color: Colors.light.text,
    },
    emptyCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      padding: 16,
      borderRadius: 20,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    toolGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 16,
    },
    // Four tiles that fill the row: the first and last sit on the page margin like the cards.
    tool: {
      width: '22.6%',
      alignItems: 'center',
      gap: 8,
    },
    toolTile: {
      width: '100%',
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    toolLabel: {
      fontFamily: BrandFonts.semibold,
      fontSize: 12.5,
      lineHeight: 16,
      color: Colors.light.text,
      textAlign: 'center',
    },
    pills: {
      gap: 8,
      paddingHorizontal: Spacing.four,
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      height: 58,
      paddingLeft: 12,
      paddingRight: 16,
      borderRadius: 999,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    pillText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 14,
      lineHeight: 18,
      color: Colors.light.text,
    },
    spaces: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 12,
    },
    space: {
      width: '48.3%',
      height: 128,
      borderRadius: 22,
      padding: 14,
      overflow: 'hidden',
    },
    spaceTitle: {
      fontFamily: BrandFonts.bold,
      fontSize: 15.5,
      lineHeight: 20,
      letterSpacing: -0.2,
    },
    spaceBlurb: {
      marginTop: 2,
      fontFamily: BrandFonts.medium,
      fontSize: 12,
      lineHeight: 16,
      color: '#4F5753',
    },
    spaceArt: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: -52,
      height: 110,
    },
    spaceSheetBack: {
      position: 'absolute',
      right: 64,
      bottom: 0,
      transform: [{ rotate: '-8deg' }],
      opacity: 0.85,
    },
    spaceSheetFront: {
      position: 'absolute',
      right: 18,
      bottom: 4,
      transform: [{ rotate: '6deg' }],
    },
    tpl: {
      width: 104,
      gap: 6,
    },
    tplArt: {
      height: 128,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    tplLabel: {
      fontFamily: BrandFonts.semibold,
      color: Colors.light.text,
    },
    plusBadge: {
      position: 'absolute',
      top: 7,
      right: 7,
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 999,
      backgroundColor: Colors.light.primaryDeep,
    },
    plusBadgeText: {
      fontFamily: BrandFonts.bold,
      fontSize: 10.5,
      lineHeight: 14,
      color: '#FFFFFF',
    },
    studio: {
      marginTop: 8,
      borderRadius: 24,
      padding: 16,
      gap: 14,
      backgroundColor: '#1B1530',
      experimental_backgroundImage: 'radial-gradient(circle at 100% 0%, rgba(124, 77, 255, 0.45), transparent 60%), linear-gradient(160deg, #241B3F 0%, #141B18 100%)',
    },
    studioHead: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    studioEyebrow: {
      fontFamily: BrandFonts.semibold,
      fontSize: 11.5,
      lineHeight: 16,
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: '#C9B8FF',
    },
    studioTitle: {
      fontFamily: BrandFonts.bold,
      fontSize: 19,
      lineHeight: 24,
      color: '#FFFFFF',
    },
    studioSub: {
      color: 'rgba(255,255,255,0.72)',
    },
    studioGo: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.14)',
    },
    studioBleed: {
      marginHorizontal: -16,
    },
    studioRow: {
      gap: 10,
      paddingHorizontal: 16,
    },
    studioTile: {
      width: 84,
      alignItems: 'center',
      gap: 6,
      paddingVertical: 10,
      borderRadius: 16,
      backgroundColor: '#FFFFFF',
    },
    studioTileText: {
      color: '#141B18',
    },
    note: {
      flexDirection: 'row',
      gap: 12,
      padding: 14,
      borderRadius: 20,
      backgroundColor: '#FFF1EB',
      borderWidth: 1,
      borderColor: '#FFD9CB',
    },
    noteIcon: {
      width: 34,
      height: 34,
      alignItems: 'center',
      justifyContent: 'center',
    },
    noteTitle: {
      fontFamily: BrandFonts.semibold,
      fontSize: 14,
      lineHeight: 19,
      color: '#5A2A18',
    },
    noteLink: {
      marginTop: 6,
      fontFamily: BrandFonts.semibold,
      fontSize: 13,
      lineHeight: 18,
      color: '#A4472A',
    },
    noteText: {
      fontFamily: BrandFonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: '#7A4330',
    },
    listCard: {
      borderRadius: 20,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
      overflow: 'hidden',
    },
    inboxRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    rowDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: Colors.light.border,
    },
    printBtn: {
      height: 36,
      paddingHorizontal: 16,
      borderRadius: 999,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.primarySolid,
    },
    printBtnBusy: {
      opacity: 0.6,
    },
    printBtnText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 13.5,
      lineHeight: 18,
      color: '#FFFFFF',
    },
  })
);
