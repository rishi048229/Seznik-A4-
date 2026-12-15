import { type Href, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { Alert, showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ChipRow, Field, StatePicker } from '@/components/bill-fields';
import { Segmented, SettingGroup, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { GST_RATES, UNITS, billTotals, gstinState, isValidGstin, lineTotals, money, rupees, today } from '@/lib/bills/gst';
import { billHtml } from '@/lib/bills/print';
import {
  EMPTY_PROFILE,
  getBill,
  isBusinessReady,
  loadBusiness,
  loadCustomers,
  loadProducts,
  newId,
  nextEstimateNumber,
  peekBillNumber,
  saveBill,
} from '@/lib/bills/store';
import type { Bill, BillLine, BillStatus, BillType, BusinessProfile, Customer, Product } from '@/lib/bills/types';
import { openPreview } from '@/lib/open-preview';

const EMPTY_LINE: BillLine = { name: '', hsn: '', qty: 1, unit: 'pcs', rate: 0, discount: 0, gstRate: 18 };

function blankBill(type: BillType): Bill {
  const now = Date.now();
  return {
    id: newId('b'),
    type,
    number: '',
    date: today(),
    customer: { name: '', phone: '', gstin: '', address: '', state: '' },
    placeOfSupply: '',
    lines: [{ ...EMPTY_LINE }],
    taxIncluded: false,
    notes: '',
    status: 'unpaid',
    paid: 0,
    createdAt: now,
    updatedAt: now,
  };
}

function num(text: string) {
  const value = Number(text.replace(/[^\d.]/g, ''));
  return Number.isFinite(value) ? value : 0;
}

/** Shows a number in a text box without "0" getting in the way of typing. */
function shown(value: number) {
  return value ? String(value) : '';
}

export default function EditBillScreen() {
  const params = useLocalSearchParams<{ id?: string; copy?: string; type?: BillType; convert?: string }>();
  const [profile, setProfile] = useState<BusinessProfile>(EMPTY_PROFILE);
  const [bill, setBill] = useState<Bill>(() => blankBill(params.type ?? 'tax'));
  const [isNew, setIsNew] = useState(!params.id);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerQuery, setCustomerQuery] = useState('');
  const [focusLine, setFocusLine] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const [business, savedCustomers, savedProducts] = await Promise.all([loadBusiness(), loadCustomers(), loadProducts()]);
      if (!alive) return;
      setProfile(business);
      setCustomers(savedCustomers);
      setProducts(savedProducts);

      const sourceId = params.id ?? params.copy ?? params.convert;
      const source = sourceId ? await getBill(sourceId) : null;
      let next: Bill;
      if (source && params.id) {
        next = source;
      } else if (source) {
        // A copy (or an estimate turning into a bill): same customer and items, new number and date.
        const type: BillType = params.convert ? (business.composition ? 'supply' : 'tax') : source.type;
        next = { ...blankBill(type), customer: source.customer, placeOfSupply: source.placeOfSupply, lines: source.lines, taxIncluded: source.taxIncluded, notes: source.notes };
      } else {
        next = blankBill(params.type ?? (business.composition ? 'supply' : 'tax'));
        next.placeOfSupply = business.state;
      }
      if (!params.id) {
        next.number = next.type === 'estimate' ? await nextEstimateNumber(next.date) : await peekBillNumber(next.date);
        if (!next.placeOfSupply) next.placeOfSupply = business.state;
      }
      if (!alive) return;
      setIsNew(!params.id);
      setBill(next);
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [params.id, params.copy, params.type, params.convert]);

  const totals = useMemo(() => billTotals(bill, profile.state), [bill, profile.state]);
  const taxed = bill.type !== 'supply';

  function patch(next: Partial<Bill>) {
    setBill((current) => ({ ...current, ...next }));
  }

  function patchCustomer(next: Partial<Bill['customer']>) {
    setBill((current) => {
      const customer = { ...current.customer, ...next };
      const fromGstin = next.gstin !== undefined ? gstinState(customer.gstin) : '';
      const state = next.state ?? (fromGstin || customer.state);
      return { ...current, customer: { ...customer, state }, placeOfSupply: state || current.placeOfSupply };
    });
  }

  function patchLine(index: number, next: Partial<BillLine>) {
    setBill((current) => ({ ...current, lines: current.lines.map((line, i) => (i === index ? { ...line, ...next } : line)) }));
  }

  async function changeType(type: BillType) {
    const number = isNew ? (type === 'estimate' ? await nextEstimateNumber(bill.date) : await peekBillNumber(bill.date)) : bill.number;
    patch({ type, number });
  }

  function applyProduct(index: number, product: Product) {
    patchLine(index, { name: product.name, hsn: product.hsn, unit: product.unit, rate: product.price, gstRate: product.gstRate });
    if (product.taxIncluded !== bill.taxIncluded && bill.lines.length === 1) patch({ taxIncluded: product.taxIncluded });
    setFocusLine(null);
  }

  const customerMatches = customerQuery.trim()
    ? customers.filter((c) => c.name.toLowerCase().includes(customerQuery.trim().toLowerCase()) || c.phone.includes(customerQuery.trim())).slice(0, 5)
    : [];

  async function save(then: 'print' | 'view') {
    const lines = bill.lines.filter((line) => line.name.trim() && line.qty > 0);
    if (lines.length === 0) {
      Alert.alert('Add an item', 'A bill needs at least one item with a name and quantity.');
      return;
    }
    if (bill.customer.gstin && !isValidGstin(bill.customer.gstin)) {
      Alert.alert('Customer GSTIN', 'The GSTIN does not look right. Fix it or leave it empty.');
      return;
    }
    if (!bill.number.trim()) {
      Alert.alert('Bill number', 'Give the bill a number.');
      return;
    }
    setSaving(true);
    try {
      const saved: Bill = { ...bill, lines, updatedAt: Date.now(), paid: bill.status === 'paid' ? totals.total : bill.status === 'partial' ? bill.paid : 0 };
      await saveBill(saved, isNew);
      if (then === 'print') {
        openPreview({ title: `${saved.number} ${saved.customer.name}`.trim(), kind: 'invoice', html: billHtml(saved, profile), preset: { content: 'text' } });
        router.replace(`/bills/${saved.id}` as Href);
      } else {
        router.replace(`/bills/${saved.id}` as Href);
      }
    } catch (error) {
      showError('Could not save', error, 'Try again.');
    } finally {
      setSaving(false);
    }
  }

  const footer = (
    <View style={styles.footer}>
      <PrimaryButton label="Save" icon="save" variant="secondary" disabled={saving || !ready} onPress={() => void save('view')} style={styles.footerSave} />
      <PrimaryButton label={`Save & print · ${rupees(totals.total, 0)}`} icon="print" disabled={saving || !ready} onPress={() => void save('print')} style={styles.flex} />
    </View>
  );

  return (
    <Screen title={isNew ? 'New bill' : 'Edit bill'} eyebrow="Bill book" tabBar={false} backdrop="quiet" footer={footer}>
      {ready && !isBusinessReady(profile) ? (
        <AnimatedPressable onPress={() => router.push('/bills/business' as Href)} style={[controlStyles.card, styles.setup]}>
          <AppIcon name="storefront" size={24} color={Colors.light.primaryInk} />
          <View style={styles.flex}>
            <ThemedText type="smallBold">Add your business details</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              Name, GSTIN and UPI ID go on every bill.
            </ThemedText>
          </View>
          <AppIcon name="chevron-forward" size={20} color={Colors.light.text} />
        </AnimatedPressable>
      ) : null}

      <Segmented
        options={[
          { value: 'tax', label: 'Tax invoice', hint: 'With GST' },
          { value: 'supply', label: 'Bill of supply', hint: 'No GST' },
          { value: 'estimate', label: 'Estimate', hint: 'Quotation' },
        ]}
        value={bill.type}
        onChange={(type) => void changeType(type)}
      />

      <View style={controlStyles.card}>
        <View style={styles.row}>
          <View style={styles.flex}>
            <Field label={bill.type === 'estimate' ? 'Estimate no.' : 'Bill no.'} value={bill.number} onChangeText={(number) => patch({ number })} autoCapitalize="characters" />
          </View>
          <View style={styles.flex}>
            <Field label="Date" value={bill.date} onChangeText={(date) => patch({ date })} placeholder="2026-01-31" hint="Year-month-day" />
          </View>
        </View>
      </View>

      <View style={controlStyles.card}>
        <ThemedText type="subheading">Customer</ThemedText>
        <View>
          <Field
            label="Name"
            value={bill.customer.name}
            onChangeText={(name) => {
              patchCustomer({ name, id: undefined });
              setCustomerQuery(name);
            }}
            placeholder="Cash customer"
          />
          {customerMatches.length > 0 ? (
            <View style={styles.suggestions}>
              {customerMatches.map((customer) => (
                <AnimatedPressable
                  key={customer.id}
                  onPress={() => {
                    const { id, ...rest } = customer;
                    setBill((current) => ({ ...current, customer: { ...rest, id }, placeOfSupply: customer.state || current.placeOfSupply }));
                    setCustomerQuery('');
                  }}
                  style={styles.suggestion}>
                  <AppIcon name="person-circle" size={22} color={Colors.light.primaryInk} />
                  <View style={styles.flex}>
                    <ThemedText type="smallBold">{customer.name}</ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      {[customer.phone, customer.gstin].filter(Boolean).join(' · ') || 'Saved customer'}
                    </ThemedText>
                  </View>
                </AnimatedPressable>
              ))}
            </View>
          ) : null}
        </View>
        <Field label="WhatsApp / phone" value={bill.customer.phone} onChangeText={(phone) => patchCustomer({ phone })} keyboardType="phone-pad" placeholder="For sending the bill" />
        {bill.type !== 'estimate' ? (
          <Field
            label="Customer GSTIN"
            value={bill.customer.gstin}
            onChangeText={(gstin) => patchCustomer({ gstin: gstin.toUpperCase() })}
            autoCapitalize="characters"
            maxLength={15}
            placeholder="Only for business customers (B2B)"
            error={bill.customer.gstin && !isValidGstin(bill.customer.gstin) ? 'Check this GSTIN' : undefined}
          />
        ) : null}
        <Field label="Address" value={bill.customer.address} onChangeText={(address) => patchCustomer({ address })} placeholder="Optional" multiline />
        {taxed ? (
          <StatePicker
            label="Place of supply"
            value={bill.placeOfSupply}
            onChange={(placeOfSupply) => patch({ placeOfSupply })}
            placeholder="Same as your state"
          />
        ) : null}
        {taxed && totals.interState ? (
          <ThemedText type="caption" themeColor="textSecondary">
            Another state: IGST instead of CGST + SGST.
          </ThemedText>
        ) : null}
      </View>

      <View style={styles.sectionHead}>
        <ThemedText type="subheading">Items</ThemedText>
        {taxed ? <ToggleChip label="Prices include GST" value={bill.taxIncluded} onChange={(taxIncluded) => patch({ taxIncluded })} /> : null}
      </View>

      {bill.lines.map((line, index) => {
        const t = lineTotals(line, bill.taxIncluded, taxed);
        const q = line.name.trim().toLowerCase();
        const suggestions =
          focusLine === index && q.length > 0 ? products.filter((p) => p.name.toLowerCase().includes(q) && p.name.toLowerCase() !== q).slice(0, 4) : [];
        return (
          <Animated.View key={index} entering={FadeIn.duration(Motion.enterMs)} layout={LinearTransition.duration(Motion.change.duration)} style={controlStyles.card}>
            <View style={styles.lineHead}>
              <ThemedText type="caption" themeColor="textSecondary">
                Item {index + 1}
              </ThemedText>
              {bill.lines.length > 1 ? (
                <AnimatedPressable
                  accessibilityLabel={`Remove item ${index + 1}`}
                  onPress={() => patch({ lines: bill.lines.filter((_, i) => i !== index) })}
                  style={styles.iconButton}>
                  <AppIcon name="trash" size={20} color={Colors.light.danger} />
                </AnimatedPressable>
              ) : null}
            </View>
            <TextInput
              value={line.name}
              onChangeText={(name) => patchLine(index, { name })}
              onFocus={() => setFocusLine(index)}
              placeholder="Item or service"
              placeholderTextColor={Colors.light.muted}
              style={controlStyles.input}
            />
            {suggestions.length > 0 ? (
              <View style={styles.suggestions}>
                {suggestions.map((product) => (
                  <AnimatedPressable key={product.id} onPress={() => applyProduct(index, product)} style={styles.suggestion}>
                    <AppIcon name="cube" size={20} color={Colors.light.primaryInk} />
                    <ThemedText type="small" style={styles.flex}>
                      {product.name}
                    </ThemedText>
                    <ThemedText type="smallBold">{rupees(product.price)}</ThemedText>
                  </AnimatedPressable>
                ))}
              </View>
            ) : null}
            <View style={styles.row}>
              <Mini label="Qty" value={shown(line.qty)} onChange={(v) => patchLine(index, { qty: num(v) })} />
              <Mini label={`Rate (₹/${line.unit})`} value={shown(line.rate)} onChange={(v) => patchLine(index, { rate: num(v) })} wide />
              <Mini label="Disc %" value={shown(line.discount)} onChange={(v) => patchLine(index, { discount: Math.min(100, num(v)) })} />
            </View>
            <ChipRow options={UNITS.slice(0, 6)} value={(UNITS.slice(0, 6) as readonly string[]).includes(line.unit) ? line.unit : 'pcs'} onChange={(unit) => patchLine(index, { unit })} />
            {taxed ? (
              <View style={styles.gstRow}>
                <ThemedText type="caption" themeColor="textSecondary">
                  GST
                </ThemedText>
                <ChipRow
                  options={GST_RATES.includes(line.gstRate as (typeof GST_RATES)[number]) ? GST_RATES : [...GST_RATES, line.gstRate]}
                  value={line.gstRate}
                  onChange={(gstRate) => patchLine(index, { gstRate })}
                  format={(rate) => `${rate}%`}
                />
                <TextInput
                  value={GST_RATES.includes(line.gstRate as (typeof GST_RATES)[number]) ? '' : String(line.gstRate)}
                  onChangeText={(v) => patchLine(index, { gstRate: Math.min(100, num(v)) })}
                  placeholder="Other %"
                  placeholderTextColor={Colors.light.muted}
                  keyboardType="decimal-pad"
                  style={[controlStyles.input, styles.otherRate]}
                />
              </View>
            ) : null}
            <View style={styles.row}>
              <Field label="HSN / SAC" value={line.hsn} onChangeText={(hsn) => patchLine(index, { hsn: hsn.replace(/\D/g, '').slice(0, 8) })} keyboardType="number-pad" style={styles.hsn} />
              <View style={styles.amount}>
                <ThemedText type="caption" themeColor="textSecondary">
                  {taxed && t.tax > 0 ? `Tax ${money(t.tax)}` : 'Amount'}
                </ThemedText>
                <ThemedText type="subheading">{rupees(t.amount)}</ThemedText>
              </View>
            </View>
          </Animated.View>
        );
      })}

      <PrimaryButton label="Add another item" icon="add" variant="secondary" onPress={() => patch({ lines: [...bill.lines, { ...EMPTY_LINE, gstRate: bill.lines.at(-1)?.gstRate ?? 18 }] })} />

      <View style={controlStyles.card}>
        <Row label="Taxable value" value={money(totals.taxable)} />
        {taxed && totals.interState ? <Row label="IGST" value={money(totals.igst)} /> : null}
        {taxed && !totals.interState ? (
          <>
            <Row label="CGST" value={money(totals.cgst)} />
            <Row label="SGST" value={money(totals.sgst)} />
          </>
        ) : null}
        {totals.roundOff ? <Row label="Round off" value={money(totals.roundOff)} /> : null}
        <View style={styles.divider} />
        <View style={styles.totalRow}>
          <ThemedText type="subheading">Total</ThemedText>
          <ThemedText type="title">{rupees(totals.total, 0)}</ThemedText>
        </View>
      </View>

      {bill.type !== 'estimate' ? (
        <View style={controlStyles.card}>
          <SettingGroup title="Payment">
            <Segmented<BillStatus>
              options={[
                { value: 'unpaid', label: 'Not paid' },
                { value: 'partial', label: 'Part paid' },
                { value: 'paid', label: 'Paid' },
              ]}
              value={bill.status}
              onChange={(status) => patch({ status })}
            />
          </SettingGroup>
          {bill.status === 'partial' ? (
            <Field label="Amount received (₹)" value={shown(bill.paid)} onChangeText={(v) => patch({ paid: num(v) })} keyboardType="decimal-pad" />
          ) : null}
        </View>
      ) : null}

      <Field label="Note on the bill" value={bill.notes} onChangeText={(notes) => patch({ notes })} placeholder="Delivery, warranty, due date…" multiline />
    </Screen>
  );
}

