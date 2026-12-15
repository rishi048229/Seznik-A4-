import { Alert } from '@/lib/dialog';
import AsyncStorage from '@/lib/sync/synced-storage';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Field } from '@/components/bill-fields';
import { Chip } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { Segmented, SettingGroup, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { TemplatePicker } from '@/components/template-picker';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Spacing, themedStyles } from '@/constants/theme';
import { loadBusiness } from '@/lib/bills/store';
import { openPreview } from '@/lib/open-preview';
import {
  AGREEMENT_STYLES,
  agreementHtml,
  findAgreementDoc,
  formatDate,
  type AgreementDoc,
  type AgreementStyle,
  type DocField,
  type Values,
} from '@/lib/printables/agreements';
import { signatureSvg } from '@/lib/signature-svg';

type Saved = { values: Values; style: AgreementStyle; stamp: boolean; useSignature: boolean };

const TODAY = formatDate(new Date());

export default function AgreementFormScreen() {
  const { doc: id } = useLocalSearchParams<{ doc: string }>();
  const doc = findAgreementDoc(id);
  if (!doc) {
    return (
      <Screen title="Agreements" tabBar={false}>
        <EmptyState icon="document-text" title="Document not found" message="Go back and pick a document from the list." />
      </Screen>
    );
  }
  return <AgreementForm key={doc.id} doc={doc} />;
}

function AgreementForm({ doc }: { doc: AgreementDoc }) {
  const storageKey = `a4.agreement.${doc.id}.v1`;
  const [values, setValues] = useState<Values>({});
  const [style, setStyle] = useState<AgreementStyle>('classic');
  const [stamp, setStamp] = useState(false);
  const [useSignature, setUseSignature] = useState(false);
  const [signature, setSignature] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (!alive || !raw) return;
        const saved = JSON.parse(raw) as Partial<Saved>;
        if (saved.values) setValues(saved.values);
        if (saved.style && AGREEMENT_STYLES.some((s) => s.value === saved.style)) setStyle(saved.style);
        if (typeof saved.stamp === 'boolean') setStamp(saved.stamp);
        if (typeof saved.useSignature === 'boolean') setUseSignature(saved.useSignature);
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setLoaded(true);
      });
    if (doc.selfSign) {
      void loadBusiness()
        .then((business) => {
          if (alive) setSignature(business.signature ?? []);
        })
        .catch(() => undefined);
    }
    return () => {
      alive = false;
    };
  }, [storageKey, doc.selfSign]);

  useEffect(() => {
    if (!loaded) return;
    const saved: Saved = { values, style, stamp, useSignature };
    void AsyncStorage.setItem(storageKey, JSON.stringify(saved)).catch(() => undefined);
  }, [loaded, storageKey, values, style, stamp, useSignature]);

  const set = (key: string) => (value: string) => setValues((current) => ({ ...current, [key]: value }));

  const sections: { title: string; fields: DocField[] }[] = [];
  for (const field of doc.fields) {
    const existing = sections.find((s) => s.title === field.section);
    if (existing) existing.fields.push(field);
    else sections.push({ title: field.section, fields: [field] });
  }

  function open() {
    const signatureHtml = doc.selfSign && useSignature && signature.length ? signatureSvg(signature, 40) : undefined;
    const name = (values.name ?? values.depName ?? values.tenantName ?? values.empName ?? values.childName ?? values.from ?? '').trim();
    openPreview({
      title: `${doc.title}${name ? ` · ${name}` : ''}`,
      kind: 'document',
      html: agreementHtml(doc, values, { style, stampSpace: doc.stamp && stamp, signatureHtml }),
      preset: { content: 'text' },
    });
  }

  function print() {
    const missing = doc.fields.filter((field) => field.required && !(values[field.key] ?? '').trim()).map((field) => field.label);
    if (missing.length) {
      Alert.alert(
        'Some details are empty',
        `${missing.slice(0, 4).join(', ')}${missing.length > 4 ? ` and ${missing.length - 4} more` : ''}. Empty parts print as lines to fill in by hand.`,
        [
          { text: 'Fill them in', style: 'cancel' },
          { text: 'Print with blanks', onPress: open },
        ]
      );
      return;
    }
    open();
  }

  const footer = <PrimaryButton label="Preview & print" icon="print" onPress={print} />;

  return (
    <Screen title={doc.title} eyebrow="Agreements & letters" subtitle={doc.hint} tabBar={false} footer={footer}>
      <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={controlStyles.card}>
        <SettingGroup title="Design" note="Black and white, ready for A4.">
          <TemplatePicker
            options={AGREEMENT_STYLES.map((s) => ({ value: s.value, label: s.label, hint: s.hint, thumb: doc.letter ? s.letterThumb : s.thumb }))}
            value={style}
            onChange={setStyle}
          />
        </SettingGroup>
        {doc.stamp ? (
          <ToggleRow
            title="Leave space for stamp paper"
            hint="Keeps the top 9 cm of page 1 blank for the e-stamp or stamp paper heading."
            icon="document-text"
            value={stamp}
            onChange={setStamp}
          />
        ) : null}
        {doc.selfSign && signature.length ? (
          <ToggleRow
            title="Print my saved signature"
            hint="From your bill book business details."
            icon="create"
            value={useSignature}
            onChange={setUseSignature}
          />
        ) : null}
      </Animated.View>

      {sections.map((section) => (
        <View key={section.title} style={controlStyles.card}>
          <ThemedText type="subheading">{section.title}</ThemedText>
          {section.fields.map((field) => (
            <FieldInput key={field.key} field={field} value={values[field.key] ?? ''} onChange={set(field.key)} />
          ))}
        </View>
      ))}

      <PrimaryButton
        label="Clear this form"
        icon="trash"
        variant="ghost"
        onPress={() =>
          Alert.alert('Clear the form?', 'Every field of this document will be emptied.', [
            { text: 'Keep', style: 'cancel' },
            { text: 'Clear', style: 'destructive', onPress: () => setValues({}) },
          ])
        }
      />
    </Screen>
  );
}

