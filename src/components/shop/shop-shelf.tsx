import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ProductCard } from '@/components/shop/shop-ui';
import { STORE_PRODUCTS, suggestProducts } from '@/constants/store';
import { BrandFonts, themedStyles } from '@/constants/theme';
import { usePaperReminder } from '@/lib/paper-reminder';
import { isDue, reminderLine } from '@/lib/paper-reminder-core';
import { usePaperSetup } from '@/lib/printer/paper-store';

/** Home's shop: what fits this person's printer and paper, on the brand green so it stands out. */
export function ShopShelf({ connected }: { connected: boolean }) {
  const setup = usePaperSetup();
  const reminder = usePaperReminder();
  const [now] = useState(() => Date.now());
  const items = suggestProducts({ paper: setup.kind === 'roll' ? 'roll' : 'sheets', connected });
  const open = () => router.push('/store' as Href);
  return (
    <View style={styles.card}>
      <AnimatedPressable accessibilityLabel={`Open the Seznik shop, ${STORE_PRODUCTS.length} products`} onPress={open} style={styles.head}>
        <View style={styles.flex}>
          <Text maxFontSizeMultiplier={1.2} style={styles.title}>
            Seznik Shop
          </Text>
          <Text maxFontSizeMultiplier={1.3} style={styles.text}>
            {isDue(reminder, now) ? reminderLine(reminder, now) : 'Paper and printers, delivered by Amazon'}
          </Text>
        </View>
        <View style={styles.go}>
          <Text maxFontSizeMultiplier={1.2} style={styles.goText}>
            Open shop
          </Text>
          <AppIcon name="arrow-forward" size={16} color="#00592B" />
        </View>
      </AnimatedPressable>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.row}>
        {items.map(({ product, why }) => (
          <ProductCard key={product.id} product={product} why={why} width={150} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: {
      padding: 16,
      gap: 14,
      borderRadius: 26,
      overflow: 'hidden',
      backgroundColor: '#0B7A3B',
      experimental_backgroundImage: 'radial-gradient(circle at 100% 0%, rgba(120, 255, 180, 0.26), transparent 55%), linear-gradient(160deg, #13924A 0%, #0B7A3B 45%, #00652D 100%)',
    },
    head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    title: { fontFamily: BrandFonts.bold, fontSize: 21, lineHeight: 26, letterSpacing: -0.4, color: '#FFFFFF' },
    text: { fontFamily: BrandFonts.medium, fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.84)' },
    go: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: '#FFFFFF' },
    goText: { fontFamily: BrandFonts.semibold, fontSize: 13.5, lineHeight: 18, color: '#00592B' },
    bleed: { marginHorizontal: -16 },
    row: { gap: 10, paddingHorizontal: 16 },
  })
);
