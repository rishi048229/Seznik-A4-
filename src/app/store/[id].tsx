import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { EmptyState } from '@/components/empty-state';
import { SectionHeader } from '@/components/home/section-header';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ReminderCard } from '@/components/shop/reminder-card';
import { buyOnAmazon, ProductCard, ShopPhoto } from '@/components/shop/shop-ui';
import { ThemedText } from '@/components/themed-text';
import { bleed } from '@/constants/layout';
import { findOption, findProduct, PRICE_NOTE, printerNote, relatedProducts, rupees, sitePage } from '@/constants/store';
import { BrandFonts, Colors, themedStyles } from '@/constants/theme';
import { showError } from '@/lib/dialog';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = findProduct(id);
  const [optionId, setOptionId] = useState<string>();

  if (!product) {
    return (
      <Screen title="Seznik Shop" tabBar={false}>
        <EmptyState icon="bag-handle" title="Not in the shop" message="This item is no longer listed. Go back to see everything we sell." />
      </Screen>
    );
  }

  const option = findOption(product, optionId);
  const page = sitePage(option);
  const note = printerNote(product);
  const reminds = product.id === 'a4-rolls' ? 'rolls' : product.id === 'a4-sheets' ? 'sheets' : null;

  return (
    <Screen title={product.name} subtitle={product.tagline} tabBar={false} footer={<PrimaryButton label="Buy on Amazon" icon="cart" onPress={() => void buyOnAmazon(option)} />}>
      <View style={styles.stage}>
        <Animated.View key={option.image} entering={FadeIn.duration(240)} exiting={FadeOut.duration(140)} style={styles.photo}>
          <ShopPhoto name={option.image} size="100%" label={`${product.name}, ${option.label}`} />
        </Animated.View>
      </View>

      <View>
        <Text maxFontSizeMultiplier={1.3} style={styles.price}>
          {option.price ? rupees(option.price) : 'See the price on Amazon'}
        </Text>
        <ThemedText type="caption" themeColor="textSecondary">
          {PRICE_NOTE}
        </ThemedText>
      </View>

      {product.options.length > 1 ? (
        <View style={styles.options}>
          {product.options.map((item) => {
            const on = item.id === option.id;
            return (
              <AnimatedPressable
                key={item.id}
                accessibilityLabel={`${item.label}${item.price ? `, ${rupees(item.price)}` : ''}`}
                accessibilityState={{ selected: on }}
                onPress={() => setOptionId(item.id)}
                style={[styles.option, on && styles.optionOn]}>
                <View style={styles.thumb}>
                  <ShopPhoto name={item.image} size="100%" />
                </View>
                <Text maxFontSizeMultiplier={1.2} style={styles.optionText}>
                  {item.label}
                </Text>
              </AnimatedPressable>
            );
          })}
        </View>
      ) : null}

      {note ? (
        <View style={styles.note}>
          <AppIcon name="information-circle" size={20} color={Colors.light.text} />
          <ThemedText type="small" style={styles.flex}>
            {note}
          </ThemedText>
        </View>
      ) : null}

      <View style={styles.points}>
        {product.points.map((point) => (
          <View key={point} style={styles.point}>
            <AppIcon name="checkmark" size={18} color={Colors.light.primaryInk} />
            <ThemedText type="small" style={styles.flex}>
              {point}
            </ThemedText>
          </View>
        ))}
        {page ? (
          <AnimatedPressable
            accessibilityLabel="More details on seznik.in"
            onPress={() => void Linking.openURL(page).catch((error: unknown) => showError('Could not open seznik.in', error, 'Check your internet and try again.'))}
            style={styles.link}>
            <Text style={styles.linkText}>More details on seznik.in</Text>
            <AppIcon name="open-outline" size={16} color={Colors.light.primaryInk} />
          </AnimatedPressable>
        ) : null}
      </View>

      {reminds ? <ReminderCard start={reminds} /> : null}

      <SectionHeader title="Goes well with it" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed.row} contentContainerStyle={styles.rail}>
        {relatedProducts(product).map((item) => (
          <ProductCard key={item.id} product={item} width={158} />
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    stage: { width: '100%', maxWidth: 420, alignSelf: 'center', aspectRatio: 1.12, borderRadius: 28, overflow: 'hidden', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.light.border },
    photo: { position: 'absolute', top: 12, bottom: 12, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
    price: { fontFamily: BrandFonts.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5, color: Colors.light.text },
    options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    option: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, paddingLeft: 6, paddingRight: 14, borderRadius: 16, backgroundColor: Colors.light.surface, borderWidth: 2, borderColor: Colors.light.border },
    optionOn: { borderColor: '#00B451' },
    thumb: { width: 38, height: 38, borderRadius: 10, overflow: 'hidden', backgroundColor: '#FFFFFF' },
    optionText: { fontFamily: BrandFonts.semibold, fontSize: 13.5, lineHeight: 18, color: Colors.light.text },
    note: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 18, backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.borderStrong },
    points: { gap: 10 },
    point: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    link: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, minHeight: 44 },
    linkText: { fontFamily: BrandFonts.semibold, fontSize: 14, lineHeight: 19, color: Colors.light.primaryInk },
    rail: { gap: 10, ...bleed.content },
  })
);
