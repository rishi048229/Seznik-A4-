import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Alert } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ClearFormButton, FieldRow, FormActionBar, FormField, FormJumpBar, FormSection, FormSections, RepeatRows } from '@/components/form';
import { SettingGroup, ToggleRow } from '@/components/print-controls';
import { Screen } from '@/components/screen';
import { TemplatePicker } from '@/components/template-picker';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { amountInWords, rupees } from '@/lib/bills/gst';
import { loadBusiness } from '@/lib/bills/store';
import { anyFilled } from '@/lib/forms/fields';
import { openPreview } from '@/lib/open-preview';
import { DEFAULT_DEDUCTIONS, DEFAULT_EARNINGS, SLIP_TEMPLATES, currentMonth, monthLabel, salarySlipHtml, shiftMonth } from '@/lib/printables/office';
import { SLIP_OPTIONS } from '@/lib/printables/template-options';
import { useTemplateChoice } from '@/lib/storage/template-choice';

type Row = { id: string; label: string; amount: string };

let rowSeq = 0;
const newRow = (label = '', amount = ''): Row => ({ id: `r${++rowSeq}`, label, amount });
const toRows = (labels: string[]): Row[] => labels.map((label) => newRow(label));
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
      official: 'office',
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

  function clearAll() {
    setEmployee('');
    setEmployeeId('');
    setDesignation('');
    setDepartment('');
    setPan('');
    setBank('');
    setDaysPaid('');
    setEarnings(toRows(DEFAULT_EARNINGS));
    setDeductions(toRows(DEFAULT_DEDUCTIONS));
  }

  const footer = <FormActionBar summary={{ label: 'Net pay', value: rupees(net) }} primary={{ label: 'Preview & print', icon: 'print', onPress: print }} />;

  return (
    <Screen title="Salary slip" eyebrow="Office forms" subtitle="A monthly pay slip with earnings, deductions and net pay in words." tabBar={false} footer={footer}>
      <FormSections>
        <FormJumpBar
          items={[
            { id: 'company', title: 'Company', done: anyFilled(company) },
            { id: 'employee', title: 'Employee', done: anyFilled(employee) },
            { id: 'earnings', title: 'Earnings', done: gross > 0 },
            { id: 'deductions', title: 'Deductions', done: totalDeductions > 0 },
            { id: 'net', title: 'Net pay', done: gross > 0 && net >= 0 },
          ]}
        />

        <FormSection id="company" title="Company & month" hint="Filled from your bill book business details." icon="business-outline">
          <SettingGroup title="Design" note={template === 'twin' ? 'Two half-page slips on one sheet: one for the employee, one for your file.' : undefined}>
            <TemplatePicker kind="slip" options={SLIP_OPTIONS} value={template} onChange={setTemplate} />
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
          <FormField label="Company name" value={company} onChangeText={setCompany} kind="name" required />
          <FormField label="Company address" value={companyAddress} onChangeText={setCompanyAddress} kind="multiline" />
        </FormSection>

        <FormSection id="employee" title="Employee" hint="Who this slip is for." icon="person-outline">
          <FormField label="Name" value={employee} onChangeText={setEmployee} kind="name" required placeholder="e.g. Ravi Kumar" />
          <FieldRow>
            <FormField label="Employee ID" value={employeeId} onChangeText={setEmployeeId} placeholder="e.g. E-104" />
            <FormField label="Days paid" value={daysPaid} onChangeText={setDaysPaid} kind="number" placeholder="30" maxLength={2} validate={(value) => (Number(value) > 31 ? 'A month has at most 31 days.' : undefined)} />
          </FieldRow>
          <FieldRow>
            <FormField label="Designation" value={designation} onChangeText={setDesignation} placeholder="e.g. Sales" />
            <FormField label="Department" value={department} onChangeText={setDepartment} placeholder="e.g. Store" />
          </FieldRow>
        </FormSection>

        <FormSection
          id="bank"
          title="PAN & bank"
          hint="Optional. Printed under the employee details."
          icon="card-outline"
          optional={{ addLabel: 'Add PAN and bank account', filled: anyFilled(pan, bank) }}>
          <FormField label="PAN" value={pan} onChangeText={setPan} kind="pan" />
          <FormField label="Bank account" value={bank} onChangeText={setBank} placeholder="e.g. SBI ••••4521" />
        </FormSection>

        <MoneyRows id="earnings" title="Earnings" noun="earning" rows={earnings} onChange={setEarnings} total={gross} totalLabel="Gross" />
        <MoneyRows id="deductions" title="Deductions" noun="deduction" rows={deductions} onChange={setDeductions} total={totalDeductions} totalLabel="Total deductions" />

        <FormSection id="net" title="Net pay" icon="wallet-outline" badge={rupees(net)}>
          <ThemedText type="caption" themeColor={net < 0 ? 'danger' : 'textSecondary'} accessibilityLiveRegion="polite">
            {net < 0 ? 'Deductions are more than the earnings.' : amountInWords(Math.max(0, net))}
          </ThemedText>
          {signature.length ? (
            <ToggleRow title="Print my saved signature" hint="From your bill book business details." icon="create" value={useSignature} onChange={setUseSignature} />
          ) : null}
        </FormSection>
      </FormSections>

      <ClearFormButton what="salary slip" detail="The employee details and amounts will be emptied. The company stays." onClear={clearAll} />
    </Screen>
  );
}

function MoneyRows({
  id,
  title,
  noun,
  rows,
  onChange,
  total,
  totalLabel,
}: {
  id: string;
  title: string;
  noun: string;
  rows: Row[];
  onChange: (rows: Row[]) => void;
  total: number;
  totalLabel: string;
}) {
  return (
    <FormSection id={id} title={title} hint="Leave an amount empty to skip that line." icon="list-outline" badge={`${totalLabel} ${rupees(total)}`}>
      <RepeatRows
        items={rows}
        onChange={onChange}
        keyOf={(row) => row.id}
        make={() => newRow()}
        addLabel={`Add ${noun}`}
        noun={noun}
        max={10}
        compact
        renderRow={(row, index, update) => (
          <FieldRow>
            <FormField label={`${title.replace(/s$/, '')} ${index + 1}`} value={row.label} onChangeText={(label) => update({ label })} placeholder="Name" />
            <FormField label="Amount" value={row.amount} onChangeText={(amount) => update({ amount })} kind="currency" style={styles.amount} />
          </FieldRow>
        )}
      />
    </FormSection>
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
  amount: { flex: 0, width: 130 },
})
);
