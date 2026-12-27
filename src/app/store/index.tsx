import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { type Href, router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Chip } from '@/components/chip';
import { GlassCard } from '@/components/glass-card';
import { Screen } from '@/components/screen';
import { CartButton, ProductCard } from '@/components/store-ui';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { FREE_DELIVERY_FROM, ORDERS_ON_WHATSAPP, rupees, STORE_CATEGORIES, STORE_PRODUCTS, type StoreCategory } from '@/constants/store';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { priceCart, useCart } from '@/lib/storage/cart';

export default function StoreScreen() {
  const { cat } = useLocalSearchParams<{ cat?: string }>();
  const [category, setCategory] = useState<'all' | StoreCategory>(() =>
    STORE_CATEGORIES.some((item) => item.key === cat) ? (cat as StoreCategory) : 'all'
  );
  const cart = priceCart(useCart().lines);
  const visible = STORE_PRODUCTS.filter((item) => category === 'all' || item.category === category);
  const rows: (typeof visible)[] = [];
  for (let i = 0; i < visible.length; i += 2) rows.push(visible.slice(i, i + 2));

  const footer = cart.count ? (
    <Animated.View entering={FadeInDown.duration(Motion.enterMs)}>
      <AnimatedPressable accessibilityLabel="View cart" onPress={() => router.push('/store/cart' as Href)} style={styles.bar}>
        <View style={styles.barIcon}>
          <AppIcon name="bag-handle" size={20} color={Colors.light.white} accent={Colors.light.white} />
        </View>
        <View style={styles.flex}>
          <ThemedText type="smallBold" style={styles.onGreen}>
            {cart.count} {cart.count === 1 ? 'item' : 'items'} · {rupees(cart.total)}
          </ThemedText>
          <ThemedText type="caption" style={styles.onGreenSoft}>
            {cart.subtotal >= FREE_DELIVERY_FROM ? 'Free delivery unlocked' : `Add ${rupees(FREE_DELIVERY_FROM - cart.subtotal)} more for free delivery`}
          </ThemedText>
        </View>
        <ThemedText type="smallBold" style={styles.onGreen}>
          View cart
        </ThemedText>
        <AppIcon name="arrow-forward" size={18} color={Colors.light.white} accent={Colors.light.white} />
      </AnimatedPressable>
    </Animated.View>
  ) : undefined;

  return (
    <Screen
      title="Shop from us"
      eyebrow="Seznik store"
      subtitle={ORDERS_ON_WHATSAPP ? 'Paper, rolls and printers delivered to you. Order on WhatsApp.' : 'Paper, rolls and printers delivered to you.'}
      tabBar={false}
      headerRight={<CartButton />}
      footer={footer}>
      <Animated.View entering={FadeIn.duration(Motion.enterMs)}>
        <GlassCard tint="green" radius={26} style={styles.promo}>
          <View style={styles.flex}>
            <ThemedText type="subheading" style={styles.onGreen}>
              Never run out of paper
            </ThemedText>
            <ThemedText type="small" style={styles.onGreenSoft}>
              Free delivery over {rupees(FREE_DELIVERY_FROM)}. Pay by UPI or cash on delivery.
            </ThemedText>
          </View>
          <AppIcon name="cube" size={44} color={Colors.light.white} accent="#D9FBE6" />
        </GlassCard>
      </Animated.View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {STORE_CATEGORIES.map((item) => (
          <Chip key={item.key} label={item.label} icon={item.icon} selected={category === item.key} onPress={() => setCategory(item.key)} />
        ))}
      </ScrollView>

      {rows.map((row, index) => (
        <Animated.View key={`${category}-${index}`} entering={FadeIn.delay(index * 40).duration(Motion.enterMs)} style={styles.row}>
          {row.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
          {row.length === 1 ? <View style={styles.flex} /> : null}
        </Animated.View>
      ))}

      <View style={styles.trust}>
        {[
          ORDERS_ON_WHATSAPP ? { icon: 'logo-whatsapp' as const, text: 'Order and track on WhatsApp' } : { icon: 'chatbubbles' as const, text: 'We confirm every order with you' },
          { icon: 'shield-checkmark' as const, text: 'Genuine Seznik supplies' },
          { icon: 'car' as const, text: 'Delivered across India' },
        ].map((item) => (
          <View key={item.text} style={styles.trustRow}>
            <AppIcon name={item.icon} size={18} color={Colors.light.primaryInk} />
            <ThemedText type="caption" themeColor="textSecondary">
              {item.text}
            </ThemedText>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  flex: { flex: 1 },
  promo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three + 4 },
  onGreen: { color: Colors.light.white },
  onGreenSoft: { color: '#DDF6E8' },
  chips: { gap: Spacing.two, paddingRight: Spacing.three },
  row: { flexDirection: 'row', gap: Spacing.two + 2 },
  trust: { gap: Spacing.two, paddingVertical: Spacing.two },
  trustRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 2,
    minHeight: 60,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 22,
    backgroundColor: Colors.light.primaryInk,
    boxShadow: '0 10px 24px rgba(0, 92, 42, 0.28)',
  },
  barIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
})
);
