import { useCallback, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { type Href, router, useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ensurePermission } from '@/lib/permissions';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Chip } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { GlassCard } from '@/components/glass-card';
import { Screen } from '@/components/screen';
import { TattooArt } from '@/components/tattoo-art';
import { ThemedText } from '@/components/themed-text';
import { customToDesign, getTattooCatalog, matchesQuery } from '@/constants/tattoos/catalog';
import { TATTOO_CATEGORIES, type TattooDesign } from '@/constants/tattoos/types';
import { BrandFonts, Colors, Glass, Spacing, themedStyles, byScheme, InkOnLight } from '@/constants/theme';
import { loadCustomTattoos, saveCustomTattoo } from '@/lib/storage/custom-tattoos';
import { loadFavorites } from '@/lib/storage/favorites';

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

export default function TattoosScreen() {
  const catalog = useMemo(() => getTattooCatalog(), []);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof TATTOO_CATEGORIES)[number]>('All');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [custom, setCustom] = useState<TattooDesign[]>([]);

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

  const header = (
    <View style={styles.header}>
      <View style={styles.titleBlock}>
        <ThemedText type="label" style={styles.eyebrow}>
          Tattoo studio
        </ThemedText>
        <ThemedText type="heading" accessibilityRole="header">
          Stencils & flash
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {catalog.length} hand-picked flash designs, true size in cm, ready for stencil paper. Temporary tattoos too.
        </ThemedText>
      </View>

      <View style={styles.tools}>
        <AnimatedPressable
          accessibilityLabel="Photo to stencil"
          onPress={() => router.push('/tattoo/stencil' as Href)}
          style={styles.toolFlex}>
          <GlassCard tint="peach" radius={24} style={styles.tool}>
            <View style={styles.uploadIcon}>
              <AppIcon name="color-wand" size={26} color={Colors.light.text} accent={byScheme('#9A3F24', '#FFA88F')} />
            </View>
            <ThemedText type="smallBold">Photo to stencil</ThemedText>
            <ThemedText type="caption" themeColor="neutral">
              Any photo into clean lines
            </ThemedText>
          </GlassCard>
        </AnimatedPressable>
        <AnimatedPressable accessibilityLabel="Upload your own design" onPress={() => void uploadOwn()} style={styles.toolFlex}>
          <GlassCard tint="mint" radius={24} style={styles.tool}>
            <View style={styles.uploadIcon}>
              <AppIcon name="cloud-upload" size={26} color={Colors.light.text} accent={Colors.light.primaryInk} />
            </View>
            <ThemedText type="smallBold">Your artwork</ThemedText>
            <ThemedText type="caption" themeColor="neutral">
              Print your own line art
            </ThemedText>
          </GlassCard>
        </AnimatedPressable>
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
      <ThemedText type="caption" themeColor="textSecondary">
        {visible.length} {visible.length === 1 ? 'design' : 'designs'}
      </ThemedText>
    </View>
  );

  return (
    <Screen scroll={false} backdrop="peach" style={styles.fill}>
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
          <Animated.View entering={index < 9 ? FadeIn.delay(index * 30).duration(200) : undefined} style={styles.tileWrap}>
            <AnimatedPressable accessibilityLabel={item.name} onPress={() => router.push(`/tattoo/${item.id}` as Href)} style={styles.tile}>
              {favorites.includes(item.id) ? (
                <View style={styles.heart}>
                  <AppIcon name="heart" size={14} color="#C2412A" accent="#C2412A" />
                </View>
              ) : null}
              <TattooArt design={item} size={92} />
              <ThemedText type="caption" numberOfLines={2} style={styles.tileName}>
                {item.name}
              </ThemedText>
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
  list: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    gap: 10,
  },
  header: {
    gap: Spacing.three,
    marginBottom: 4,
  },
  titleBlock: {
    gap: 4,
  },
  eyebrow: {
    color: byScheme('#9A3F24', '#FFA88F'),
  },
  tools: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  toolFlex: {
    flex: 1,
  },
  tool: {
    padding: Spacing.three,
    gap: 4,
    minHeight: 132,
  },
  uploadIcon: {
    width: 46,
    height: 46,
    marginBottom: 6,
    borderRadius: 16,
    backgroundColor: byScheme('rgba(255,255,255,0.8)', 'rgba(255,255,255,0.08)'),
    alignItems: 'center',
    justifyContent: 'center',
  },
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
    aspectRatio: 0.8,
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
})
);
