import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Alert } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ClearFormButton, FieldRow, FormActionBar, FormField, FormSection } from '@/components/form';
import { Segmented, SettingGroup, ToggleRow } from '@/components/print-controls';
import { Screen } from '@/components/screen';
import { TemplatePicker } from '@/components/template-picker';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { rupees } from '@/lib/bills/gst';
import { loadBusiness } from '@/lib/bills/store';
import { openPreview } from '@/lib/open-preview';
import { RENT_TEMPLATES, currentMonth, monthLabel, monthRange, rentReceiptHtml, shiftMonth, type RentReceiptInput } from '@/lib/printables/office';
import { RENT_OPTIONS } from '@/lib/printables/template-options';
import { useTemplateChoice } from '@/lib/storage/template-choice';

type Mode = RentReceiptInput['mode'];

/** monthRange stops at this many receipts, so the pickers do too. */
const MAX_MONTHS = 24;

/** How many months from one 'YYYY-MM' to another, both counted. */
function monthSpan(from: string, to: string) {
  const [y1, m1] = from.split('-').map(Number);
  const [y2, m2] = to.split('-').map(Number);
  return (y2 - y1) * 12 + (m2 - m1) + 1;
}

export default function RentReceiptScreen() {
  const [tenant, setTenant] = useState('');
  const [landlord, setLandlord] = useState('');
  const [landlordPan, setLandlordPan] = useState('');
  const [address, setAddress] = useState('');
  const [rent, setRent] = useState('');
  const [start, setStart] = useState(currentMonth);
  const [end, setEnd] = useState(currentMonth);
  const [mode, setMode] = useState<Mode>('Cash');
  const [perPage, setPerPage] = useState<'2' | '3'>('3');
  const [stampBox, setStampBox] = useState(true);
  const [signature, setSignature] = useState<string[]>([]);
  const [useSignature, setUseSignature] = useState(false);
  const [template, setTemplate] = useTemplateChoice('rent-receipt', 'classic', RENT_TEMPLATES, RENT_OPTIONS);

  useEffect(() => {
    let alive = true;
    void loadBusiness().then((business) => {
      if (!alive) return;
      setSignature(business.signature ?? []);
    });
    return () => {
      alive = false;
    };
  }, []);

  const amount = Number(rent.replace(/[^\d.]/g, '')) || 0;
  const months = monthRange(start, end);
  const pages = Math.ceil(months.length / Number(perPage));
  const yearly = amount * 12;

  function moveStart(by: number) {
    const next = shiftMonth(start, by);
    setStart(next);
    if (next > end) setEnd(next);
    // Going further back than 24 months: the end moves too, so every month shown is really printed.
    else if (monthSpan(next, end) > MAX_MONTHS) setEnd(shiftMonth(next, MAX_MONTHS - 1));
  }

  function moveEnd(by: number) {
    const next = shiftMonth(end, by);
    setEnd(next);
    // The other end follows, so the arrows always work and every month shown is really printed.
    if (next < start) setStart(next);
    else if (monthSpan(start, next) > MAX_MONTHS) setStart(shiftMonth(next, 1 - MAX_MONTHS));
  }

  function print() {
    if (!tenant.trim() || !landlord.trim() || !amount) {
      Alert.alert('A few details missing', 'Add the tenant, the landlord and the monthly rent.');
      return;
    }
    openPreview({
      title: `Rent receipts · ${monthLabel(start)}${months.length > 1 ? ` – ${monthLabel(end)}` : ''}`,
      kind: 'document',
      official: 'record',
      html: rentReceiptHtml({
        tenant,
        landlord,
        landlordPan,
        address,
        rent: amount,
        start,
        end,
        mode,
        perPage: perPage === '2' ? 2 : 3,
        stampBox,
        signature: useSignature ? signature : undefined,
        template,
      }),
      pageCount: pages,
      preset: { content: 'text' },
    });
  }

  const footer = (
    <FormActionBar
      summary={{ label: `${months.length} receipt${months.length === 1 ? '' : 's'}`, value: rupees(amount * months.length) }}
      primary={{ label: 'Preview & print', icon: 'print', onPress: print }}
    />
  );

  return (
    <Screen title="Rent receipts" eyebrow="Office forms" subtitle="One receipt for each month, ready for the landlord to sign. Useful for HRA claims." tabBar={false} footer={footer}>
      <FormSection id="people" title="Tenant & landlord" hint="Names exactly as on your HRA claim." icon="people-outline">
        <FieldRow>
          <FormField label="Tenant name" value={tenant} onChangeText={setTenant} kind="name" required />
          <FormField label="Landlord name" value={landlord} onChangeText={setLandlord} kind="name" required />
        </FieldRow>
        <FormField
          label="Landlord PAN"
          value={landlordPan}
          onChangeText={setLandlordPan}
          kind="pan"
          required={yearly > 100000}
          hint={yearly > 100000 ? 'Needed for HRA when yearly rent is above ₹1 lakh.' : 'Optional below ₹1 lakh a year.'}
        />
        <FormField label="Rented house address" value={address} onChangeText={setAddress} kind="multiline" placeholder="Flat, building, area, city" />
      </FormSection>

      <FormSection id="rent" title="Rent & months" hint="One receipt is made for every month in the range." icon="calendar-outline">
        <FormField
          label="Monthly rent"
          value={rent}
          onChangeText={setRent}
          kind="currency"
          required
          hint={amount ? `${rupees(amount)} a month · ${rupees(yearly)} a year` : undefined}
        />
        <SettingGroup title="From month">
          <MonthPicker value={start} onMove={moveStart} />
        </SettingGroup>
        <SettingGroup title="To month" note={`${months.length} receipt${months.length === 1 ? '' : 's'} on ${pages} page${pages === 1 ? '' : 's'}. Up to 24 months at once.`}>
          <MonthPicker value={end} onMove={moveEnd} />
        </SettingGroup>
        <SettingGroup title="Paid by">
          <Segmented
            options={(['Cash', 'UPI', 'Bank transfer', 'Cheque'] as Mode[]).map((value) => ({ value, label: value === 'Bank transfer' ? 'Bank' : value }))}
            columns={2}
            value={mode}
            onChange={setMode}
          />
        </SettingGroup>
      </FormSection>

      <FormSection id="page" title="Page & design" icon="color-palette-outline">
        <SettingGroup title="Design">
          <TemplatePicker kind="rent" options={RENT_OPTIONS} value={template} onChange={setTemplate} />
        </SettingGroup>
        <SettingGroup title="Receipts per page">
          <Segmented
            options={[
              { value: '2', label: '2 per page', hint: 'Roomy' },
              { value: '3', label: '3 per page', hint: 'Saves paper' },
            ]}
            value={perPage}
            onChange={setPerPage}
          />
        </SettingGroup>
        <ToggleRow title="Revenue stamp box" hint="Needed when cash rent is above ₹5,000 a month." icon="pricetag" value={stampBox} onChange={setStampBox} />
        {signature.length ? (
          <ToggleRow title="Print my saved signature" hint="From your bill book business details." icon="create" value={useSignature} onChange={setUseSignature} />
        ) : null}
      </FormSection>

      <ClearFormButton
        what="rent receipt"
        onClear={() => {
          setTenant('');
          setLandlord('');
          setLandlordPan('');
          setAddress('');
          setRent('');
        }}
      />
    </Screen>
  );
}

function MonthPicker({ value, onMove }: { value: string; onMove: (by: number) => void }) {
  return (
    <View style={styles.month}>
      <AnimatedPressable accessibilityLabel="Previous month" onPress={() => onMove(-1)} style={styles.monthButton}>
        <AppIcon name="chevron-back" size={22} color={Colors.light.text} />
      </AnimatedPressable>
      <ThemedText type="subheading" style={styles.monthLabel} accessibilityLiveRegion="polite">
        {monthLabel(value)}
      </ThemedText>
      <AnimatedPressable accessibilityLabel="Next month" onPress={() => onMove(1)} style={styles.monthButton}>
        <AppIcon name="chevron-forward" size={22} color={Colors.light.text} />
      </AnimatedPressable>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  month: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  monthLabel: { flex: 1, textAlign: 'center' },
  monthButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.backgroundElement,
  },
})
);
