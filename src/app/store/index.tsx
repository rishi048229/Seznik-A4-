import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Chip } from '@/components/chip';
import { SectionHeader } from '@/components/home/section-header';
import { Screen } from '@/components/screen';
import { ReminderCard } from '@/components/shop/reminder-card';
import { OrderFlow, ShopHero } from '@/components/shop/shop-hero';
import { ProductCard } from '@/components/shop/shop-ui';
import { ThemedText } from '@/components/themed-text';
import { bleed } from '@/constants/layout';
import { PRICE_NOTE, STORE_CATEGORIES, STORE_PRODUCTS, storeCategory, suggestProducts } from '@/constants/store';
import { themedStyles } from '@/constants/theme';
import { usePaperSetup } from '@/lib/printer/paper-store';
import { usePrinterStatus } from '@/lib/printer/use-printer';
import { useUiPrefs } from '@/lib/ui-prefs';

/** Only the rows a phone shows at once flow in; the rest are simply there. */
const FLOW_ROWS = 3;

export default function StoreScreen() {
  const { cat } = useLocalSearchParams<{ cat?: string }>();
  const [category, setCategory] = useState(() => storeCategory(cat));
  const setup = usePaperSetup();
  const printer = usePrinterStatus();
  const { reduceMotion } = useUiPrefs();
  const suggested = suggestProducts({ paper: setup.kind === 'roll' ? 'roll' : 'sheets', connected: printer.connected });
  const visible = STORE_PRODUCTS.filter((item) => category === 'all' || item.category === category);
  const rows = Array.from({ length: Math.ceil(visible.length / 2) }, (_, i) => visible.slice(i * 2, i * 2 + 2));

  return (
    <Screen title="Seznik Shop" subtitle="Printers and paper by Seznik, delivered by Amazon." tabBar={false}>
      <ShopHero />
      <OrderFlow />

      <SectionHeader title="Suggested for you" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed.row} contentContainerStyle={styles.rail}>
        {suggested.map(({ product, why }) => (
          <ProductCard key={product.id} product={product} why={why} width={158} />
        ))}
      </ScrollView>

      <ReminderCard start={setup.kind === 'roll' ? 'rolls' : 'sheets'} />

      <SectionHeader title="Everything in the shop" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed.row} contentContainerStyle={styles.rail}>
        {STORE_CATEGORIES.map((item) => (
          <Chip key={item.key} label={item.label} icon={item.icon} selected={category === item.key} onPress={() => setCategory(item.key)} />
        ))}
      </ScrollView>
      <View key={category} style={styles.grid}>
        {rows.map((row, index) => (
          <Animated.View key={row[0].id} entering={reduceMotion || index >= FLOW_ROWS ? undefined : FadeInDown.delay(index * 70).duration(320)} style={styles.row}>
            {row.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
            {row.length === 1 ? <View style={styles.flex} /> : null}
          </Animated.View>
        ))}
      </View>
      <ThemedText type="caption" themeColor="textSecondary">
        {PRICE_NOTE}
      </ThemedText>
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    rail: { gap: 10, ...bleed.content },
    grid: { gap: 12 },
    row: { flexDirection: 'row', gap: 12 },
  })
);
