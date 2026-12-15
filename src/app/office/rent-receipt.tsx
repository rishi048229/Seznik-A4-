import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Alert } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Field } from '@/components/bill-fields';
import { Segmented, SettingGroup, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { TemplatePicker } from '@/components/template-picker';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { rupees } from '@/lib/bills/gst';
import { loadBusiness } from '@/lib/bills/store';
import { openPreview } from '@/lib/open-preview';
import { RENT_TEMPLATES, currentMonth, monthLabel, monthRange, rentReceiptHtml, shiftMonth, type RentReceiptInput } from '@/lib/printables/office';
import { RENT_OPTIONS } from '@/lib/printables/template-options';
import { useTemplateChoice } from '@/lib/storage/template-choice';

type Mode = RentReceiptInput['mode'];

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
  const [template, setTemplate] = useTemplateChoice('rent-receipt', 'classic', RENT_TEMPLATES);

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
  }

  function moveEnd(by: number) {
    const next = shiftMonth(end, by);
    if (next < start) return;
    if (monthRange(start, next).length >= 24 && by > 0) return;
    setEnd(next);
  }

  function print() {
    if (!tenant.trim() || !landlord.trim() || !amount) {
      Alert.alert('A few details missing', 'Add the tenant, the landlord and the monthly rent.');
      return;
    }
    openPreview({
      title: `Rent receipts · ${monthLabel(start)}${months.length > 1 ? ` – ${monthLabel(end)}` : ''}`,
      kind: 'document',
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
    <PrimaryButton
      label={`Preview & print · ${months.length} receipt${months.length === 1 ? '' : 's'}`}
      icon="print"
      onPress={print}
    />
  );

  return (
    <Screen title="Rent receipts" eyebrow="Office forms" subtitle="One receipt for each month, ready for the landlord to sign. Useful for HRA claims." tabBar={false} footer={footer}>
      <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={controlStyles.card}>
        <SettingGroup title="Design">
          <TemplatePicker options={RENT_OPTIONS} value={template} onChange={setTemplate} />
        </SettingGroup>
      </Animated.View>

      <View style={controlStyles.card}>
        <Field label="Tenant name" value={tenant} onChangeText={setTenant} autoCapitalize="words" />
        <Field label="Landlord name" value={landlord} onChangeText={setLandlord} autoCapitalize="words" />
        <Field
          label="Landlord PAN"
          value={landlordPan}
          onChangeText={(value) => setLandlordPan(value.toUpperCase())}
          autoCapitalize="characters"
          maxLength={10}
          hint={yearly > 100000 ? 'Needed for HRA when yearly rent is above ₹1 lakh.' : 'Optional.'}
        />
        <Field label="Rented house address" value={address} onChangeText={setAddress} multiline />
        <Field label="Monthly rent (₹)" value={rent} onChangeText={setRent} keyboardType="decimal-pad" hint={amount ? `${rupees(amount)} a month · ${rupees(yearly)} a year` : undefined} />
      </View>

      <View style={controlStyles.card}>
        <SettingGroup title="From month">
          <MonthPicker value={start} onMove={moveStart} />
        </SettingGroup>
        <SettingGroup title="To month" note={`${months.length} receipt${months.length === 1 ? '' : 's'} on ${pages} page${pages === 1 ? '' : 's'}. Up to 24 months at once.`}>
          <MonthPicker value={end} onMove={moveEnd} />
        </SettingGroup>
        <SettingGroup title="Paid by">
          <Segmented
            options={(['Cash', 'UPI', 'Bank transfer', 'Cheque'] as Mode[]).map((value) => ({ value, label: value === 'Bank transfer' ? 'Bank' : value }))}
            value={mode}
            onChange={setMode}
          />
        </SettingGroup>
      </View>

      <View style={controlStyles.card}>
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
      </View>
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
