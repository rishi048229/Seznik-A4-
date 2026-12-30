import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Alert, showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Badge, ChipRow, Field } from '@/components/bill-fields';
import { BillList } from '@/components/bills/bill-list';
import { Segmented, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles, byScheme } from '@/constants/theme';
import { GST_RATES, billTotals, financialYear, formatDate, gstinState, isValidGstin, rupees, stateName, today } from '@/lib/bills/gst';
import { balanceDue, salesRegisterXlsx } from '@/lib/bills/print';
import {
  EMPTY_PROFILE,
  deleteCustomer,
  deleteProduct,
  isBusinessReady,
  loadBills,
  loadBusiness,
  loadCustomers,
  loadProducts,
  newId,
  saveCustomer,
  saveProduct,
} from '@/lib/bills/store';
import type { Bill, BusinessProfile, Customer, Product } from '@/lib/bills/types';
import { saveToPhone } from '@/lib/extract/save';

type Tab = 'bills' | 'customers' | 'items';
type Filter = 'all' | 'due' | 'paid' | 'estimates';

export default function BillBookScreen() {
  const [tab, setTab] = useState<Tab>('bills');
  const [bills, setBills] = useState<Bill[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [profile, setProfile] = useState<BusinessProfile>(EMPTY_PROFILE);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(() => {
    void Promise.all([loadBills(), loadCustomers(), loadProducts(), loadBusiness()]).then(([b, c, p, profileSaved]) => {
      setBills(b);
      setCustomers(c);
      setProducts(p);
      setProfile(profileSaved);
      setLoaded(true);
    }, (error: unknown) => showError('Could not open the bill book', error, 'Go back and try again.'));
  }, []);

  useFocusEffect(reload);

  // The phone's own date: toISOString() is UTC, still last month until 5:30 am on the 1st in India.
  const month = today().slice(0, 7);
  const sales = bills.filter((b) => b.type !== 'estimate');
  const monthTotal = sales.filter((b) => b.date.startsWith(month)).reduce((sum, b) => sum + billTotals(b, profile.state).total, 0);
  const dueTotal = sales.reduce((sum, b) => sum + balanceDue(b, billTotals(b, profile.state)), 0);

  const shown = bills.filter((b) => {
    if (filter === 'estimates') return b.type === 'estimate';
    if (filter === 'paid') return b.type !== 'estimate' && b.status === 'paid';
    if (filter === 'due') return b.type !== 'estimate' && b.status !== 'paid';
    return true;
  });

  async function exportRegister() {
    const fy = financialYear();
    const inYear = sales.filter((b) => financialYear(b.date) === fy);
    if (inYear.length === 0) {
      Alert.alert('No bills yet', 'Make a bill first; the register lists this financial year’s bills.');
      return;
    }
    try {
      const ok = await saveToPhone(`Sales register ${fy}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', salesRegisterXlsx(inYear, profile));
      if (ok) Alert.alert('Saved', `Sales register FY ${fy} with ${inYear.length} ${inYear.length === 1 ? 'bill' : 'bills'} is in ${ok}. Send it to your accountant for GST returns.`);
    } catch (error) {
      showError('Could not save', error, 'Try another folder.');
    }
  }

  const footer =
    tab === 'bills' ? (
      <View style={styles.footer}>
        <PrimaryButton label="Estimate" icon="document-text" variant="secondary" compact onPress={() => router.push('/bills/edit?type=estimate' as Href)} style={styles.footerSmall} />
        <PrimaryButton label="New bill" compact icon="add" onPress={() => router.push('/bills/edit' as Href)} style={styles.flex} />
      </View>
    ) : null;

  return (
    <Screen
      title="Bill book"
      eyebrow="GST billing"
      tabBar={false}
      backdrop="quiet"
      footer={footer}
      headerRight={
        <AnimatedPressable accessibilityLabel="Business details" onPress={() => router.push('/bills/business' as Href)} style={styles.headerButton}>
          <AppIcon name="storefront" size={22} color={Colors.light.text} />
        </AnimatedPressable>
      }>
      {loaded && !isBusinessReady(profile) ? (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)}>
          <AnimatedPressable onPress={() => router.push('/bills/business' as Href)} style={[controlStyles.card, styles.setup]}>
            <AppIcon name="storefront" size={28} color={Colors.light.primaryInk} />
            <View style={styles.flex}>
              <ThemedText type="smallBold">Set up your business (1 minute)</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                Name, GSTIN, UPI ID and signature for your bills
              </ThemedText>
            </View>
            <AppIcon name="chevron-forward" size={20} color={Colors.light.text} />
          </AnimatedPressable>
        </Animated.View>
      ) : null}

      <View style={styles.stats}>
        <Stat label="This month" value={rupees(monthTotal, 0)} />
        <Stat label="To collect" value={rupees(dueTotal, 0)} warn={dueTotal > 0} />
        <Stat label="Bills" value={String(sales.length)} />
      </View>

      <Segmented
        options={[
          { value: 'bills', label: 'Bills', icon: 'receipt' },
          { value: 'customers', label: 'Customers', icon: 'people' },
          { value: 'items', label: 'Items', icon: 'cube' },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'bills' ? (
        <>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by name, number or phone"
            placeholderTextColor={Colors.light.muted}
            style={controlStyles.input}
          />
          <ChipRow<Filter>
            options={['all', 'due', 'paid', 'estimates']}
            value={filter}
            onChange={setFilter}
            format={(f) => ({ all: 'All', due: 'Due', paid: 'Paid', estimates: 'Estimates' })[f]}
          />
          <BillList
            bills={shown}
            businessState={profile.state}
            query={query}
            renderRow={(bill) => <BillRow key={bill.id} bill={bill} businessState={profile.state} />}
            empty={
              loaded ? (
                <View style={styles.empty}>
                  <AppIcon name="receipt" size={40} color={Colors.light.muted} />
                  <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
                    {bills.length === 0 ? 'Your bills will show here. Tap New bill to make the first one.' : 'No bills match.'}
                  </ThemedText>
                </View>
              ) : null
            }
          />
          {sales.length > 0 ? (
            <PrimaryButton label="Sales register for your CA (Excel)" icon="download" variant="ghost" onPress={() => void exportRegister()} />
          ) : null}
        </>
      ) : null}

      {tab === 'customers' ? <Customers list={customers} onChange={reload} /> : null}
      {tab === 'items' ? <Items list={products} onChange={reload} /> : null}
    </Screen>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <View style={styles.stat}>
      <ThemedText type="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="subheading" numberOfLines={1} adjustsFontSizeToFit style={warn ? styles.warn : null}>
        {value}
      </ThemedText>
    </View>
  );
}

function BillRow({ bill, businessState }: { bill: Bill; businessState: string }) {
  const totals = billTotals(bill, businessState);
  const due = balanceDue(bill, totals);
  return (
    <AnimatedPressable onPress={() => router.push(`/bills/${bill.id}` as Href)} style={styles.billRow}>
      <View style={styles.flex}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {bill.customer.name || 'Cash customer'}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {bill.number} · {formatDate(bill.date)}
        </ThemedText>
      </View>
      <View style={styles.rowEnd}>
        <ThemedText type="smallBold">{rupees(totals.total, 0)}</ThemedText>
        {bill.type === 'estimate' ? (
          <Badge label="Estimate" tone="neutral" />
        ) : due > 0 ? (
          <Badge label={bill.status === 'partial' ? 'Part paid' : 'Due'} tone="due" />
        ) : (
          <Badge label="Paid" tone="paid" />
        )}
      </View>
    </AnimatedPressable>
  );
}

function Customers({ list, onChange }: { list: Customer[]; onChange: () => void }) {
  const [editing, setEditing] = useState<Customer | null>(null);

  if (editing) {
    const gstinBad = Boolean(editing.gstin) && !isValidGstin(editing.gstin);
    return (
      <View style={controlStyles.card}>
        <Field label="Name" value={editing.name} onChangeText={(name) => setEditing({ ...editing, name })} kind="name" required />
        <Field label="Phone" value={editing.phone} onChangeText={(phone) => setEditing({ ...editing, phone })} kind="phone" />
        <Field
          label="GSTIN"
          value={editing.gstin}
          onChangeText={(gstin) => setEditing({ ...editing, gstin, state: gstinState(gstin) || editing.state })}
          kind="gstin"
          error={gstinBad ? 'Check this GSTIN' : undefined}
        />
        <Field label="Address" value={editing.address} onChangeText={(address) => setEditing({ ...editing, address })} multiline />
        <View style={styles.footer}>
          <PrimaryButton label="Cancel" compact variant="ghost" onPress={() => setEditing(null)} style={styles.flex} />
          <PrimaryButton
            label="Save"
            icon="checkmark"
            disabled={!editing.name.trim() || gstinBad}
            onPress={() =>
              void saveCustomer(editing).then(
                () => {
                  setEditing(null);
                  onChange();
                },
                (error: unknown) => showError('Could not save the customer', error, 'Try again.')
              )
            }
            style={styles.flex}
          />
        </View>
      </View>
    );
  }

  return (
    <>
      <PrimaryButton
        label="Add customer"
        icon="person-add"
        variant="secondary"
        onPress={() => setEditing({ id: newId('c'), name: '', phone: '', gstin: '', address: '', state: '' })}
      />
      {list.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          Customers are saved here automatically when you make a bill.
        </ThemedText>
      ) : null}
      {list.map((customer) => (
        <AnimatedPressable key={customer.id} onPress={() => setEditing(customer)} style={styles.billRow}>
          <AppIcon name="person-circle" size={28} color={Colors.light.primaryInk} />
          <View style={styles.flex}>
            <ThemedText type="smallBold">{customer.name}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {[customer.phone, customer.gstin, stateName(customer.state)].filter(Boolean).join(' · ') || 'No details'}
            </ThemedText>
          </View>
          <AnimatedPressable
            accessibilityLabel={`Delete ${customer.name}`}
            onPress={() =>
              Alert.alert(`Delete ${customer.name}?`, 'Old bills keep their details.', [
                { text: 'Keep', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => void deleteCustomer(customer.id).then(onChange, (error: unknown) => showError('Could not delete', error, 'Try again.')) },
              ])
            }
            style={styles.headerButton}>
            <AppIcon name="trash" size={18} color={Colors.light.danger} />
          </AnimatedPressable>
        </AnimatedPressable>
      ))}
    </>
  );
}

function Items({ list, onChange }: { list: Product[]; onChange: () => void }) {
  const [editing, setEditing] = useState<Product | null>(null);
  const [priceText, setPriceText] = useState('');
  const [mrpText, setMrpText] = useState('');

  function open(product: Product) {
    setEditing(product);
    setPriceText(product.price ? String(product.price) : '');
    setMrpText(product.mrp ? String(product.mrp) : '');
  }

  if (editing) {
    return (
      <View style={controlStyles.card}>
        <Field label="Item name" value={editing.name} onChangeText={(name) => setEditing({ ...editing, name })} required />
        <View style={styles.footer}>
          <View style={styles.flex}>
            <Field label="Price" value={priceText} onChangeText={setPriceText} kind="currency" />
          </View>
          <View style={styles.flex}>
            <Field label="MRP" value={mrpText} onChangeText={setMrpText} kind="currency" hint="For price tags" />
          </View>
        </View>
        <View style={styles.footer}>
          <View style={styles.flex}>
            <Field label="HSN / SAC" value={editing.hsn} onChangeText={(hsn) => setEditing({ ...editing, hsn: hsn.replace(/\D/g, '').slice(0, 8) })} keyboardType="number-pad" />
          </View>
          <View style={styles.flex}>
            <Field label="Unit" value={editing.unit} onChangeText={(unit) => setEditing({ ...editing, unit })} />
          </View>
        </View>
        <ThemedText type="smallBold">GST</ThemedText>
        <ChipRow options={GST_RATES} value={editing.gstRate as (typeof GST_RATES)[number]} onChange={(gstRate) => setEditing({ ...editing, gstRate })} format={(r) => `${r}%`} />
        <View style={styles.footer}>
          <PrimaryButton label="Cancel" compact variant="ghost" onPress={() => setEditing(null)} style={styles.flex} />
          <PrimaryButton
            label="Save"
            icon="checkmark"
            disabled={!editing.name.trim()}
            onPress={() =>
              void saveProduct({ ...editing, price: Number(priceText) || 0, mrp: Number(mrpText) || undefined }).then(
                () => {
                  setEditing(null);
                  onChange();
                },
                (error: unknown) => showError('Could not save the item', error, 'Try again.')
              )
            }
            style={styles.flex}
          />
        </View>
      </View>
    );
  }

  return (
    <>
      <PrimaryButton
        label="Add item"
        icon="add"
        variant="secondary"
        onPress={() => open({ id: newId('p'), name: '', hsn: '', unit: 'pcs', price: 0, gstRate: 18, taxIncluded: false })}
      />
      {list.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          Items are saved automatically from your bills. They also fill your shop price tags.
        </ThemedText>
      ) : null}
      {list.map((product) => (
        <AnimatedPressable key={product.id} onPress={() => open(product)} style={styles.billRow}>
          <AppIcon name="cube" size={24} color={Colors.light.primaryInk} />
          <View style={styles.flex}>
            <ThemedText type="smallBold">{product.name}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {[product.hsn && `HSN ${product.hsn}`, `GST ${product.gstRate}%`, product.unit].filter(Boolean).join(' · ')}
            </ThemedText>
          </View>
          <ThemedText type="smallBold">{rupees(product.price)}</ThemedText>
          <AnimatedPressable
            accessibilityLabel={`Delete ${product.name}`}
            onPress={() =>
              Alert.alert(`Delete ${product.name}?`, undefined, [
                { text: 'Keep', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => void deleteProduct(product.id).then(onChange, (error: unknown) => showError('Could not delete', error, 'Try again.')) },
              ])
            }
            style={styles.headerButton}>
            <AppIcon name="trash" size={18} color={Colors.light.danger} />
          </AnimatedPressable>
        </AnimatedPressable>
      ))}
    </>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  footerSmall: {
    flexShrink: 1,
    minWidth: 120,
  },
  headerButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stats: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  stat: {
    flex: 1,
    backgroundColor: Colors.light.surface,
    borderRadius: 18,
    padding: 12,
    gap: 2,
    boxShadow: Glass.shadow,
  },
  warn: {
    color: byScheme('#9A2F1A', '#FF8A70'),
  },
  empty: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.four,
  },
  billRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  rowEnd: {
    alignItems: 'flex-end',
    gap: 4,
  },
})
);
