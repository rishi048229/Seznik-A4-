import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Alert } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Field } from '@/components/bill-fields';
import { SettingGroup, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { TemplatePicker } from '@/components/template-picker';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { amountInWords, rupees } from '@/lib/bills/gst';
import { loadBusiness } from '@/lib/bills/store';
import { openPreview } from '@/lib/open-preview';
import { DEFAULT_DEDUCTIONS, DEFAULT_EARNINGS, SLIP_TEMPLATES, currentMonth, monthLabel, salarySlipHtml, shiftMonth } from '@/lib/printables/office';
import { SLIP_OPTIONS } from '@/lib/printables/template-options';
import { useTemplateChoice } from '@/lib/storage/template-choice';

type Row = { label: string; amount: string };

const toRows = (labels: string[]): Row[] => labels.map((label) => ({ label, amount: '' }));
const num = (value: string) => Number(value.replace(/[^\d.]/g, '')) || 0;

export default function SalarySlipScreen() {
  const [company, setCompany] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [month, setMonth] = useState(() => shiftMonth(currentMonth(), -1));
  const [employee, setEmployee] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [designation, setDesignation] = useState('');
  const [department, setDepartment] = useState('');
  const [pan, setPan] = useState('');
  const [bank, setBank] = useState('');
  const [daysPaid, setDaysPaid] = useState('');
  const [earnings, setEarnings] = useState<Row[]>(() => toRows(DEFAULT_EARNINGS));
  const [deductions, setDeductions] = useState<Row[]>(() => toRows(DEFAULT_DEDUCTIONS));
  const [signature, setSignature] = useState<string[]>([]);
  const [useSignature, setUseSignature] = useState(false);
  const [template, setTemplate] = useTemplateChoice('salary-slip', 'classic', SLIP_TEMPLATES);

  useEffect(() => {
    let alive = true;
    void loadBusiness().then((business) => {
      if (!alive) return;
      setCompany((current) => current || business.name);
      setCompanyAddress((current) => current || business.address);
      setSignature(business.signature ?? []);
    });
    return () => {
      alive = false;
    };
  }, []);

  const gross = earnings.reduce((sum, row) => sum + num(row.amount), 0);
  const totalDeductions = deductions.reduce((sum, row) => sum + num(row.amount), 0);
  const net = gross - totalDeductions;

  function print() {
    if (!employee.trim() || !gross) {
      Alert.alert('A few details missing', 'Add the employee name and at least one earning.');
      return;
    }
    if (net < 0) {
      Alert.alert('Check the amounts', 'Deductions are more than the earnings.');
      return;
    }
    openPreview({
      title: `Salary slip · ${employee.trim()} · ${monthLabel(month)}`,
      kind: 'document',
      html: salarySlipHtml({
        company,
        companyAddress,
        month,
        employee,
        employeeId,
        designation,
        department,
        pan,
        bank,
        daysPaid,
        earnings: earnings.map((row) => ({ label: row.label, amount: num(row.amount) })),
        deductions: deductions.map((row) => ({ label: row.label, amount: num(row.amount) })),
        signature: useSignature ? signature : undefined,
        template,
      }),
      preset: { content: 'text' },
    });
  }

  const footer = <PrimaryButton label="Preview & print" icon="print" onPress={print} />;

  return (
    <Screen title="Salary slip" eyebrow="Office forms" subtitle="A monthly pay slip with earnings, deductions and net pay in words." tabBar={false} footer={footer}>
      <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={controlStyles.card}>
        <SettingGroup title="Design" note={template === 'twin' ? 'Two half-page slips on one sheet: one for the employee, one for your file.' : undefined}>
          <TemplatePicker options={SLIP_OPTIONS} value={template} onChange={setTemplate} />
        </SettingGroup>
        <SettingGroup title="Month">
          <View style={styles.month}>
            <AnimatedPressable accessibilityLabel="Previous month" onPress={() => setMonth(shiftMonth(month, -1))} style={styles.monthButton}>
              <AppIcon name="chevron-back" size={22} color={Colors.light.text} />
            </AnimatedPressable>
            <ThemedText type="subheading" style={styles.monthLabel} accessibilityLiveRegion="polite">
              {monthLabel(month)}
            </ThemedText>
            <AnimatedPressable accessibilityLabel="Next month" onPress={() => setMonth(shiftMonth(month, 1))} style={styles.monthButton}>
              <AppIcon name="chevron-forward" size={22} color={Colors.light.text} />
            </AnimatedPressable>
          </View>
        </SettingGroup>
        <Field label="Company name" value={company} onChangeText={setCompany} />
        <Field label="Company address" value={companyAddress} onChangeText={setCompanyAddress} multiline />
      </Animated.View>

      <View style={controlStyles.card}>
        <ThemedText type="subheading">Employee</ThemedText>
        <Field label="Name" value={employee} onChangeText={setEmployee} autoCapitalize="words" />
        <View style={styles.pair}>
          <View style={styles.flex}>
            <Field label="Employee ID" value={employeeId} onChangeText={setEmployeeId} />
          </View>
          <View style={styles.flex}>
            <Field label="Days paid" value={daysPaid} onChangeText={setDaysPaid} keyboardType="number-pad" placeholder="30" />
          </View>
        </View>
        <Field label="Designation" value={designation} onChangeText={setDesignation} />
        <Field label="Department" value={department} onChangeText={setDepartment} />
        <Field label="PAN" value={pan} onChangeText={(value) => setPan(value.toUpperCase())} autoCapitalize="characters" maxLength={10} hint="Optional." />
        <Field label="Bank account" value={bank} onChangeText={setBank} hint="Optional, e.g. SBI ••••4521" />
      </View>

      <MoneyRows title="Earnings" rows={earnings} onChange={setEarnings} total={gross} totalLabel="Gross" />
      <MoneyRows title="Deductions" rows={deductions} onChange={setDeductions} total={totalDeductions} totalLabel="Total deductions" />

      <View style={[controlStyles.card, styles.net]}>
        <View style={styles.netRow}>
          <ThemedText type="subheading">Net pay</ThemedText>
          <ThemedText type="subheading">{rupees(net)}</ThemedText>
        </View>
        <ThemedText type="caption" themeColor="textSecondary">
          {amountInWords(Math.max(0, net))}
        </ThemedText>
        {signature.length ? (
          <ToggleRow title="Print my saved signature" hint="From your bill book business details." icon="create" value={useSignature} onChange={setUseSignature} />
        ) : null}
      </View>
    </Screen>
  );
}

function MoneyRows({ title, rows, onChange, total, totalLabel }: { title: string; rows: Row[]; onChange: (rows: Row[]) => void; total: number; totalLabel: string }) {
  const update = (index: number, patch: Partial<Row>) => onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  return (
    <View style={controlStyles.card}>
      <ThemedText type="subheading">{title}</ThemedText>
      {rows.map((row, index) => (
        <View key={index} style={styles.moneyRow}>
          <TextInput
            value={row.label}
            onChangeText={(label) => update(index, { label })}
            placeholder="Name"
            placeholderTextColor={Colors.light.muted}
            accessibilityLabel={`${title} ${index + 1} name`}
            style={[controlStyles.input, styles.flex]}
          />
          <TextInput
            value={row.amount}
            onChangeText={(amount) => update(index, { amount })}
            keyboardType="decimal-pad"
            placeholder="₹ 0"
            placeholderTextColor={Colors.light.muted}
            accessibilityLabel={`${row.label || title} amount`}
            style={[controlStyles.input, styles.amount]}
          />
          <AnimatedPressable accessibilityLabel={`Remove ${row.label || 'row'}`} onPress={() => onChange(rows.filter((_, i) => i !== index))} style={styles.remove}>
            <AppIcon name="close" size={20} color={Colors.light.text} />
          </AnimatedPressable>
        </View>
      ))}
      {rows.length < 10 ? (
        <PrimaryButton label={`Add ${title.toLowerCase().replace(/s$/, '')}`} icon="add" variant="ghost" onPress={() => onChange([...rows, { label: '', amount: '' }])} />
      ) : null}
      <View style={styles.netRow}>
        <ThemedText type="smallBold">{totalLabel}</ThemedText>
        <ThemedText type="smallBold">{rupees(total)}</ThemedText>
      </View>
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
  pair: { flexDirection: 'row', gap: Spacing.two },
  flex: { flex: 1 },
  moneyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  amount: { width: 110, textAlign: 'right' },
  remove: { width: 40, height: 48, alignItems: 'center', justifyContent: 'center' },
  net: { gap: Spacing.two },
  netRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
})
);
