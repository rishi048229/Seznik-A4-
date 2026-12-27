import { Alert, confirm } from '@/lib/dialog';
import AsyncStorage from '@/lib/sync/synced-storage';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { ClearFormButton, FormActionBar, FormField, FormJumpBar, FormSection, FormSections } from '@/components/form';
import { EmptyState } from '@/components/empty-state';
import { Segmented, SettingGroup, ToggleRow } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { TemplatePicker } from '@/components/template-picker';
import { loadBusiness } from '@/lib/bills/store';
import { openPreview } from '@/lib/open-preview';
import {
  AGREEMENT_STYLES,
  agreementHtml,
  findAgreementDoc,
  formatDate,
  sampleValues,
  type AgreementDoc,
  type AgreementStyle,
  type DocField,
  type Values,
} from '@/lib/printables/agreements';
import { signatureSvg } from '@/lib/signature-svg';
import { filledCount } from '@/lib/forms/fields';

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

  /** Fills every field with the worked example, to edit in place (asks first if something is typed). */
  async function fillExample() {
    const typed = Object.values(values).some((v) => v.trim());
    if (typed && !(await confirm({ title: 'Replace what you typed?', message: 'Every field gets the example text. You can change any of it after.', confirmLabel: 'Fill example' }))) return;
    setValues(sampleValues(doc));
  }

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
      official: 'legal',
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

  const required = doc.fields.filter((field) => field.required);
  const requiredLeft = required.filter((field) => !(values[field.key] ?? '').trim()).length;
  const footer = (
    <FormActionBar
      summary={required.length ? { label: 'Required', value: requiredLeft ? `${requiredLeft} left` : 'All filled' } : undefined}
      primary={{ label: 'Preview & print', icon: 'print', onPress: print }}
    />
  );
  const sectionId = (title: string) => `s-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  return (
    <Screen title={doc.title} eyebrow="Agreements & letters" subtitle={doc.hint} tabBar={false} footer={footer}>
      <FormSections>
        {doc.sample ? <PrimaryButton label="Fill with an example" icon="sparkles" variant="secondary" onPress={() => void fillExample()} /> : null}
        <FormJumpBar
          items={[
            ...sections.map((section) => ({
              id: sectionId(section.title),
              title: section.title,
              done:
                section.fields.filter((field) => field.required).every((field) => (values[field.key] ?? '').trim() !== '') &&
                section.fields.some((field) => (values[field.key] ?? '').trim() !== ''),
            })),
            { id: 'design', title: 'Design', done: true },
          ]}
        />

        {sections.map((section) => {
          const count = filledCount(section.fields.map((field) => values[field.key]));
          return (
            <FormSection key={section.title} id={sectionId(section.title)} title={section.title} badge={`${count.filled} of ${count.total}`}>
              {section.fields.map((field) => (
                <FieldInput key={field.key} field={field} value={values[field.key] ?? ''} onChange={set(field.key)} />
              ))}
            </FormSection>
          );
        })}

        <FormSection id="design" title="Design" hint="Black and white, ready for A4." icon="color-palette-outline">
          <SettingGroup title="Layout">
            <TemplatePicker
              kind={doc.letter ? 'agreement-letter' : 'agreement'}
              context={doc.id}
              options={AGREEMENT_STYLES.map((s) => ({ value: s.value, label: s.label, hint: s.hint, premium: s.premium, thumb: doc.letter ? s.letterThumb : s.thumb }))}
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
            <ToggleRow title="Print my saved signature" hint="From your bill book business details." icon="create" value={useSignature} onChange={setUseSignature} />
          ) : null}
        </FormSection>
      </FormSections>

      <ClearFormButton what="form" detail="Every field of this document will be emptied." onClear={() => setValues({})} />
    </Screen>
  );
}

function FieldInput({ field, value, onChange }: { field: DocField; value: string; onChange: (value: string) => void }) {
  if (field.type === 'choice' && field.options) {
    const long = field.options.join('').length > 28;
    return (
      <SettingGroup title={field.required ? `${field.label} *` : field.label} note={field.hint ?? 'Tap again to clear.'}>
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
      <FormField
        label={field.label}
        required={field.required}
        value={value}
        onChangeText={onChange}
        kind="date"
        placeholder={`dd/mm/yyyy, e.g. ${TODAY}`}
        keyboardType="numbers-and-punctuation"
        hint={field.hint ?? 'Leave empty to write by hand.'}
        action={value.trim() !== TODAY ? { label: 'Today', onPress: () => onChange(TODAY) } : undefined}
      />
    );
  }
  const isName = field.type !== 'multiline' && field.key.toLowerCase().includes('name');
  return (
    <FormField
      label={field.label}
      required={field.required}
      value={value}
      onChangeText={onChange}
      placeholder={field.placeholder}
      hint={field.hint}
      kind={field.type === 'multiline' ? 'multiline' : field.type === 'phone' ? 'phone' : isName ? 'name' : 'text'}
      keyboardType={field.type === 'number' ? 'decimal-pad' : undefined}
    />
  );
}
