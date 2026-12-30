import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { attempt } from '@/lib/attempt';
import { Alert, showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Segmented, SettingGroup, ToggleRow, controlStyles } from '@/components/print-controls';
import { FieldRow, FormActionBar, FormField, FormSection, RepeatRows } from '@/components/form';
import { PrimaryButton } from '@/components/primary-button';
import { RevealOnMount } from '@/components/reveal';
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

type Row = { key: string; name: string; price: string; mrp: string; unit: string; code: string };

let rowSeq = 0;
function newRow(patch: Partial<Row> = {}): Row {
  rowSeq += 1;
  return { key: `row-${Date.now()}-${rowSeq}`, name: '', price: '', mrp: '', unit: '', code: '', ...patch };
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
      code: row.code,
    }));
  const perPage = priceTagsPerPage(size);
  const tagCount = fill ? Math.max(1, Math.ceil(items.length / perPage)) * perPage : items.length;
  const sheets = Math.max(1, Math.ceil(tagCount / perPage));

  function update(key: string, patch: Partial<Row>) {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  async function openPicker() {
    setLoading(true);
    const done = await attempt(async () => {
      const [products, business] = await Promise.all([loadProducts(), loadBusiness()]);
      if (!shopName && business.name) setShopName(business.name);
      if (products.length === 0) {
        Alert.alert('No saved items yet', 'Items you put on bills in the GST bill book are saved and show up here.');
      } else {
        setPicked(new Set());
        setPicker(products);
      }
    });
    if (!done.ok) {
      showError('Could not open your saved items', done.error, 'Try again.');
    }
    setLoading(false);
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

  // Picking from the saved list has its own Add and Cancel, so the print bar steps aside.
  const footer = picker ? undefined : (
    <FormActionBar
      summary={{ label: `${sheets} ${sheets === 1 ? 'sheet' : 'sheets'}`, value: `${tagCount} tags` }}
      primary={{ label: 'Preview & print', icon: 'print', onPress: print }}
    />
  );

  return (
    <Screen title="Price tags" eyebrow="Shop kit" subtitle="Big, clear prices for your shelves." tabBar={false} backdrop="quiet" footer={footer}>
      {picker ? (
        <RevealOnMount top style={controlStyles.card}>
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
            <PrimaryButton label="Cancel" compact variant="ghost" onPress={() => setPicker(null)} style={styles.flex} />
            <PrimaryButton
              compact
              label={picked.size ? `Add ${picked.size}` : 'Add'}
              icon="add"
              disabled={picked.size === 0}
              onPress={addPicked}
              style={styles.flex}
            />
          </View>
        </RevealOnMount>
      ) : (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
          <FormSection id="items" title="Items" hint="Name, your price, and MRP if you want the % off shown." icon="pricetags-outline" badge={`${rows.length} item${rows.length === 1 ? '' : 's'}`}>
            <RepeatRows
              items={rows}
              onChange={setRows}
              keyOf={(row) => row.key}
              make={() => newRow()}
              duplicate={(row) => newRow({ name: row.name, price: row.price, mrp: row.mrp, unit: row.unit, code: row.code })}
              addLabel="Add item"
              noun="item"
              min={1}
              renderRow={(row) => {
                const off = percentOff(toNumber(row.price), toNumber(row.mrp) || undefined);
                return (
                  <View style={styles.stackSmall}>
                    <FormField
                      label="Item name"
                      value={row.name}
                      onChangeText={(name) => update(row.key, { name })}
                      placeholder="e.g. Basmati rice"
                      hint={off > 0 ? `${off}% off the MRP` : undefined}
                    />
                    <FieldRow>
                      <FormField label="Price" value={row.price} onChangeText={(price) => update(row.key, { price })} kind="currency" />
                      <FormField label="MRP" value={row.mrp} onChangeText={(mrp) => update(row.key, { mrp })} kind="currency" />
                      <FormField label="Per" value={row.unit} onChangeText={(unit) => update(row.key, { unit })} placeholder="kg" style={styles.unit} />
                    </FieldRow>
                    {showBarcode ? (
                      <FormField label="Barcode number" value={row.code} onChangeText={(code) => update(row.key, { code })} placeholder="8901234567894" hint={/[A-Za-z0-9]/.test(row.name) || !row.name.trim() ? 'Leave empty to use the item name' : 'Needed for a barcode: the bars cannot hold a Hindi name'} />
                    ) : null}
                  </View>
                );
              }}
            />
            <PrimaryButton label="Pick from saved items" icon="list" variant="ghost" disabled={loading} onPress={() => void openPicker()} />
            {loading ? <ActivityIndicator color={Colors.light.primaryInk} /> : null}
          </FormSection>

          <FormSection id="tags" title="Tag size & extras" icon="options-outline">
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
            <FormField label="Shop name on tags" value={shopName} onChangeText={setShopName} kind="name" placeholder="Your shop name" hint="Shown on medium and large tags. Leave empty to hide." />
            <ToggleRow title="MRP and % off" hint="Strikes out the MRP when your price is lower" icon="pricetag" value={showMrp} onChange={setShowMrp} />
            <ToggleRow title="Barcode" hint="From your barcode number, or the item name in English letters" icon="barcode" value={showBarcode} onChange={setShowBarcode} />
            <ToggleRow title="Fill the sheet" hint="Repeat items so no paper is wasted" icon="grid" value={fill} onChange={setFill} />
          </FormSection>
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  stack: {
    gap: Spacing.three,
  },
  stackSmall: {
    gap: Spacing.two,
  },
  unit: {
    flex: 0.7,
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