function Mini({ label, value, onChange, wide }: { label: string; value: string; onChange: (value: string) => void; wide?: boolean }) {
  return (
    <View style={[styles.mini, wide && styles.miniWide]}>
      <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
        {label}
      </ThemedText>
      <TextInput value={value} onChangeText={onChange} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={Colors.light.muted} style={controlStyles.input} />
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.sumRow}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold">{value}</ThemedText>
    </View>
  );
}

function ToggleChip({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <AnimatedPressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={[styles.toggleChip, value && styles.toggleChipOn]}>
      <AppIcon name={value ? 'checkbox' : 'square-outline'} size={18} color={value ? Colors.light.white : Colors.light.text} />
      <ThemedText type="caption" style={value ? styles.onInk : null}>
        {label}
      </ThemedText>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  flex: {
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  footerSave: {
    width: 112,
  },
  setup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  suggestions: {
    marginTop: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.light.border,
    overflow: 'hidden',
  },
  suggestion: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    backgroundColor: Colors.light.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  lineHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: -8,
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mini: {
    flex: 1,
    gap: 4,
  },
  miniWide: {
    flex: 1.5,
  },
  gstRow: {
    gap: 8,
  },
  otherRate: {
    width: 120,
    minHeight: 44,
  },
  hsn: {
    width: 150,
  },
  amount: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    paddingTop: 24,
  },
  sumRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.light.border,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    backgroundColor: Colors.light.surface,
  },
  toggleChipOn: {
    backgroundColor: Colors.light.primaryInk,
    borderColor: Colors.light.primaryInk,
  },
  onInk: {
    color: Colors.light.white,
  },
})
);
