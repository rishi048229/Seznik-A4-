import { type Href, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Alert, showError, toast } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Badge } from '@/components/bill-fields';
import { Segmented, SettingGroup, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { TemplatePicker } from '@/components/template-picker';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { billTotals, formatDate, money, rupees } from '@/lib/bills/gst';
import { balanceDue, billHtml, billTitle, sendBillOnWhatsApp, sendReminder, saveBillPdf, shareBillPdf, type CopyLabel } from '@/lib/bills/print';
import { receiptHtml, type ReceiptWidth } from '@/lib/bills/receipt-html';
import { EMPTY_PROFILE, deleteBill, getBill, loadBusiness, saveBill, saveBusiness } from '@/lib/bills/store';
import type { Bill, BillTemplate, BusinessProfile } from '@/lib/bills/types';
import { BILL_OPTIONS } from '@/lib/printables/template-options';
import { openPreview } from '@/lib/open-preview';
import { RECEIPT_PAPER } from '@/lib/paper-features';

type CopyChoice = '1' | '2' | '3';

const COPIES: Record<CopyChoice, CopyLabel[]> = {
  '1': ['original'],
  '2': ['original', 'duplicate'],
  '3': ['original', 'duplicate', 'triplicate'],
};

export default function BillScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [bill, setBill] = useState<Bill | null>(null);
  const [profile, setProfile] = useState<BusinessProfile>(EMPTY_PROFILE);
  const [missing, setMissing] = useState(false);
  const [copies, setCopies] = useState<CopyChoice>('1');
  const [withQr, setWithQr] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void Promise.all([getBill(id), loadBusiness()]).then(([found, business]) => {
        if (!alive) return;
        setBill(found);
        setMissing(!found);
        setProfile(business);
      }, (error: unknown) => {
        if (alive) showError('Could not open the bill', error, 'Go back and try again.');
      });
      return () => {
        alive = false;
      };
    }, [id])
  );

  if (!bill) {
    return (
      <Screen title="Bill" eyebrow="Bill book" tabBar={false} backdrop="quiet">
        {missing ? (
          <ThemedText type="small" themeColor="textSecondary">
            This bill was deleted.
          </ThemedText>
        ) : (
          <ActivityIndicator color={Colors.light.primaryInk} />
        )}
      </Screen>
    );
  }

  const current = bill;
  const totals = billTotals(current, profile.state);
  const due = balanceDue(current, totals);
  const estimate = current.type === 'estimate';

  async function task(key: string, work: () => Promise<unknown>) {
    if (busy) return;
    setBusy(key);
    try {
      await work();
    } catch (error) {
      showError('Something went wrong', error, 'Try again.');
    }
    setBusy(null);
  }

  function print() {
    openPreview({
      title: `${current.number} ${current.customer.name}`.trim(),
      kind: 'invoice',
      pageCount: estimate ? 1 : COPIES[copies].length,
      html: billHtml(current, profile, { copies: COPIES[copies], withQr }),
      preset: { content: 'text' },
    });
  }

  function printReceipt(width: ReceiptWidth) {
    openPreview({
      title: `${current.number} receipt`,
      kind: 'invoice',
      pageCount: 1,
      html: receiptHtml(current, profile, { width, withQr }),
      preset: { content: 'text', paper: 'roll', fitRoll: true },
    });
  }

  async function chooseDesign(billTemplate: BillTemplate) {
    const next = { ...profile, billTemplate };
    setProfile(next);
    try {
      await saveBusiness(next);
    } catch (error) {
      setProfile(profile);
      showError('Could not keep this design', error, 'Try again.');
    }
  }

  async function setStatus(status: Bill['status']) {
    const next: Bill = { ...current, status, paid: status === 'paid' ? totals.total : status === 'unpaid' ? 0 : current.paid, };
    try {
      await saveBill(touched(next), false);
      setBill(next);
    } catch (error) {
      showError('Could not update the bill', error, 'Try again.');
    }
  }

  function remove() {
    Alert.alert(`Delete ${current.number}?`, 'The bill is removed from this phone. Bill numbers are not reused.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          void deleteBill(current.id).then(
            () => {
              router.back();
            },
            (error: unknown) => showError('Could not delete the bill', error, 'Try again.')
          ),
      },
    ]);
  }

  const footer = <PrimaryButton label={`Print ${billTitle(current).toLowerCase()}`} icon="print" onPress={print} />;

  return (
    <Screen title={current.number} eyebrow={billTitle(current)} tabBar={false} backdrop="quiet" footer={footer}>
      <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
        {RECEIPT_PAPER ? (
          <SettingGroup title="Print as a receipt (A4 HD)">
            <PrimaryButton label="58 mm receipt" icon="receipt" onPress={() => printReceipt(58)} />
            <PrimaryButton label="80 mm receipt" icon="receipt" onPress={() => printReceipt(80)} />
          </SettingGroup>
        ) : null}
        <View style={controlStyles.card}>
          <View style={styles.headRow}>
            <View style={styles.flex}>
              <ThemedText type="caption" themeColor="textSecondary">
                {formatDate(current.date)}
              </ThemedText>
              <ThemedText type="subheading" numberOfLines={1}>
                {current.customer.name || 'Cash customer'}
              </ThemedText>
              {current.customer.phone ? (
                <ThemedText type="caption" themeColor="textSecondary">
                  {current.customer.phone}
                </ThemedText>
              ) : null}
            </View>
            <View style={styles.amountCol}>
              <ThemedText type="title">{rupees(totals.total, 0)}</ThemedText>
              {estimate ? (
                <Badge label="Estimate" tone="neutral" />
              ) : current.status === 'paid' ? (
                <Badge label="Paid" tone="paid" />
              ) : (
                <Badge label={`Due ${rupees(due, 0)}`} tone="due" />
              )}
            </View>
          </View>
          <View style={styles.divider} />
          {current.lines.map((line, index) => (
            <View key={index} style={styles.lineRow}>
              <ThemedText type="small" style={styles.flex} numberOfLines={1}>
                {line.name}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {line.qty} × {money(line.rate)}
              </ThemedText>
              <ThemedText type="smallBold" style={styles.lineAmount}>
                {money(totals.lines[index]?.amount ?? 0)}
              </ThemedText>
            </View>
          ))}
          {current.type !== 'supply' && totals.tax > 0 ? (
            <ThemedText type="caption" themeColor="textSecondary">
              {totals.interState ? `IGST ${money(totals.igst)}` : `CGST ${money(totals.cgst)} · SGST ${money(totals.sgst)}`}
            </ThemedText>
          ) : null}
        </View>

        <View style={styles.grid}>
          <Action icon="logo-whatsapp" label={busy === 'wa' ? 'Opening…' : 'Send on WhatsApp'} onPress={() => void task('wa', () => sendBillOnWhatsApp(current, profile, withQr))} />
          <Action icon="share-social" label={busy === 'share' ? 'Opening…' : 'Share PDF'} onPress={() => void task('share', () => shareBillPdf(current, profile, withQr))} />
          <Action
            icon="save"
            label={busy === 'save' ? 'Saving…' : 'Save PDF'}
            onPress={() =>
              void task('save', async () => {
                const where = await saveBillPdf(current, profile, withQr);
                if (where) toast({ message: `Saved in ${where}`, tone: 'success' });
              })
            }
          />
          {!estimate && due > 0 && current.customer.phone ? (
            <Action icon="notifications" label="Payment reminder" onPress={() => void task('remind', () => sendReminder(current, profile))} />
          ) : null}
          {!estimate && current.status !== 'paid' ? <Action icon="checkmark-circle" label="Mark as paid" onPress={() => void setStatus('paid')} /> : null}
          {!estimate && current.status === 'paid' ? <Action icon="arrow-undo" label="Mark not paid" onPress={() => void setStatus('unpaid')} /> : null}
          {estimate ? <Action icon="swap-horizontal" label="Make it a bill" onPress={() => router.push(`/bills/edit?convert=${current.id}` as Href)} /> : null}
          <Action icon="create" label="Edit" onPress={() => router.push(`/bills/edit?id=${current.id}` as Href)} />
          <Action icon="copy" label={estimate ? 'Copy as new estimate' : 'Copy as new bill'} onPress={() => router.push(`/bills/edit?copy=${current.id}` as Href)} />
        </View>

        <View style={controlStyles.card}>
          <SettingGroup title="Bill design" note="Used for printing, PDFs and WhatsApp, and kept for your next bills.">
            <TemplatePicker kind="bill" options={BILL_OPTIONS} value={profile.billTemplate ?? 'classic'} onChange={(v) => void chooseDesign(v)} />
          </SettingGroup>
        </View>

        {!estimate ? (
          <View style={controlStyles.card}>
            <SettingGroup title="Copies to print" note="GST rules ask for an original for the buyer; duplicates are for transport and your records.">
              <Segmented
                options={[
                  { value: '1', label: 'Original', hint: 'One copy, for the buyer' },
                  { value: '2', label: '+ Duplicate', hint: 'Two copies: original and duplicate' },
                  { value: '3', label: '+ Triplicate', hint: 'Three copies: original, duplicate and triplicate' },
                ]}
                value={copies}
                onChange={setCopies}
              />
            </SettingGroup>
            {due <= 0 ? null : profile.upiId ? (
              <ToggleRow title="UPI QR on the bill" hint="Customer scans to pay the exact amount" icon="qr-code" value={withQr} onChange={setWithQr} />
            ) : (
              <AnimatedPressable onPress={() => router.push('/bills/business' as Href)} style={styles.hintRow}>
                <AppIcon name="qr-code" size={22} color={Colors.light.primaryInk} />
                <ThemedText type="small" style={styles.flex}>
                  Add your UPI ID to print a pay-by-QR on bills
                </ThemedText>
                <AppIcon name="chevron-forward" size={18} color={Colors.light.text} />
              </AnimatedPressable>
            )}
          </View>
        ) : null}

        <PrimaryButton label="Delete bill" icon="trash" variant="danger" onPress={remove} />
      </Animated.View>
    </Screen>
  );
}

/** Marks a bill as changed now (kept out of render for the React Compiler). */
function touched(bill: Bill): Bill {
  return { ...bill, updatedAt: Date.now() };
}

function Action({ icon, label, onPress }: { icon: AppIconName; label: string; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.action}>
      <AppIcon name={icon} size={24} color={Colors.light.primaryInk} />
      <ThemedText type="smallBold" style={styles.center} numberOfLines={2}>
        {label}
      </ThemedText>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  stack: {
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
  },
  center: {
    textAlign: 'center',
  },
  headRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  amountCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.light.border,
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: -8,
  },
  lineAmount: {
    minWidth: 76,
    textAlign: 'right',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  action: {
    // Three and two 8 dp gaps fit in the 272 dp a 320 dp phone leaves.
    width: '30%',
    flexGrow: 1,
    minHeight: 92,
    borderRadius: 20,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 10,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
  },
})
);
