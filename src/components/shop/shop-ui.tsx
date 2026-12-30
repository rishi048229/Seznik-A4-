import { Image } from 'expo-image';
import { type Href, router } from 'expo-router';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { SHOP_IMAGES } from '@/constants/shop-images';
import { priceLabel, type StoreOption, type StoreProduct } from '@/constants/store';
import { BrandFonts, Colors, themedStyles } from '@/constants/theme';
import { showError } from '@/lib/dialog';

/** The photos have a white background of their own, so they always sit on white, also in the dark theme. */
export function ShopPhoto({ name, size, label }: { name: string; size: number | '100%'; label?: string }) {
  return (
    <Image
      source={SHOP_IMAGES[name]}
      style={{ width: size, aspectRatio: 1 }}
      contentFit="contain"
      transition={120}
      recyclingKey={name}
      accessible={Boolean(label)}
      accessibilityLabel={label}
      accessibilityIgnoresInvertColors
    />
  );
}

/** Opens the product on Amazon: in the Amazon app when the phone has it, else in the browser. */
export async function buyOnAmazon(option: StoreOption) {
  try {
    await Linking.openURL(option.amazon);
  } catch (error) {
    showError('Could not open Amazon', error, 'Check your internet and try again.');
  }
}

export const openProduct = (product: StoreProduct) => router.push(`/store/${product.id}` as Href);

export function ProductCard({ product, width, why }: { product: StoreProduct; width?: number; why?: string }) {
  const choices = product.options.length;
  const note = why ?? (choices > 1 ? `${choices} choices` : product.options[0].label);
  return (
    <AnimatedPressable accessibilityLabel={`${product.name}, ${priceLabel(product)}. ${note}`} onPress={() => openProduct(product)} style={[styles.card, width ? { width } : styles.fill]}>
      <View style={styles.photo}>
        <ShopPhoto name={product.options[0].image} size="100%" />
        {product.badge ? (
          <View style={styles.badge}>
            <Text maxFontSizeMultiplier={1.2} style={styles.badgeText}>
              {product.badge}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.words}>
        <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={styles.name}>
          {product.name}
        </Text>
        <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={styles.note}>
          {note}
        </Text>
        <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={styles.price}>
          {priceLabel(product)}
        </Text>
      </View>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    fill: { flex: 1 },
    card: { borderRadius: 22, overflow: 'hidden', backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border },
    photo: { padding: 8, backgroundColor: '#FFFFFF' },
    badge: { position: 'absolute', top: 10, left: 10, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: Colors.light.primarySolid },
    badgeText: { fontFamily: BrandFonts.semibold, fontSize: 11, lineHeight: 15, color: Colors.light.onPrimary },
    words: { paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12, gap: 2 },
    name: { fontFamily: BrandFonts.semibold, fontSize: 14.5, lineHeight: 19, color: Colors.light.text },
    note: { fontFamily: BrandFonts.medium, fontSize: 12, lineHeight: 16, color: Colors.light.textSecondary },
    price: { marginTop: 3, fontFamily: BrandFonts.bold, fontSize: 15.5, lineHeight: 20, color: Colors.light.text },
  })
);
