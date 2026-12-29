import { useEffect, useState } from 'react';

import { Alert } from '@/lib/dialog';
import { ChipRow } from '@/components/bill-fields';
import { ClearFormButton, FieldRow, FormActionBar, FormField, FormSection } from '@/components/form';
import { SettingGroup, ToggleRow } from '@/components/print-controls';
import { Screen } from '@/components/screen';
import { TemplatePicker } from '@/components/template-picker';
import { formatDate, today } from '@/lib/bills/gst';
import { loadBusiness } from '@/lib/bills/store';
import { openPreview } from '@/lib/open-preview';
import { CERTIFICATE_TEMPLATES, CERTIFICATE_TITLES, certificateHtml } from '@/lib/printables/office';
import { CERTIFICATE_OPTIONS } from '@/lib/printables/template-options';
import { useTemplateChoice } from '@/lib/storage/template-choice';

const FOR_TEXT: Record<string, string> = {
  Appreciation: 'in recognition of outstanding dedication and valuable contribution.',
  Participation: 'for taking part in ',
  Achievement: 'for securing ',
  Completion: 'for successfully completing ',
  Excellence: 'for excellent performance in ',
  Merit: 'for meritorious performance in ',
};

function todayLabel() {
  return formatDate(today());
}

export default function CertificateScreen() {
  const [title, setTitle] = useState<string>('Appreciation');
  const [recipient, setRecipient] = useState('');
  const [forText, setForText] = useState(FOR_TEXT.Appreciation);
  const [date, setDate] = useState(todayLabel);
  const [issuer, setIssuer] = useState('');
  const [leftSigner, setLeftSigner] = useState('');
  const [rightSigner, setRightSigner] = useState('');
  const [signature, setSignature] = useState<string[]>([]);
  const [useSignature, setUseSignature] = useState(false);
  const [template, setTemplate] = useTemplateChoice('certificate', 'classic', CERTIFICATE_TEMPLATES, CERTIFICATE_OPTIONS);

  useEffect(() => {
    let alive = true;
    void loadBusiness().then((business) => {
      if (!alive) return;
      setIssuer((current) => current || business.name);
      setSignature(business.signature ?? []);
    });
    return () => {
      alive = false;
    };
  }, []);

  function chooseTitle(next: string) {
    // Swap in the new starter text only if the old one was never edited.
    if (!forText.trim() || forText === FOR_TEXT[title]) setForText(FOR_TEXT[next] ?? '');
    setTitle(next);
  }

  function print() {
    if (!recipient.trim()) {
      Alert.alert('Who is it for?', 'Add the name of the person receiving the certificate.');
      return;
    }
    openPreview({
      title: `Certificate · ${recipient.trim()}`,
      kind: 'document',
      official: 'certificate',
      html: certificateHtml({ title, recipient, forText, date, issuer, leftSigner, rightSigner, signature: useSignature ? signature : undefined, template }),
      preset: { content: 'text' },
    });
  }

  const footer = <FormActionBar primary={{ label: 'Preview & print', icon: 'print', onPress: print }} />;

  return (
    <Screen title="Certificate" eyebrow="Office forms" subtitle="A landscape certificate on one A4 sheet, in eight designs." tabBar={false} footer={footer}>
      <FormSection id="kind" title="Certificate" hint="Pick the kind; the wording below follows it." icon="ribbon-outline">
        <SettingGroup title="Certificate of">
          <ChipRow<string> options={CERTIFICATE_TITLES} value={title} onChange={chooseTitle} />
        </SettingGroup>
        <SettingGroup title="Design">
          <TemplatePicker kind="certificate" options={CERTIFICATE_OPTIONS} value={template} onChange={setTemplate} />
        </SettingGroup>
      </FormSection>

      <FormSection id="who" title="Recipient" hint="Who it is for, and why." icon="person-outline">
        <FormField label="Presented to" value={recipient} onChangeText={setRecipient} kind="name" required placeholder="e.g. Priya Sharma" />
        <FormField label="For" value={forText} onChangeText={setForText} kind="multiline" hint="Finish the sentence, e.g. for successfully completing the Tally course." />
        <FormField label="Date" value={date} onChangeText={setDate} kind="date" action={{ label: 'Today', onPress: () => setDate(todayLabel()) }} />
      </FormSection>

      <FormSection id="issuer" title="Issued by & signatures" hint="Printed on top and under the signature lines." icon="business-outline">
        <FormField label="Issued by" value={issuer} onChangeText={setIssuer} kind="name" hint="School, company or club name." />
        <FieldRow>
          <FormField label="Left signature line" value={leftSigner} onChangeText={setLeftSigner} placeholder="Date" hint="Empty shows the date." />
          <FormField label="Right signature line" value={rightSigner} onChangeText={setRightSigner} placeholder="Signature" hint="e.g. Director" />
        </FieldRow>
        {signature.length ? (
          <ToggleRow title="Print my saved signature" hint="Goes above the right line." icon="create" value={useSignature} onChange={setUseSignature} />
        ) : null}
      </FormSection>

      <ClearFormButton
        what="certificate"
        detail="The recipient and wording will be emptied. The issuer stays."
        onClear={() => {
          setRecipient('');
          setForText(FOR_TEXT[title] ?? '');
          setDate(todayLabel());
          setLeftSigner('');
          setRightSigner('');
        }}
      />
    </Screen>
  );
}
