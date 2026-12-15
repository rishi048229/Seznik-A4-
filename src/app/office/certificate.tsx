import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Alert } from '@/lib/dialog';
import { ChipRow, Field } from '@/components/bill-fields';
import { SettingGroup, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { TemplatePicker } from '@/components/template-picker';
import { Motion } from '@/constants/motion';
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
  const [template, setTemplate] = useTemplateChoice('certificate', 'classic', CERTIFICATE_TEMPLATES);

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
      html: certificateHtml({ title, recipient, forText, date, issuer, leftSigner, rightSigner, signature: useSignature ? signature : undefined, template }),
      preset: { content: 'text' },
    });
  }

  const footer = <PrimaryButton label="Preview & print" icon="print" onPress={print} />;

  return (
    <Screen title="Certificate" eyebrow="Office forms" subtitle="A landscape certificate on one A4 sheet, in six designs." tabBar={false} footer={footer}>
      <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={controlStyles.card}>
        <SettingGroup title="Design">
          <TemplatePicker options={CERTIFICATE_OPTIONS} value={template} onChange={setTemplate} />
        </SettingGroup>
        <SettingGroup title="Certificate of">
          <ChipRow<string> options={CERTIFICATE_TITLES} value={title} onChange={chooseTitle} />
        </SettingGroup>
        <Field label="Presented to" value={recipient} onChangeText={setRecipient} autoCapitalize="words" placeholder="Priya Sharma" />
        <Field label="For" value={forText} onChangeText={setForText} multiline hint="Finish the sentence, e.g. for successfully completing the Tally course." />
        <Field label="Date" value={date} onChangeText={setDate} />
      </Animated.View>

      <View style={controlStyles.card}>
        <Field label="Issued by" value={issuer} onChangeText={setIssuer} hint="School, company or club name, printed on top." />
        <Field label="Left signature line" value={leftSigner} onChangeText={setLeftSigner} placeholder="Date" hint="e.g. Principal. Leave empty to show the date there." />
        <Field label="Right signature line" value={rightSigner} onChangeText={setRightSigner} placeholder="Signature" hint="e.g. Director" />
        {signature.length ? (
          <ToggleRow title="Print my saved signature" hint="Goes above the right line." icon="create" value={useSignature} onChange={setUseSignature} />
        ) : null}
      </View>
    </Screen>
  );
}
