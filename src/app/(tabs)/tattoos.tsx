import { useCallback, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { type Href, router, useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { ensurePermission } from '@/lib/permissions';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { EmptyState } from '@/components/empty-state';
import { SectionHeader } from '@/components/home/section-header';
import { TileTints, TintedToolGrid, TintedToolTile } from '@/components/home/tinted-tool-tile';
import { Screen } from '@/components/screen';
import { TattooArt } from '@/components/tattoo-art';
import { ThemedText } from '@/components/themed-text';
import { customToDesign, getTattooCatalog, matchesQuery } from '@/constants/tattoos/catalog';
import { PAGE_MARGIN } from '@/constants/layout';
import { TATTOO_CATEGORIES, type TattooDesign } from '@/constants/tattoos/types';
import { SectionTitle } from '@/constants/section-fonts';
import { BrandFonts, Colors, InkOnLight, MaxContentWidth, themedStyles } from '@/constants/theme';
import { showError } from '@/lib/dialog';
import { keepFile } from '@/lib/keep-file';
import { openPreview } from '@/lib/open-preview';
import { loadCustomTattoos, saveCustomTattoo } from '@/lib/storage/custom-tattoos';
import { loadFavorites } from '@/lib/storage/favorites';
import { stencilPreset } from '@/lib/tattoos/paper-presets';
import { tattooSheetHtml } from '@/lib/tattoos/print-html';
import { useStencilPrefs, useStudioData } from '@/lib/tattoos/studio-store';

const CATEGORY_ICONS: Record<(typeof TATTOO_CATEGORIES)[number], AppIconName> = {
  All: 'apps',
  Yours: 'heart',
  Traditional: 'boat',
  Japanese: 'water',
  Zodiac: 'planet',
  Mehndi: 'hand-left',
  Floral: 'flower',
  Animals: 'paw',
  Cute: 'happy',
  Celestial: 'moon',
  Love: 'heart-circle',
  Dark: 'skull',
  Spiritual: 'sunny',
  Mandala: 'snow',
  Geometric: 'triangle',
  Fantasy: 'color-wand',
  Nature: 'leaf',
  Tribal: 'flame',
  Minimal: 'ellipse',
  Lettering: 'text',
};

const QUICK_SIZES = [5, 9, 13];

const SIDE = PAGE_MARGIN;
const GRID_GAP = 12;

/** The studio's paperwork and setup, in the order artists reach for them. */
const TOOLS: { key: string; label: string; hint: string; icon: AppIconName; tint: string; href: string }[] = [
  { key: 'stencil', label: 'Stencil maker', hint: 'Photo or sketch to lines', icon: 'stencil', tint: TileTints.violet, href: '/tattoo/stencil' },
  { key: 'clients', label: 'Clients', hint: 'Sessions and notes', icon: 'people', tint: TileTints.green, href: '/tattoo/clients' },
  { key: 'consent', label: 'Consent form', hint: 'Release with signature', icon: 'docSign', tint: TileTints.peach, href: '/tattoo/papers?doc=consent' },
  { key: 'aftercare', label: 'Aftercare', hint: 'Card in English & हिंदी', icon: 'medkit', tint: TileTints.teal, href: '/tattoo/papers?doc=aftercare' },
  { key: 'appointment', label: 'Bookings', hint: 'Cards and estimate', icon: 'calendar', tint: TileTints.blue, href: '/tattoo/papers?doc=appointment' },
  { key: 'paper', label: 'Stencil paper', hint: 'Heat presets, test strip', icon: 'thermometer', tint: TileTints.yellow, href: '/tattoo/paper' },
];

/**
 * The tattoo studio, the full version of Home's violet studio card: a header, the stencil hero (photo to
 * stencil, upload, mirror and heat), the studio tools, then the flash library with one-tap print at a chosen size.
 */
export default function TattoosScreen() {
  const catalog = useMemo(() => getTattooCatalog(), []);
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof TATTOO_CATEGORIES)[number]>('All');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [custom, setCustom] = useState<TattooDesign[]>([]);
  const [quickCm, setQuickCm] = useState(9);
  const [printingId, setPrintingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const { data } = useStudioData();
  const { prefs } = useStencilPrefs();
  const booked = data.items.filter((item) => item.status === 'booked').length;
  const heat = stencilPreset(prefs.preset).label;

  // Two designs on the hero's paper sheets.
  const heroFront = catalog.find((item) => item.category === 'Mandala') ?? catalog[0];
  const heroBack = catalog.find((item) => item.category === 'Floral' && item.id !== heroFront?.id) ?? catalog[1];

  const tileW = Math.floor((Math.min(width, MaxContentWidth) - SIDE * 2 - GRID_GAP) / 2);
  const artH = Math.round(tileW * 0.92);
  const paperH = artH - 24;
  const paperW = Math.round(paperH * 0.707);

  useFocusEffect(
    useCallback(() => {
      void loadFavorites().then(setFavorites);
      void loadCustomTattoos().then((items) => setCustom(items.map(customToDesign)));
    }, [])
  );

  const visible = useMemo(() => {
    const all = [...custom, ...catalog];
    return all.filter((item) => {
      if (!matchesQuery(item, query)) return false;
      if (category === 'All') return true;
      if (category === 'Yours') return Boolean(item.custom) || favorites.includes(item.id);
      return item.category === category;
    });
  }, [catalog, category, custom, favorites, query]);

  async function addDesign() {
    if (!(await ensurePermission('photos', 'to add your own tattoo design'))) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
    if (result.canceled || !result.assets[0]) return;
    const id = `custom-${Date.now()}`;
    // The picker's file is in the cache, which Android may clear: keep our own copy.
    const uri = keepFile(result.assets[0].uri, 'tattoos', id);
    await saveCustomTattoo({ id, name: result.assets[0].fileName ?? 'My design', uri, createdAt: Date.now() });
    router.push(`/tattoo/${id}` as Href);
  }

  async function uploadOwn() {
    if (adding) return;
    setAdding(true);
    try {
      await addDesign();
    } catch (error) {
      showError('Could not add the design', error, 'Free some space on the phone and try again.');
    }
    setAdding(false);
  }

  /** One tap: this design at the quick size, as a stencil with the artist's heat and mirror. */
  async function quickPrint(design: TattooDesign) {
    if (printingId) return;
    setPrintingId(design.id);
    try {
      const html = await tattooSheetHtml(design, { widthCm: quickCm, count: 1, cutLines: true, label: true });
      openPreview({
        title: `${design.name} · ${quickCm} cm`,
        kind: 'tattoo',
        html,
        mirroredDefault: prefs.mirror,
        preset: { paper: 'tattoo', mirrored: prefs.mirror, quality: 'best', content: 'text', heat: stencilPreset(prefs.preset).density },
      });
    } catch (error) {
      showError('Could not prepare the print', error, 'Try again.');
    }
    setPrintingId(null);
  }

  const go = (href: string) => () => router.push(href as Href);

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <View style={styles.flex}>
          <ThemedText style={styles.eyebrow}>Tattoo studio</ThemedText>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Stencil desk
          </ThemedText>
          <ThemedText style={styles.lede}>{catalog.length} designs, printed at true size</ThemedText>
        </View>
        <AnimatedPressable
          accessibilityLabel={booked ? `Clients and sessions, ${booked} booked` : 'Clients and sessions'}
          onPress={go('/tattoo/clients')}
          style={styles.round}>
          <AppIcon name="people-outline" size={21} color={Colors.light.text} />
          {booked ? (
            <View style={styles.dot}>
              <ThemedText style={styles.dotText}>{booked > 9 ? '9+' : booked}</ThemedText>
            </View>
          ) : null}
        </AnimatedPressable>
      </View>

      <Animated.View entering={FadeIn.duration(320)} style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.flex}>
            <ThemedText style={styles.heroEyebrow}>Stencil studio</ThemedText>
            <ThemedText style={styles.heroTitle}>True-size stencils on A4 thermal</ThemedText>
            <ThemedText style={styles.heroSub}>Photo or sketch to clean line art, mirrored for transfer.</ThemedText>
          </View>
          <View style={styles.heroArt} pointerEvents="none">
            <View style={[styles.heroSheet, styles.heroSheetBack]}>{heroBack ? <TattooArt design={heroBack} size={46} /> : null}</View>
            <View style={[styles.heroSheet, styles.heroSheetFront]}>{heroFront ? <TattooArt design={heroFront} size={50} /> : null}</View>
          </View>
        </View>

        <View style={styles.heroChips}>
          <AnimatedPressable
            accessibilityLabel={prefs.mirror ? 'Mirror is on for transfer. Change in stencil paper settings' : 'Mirror is off. Change in stencil paper settings'}
            onPress={go('/tattoo/paper')}
            hitSlop={{ top: 5, bottom: 5 }} style={[styles.heroChip, !prefs.mirror && styles.heroChipWarn]}>
            <AppIcon name="swap-horizontal" size={15} color={prefs.mirror ? '#C9B8FF' : '#FF9C85'} />
            <ThemedText style={styles.heroChipText}>{prefs.mirror ? 'Mirror on' : 'Mirror off'}</ThemedText>
          </AnimatedPressable>
          <AnimatedPressable accessibilityLabel={`${heat} heat. Change in stencil paper settings`} onPress={go('/tattoo/paper')} hitSlop={{ top: 5, bottom: 5 }} style={styles.heroChip}>
            <AppIcon name="flame" size={15} color="#C9B8FF" />
            <ThemedText style={styles.heroChipText}>{heat} heat</ThemedText>
          </AnimatedPressable>
        </View>

        <View style={styles.heroActions}>
          <AnimatedPressable accessibilityLabel="Photo to stencil: turn a photo, sketch or SVG into clean lines" onPress={go('/tattoo/stencil')} style={styles.heroPrimary}>
            <AppIcon name="color-wand" size={18} color="#1B1530" />
            <ThemedText style={styles.heroPrimaryText} numberOfLines={1}>
              Photo to stencil
            </ThemedText>
          </AnimatedPressable>
          <AnimatedPressable accessibilityLabel="Upload your own artwork and print it at any size" disabled={adding} onPress={() => void uploadOwn()} style={styles.heroSecondary}>
            <AppIcon name="cloud-upload" size={18} color="#FFFFFF" />
            <ThemedText style={styles.heroSecondaryText} numberOfLines={1}>
              Upload art
            </ThemedText>
          </AnimatedPressable>
        </View>
      </Animated.View>

      <SectionHeader title="Studio tools" />
      <TintedToolGrid columns={3}>
        {TOOLS.map((tool) => (
          <TintedToolTile key={tool.key} label={tool.label} hint={tool.hint} icon={tool.icon} tint={tool.tint} onPress={go(tool.href)} />
        ))}
      </TintedToolGrid>

      <SectionHeader title="Flash library" badge={`${visible.length} ${visible.length === 1 ? 'design' : 'designs'}`} />
      <View style={styles.searchWrap}>
        <AppIcon name="search" size={20} color={Colors.light.textSecondary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search: rose, lion, Om, skull…"
          placeholderTextColor={Colors.light.muted}
          accessibilityLabel="Search tattoo designs"
          style={styles.search}
        />
        {query ? (
          <AnimatedPressable accessibilityLabel="Clear the search" onPress={() => setQuery('')} hitSlop={6} style={styles.clear}>
            <AppIcon name="close-circle" size={20} color={Colors.light.textSecondary} />
          </AnimatedPressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
        {TATTOO_CATEGORIES.map((item) => {
          const selected = category === item;
          return (
            <AnimatedPressable
              key={item}
              accessibilityLabel={item}
              accessibilityState={{ selected }}
              onPress={() => setCategory(item)}
              hitSlop={{ top: 3, bottom: 3 }} style={[styles.chip, selected && styles.chipOn]}>
              <AppIcon name={CATEGORY_ICONS[item]} size={15} color={selected ? Colors.light.surface : Colors.light.textSecondary} />
              <ThemedText style={[styles.chipText, selected && styles.chipTextOn]}>{item}</ThemedText>
            </AnimatedPressable>
          );
        })}
      </ScrollView>

      <View style={styles.sizeRow}>
        <View style={styles.flex}>
          <ThemedText style={styles.sizeTitle}>One-tap print size</ThemedText>
          <ThemedText style={styles.sizeHint} numberOfLines={2}>
            Tap the printer on any design
          </ThemedText>
        </View>
        <View style={styles.segment}>
          {QUICK_SIZES.map((cm) => {
            const selected = quickCm === cm;
            return (
              <AnimatedPressable
                key={cm}
                accessibilityLabel={`${cm} centimetres`}
                accessibilityState={{ selected }}
                onPress={() => setQuickCm(cm)}
                hitSlop={{ top: 4, bottom: 4 }} style={[styles.segmentItem, selected && styles.segmentItemOn]}>
                <ThemedText style={[styles.segmentText, selected && styles.segmentTextOn]}>{cm} cm</ThemedText>
              </AnimatedPressable>
            );
          })}
        </View>
      </View>
    </View>
  );

  return (
    <Screen scroll={false} backdrop="flat" style={styles.fill}>
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        numColumns={2}
        ListHeaderComponent={header}
        ListEmptyComponent={<EmptyState icon="search" title="No designs" message="Try another category or word." />}
        columnWrapperStyle={styles.columns}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        initialNumToRender={8}
        windowSize={7}
        renderItem={({ item, index }) => {
          const favorite = favorites.includes(item.id);
          return (
            <Animated.View entering={index < 6 ? FadeInDown.delay(index * 30).duration(220) : undefined} style={{ width: tileW }}>
              <AnimatedPressable accessibilityLabel={`${item.name}, ${item.custom ? 'your art' : item.category}`} onPress={go(`/tattoo/${item.id}?cm=${quickCm}`)} style={styles.tile}>
                <View style={[styles.tileArt, { height: artH }]}>
                  <View style={[styles.paper, { width: paperW, height: paperH }]}>
                    <TattooArt design={item} size={Math.round(paperW * 0.82)} />
                  </View>
                  <View style={styles.sizeTag}>
                    <ThemedText style={styles.sizeTagText}>{quickCm} cm</ThemedText>
                  </View>
                </View>
                <View style={styles.tileFoot}>
                  <ThemedText style={styles.tileName} numberOfLines={1}>
                    {item.name}
                  </ThemedText>
                  <ThemedText style={styles.tileCat} numberOfLines={1}>
                    {item.custom ? 'Your art' : item.category}
                  </ThemedText>
                </View>
              </AnimatedPressable>
              {favorite ? (
                <View style={styles.heart} pointerEvents="none">
                  <AppIcon name="heart" size={14} color="#C2412A" accent="#C2412A" />
                </View>
              ) : null}
              <AnimatedPressable accessibilityLabel={`Print ${item.name} at ${quickCm} centimetres`} hitSlop={6} onPress={() => void quickPrint(item)} style={styles.printBtn}>
                <AppIcon name="print" size={17} color={Colors.light.primaryInk} live={printingId === item.id} />
              </AnimatedPressable>
            </Animated.View>
          );
        }}
      />
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    fill: {
      paddingHorizontal: 0,
      paddingTop: 0,
    },
    flex: { flex: 1 },
    list: {
      paddingHorizontal: SIDE,
      paddingBottom: 24,
      gap: GRID_GAP,
    },
    columns: {
      gap: GRID_GAP,
    },
    header: {
      gap: 14,
      marginBottom: 2,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      paddingTop: 6,
    },
    eyebrow: {
      fontFamily: BrandFonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: Colors.light.textSecondary,
    },
    title: {
      marginTop: 4,
      fontFamily: BrandFonts.bold,
      fontSize: 28,
      lineHeight: 33,
      letterSpacing: -0.7,
      color: Colors.light.text,
    },
    lede: {
      marginTop: 2,
      fontFamily: BrandFonts.medium,
      fontSize: 14,
      lineHeight: 19,
      color: Colors.light.textSecondary,
    },
    round: {
      // Centred on the two title lines, as on Jobs.
      marginTop: 5,
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    dot: {
      position: 'absolute',
      top: 3,
      right: 2,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 4,
      borderRadius: 9,
      backgroundColor: Colors.light.primarySolid,
      borderWidth: 2,
      borderColor: Colors.light.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dotText: {
      fontFamily: BrandFonts.bold,
      fontSize: 10,
      lineHeight: 12,
      color: Colors.light.onPrimary,
    },
    // Always dark, like Home's studio card.
    hero: {
      borderRadius: 24,
      padding: 16,
      gap: 14,
      overflow: 'hidden',
      backgroundColor: '#1B1530',
      experimental_backgroundImage: 'radial-gradient(circle at 100% 0%, rgba(124, 77, 255, 0.45), transparent 60%), linear-gradient(160deg, #241B3F 0%, #141B18 100%)',
    },
    heroTop: {
      flexDirection: 'row',
      gap: 10,
    },
    heroEyebrow: {
      fontFamily: BrandFonts.semibold,
      fontSize: 11.5,
      lineHeight: 16,
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: '#C9B8FF',
    },
    heroTitle: {
      marginTop: 4,
      ...SectionTitle.tattoo,
      fontSize: 26,
      lineHeight: 28,
      color: '#FFFFFF',
    },
    heroSub: {
      marginTop: 6,
      fontFamily: BrandFonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: 'rgba(255, 255, 255, 0.72)',
    },
    heroArt: {
      width: 96,
      height: 118,
    },
    heroSheet: {
      position: 'absolute',
      width: 66,
      height: 93,
      borderRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#FFFFFF',
      boxShadow: '0 8px 18px rgba(0, 0, 0, 0.35)',
    },
    heroSheetBack: {
      top: 6,
      left: 0,
      opacity: 0.8,
      transform: [{ rotate: '-9deg' }],
    },
    heroSheetFront: {
      top: 20,
      right: 0,
      transform: [{ rotate: '6deg' }],
    },
    heroChips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    heroChip: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      flexGrow: 1,
      gap: 5,
      minHeight: 34,
      paddingHorizontal: 8,
      borderRadius: 999,
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.16)',
    },
    heroChipWarn: {
      borderColor: 'rgba(255, 156, 133, 0.5)',
    },
    heroChipText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 13,
      lineHeight: 17,
      color: '#FFFFFF',
    },
    heroActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    heroPrimary: {
      flexGrow: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      height: 48,
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: '#FFFFFF',
    },
    heroPrimaryText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 15,
      lineHeight: 20,
      color: '#1B1530',
    },
    heroSecondary: {
      flexGrow: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      height: 48,
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: 'rgba(255, 255, 255, 0.14)',
    },
    heroSecondaryText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 15,
      lineHeight: 20,
      color: '#FFFFFF',
    },
    searchWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      height: 54,
      paddingLeft: 16,
      paddingRight: 8,
      borderRadius: 18,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    search: {
      flex: 1,
      height: 52,
      color: Colors.light.text,
      fontFamily: BrandFonts.medium,
      fontSize: 15,
    },
    clear: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    bleed: {
      flexGrow: 0,
      marginHorizontal: -SIDE,
    },
    chips: {
      gap: 8,
      paddingHorizontal: SIDE,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      height: 38,
      paddingHorizontal: 14,
      borderRadius: 999,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    chipOn: {
      backgroundColor: Colors.light.primarySolid,
      borderColor: Colors.light.primarySolid,
    },
    chipText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 14,
      lineHeight: 18,
      color: Colors.light.text,
    },
    chipTextOn: {
      color: Colors.light.onPrimary,
    },
    sizeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 10,
      paddingLeft: 14,
      paddingRight: 6,
      borderRadius: 18,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    sizeTitle: {
      fontFamily: BrandFonts.semibold,
      fontSize: 14,
      lineHeight: 19,
      color: Colors.light.text,
    },
    sizeHint: {
      fontFamily: BrandFonts.medium,
      fontSize: 12,
      lineHeight: 16,
      color: Colors.light.textSecondary,
    },
    segment: {
      flexDirection: 'row',
      padding: 3,
      borderRadius: 14,
      backgroundColor: Colors.light.surfaceRaised,
    },
    segmentItem: {
      minWidth: 46,
      height: 36,
      paddingHorizontal: 8,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
    },
    segmentItemOn: {
      backgroundColor: Colors.light.primarySolid,
    },
    segmentText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 13,
      lineHeight: 17,
      color: Colors.light.textSecondary,
    },
    segmentTextOn: {
      color: Colors.light.onPrimary,
    },
    tile: {
      borderRadius: 20,
      overflow: 'hidden',
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    tileArt: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.surfaceRaised,
    },
    // Printed paper: always white with dark ink.
    paper: {
      borderRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.paper,
      boxShadow: '0 4px 12px rgba(20, 27, 24, 0.12)',
    },
    sizeTag: {
      position: 'absolute',
      left: 8,
      bottom: 8,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
      backgroundColor: Colors.light.paper,
      borderWidth: 1,
      borderColor: 'rgba(20, 27, 24, 0.1)',
    },
    sizeTagText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 11.5,
      lineHeight: 15,
      color: InkOnLight,
    },
    tileFoot: {
      minHeight: 60,
      justifyContent: 'center',
      paddingLeft: 12,
      paddingRight: 48,
      paddingVertical: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: Colors.light.border,
    },
    tileName: {
      fontFamily: BrandFonts.semibold,
      fontSize: 14.5,
      lineHeight: 19,
      color: Colors.light.text,
    },
    tileCat: {
      fontFamily: BrandFonts.medium,
      fontSize: 12.5,
      lineHeight: 17,
      color: Colors.light.textSecondary,
    },
    heart: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.paper,
      borderWidth: 1,
      borderColor: 'rgba(20, 27, 24, 0.1)',
    },
    printBtn: {
      position: 'absolute',
      right: 8,
      bottom: 13,
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.backgroundElement,
    },
  })
);
