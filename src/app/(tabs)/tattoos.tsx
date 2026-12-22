import { useCallback, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { type Href, router, useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { ensurePermission } from '@/lib/permissions';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Chip } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';
import { Ink, InkChip, InkHero, InkTool, NeedleArt } from '@/components/tattoo/ink';
import { TattooArt } from '@/components/tattoo-art';
import { ThemedText } from '@/components/themed-text';
import { customToDesign, getTattooCatalog, matchesQuery } from '@/constants/tattoos/catalog';
import { TATTOO_CATEGORIES, type TattooDesign } from '@/constants/tattoos/types';
import { BrandFonts, Colors, Glass, Spacing, themedStyles, InkOnLight } from '@/constants/theme';
import { showError } from '@/lib/dialog';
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

/**
 * The tattoo studio: a pro desk for artists. Tools first (stencil maker, clients, consent, aftercare,
 * appointment & estimate, stencil paper), then the flash library with one-tap print at a chosen size.
 */
export default function TattoosScreen() {
  const catalog = useMemo(() => getTattooCatalog(), []);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof TATTOO_CATEGORIES)[number]>('All');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [custom, setCustom] = useState<TattooDesign[]>([]);
  const [quickCm, setQuickCm] = useState(9);
  const [printingId, setPrintingId] = useState<string | null>(null);
  const { data } = useStudioData();
  const { prefs } = useStencilPrefs();
  const booked = data.items.filter((item) => item.status === 'booked').length;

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

  async function uploadOwn() {
    if (!(await ensurePermission('photos', 'to add your own tattoo design'))) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
    if (result.canceled || !result.assets[0]) return;
    const tattoo = {
      id: `custom-${Date.now()}`,
      name: result.assets[0].fileName ?? 'My design',
      uri: result.assets[0].uri,
      createdAt: Date.now(),
    };
    await saveCustomTattoo(tattoo);
    router.push(`/tattoo/${tattoo.id}` as Href);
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
      <Animated.View entering={FadeIn.duration(320)}>
        <InkHero
          eyebrow="Tattoo studio"
          title="Your stencil desk"
          body={`${catalog.length} flash designs. Stencils at true size in cm, on thermal stencil paper.`}
          right={<NeedleArt size={104} />}>
          <View style={styles.heroStats}>
            <AnimatedPressable accessibilityLabel="Clients and sessions" onPress={go('/tattoo/clients')} style={styles.stat}>
              <ThemedText type="heading" style={{ color: Ink.text }}>
                {booked}
              </ThemedText>
              <ThemedText type="caption" style={{ color: Ink.sub }}>
                booked
              </ThemedText>
            </AnimatedPressable>
            <AnimatedPressable accessibilityLabel="Stencil paper settings" onPress={go('/tattoo/paper')} style={[styles.stat, styles.statWide]}>
              <ThemedText type="smallBold" style={{ color: Ink.text }}>
                {stencilPreset(prefs.preset).label} heat
              </ThemedText>
              <ThemedText type="caption" style={{ color: prefs.mirror ? Ink.purple : Ink.red }}>
                {prefs.mirror ? 'Mirror on for transfer' : 'Mirror off'}
              </ThemedText>
            </AnimatedPressable>
          </View>
        </InkHero>
      </Animated.View>

      <View style={styles.toolRow}>
        <InkTool index={0} icon="color-wand" title="Stencil maker" hint="Photo, sketch or SVG to clean lines" onPress={go('/tattoo/stencil')} />
        <InkTool index={1} icon="people" tone="green" title="Clients" hint="Sessions, placement, notes" onPress={go('/tattoo/clients')} />
      </View>
      <View style={styles.toolRow}>
        <InkTool index={2} icon="create" tone="red" title="Consent form" hint="Release with signature" onPress={go('/tattoo/papers?doc=consent')} />
        <InkTool index={3} icon="medkit" title="Aftercare" hint="Card in English & हिंदी" onPress={go('/tattoo/papers?doc=aftercare')} />
      </View>
      <View style={styles.toolRow}>
        <InkTool index={4} icon="calendar" tone="green" title="Appointments" hint="Cards and price estimate" onPress={go('/tattoo/papers?doc=appointment')} />
        <InkTool index={5} icon="flask" tone="red" title="Stencil paper" hint="Heat presets, test strip" onPress={go('/tattoo/paper')} />
      </View>
      <AnimatedPressable accessibilityLabel="Add your own artwork" onPress={() => void uploadOwn()} style={styles.upload}>
        <AppIcon name="cloud-upload" size={22} color={Colors.light.primaryInk} />
        <View style={styles.flex}>
          <ThemedText type="smallBold">Your artwork</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            Add finished line art and print it at any size
          </ThemedText>
        </View>
        <AppIcon name="chevron-forward" size={18} color={Colors.light.textSecondary} />
      </AnimatedPressable>

      <View style={styles.libraryHead}>
        <ThemedText type="subheading">Flash library</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {visible.length} {visible.length === 1 ? 'design' : 'designs'}
        </ThemedText>
      </View>
      <View style={styles.quick}>
        <ThemedText type="caption" themeColor="textSecondary" style={styles.flex}>
          One-tap print size
        </ThemedText>
        {QUICK_SIZES.map((cm) => (
          <InkChip key={cm} label={`${cm} cm`} selected={quickCm === cm} onPress={() => setQuickCm(cm)} />
        ))}
      </View>
      <View style={styles.searchWrap}>
        <AppIcon name="search" size={20} color={Colors.light.text} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search: rose, lion, Om, skull…"
          placeholderTextColor={Colors.light.textSecondary}
          accessibilityLabel="Search tattoo designs"
          style={styles.search}
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {TATTOO_CATEGORIES.map((item) => (
          <Chip key={item} label={item} icon={CATEGORY_ICONS[item]} selected={category === item} onPress={() => setCategory(item)} />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <Screen scroll={false} backdrop="flat" style={styles.fill}>
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        numColumns={3}
        ListHeaderComponent={header}
        ListEmptyComponent={<EmptyState icon="search" title="No designs" message="Try another category or word." />}
        columnWrapperStyle={styles.columns}
        contentContainerStyle={[styles.list, { paddingBottom: Spacing.four }]}
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        windowSize={7}
        renderItem={({ item, index }) => (
          <Animated.View entering={index < 9 ? FadeInDown.delay(index * 30).duration(220) : undefined} style={styles.tileWrap}>
            <AnimatedPressable accessibilityLabel={item.name} onPress={() => router.push(`/tattoo/${item.id}?cm=${quickCm}` as Href)} style={styles.tile}>
              {favorites.includes(item.id) ? (
                <View style={styles.heart}>
                  <AppIcon name="heart" size={14} color="#C2412A" accent="#C2412A" />
                </View>
              ) : null}
              <TattooArt design={item} size={84} />
              <ThemedText type="caption" numberOfLines={1} style={styles.tileName}>
                {item.name}
              </ThemedText>
            </AnimatedPressable>
            <AnimatedPressable
              accessibilityLabel={`Print ${item.name} at ${quickCm} centimetres`}
              onPress={() => void quickPrint(item)}
              style={styles.printBadge}>
              <AppIcon name="print" size={15} color={Ink.text} live={printingId === item.id} />
            </AnimatedPressable>
          </Animated.View>
        )}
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
      paddingHorizontal: Spacing.four,
      paddingTop: Spacing.three,
      gap: 10,
    },
    header: {
      gap: Spacing.two,
      marginBottom: 4,
    },
    heroStats: { flexDirection: 'row', gap: Spacing.two },
    stat: {
      minHeight: 56,
      minWidth: 84,
      borderRadius: 16,
      backgroundColor: Ink.raised,
      paddingHorizontal: 14,
      paddingVertical: 8,
      justifyContent: 'center',
    },
    statWide: { flex: 1 },
    toolRow: { flexDirection: 'row', gap: Spacing.two },
    upload: {
      minHeight: 60,
      borderRadius: 18,
      paddingHorizontal: Spacing.three,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Glass.solidBorder,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    libraryHead: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      marginTop: Spacing.two,
    },
    quick: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    searchWrap: {
      minHeight: 52,
      borderRadius: 18,
      paddingHorizontal: Spacing.three,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Glass.solidBorder,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    search: {
      flex: 1,
      minHeight: 52,
      color: Colors.light.text,
      fontFamily: BrandFonts.medium,
      fontSize: 16,
    },
    chips: {
      gap: Spacing.two,
      paddingRight: Spacing.three,
    },
    columns: {
      gap: 10,
    },
    tileWrap: {
      flex: 1 / 3,
    },
    tile: {
      aspectRatio: 0.82,
      backgroundColor: Colors.light.paper,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: Glass.solidBorder,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 8,
      gap: 6,
      boxShadow: Glass.shadow,
    },
    tileName: {
      textAlign: 'center',
      color: InkOnLight,
    },
    heart: {
      position: 'absolute',
      top: 8,
      right: 8,
      zIndex: 1,
    },
    printBadge: {
      position: 'absolute',
      top: 6,
      left: 6,
      width: 32,
      height: 32,
      borderRadius: 12,
      backgroundColor: Ink.bg,
      alignItems: 'center',
      justifyContent: 'center',
    },
  })
);
