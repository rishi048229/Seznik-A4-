import { type Href, router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { FadeIn } from '@/components/fade-in';
import { GlassCard } from '@/components/glass-card';
import { CartButton, ProductCard } from '@/components/store-ui';
import { ThemedText } from '@/components/themed-text';
import { STORE_CATEGORIES, STORE_PRODUCTS } from '@/constants/store';
import { Brand, Colors, Spacing, themedStyles } from '@/constants/theme';

/** Home's "Shop from us" block: category shortcuts and a swipeable row of bestsellers. */
export function StoreShelf({ delay = 0 }: { delay?: number }) {
  // Bestsellers first, then the rest, so the row opens on what people reorder.
  const featured = [...STORE_PRODUCTS].sort((a, b) => Number(b.badge === 'Bestseller') - Number(a.badge === 'Bestseller')).slice(0, 8);
  return (
    <FadeIn delay={delay}>
      <GlassCard radius={26} style={styles.card}>
        <View style={styles.head}>
          <View style={styles.flex}>
            <View style={styles.titleRow}>
              <View style={styles.dot} />
              <ThemedText type="smallBold">Shop from us</ThemedText>
            </View>
            <ThemedText type="caption" themeColor="textSecondary">
              Paper, rolls & printers, delivered
            </ThemedText>
          </View>
          <CartButton />
        </View>

        <View style={styles.cats}>
          {STORE_CATEGORIES.filter((item) => item.key !== 'all').map((item) => (
            <AnimatedPressable
              key={item.key}
              accessibilityLabel={`Shop ${item.label}`}
              onPress={() => router.push(`/store?cat=${item.key}` as Href)}
              style={styles.cat}>
              <View style={styles.bubble}>
                <AppIcon name={item.icon} size={22} color={Brand.greenInk} accent={Brand.greenInk} />
              </View>
              <ThemedText type="caption" numberOfLines={1}>
                {item.label}
              </ThemedText>
            </AnimatedPressable>
          ))}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} width={156} />
          ))}
          <AnimatedPressable accessibilityLabel="See the whole shop" onPress={() => router.push('/store' as Href)} style={styles.more}>
            <View style={styles.moreIcon}>
              <AppIcon name="arrow-forward" size={22} color={Colors.light.white} accent={Colors.light.white} />
            </View>
            <ThemedText type="smallBold" style={styles.center}>
              See all
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary" style={styles.center}>
              {STORE_PRODUCTS.length} items
            </ThemedText>
          </AnimatedPressable>
        </ScrollView>
      </GlassCard>
    </FadeIn>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  flex: { flex: 1 },
  card: { paddingVertical: Spacing.three, gap: Spacing.three },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Brand.greenInk },
  cats: { flexDirection: 'row', paddingHorizontal: Spacing.two },
  cat: { flex: 1, alignItems: 'center', gap: 6 },
  bubble: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Brand.mint,
    borderWidth: 1,
    borderColor: 'rgba(0,180,81,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { gap: Spacing.two + 2, paddingHorizontal: Spacing.three },
  more: { width: 110, alignItems: 'center', justifyContent: 'center', gap: 6 },
  moreIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.light.primaryInk,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
})
);