function FieldInput({ field, value, onChange }: { field: DocField; value: string; onChange: (value: string) => void }) {
  const label = field.required ? `${field.label} *` : field.label;
  if (field.type === 'choice' && field.options) {
    const long = field.options.join('').length > 28;
    return (
      <SettingGroup title={label} note={field.hint ?? 'Tap again to clear.'}>
        <Segmented
          options={field.options.map((option) => ({ value: option, label: option }))}
          value={value}
          onChange={(next) => onChange(next === value ? '' : next)}
          columns={long ? 2 : undefined}
        />
      </SettingGroup>
    );
  }
  if (field.type === 'date') {
    return (
      <View style={styles.dateField}>
        <Field
          label={label}
          value={value}
          onChangeText={onChange}
          placeholder={`dd/mm/yyyy, e.g. ${TODAY}`}
          keyboardType="numbers-and-punctuation"
          hint={field.hint ?? 'Leave empty to write by hand.'}
        />
        {value.trim() !== TODAY ? (
          <View style={styles.today}>
            <Chip label="Today" icon="calendar" onPress={() => onChange(TODAY)} />
          </View>
        ) : null}
      </View>
    );
  }
  return (
    <Field
      label={label}
      value={value}
      onChangeText={onChange}
      placeholder={field.placeholder}
      hint={field.hint}
      multiline={field.type === 'multiline'}
      keyboardType={field.type === 'number' ? 'decimal-pad' : field.type === 'phone' ? 'phone-pad' : 'default'}
      autoCapitalize={field.type === 'multiline' ? 'sentences' : field.key.toLowerCase().includes('name') ? 'words' : 'sentences'}
    />
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  dateField: { gap: Spacing.one },
  today: { flexDirection: 'row' },
})
);
