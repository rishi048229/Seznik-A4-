import { type Href, router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Alert, confirm, showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ChipRow, StatePicker } from '@/components/bill-fields';
import { FieldRow, FormActionBar, FormField, FormJumpBar, FormSection, FormSections, NumberField, NumberInput, RepeatRows } from '@/components/form';
import { Segmented, controlStyles } from '@/components/print-controls';
import { RevealOnMount } from '@/components/reveal';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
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
import { anyFilled } from '@/lib/forms/fields';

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


/** "2026-01-31", and a day that exists. The bill number counter and the sales register both read the year from it. */
function isRealDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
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
  /** The bill as loaded (or last saved), to tell whether there is unsaved work. */
  const [baseline, setBaseline] = useState('');
  const [leaving, setLeaving] = useState(false);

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
      if (!alive) return;
      if (params.id && !source) {
        Alert.alert('Bill not found', 'It may have been deleted on another device. This starts a new bill.');
      }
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
      const fresh = !params.id || !source;
      if (fresh) {
        next.number = next.type === 'estimate' ? await nextEstimateNumber(next.date) : await peekBillNumber(next.date);
        if (!next.placeOfSupply) next.placeOfSupply = business.state;
      }
      if (!alive) return;
      setIsNew(fresh);
      setBill(next);
      setBaseline(JSON.stringify(next));
      setReady(true);
    })().catch((error: unknown) => {
      if (alive) showError('Could not open the bill book', error, 'Go back and try again.');
    });
    return () => {
      alive = false;
    };
  }, [params.id, params.copy, params.type, params.convert]);

  const totals = useMemo(() => billTotals(bill, profile.state), [bill, profile.state]);
  const dirty = ready && !leaving && JSON.stringify(bill) !== baseline;

  // Back (hardware key, gesture or header) with unsaved changes asks first instead of throwing the bill away.
  const allowLeave = usePreventRemove(dirty, ({ repeat }) => {
    void confirm({
      title: 'Discard this bill?',
      message: 'You have changes that are not saved. Leave without saving?',
      confirmLabel: 'Discard',
      cancelLabel: 'Keep editing',
      tone: 'danger',
    }).then((discard) => {
      if (!discard) return;
      setLeaving(true);
      repeat();
    });
  });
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
    try {
      const number = isNew ? (type === 'estimate' ? await nextEstimateNumber(bill.date) : await peekBillNumber(bill.date)) : bill.number;
      patch({ type, number });
    } catch (error) {
      showError('Could not change the bill type', error, 'Try again.');
    }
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
    if (saving) return;
    const lines = bill.lines.filter((line) => line.name.trim() && line.qty > 0);
    if (lines.length === 0) {
      Alert.alert('Add an item', 'A bill needs at least one item with a name and quantity.');
      return;
    }
    if (!isRealDate(bill.date)) {
      Alert.alert('Bill date', 'Write the date as year-month-day, for example 2026-01-31.');
      return;
    }
    if (bill.type !== 'estimate' && bill.customer.gstin && !isValidGstin(bill.customer.gstin)) {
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
      setLeaving(true);
      allowLeave();
      // The bill takes this form's place first; the preview then opens on top of it (Back returns to the bill).
      router.replace(`/bills/${saved.id}` as Href);
      if (then === 'print') {
        openPreview({ title: `${saved.number} ${saved.customer.name}`.trim(), kind: 'invoice', html: billHtml(saved, profile), preset: { content: 'text' } });
      }
    } catch (error) {
      showError('Could not save', error, 'Try again.');
    }
    setSaving(false);
  }

  const footer = (
    <FormActionBar
      summary={{ label: bill.type === 'estimate' ? 'Estimate total' : 'Bill total', value: rupees(totals.total, 0) }}
      secondary={[{ label: 'Save', icon: 'save-outline', disabled: saving || !ready, onPress: () => void save('view') }]}
      primary={{ label: 'Save & print', icon: 'print', busy: saving, busyLabel: 'Saving…', disabled: !ready, onPress: () => void save('print') }}
    />
  );
  const itemsDone = bill.lines.some((line) => line.name.trim() && line.qty > 0);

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

      <FormSections>
        <FormJumpBar
          items={[
            { id: 'bill', title: 'Bill', done: Boolean(bill.number.trim()) },
            { id: 'customer', title: 'Customer', done: anyFilled(bill.customer.name) },
            { id: 'items', title: 'Items', done: itemsDone },
            { id: 'totals', title: 'Totals', done: itemsDone },
            ...(bill.type !== 'estimate' ? [{ id: 'payment', title: 'Payment', done: bill.status !== 'unpaid' }] : []),
          ]}
        />

        <FormSection id="bill" title="Bill" hint="The kind of bill, its number and date." icon="receipt-outline">
          <Segmented
            options={[
              { value: 'tax', label: 'GST', hint: 'Tax invoice' },
              { value: 'supply', label: 'No GST', hint: 'Bill of supply' },
              { value: 'estimate', label: 'Estimate', hint: 'Quotation' },
            ]}
            value={bill.type}
            onChange={(type) => void changeType(type)}
          />
          <FieldRow>
            <FormField
              label={bill.type === 'estimate' ? 'Estimate no.' : 'Bill no.'}
              value={bill.number}
              onChangeText={(number) => patch({ number })}
              autoCapitalize="characters"
              required
            />
            <FormField
              label="Date"
              value={bill.date}
              onChangeText={(date) => patch({ date })}
              placeholder="2026-01-31"
              hint="Year-month-day"
              action={{ label: 'Today', onPress: () => patch({ date: today() }) }}
              validate={(value) => (isRealDate(value) ? undefined : 'Write the date as 2026-01-31.')}
            />
          </FieldRow>
        </FormSection>

        <FormSection id="customer" title="Customer" hint="Start typing to pick a saved customer." icon="person-outline">
          <View>
            <FormField
              label="Name"
              value={bill.customer.name}
              onChangeText={(name) => {
                patchCustomer({ name, id: undefined });
                setCustomerQuery(name);
              }}
              kind="name"
              placeholder="Cash customer"
            />
            {customerMatches.length > 0 ? (
              <RevealOnMount style={styles.suggestions}>
                {customerMatches.map((customer) => (
                  <AnimatedPressable
                    key={customer.id}
                    accessibilityLabel={`Use saved customer ${customer.name}`}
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
              </RevealOnMount>
            ) : null}
          </View>
          <FormField label="WhatsApp / phone" value={bill.customer.phone} onChangeText={(phone) => patchCustomer({ phone })} kind="phone" hint="For sending the bill." />
          {taxed ? (
            <StatePicker label="Place of supply" value={bill.placeOfSupply} onChange={(placeOfSupply) => patch({ placeOfSupply })} placeholder="Same as your state" />
          ) : null}
          {taxed && totals.interState ? (
            <ThemedText type="caption" themeColor="textSecondary">
              Another state: IGST instead of CGST + SGST.
            </ThemedText>
          ) : null}
        </FormSection>

        <FormSection
          id="b2b"
          title="Business customer"
          hint={bill.type === 'estimate' ? 'Address, printed on the estimate.' : 'GSTIN and address, for B2B bills.'}
          icon="business-outline"
          optional={{ addLabel: bill.type === 'estimate' ? 'Add address' : 'Add GSTIN and address', filled: anyFilled(bill.type === 'estimate' ? '' : bill.customer.gstin, bill.customer.address) }}>
          {bill.type !== 'estimate' ? (
            <FormField
              label="Customer GSTIN"
              value={bill.customer.gstin}
              onChangeText={(gstin) => patchCustomer({ gstin })}
              kind="gstin"
              validate={(value) => (isValidGstin(value) ? undefined : 'Check this GSTIN, or leave it empty.')}
            />
          ) : null}
          <FormField label="Address" value={bill.customer.address} onChangeText={(address) => patchCustomer({ address })} kind="multiline" placeholder="Building, street, city" />
        </FormSection>

        <FormSection id="items" title="Items" hint="Type to pick a saved product. Use the arrows to reorder." icon="cube-outline" badge={`${bill.lines.length} item${bill.lines.length === 1 ? '' : 's'}`}>
          {taxed ? <ToggleChip label="Prices include GST" value={bill.taxIncluded} onChange={(taxIncluded) => patch({ taxIncluded })} /> : null}
          <RepeatRows
            items={bill.lines}
            onChange={(lines) => patch({ lines })}
            keyOf={(_, index) => `line-${index}`}
            make={() => ({ ...EMPTY_LINE, gstRate: bill.lines.at(-1)?.gstRate ?? 18 })}
            duplicate={(line) => ({ ...line })}
            addLabel="Add another item"
            noun="item"
            min={1}
            max={60}
            renderRow={(line, index, update) => {
              const t = lineTotals(line, bill.taxIncluded, taxed);
              const q = line.name.trim().toLowerCase();
              const suggestions =
                focusLine === index && q.length > 0 ? products.filter((p) => p.name.toLowerCase().includes(q) && p.name.toLowerCase() !== q).slice(0, 4) : [];
              return (
                <View style={styles.line}>
                  <TextInput
                    value={line.name}
                    onChangeText={(name) => update({ name })}
                    onFocus={() => setFocusLine(index)}
                    placeholder="Item or service"
                    placeholderTextColor={Colors.light.muted}
                    accessibilityLabel={`Item ${index + 1} name`}
                    style={controlStyles.input}
                  />
                  {suggestions.length > 0 ? (
                    <RevealOnMount style={styles.suggestions}>
                      {suggestions.map((product) => (
                        <AnimatedPressable key={product.id} accessibilityLabel={`Use saved product ${product.name}`} onPress={() => applyProduct(index, product)} style={styles.suggestion}>
                          <AppIcon name="cube" size={20} color={Colors.light.primaryInk} />
                          <ThemedText type="small" style={styles.flex}>
                            {product.name}
                          </ThemedText>
                          <ThemedText type="smallBold">{rupees(product.price)}</ThemedText>
                        </AnimatedPressable>
                      ))}
                    </RevealOnMount>
                  ) : null}
                  <View style={styles.row}>
                    <Mini label="Qty" value={line.qty} onChange={(qty) => update({ qty })} />
                    <Mini label={`Rate (₹/${line.unit})`} value={line.rate} onChange={(rate) => update({ rate })} wide />
                    <Mini label="Disc %" value={line.discount} onChange={(discount) => update({ discount })} max={100} />
                  </View>
                  <ChipRow options={UNITS.slice(0, 6)} value={(UNITS.slice(0, 6) as readonly string[]).includes(line.unit) ? line.unit : 'pcs'} onChange={(unit) => update({ unit })} />
                  {taxed ? (
                    <View style={styles.gstRow}>
                      <ThemedText type="caption" themeColor="textSecondary">
                        GST
                      </ThemedText>
                      <ChipRow
                        options={GST_RATES.includes(line.gstRate as (typeof GST_RATES)[number]) ? GST_RATES : [...GST_RATES, line.gstRate]}
                        value={line.gstRate}
                        onChange={(gstRate) => update({ gstRate })}
                        format={(rate) => `${rate}%`}
                      />
                      <NumberInput
                        value={GST_RATES.includes(line.gstRate as (typeof GST_RATES)[number]) ? 0 : line.gstRate}
                        onChange={(gstRate) => update({ gstRate })}
                        max={100}
                        placeholder="Other %"
                        placeholderTextColor={Colors.light.muted}
                        accessibilityLabel={`Item ${index + 1} other GST rate`}
                        style={[controlStyles.input, styles.otherRate]}
                      />
                    </View>
                  ) : null}
                  <View style={styles.row}>
                    <FormField
                      label="HSN / SAC"
                      value={line.hsn}
                      onChangeText={(hsn) => update({ hsn: hsn.slice(0, 8) })}
                      kind="number"
                      maxLength={8}
                      style={styles.hsn}
                    />
                    <View style={styles.amount}>
                      <ThemedText type="caption" themeColor="textSecondary">
                        {taxed && t.tax > 0 ? `Tax ${money(t.tax)}` : 'Amount'}
                      </ThemedText>
                      <ThemedText type="subheading">{rupees(t.amount)}</ThemedText>
                    </View>
                  </View>
                </View>
              );
            }}
          />
        </FormSection>

        <FormSection id="totals" title="Totals" icon="calculator-outline" badge={rupees(totals.total, 0)}>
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
        </FormSection>

        {bill.type !== 'estimate' ? (
          <FormSection id="payment" title="Payment" hint="Marks the bill paid or due in your bill book." icon="wallet-outline">
            <Segmented<BillStatus>
              options={[
                { value: 'unpaid', label: 'Not paid' },
                { value: 'partial', label: 'Part paid' },
                { value: 'paid', label: 'Paid' },
              ]}
              value={bill.status}
              onChange={(status) => patch({ status })}
            />
            {bill.status === 'partial' ? (
              <NumberField
                label="Amount received"
                value={bill.paid}
                onChange={(paid) => patch({ paid })}
                kind="currency"
                validate={() => (bill.paid > totals.total ? 'More than the bill total.' : undefined)}
              />
            ) : null}
          </FormSection>
        ) : null}

        <FormSection id="note" title="Note on the bill" hint="Delivery, warranty, due date…" icon="chatbox-outline" optional={{ addLabel: 'Add a note', filled: anyFilled(bill.notes) }}>
          <FormField label="Note" value={bill.notes} onChangeText={(notes) => patch({ notes })} kind="multiline" placeholder="Delivery, warranty, due date…" />
        </FormSection>
      </FormSections>
    </Screen>
  );
}

function Mini({ label, value, onChange, wide, max }: { label: string; value: number; onChange: (value: number) => void; wide?: boolean; max?: number }) {
  return (
    <View style={[styles.mini, wide && styles.miniWide]}>
      <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
        {label}
      </ThemedText>
      <NumberInput value={value} onChange={onChange} max={max} accessibilityLabel={label} placeholder="0" placeholderTextColor={Colors.light.muted} style={controlStyles.input} />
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
      <AppIcon name={value ? 'checkbox' : 'square-outline'} size={18} color={value ? Colors.light.onPrimary : Colors.light.text} />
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
  line: {
    gap: Spacing.two,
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
    flex: 1,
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
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    backgroundColor: Colors.light.surface,
  },
  toggleChipOn: {
    backgroundColor: Colors.light.primarySolid,
    borderColor: Colors.light.primarySolid,
  },
  onInk: {
    color: Colors.light.onPrimary,
  },
})
);
