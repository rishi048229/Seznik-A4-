import { type Href, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { StoreArt } from '@/components/store-art';
import { ThemedText } from '@/components/themed-text';
import { percentOff, rupees, type StoreOption, type StoreProduct } from '@/constants/store';
import { Brand, Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { addToCart, priceCart, useCart } from '@/lib/storage/cart';

/** Price, struck MRP and % off on one line. */
export function PriceLine({ option, big }: { option: StoreOption; big?: boolean }) {
  const off = percentOff(option);
  return (
    <View style={styles.priceRow}>
      <ThemedText type={big ? 'heading' : 'smallBold'}>{rupees(option.price)}</ThemedText>
      {off ? (
        <>
          <ThemedText type="caption" themeColor="textSecondary" style={styles.strike}>
            {rupees(option.mrp ?? 0)}
          </ThemedText>
          <ThemedText type="caption" style={styles.off}>
            {off}% off
          </ThemedText>
        </>
      ) : null}
    </View>
  );
}

export function ProductBadge({ label }: { label: string }) {
  return (
    <View style={[styles.badge, label === 'New' && styles.badgeNew]}>
      <ThemedText type="caption" numberOfLines={1} style={[styles.badgeText, label === 'New' && styles.badgeTextNew]}>
        {label}
      </ThemedText>
    </View>
  );
}

/** A product in the 2-column catalogue grid; the + adds the default pack straight to the cart. */
export function ProductCard({ product, width }: { product: StoreProduct; width?: number }) {
  const option = product.options[0];
  return (
    <AnimatedPressable
      accessibilityLabel={`${product.name}, ${rupees(option.price)}`}
      onPress={() => router.push(`/store/${product.id}` as Href)}
      style={[styles.card, width ? { width } : styles.cardFlex]}>
      <View style={styles.art}>
        <StoreArt kind={product.art} size={104} />
        {product.badge ? (
          <View style={styles.badgeSpot}>
            <ProductBadge label={product.badge} />
          </View>
        ) : null}
      </View>
      <ThemedText type="smallBold" numberOfLines={1}>
        {product.name}
      </ThemedText>
      <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
        {product.options.length > 1 ? `From ${option.label}` : option.label}
      </ThemedText>
      <View style={styles.cardFoot}>
        <View style={styles.flex}>
          <PriceLine option={option} />
        </View>
        <AnimatedPressable
          accessibilityLabel={`Add ${product.name} to cart`}
          hitSlop={6}
          onPress={() => addToCart(product.id, option.id)}
          style={styles.add}>
          <AppIcon name="add" size={18} color={Colors.light.white} accent={Colors.light.white} />
        </AnimatedPressable>
      </View>
    </AnimatedPressable>
  );
}

/** The bag icon with a count, for headers. */
export function CartButton() {
  const cart = useCart();
  const count = priceCart(cart.lines).count;
  return (
    <AnimatedPressable accessibilityLabel={count ? `Cart, ${count} items` : 'Cart'} onPress={() => router.push('/store/cart' as Href)} style={styles.cartButton}>
      <AppIcon name="bag-handle" size={22} color={Colors.light.text} />
      {count ? (
        <View style={styles.count}>
          <ThemedText type="caption" style={styles.countText}>
            {count > 99 ? '99+' : count}
          </ThemedText>
        </View>
      ) : null}
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  flex: { flex: 1 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 6 },
  strike: { textDecorationLine: 'line-through' },
  off: { color: Colors.light.primaryDark, fontWeight: '700' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, backgroundColor: Brand.greenInk },
  badgeNew: { backgroundColor: Brand.peach },
  badgeText: { color: Colors.light.white, fontSize: 11, lineHeight: 15, fontWeight: '700' },
  badgeTextNew: { color: Brand.ink },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Glass.solidBorder,
    padding: Spacing.two + 4,
    gap: 2,
    boxShadow: Glass.shadow,
  },
  cardFlex: { flex: 1 },
  art: { alignItems: 'center', marginBottom: 6 },
  badgeSpot: { position: 'absolute', top: 0, left: 0 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  add: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.light.primaryInk,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Glass.fillStrong,
    borderWidth: 1,
    borderColor: Glass.solidBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: Brand.peach,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { color: Brand.ink, fontSize: 11, lineHeight: 14, fontWeight: '700' },
})
);
