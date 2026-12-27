import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { type Href, router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { AppIcon } from '@/components/app-icon';
import { EmptyState } from '@/components/empty-state';
import { GlassCard } from '@/components/glass-card';
import { Segmented, SettingGroup, Stepper, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { StoreArt } from '@/components/store-art';
import { CartButton, PriceLine, ProductBadge, ProductCard } from '@/components/store-ui';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { findOption, findProduct, FREE_DELIVERY_FROM, ORDERS_ON_WHATSAPP, rupees, STORE_PRODUCTS } from '@/constants/store';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { addToCart, CART_MAX_QTY } from '@/lib/storage/cart';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = findProduct(id);
  const [optionId, setOptionId] = useState(product?.options[0]?.id ?? '');
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  if (!product) {
    return (
      <Screen title="Shop from us" tabBar={false}>
        <EmptyState icon="cube" title="Not in the shop" message="This item is no longer sold. Have a look at the rest of the shop." />
      </Screen>
    );
  }

  const option = findOption(product, optionId);
  // Things that go with it: same category first, then a printer or paper to pair.
  const related = STORE_PRODUCTS.filter((item) => item.id !== product.id && item.category === product.category).slice(0, 2);

  function add(goToCart: boolean) {
    if (!product) return;
    // Once: "Add to cart" then "Buy now" (or a double tap) must not order twice as many.
    if (!added) addToCart(product.id, option.id, qty);
    setAdded(true);
    if (goToCart) router.push('/store/cart' as Href);
  }

  const footer = (
    <View style={styles.footer}>
      <View style={styles.flex}>
        <PrimaryButton label={added ? 'Added ✓' : 'Add to cart'} icon="bag-add" variant="secondary" disabled={added} onPress={() => add(false)} />
      </View>
      <View style={styles.flex}>
        <PrimaryButton label="Buy now" icon={ORDERS_ON_WHATSAPP ? 'logo-whatsapp' : 'bag-handle'} onPress={() => add(true)} />
      </View>
    </View>
  );

  return (
    <Screen title={product.name} eyebrow="Shop from us" tabBar={false} headerRight={<CartButton />} footer={footer}>
      <Animated.View entering={ZoomIn.duration(Motion.enterMs)}>
        <GlassCard tint="mint" radius={28} style={styles.hero}>
          <StoreArt kind={product.art} size={220} />
          {product.badge ? (
            <View style={styles.badge}>
              <ProductBadge label={product.badge} />
            </View>
          ) : null}
        </GlassCard>
      </Animated.View>

      <Animated.View entering={FadeIn.delay(60).duration(Motion.enterMs)} style={styles.head}>
        <ThemedText type="small" themeColor="textSecondary">
          {product.tagline}
        </ThemedText>
        <PriceLine option={option} big />
        <ThemedText type="caption" themeColor="textSecondary">
          Inclusive of GST · Free delivery over {rupees(FREE_DELIVERY_FROM)}
        </ThemedText>
      </Animated.View>

      <View style={controlStyles.card}>
        {product.options.length > 1 ? (
          <SettingGroup title="Pack">
            <Segmented
              options={product.options.map((item) => ({ value: item.id, label: item.label, hint: rupees(item.price) }))}
              value={option.id}
              onChange={(value) => {
                setOptionId(value);
                setAdded(false);
              }}
              columns={product.options.length > 2 ? 2 : undefined}
            />
          </SettingGroup>
        ) : null}
        <SettingGroup title="Quantity" note={qty > 1 ? `${qty} × ${rupees(option.price)} = ${rupees(qty * option.price)}` : undefined}>
          <Stepper
            label="Quantity"
            value={qty}
            max={CART_MAX_QTY}
            onChange={(value) => {
              setQty(value);
              setAdded(false);
            }}
          />
        </SettingGroup>
      </View>

      <View style={controlStyles.card}>
        <ThemedText type="subheading">Why you&apos;ll like it</ThemedText>
        {product.points.map((point) => (
          <View key={point} style={styles.point}>
            <AppIcon name="checkmark-circle" size={20} color={Colors.light.primaryInk} accent={Colors.light.primaryInk} />
            <ThemedText type="small" style={styles.flex}>
              {point}
            </ThemedText>
          </View>
        ))}
      </View>

      <View style={styles.how}>
        <AppIcon name={ORDERS_ON_WHATSAPP ? 'logo-whatsapp' : 'chatbubbles'} size={22} color={Colors.light.primaryInk} />
        <ThemedText type="caption" themeColor="textSecondary" style={styles.flex}>
          {ORDERS_ON_WHATSAPP
            ? 'Your order goes to us on WhatsApp. We confirm stock, share a UPI link or arrange cash on delivery, and send tracking there.'
            : 'After you order we confirm stock, share a UPI link or arrange cash on delivery, and send tracking.'}
        </ThemedText>
      </View>

      {related.length ? (
        <>
          <ThemedText type="subheading">More like this</ThemedText>
          <View style={styles.related}>
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
            {related.length === 1 ? <View style={styles.flex} /> : null}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  flex: { flex: 1 },
  hero: { alignItems: 'center', paddingVertical: Spacing.three },
  badge: { position: 'absolute', top: Spacing.three, left: Spacing.three },
  head: { gap: 4 },
  point: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  how: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.one },
  related: { flexDirection: 'row', gap: Spacing.two + 2 },
  footer: { flexDirection: 'row', gap: Spacing.two },
})
);
