import { useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Alert } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Segmented, SettingGroup, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { loadBusiness, loadProducts } from '@/lib/bills/store';
import type { Product } from '@/lib/bills/types';
import { openPreview } from '@/lib/open-preview';
import {
  PRICE_TAG_SIZES,
  percentOff,
  priceTagsHtml,
  priceTagsPerPage,
  type PriceTagItem,
  type PriceTagSize,
} from '@/lib/printables/shop';

type Row = { key: string; name: string; price: string; mrp: string; unit: string };

let rowSeq = 0;
function newRow(patch: Partial<Row> = {}): Row {
  rowSeq += 1;
  return { key: `row-${Date.now()}-${rowSeq}`, name: '', price: '', mrp: '', unit: '', ...patch };
}

function toNumber(value: string) {
  const n = Number(value.replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

export default function PriceTagsScreen() {
  const [rows, setRows] = useState<Row[]>(() => [newRow()]);
  const [size, setSize] = useState<PriceTagSize>('medium');
  const [showMrp, setShowMrp] = useState(true);
  const [showBarcode, setShowBarcode] = useState(false);
  const [fill, setFill] = useState(true);
  const [shopName, setShopName] = useState('');
  const [picker, setPicker] = useState<Product[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);

  const items: PriceTagItem[] = rows
    .filter((row) => row.name.trim() || toNumber(row.price) > 0)
    .map((row) => ({
      name: row.name,
      price: toNumber(row.price),
      mrp: toNumber(row.mrp) || undefined,
      unit: row.unit,
    }));
  const perPage = priceTagsPerPage(size);
  const tagCount = fill ? Math.max(1, Math.ceil(items.length / perPage)) * perPage : items.length;
  const sheets = Math.max(1, Math.ceil(tagCount / perPage));

  function update(key: string, patch: Partial<Row>) {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  function remove(key: string) {
    setRows((current) => (current.length > 1 ? current.filter((row) => row.key !== key) : [newRow()]));
  }

  async function openPicker() {
    setLoading(true);
    try {
      const [products, business] = await Promise.all([loadProducts(), loadBusiness()]);
      if (!shopName && business.name) setShopName(business.name);
      if (products.length === 0) {
        Alert.alert('No saved items yet', 'Items you put on bills in the GST bill book are saved and show up here.');
        return;
      }
      setPicked(new Set());
      setPicker(products);
    } finally {
      setLoading(false);
    }
  }

  function addPicked() {
    if (!picker) return;
    const chosen = picker.filter((product) => picked.has(product.id));
    const added = chosen.map((product) =>
      newRow({
        name: product.name,
        price: String(product.price),
        mrp: product.mrp ? String(product.mrp) : '',
        unit: product.unit,
      })
    );
    setRows((current) => [...current.filter((row) => row.name.trim() || row.price.trim()), ...added]);
    setPicker(null);
  }

  function togglePicked(id: string) {
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function print() {
    if (items.length === 0) {
      Alert.alert('Add an item', 'Type an item name and price first.');
      return;
    }
    openPreview({
      title: items.length === 1 ? `${items[0].name || 'Price'} tags` : `${items.length} price tags`,
      kind: 'label',
      html: priceTagsHtml({ items, size, showMrp, showBarcode, fill, shopName }),
      pageCount: sheets,
      preset: { content: 'text' },
    });
  }

  const footer = (
    <>
      <ThemedText type="caption" themeColor="textSecondary" style={styles.center}>
        {tagCount} tags · {sheets} {sheets === 1 ? 'sheet' : 'sheets'} · cut along the dashed lines
      </ThemedText>
      <PrimaryButton label="Preview & print" icon="print" onPress={print} />
    </>
  );

  return (
    <Screen title="Price tags" eyebrow="Shop kit" subtitle="Big, clear prices for your shelves." tabBar={false} backdrop="quiet" footer={footer}>
      {picker ? (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={controlStyles.card}>
          <ThemedText type="subheading">Pick your items</ThemedText>
          <View style={styles.list}>
            {picker.map((product) => {
              const on = picked.has(product.id);
              return (
                <AnimatedPressable
                  key={product.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => togglePicked(product.id)}
                  style={[styles.pickRow, on && styles.pickRowOn]}>
                  <AppIcon name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? Colors.light.primaryInk : Colors.light.textSecondary} />
                  <ThemedText type="smallBold" style={styles.flex} numberOfLines={1}>
                    {product.name}
                  </ThemedText>
                  <ThemedText type="small">₹{product.price}</ThemedText>
                </AnimatedPressable>
              );
            })}
          </View>
          <View style={styles.row}>
            <PrimaryButton label="Cancel" variant="ghost" onPress={() => setPicker(null)} style={styles.flex} />
            <PrimaryButton
              label={picked.size ? `Add ${picked.size}` : 'Add'}
              icon="add"
              disabled={picked.size === 0}
              onPress={addPicked}
              style={styles.flex}
            />
          </View>
        </Animated.View>
      ) : (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
          {rows.map((row, index) => {
            const off = percentOff(toNumber(row.price), toNumber(row.mrp) || undefined);
            return (
              <View key={row.key} style={controlStyles.card}>
                <View style={styles.rowHead}>
                  <ThemedText type="label" themeColor="textSecondary">
                    Item {index + 1}
                    {off > 0 ? `  ·  ${off}% off` : ''}
                  </ThemedText>
                  <AnimatedPressable accessibilityLabel={`Remove item ${index + 1}`} onPress={() => remove(row.key)} style={styles.remove}>
                    <AppIcon name="close" size={20} color={Colors.light.textSecondary} />
                  </AnimatedPressable>
                </View>
                <TextInput
                  value={row.name}
                  onChangeText={(name) => update(row.key, { name })}
                  placeholder="Item name, e.g. Basmati rice"
                  placeholderTextColor={Colors.light.muted}
                  style={controlStyles.input}
                />
                <View style={styles.row}>
                  <Field label="Price ₹" value={row.price} onChange={(price) => update(row.key, { price })} numeric />
                  <Field label="MRP ₹" value={row.mrp} onChange={(mrp) => update(row.key, { mrp })} numeric />
                  <Field label="Per" value={row.unit} onChange={(unit) => update(row.key, { unit })} placeholder="kg" />
                </View>
              </View>
            );
          })}
          <View style={styles.row}>
            <PrimaryButton label="Add item" icon="add" variant="secondary" onPress={() => setRows((current) => [...current, newRow()])} style={styles.flex} />
            <PrimaryButton
              label="From my items"
              icon="list"
              variant="secondary"
              disabled={loading}
              onPress={() => void openPicker()}
              style={styles.flex}
            />
          </View>
          {loading ? <ActivityIndicator color={Colors.light.primaryInk} /> : null}

          <View style={controlStyles.card}>
            <SettingGroup title="Tag size">
              <Segmented
                options={(Object.keys(PRICE_TAG_SIZES) as PriceTagSize[]).map((key) => ({
                  value: key,
                  label: PRICE_TAG_SIZES[key].label,
                  hint: PRICE_TAG_SIZES[key].hint,
                }))}
                value={size}
                onChange={setSize}
              />
            </SettingGroup>
            <SettingGroup title="Shop name on tags" note="Shown on medium and large tags. Leave empty to hide.">
              <TextInput
                value={shopName}
                onChangeText={setShopName}
                placeholder="Your shop name"
                placeholderTextColor={Colors.light.muted}
                style={controlStyles.input}
              />
            </SettingGroup>
            <ToggleRow title="MRP and % off" hint="Strikes out the MRP when your price is lower" icon="pricetag" value={showMrp} onChange={setShowMrp} />
            <ToggleRow title="Barcode" hint="Made from the item name" icon="barcode" value={showBarcode} onChange={setShowBarcode} />
            <ToggleRow title="Fill the sheet" hint="Repeat items so no paper is wasted" icon="grid" value={fill} onChange={setFill} />
          </View>
        </Animated.View>
      )}
    </Screen>
  );
}

function Field({
  label,
  value,
  onChange,
  numeric,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  numeric?: boolean;
  placeholder?: string;
}) {
  return (
    <View style={styles.field}>
      <ThemedText type="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType={numeric ? 'decimal-pad' : 'default'}
        placeholder={placeholder ?? '0'}
        placeholderTextColor={Colors.light.muted}
        style={controlStyles.input}
      />
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  stack: {
    gap: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: -8,
  },
  remove: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    flex: 1,
    gap: 4,
  },
  flex: {
    flex: 1,
  },
  center: {
    textAlign: 'center',
  },
  list: {
    gap: 6,
  },
  pickRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
  },
  pickRowOn: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.backgroundElement,
  },
})
);
