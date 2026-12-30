import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { FormField, NumberInput } from '@/components/form';
import { Segmented, SettingGroup, Stepper, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { SignaturePad, signatureSvg } from '@/components/signature-pad';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import { formatDate, newSession, type TattooSession } from '@/lib/tattoos/studio';
import {
  DEFAULT_TERMS,
  HEALTH_QUESTIONS,
  aftercareHtml,
  appointmentCardsHtml,
  consentFormHtml,
  estimateHtml,
  type AftercareLanguage,
  type EstimateLine,
} from '@/lib/tattoos/studio-docs';
import { useStudioData } from '@/lib/tattoos/studio-store';

type Doc = 'consent' | 'aftercare' | 'appointment' | 'estimate';

const DOCS: { value: Doc; label: string; hint: string }[] = [
  { value: 'consent', label: 'Consent', hint: 'Release form' },
  { value: 'aftercare', label: 'Aftercare', hint: 'EN / हिंदी' },
  { value: 'appointment', label: 'Appointment', hint: 'Cards' },
  { value: 'estimate', label: 'Estimate', hint: 'Price sheet' },
];


/** Studio papers: consent & release form, aftercare card (English and Hindi), appointment cards, price estimate. */
export default function TattooPapersScreen() {
  const params = useLocalSearchParams<{ session?: string; doc?: string }>();
  const { data } = useStudioData();
  const [doc, setDoc] = useState<Doc>(() => (DOCS.some((d) => d.value === params.doc) ? (params.doc as Doc) : 'consent'));
  const found = params.session ? data.items.find((item) => item.id === params.session) : undefined;
  const session: TattooSession = found ?? newSession();

  // Consent
  const [blank, setBlank] = useState(!params.session);
  const [age, setAge] = useState('');
  const [idProof, setIdProof] = useState('');
  const [emergency, setEmergency] = useState('');
  const [health, setHealth] = useState<(boolean | undefined)[]>(() => HEALTH_QUESTIONS.map(() => undefined));
  const [medication, setMedication] = useState('');
  const [photo, setPhoto] = useState<boolean | null>(null);
  const [strokes, setStrokes] = useState<string[]>([]);
  // Aftercare
  const [language, setLanguage] = useState<AftercareLanguage>('both');
  // Appointment
  const [cards, setCards] = useState(10);
  // Estimate
  const [hours, setHours] = useState(1);
  const [lines, setLines] = useState<EstimateLine[] | null>(null);
  const [terms, setTerms] = useState(DEFAULT_TERMS);
  const [validDays, setValidDays] = useState(30);

  const studio = data.studio;
  const estimateLines: EstimateLine[] = lines ?? [
    { label: 'Design and stencil', amount: 0 },
    session.price || !studio.hourlyRate
      ? { label: 'Tattooing', amount: session.price || 0 }
      : { label: `Tattooing (${hours} ${hours === 1 ? 'hour' : 'hours'} × ₹${studio.hourlyRate})`, amount: hours * studio.hourlyRate },
    { label: 'Touch-up', amount: 0 },
  ];

  function setLine(index: number, patch: Partial<EstimateLine>) {
    setLines(estimateLines.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }

  function print() {
    const who = found?.client ? ` · ${found.client}` : '';
    if (doc === 'consent') {
      const html = consentFormHtml(
        blank
          ? { studio }
          : {
              studio,
              session,
              age,
              idProof,
              emergency,
              health: health.map((answer) => answer === true ? true : answer === false ? false : undefined) as boolean[],
              medication,
              photoConsent: photo,
              clientSignature: strokes.length ? signatureSvg(strokes, 60) : undefined,
            }
      );
      // A signed release is a record the studio keeps: say once that thermal prints fade.
      openPreview({ title: `Consent form${blank ? '' : who}`, kind: 'document', html, official: 'record', preset: { content: 'text' } });
    } else if (doc === 'aftercare') {
      openPreview({ title: 'Aftercare cards', kind: 'document', html: aftercareHtml(studio, language), preset: { content: 'text' } });
    } else if (doc === 'appointment') {
      openPreview({ title: `Appointment cards${who}`, kind: 'document', html: appointmentCardsHtml(studio, found ?? {}, cards), preset: { content: 'text' } });
    } else {
      openPreview({ title: `Estimate${who}`, kind: 'document', html: estimateHtml(studio, session, estimateLines, { validDays, terms }), preset: { content: 'text' } });
    }
  }

  return (
    <Screen
      title="Studio papers"
      eyebrow={found ? `${found.client} · ${formatDate(found.date)}` : 'Tattoo studio'}
      tabBar={false}
      backdrop="flat"
      footer={<PrimaryButton label="Preview & print" icon="print" onPress={print} />}>
      <View style={controlStyles.card}>
        <Segmented options={DOCS} value={doc} onChange={setDoc} columns={2} />
        {!studio.name ? (
          <ThemedText type="caption" themeColor="textSecondary">
            Tip: add your studio name and phone in Clients → Studio, and they print at the top.
          </ThemedText>
        ) : null}
      </View>

      <Animated.View key={doc} entering={FadeIn.duration(200)} style={styles.gap}>
        {doc === 'consent' ? (
          <>
            <View style={controlStyles.card}>
              <ToggleRow title="Blank form" hint="Print it empty and fill it by hand at the counter" icon="document-outline" value={blank} onChange={setBlank} />
            </View>
            {!blank ? (
              <>
                <View style={controlStyles.card}>
                  <ThemedText type="smallBold">
                    {session.client || 'No client picked'} {session.designName ? `· ${session.designName}` : ''}
                  </ThemedText>
                  <View style={styles.row}>
                    <FormField label="Age" value={age} onChangeText={setAge} kind="number" style={styles.flex} />
                    <FormField label="ID proof" value={idProof} onChangeText={setIdProof} placeholder="Aadhaar ••1234" style={styles.grow} />
                  </View>
                  <FormField label="Emergency contact" value={emergency} onChangeText={setEmergency} placeholder="Name, phone" />
                </View>
                <View style={controlStyles.card}>
                  <ThemedText type="subheading">Health</ThemedText>
                  {HEALTH_QUESTIONS.map((question, index) => (
                    <View key={question} style={styles.question}>
                      <ThemedText type="small" style={styles.flex}>
                        {question}
                      </ThemedText>
                      <YesNo
                        value={health[index]}
                        onChange={(answer) => setHealth(health.map((old, i) => (i === index ? answer : old)))}
                      />
                    </View>
                  ))}
                  <FormField label="Medication / details" value={medication} onChangeText={setMedication} kind="multiline" />
                  <View style={styles.question}>
                    <ThemedText type="small" style={styles.flex}>
                      Photos may be used on the studio&apos;s social media
                    </ThemedText>
                    <YesNo value={photo ?? undefined} onChange={(answer) => setPhoto(answer ?? null)} />
                  </View>
                </View>
                <View style={controlStyles.card}>
                  <ThemedText type="subheading">Client signature</ThemedText>
                  <SignaturePad strokes={strokes} onChange={setStrokes} />
                  {strokes.length ? <PrimaryButton label="Clear signature" icon="refresh" variant="ghost" onPress={() => setStrokes([])} /> : null}
                  <ThemedText type="caption" themeColor="textSecondary">
                    The client initials each line of the printed form by hand.
                  </ThemedText>
                </View>
              </>
            ) : null}
          </>
        ) : null}

        {doc === 'aftercare' ? (
          <View style={controlStyles.card}>
            <SettingGroup title="Language" note="Two A5 cards on one A4: cut across the middle. “Both” prints one English and one Hindi card.">
              <Segmented
                options={[
                  { value: 'en', label: 'English' },
                  { value: 'hi', label: 'हिंदी' },
                  { value: 'both', label: 'Both' },
                ]}
                value={language}
                onChange={setLanguage}
              />
            </SettingGroup>
          </View>
        ) : null}

        {doc === 'appointment' ? (
          <View style={controlStyles.card}>
            <SettingGroup title="Cards on the sheet" note={found ? `Filled for ${found.client}. Cut along the dashed lines.` : 'Blank cards to fill in by hand. Open a session to fill them in.'}>
              <Stepper label="Cards" value={cards} min={1} max={10} onChange={setCards} />
            </SettingGroup>
          </View>
        ) : null}

        {doc === 'estimate' ? (
          <>
            <View style={controlStyles.card}>
              {studio.hourlyRate && !session.price && lines === null ? (
                <SettingGroup title="Hours" note={`At your rate of ₹${studio.hourlyRate} an hour. You can still change every line below.`}>
                  <Stepper label="Hours" value={hours} min={0.5} max={40} step={0.5} onChange={setHours} />
                </SettingGroup>
              ) : null}
              <ThemedText type="subheading">Lines</ThemedText>
              {estimateLines.map((line, index) => (
                <View key={index} style={styles.row}>
                  <TextInput
                    value={line.label}
                    onChangeText={(label) => setLine(index, { label })}
                    accessibilityLabel={`Item ${index + 1}`}
                    placeholder="Item"
                    placeholderTextColor={Colors.light.textSecondary}
                    style={[controlStyles.input, styles.grow]}
                  />
                  <NumberInput
                    value={line.amount}
                    onChange={(amount) => setLine(index, { amount })}
                    accessibilityLabel={`Amount ${index + 1}`}
                    placeholder="₹"
                    placeholderTextColor={Colors.light.textSecondary}
                    style={[controlStyles.input, styles.amount]}
                  />
                </View>
              ))}
              <PrimaryButton label="Add a line" icon="add" variant="ghost" onPress={() => setLines([...estimateLines, { label: '', amount: 0 }])} />
            </View>
            <View style={controlStyles.card}>
              <SettingGroup title="Valid for (days)">
                <Stepper label="Days" value={validDays} min={7} max={90} step={7} onChange={setValidDays} />
              </SettingGroup>
              <FormField label="Terms (one per line)" value={terms} onChangeText={setTerms} kind="multiline" />
            </View>
          </>
        ) : null}
      </Animated.View>
    </Screen>
  );
}

function YesNo({ value, onChange }: { value: boolean | undefined; onChange: (value: boolean | undefined) => void }) {
  return (
    <View style={styles.yesNo}>
      {([true, false] as const).map((answer) => (
        <AnimatedPressable
          key={String(answer)}
          accessibilityLabel={answer ? 'Yes' : 'No'}
          accessibilityState={{ selected: value === answer }}
          onPress={() => onChange(value === answer ? undefined : answer)}
          style={[styles.yn, value === answer && (answer ? styles.ynYes : styles.ynNo)]}>
          <ThemedText type="smallBold" style={value === answer ? styles.ynTextOn : undefined}>
            {answer ? 'Yes' : 'No'}
          </ThemedText>
        </AnimatedPressable>
      ))}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    gap: { gap: Spacing.three },
    flex: { flex: 1 },
    grow: { flex: 2 },
    amount: { width: 110 },
    row: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
    question: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 48 },
    yesNo: { flexDirection: 'row', gap: 6 },
    yn: {
      minWidth: 52,
      minHeight: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: Colors.light.borderStrong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    ynYes: { backgroundColor: '#C2412A', borderColor: '#C2412A' },
    ynNo: { backgroundColor: Colors.light.primarySolid, borderColor: Colors.light.primarySolid },
    ynTextOn: { color: Colors.light.onPrimary },
  })
);
