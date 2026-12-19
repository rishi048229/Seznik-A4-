import { Alert } from '@/lib/dialog';
import AsyncStorage from '@/lib/sync/synced-storage';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ClearFormButton, FieldRow, FormActionBar, FormField, FormJumpBar, FormSection, FormSections } from '@/components/form';
import { Segmented, SettingGroup, ToggleRow } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { TemplatePicker, type TemplateOption } from '@/components/template-picker';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import {
  BIODATA_LABELS,
  BIODATA_SECTIONS,
  EMPTY_BIODATA,
  marriageBiodataHtml,
  type BiodataData,
  type BiodataLanguage,
  type BiodataTemplate,
} from '@/lib/printables/biodata';
import { pickPhotos, toDataUri } from '@/lib/printables/image-data';
import { type FieldKind, anyFilled, filledCount } from '@/lib/forms/fields';

const KEY = 'a4.biodata.v1';
const DEFAULT_HEADER = EMPTY_BIODATA.header;

type Saved = { data: BiodataData; template: BiodataTemplate; language: BiodataLanguage; photo: { uri: string; mimeType?: string } | null };

const HINTS: Partial<Record<keyof BiodataData, string>> = {
  dob: 'e.g. 14 March 1998',
  birthTime: 'e.g. 6:45 AM',
  height: `e.g. 5' 6"`,
  income: 'e.g. ₹8 lakh per year',
  brothers: 'e.g. 1 elder, married',
  about: 'A few lines about yourself and the partner you hope for.',
};

const KINDS: Partial<Record<keyof BiodataData, FieldKind>> = { phone: 'phone', email: 'email', address: 'multiline', name: 'name', fatherName: 'name', motherName: 'name' };

/** The personal fields everyone fills; the rest of "Personal details" is the optional horoscope part. */
const HOROSCOPE: BiodataField[] = ['birthTime', 'birthPlace', 'gotra', 'rashi', 'nakshatra', 'manglik'];
/** Short fields that sit two to a row. */
const PAIRS: [BiodataField, BiodataField][] = [
  ['dob', 'height'],
  ['complexion', 'religion'],
  ['birthTime', 'birthPlace'],
  ['gotra', 'rashi'],
  ['nakshatra', 'manglik'],
  ['education', 'occupation'],
  ['company', 'income'],
  ['fatherName', 'fatherOccupation'],
  ['motherName', 'motherOccupation'],
  ['brothers', 'sisters'],
];
const PAIR_OF = new Map(PAIRS.flatMap(([a, b]) => [[a, b] as const, [b, a] as const]));

type Part = { id: string; title: string; hint?: string; fields: BiodataField[]; optional?: string };
type BiodataField = (typeof BIODATA_SECTIONS)[number]['fields'][number];

/** The form's parts: the printed sections, with horoscope details split out so they can be skipped. */
const PARTS: Part[] = BIODATA_SECTIONS.flatMap((section): Part[] => {
  if (section.key === 'personal') {
    return [
      { id: 'personal', title: section.en, hint: 'Name, date of birth and the basics.', fields: section.fields.filter((f) => !HOROSCOPE.includes(f)) },
      { id: 'horoscope', title: 'Horoscope details', hint: 'Birth time and place, gotra, rashi, nakshatra, manglik.', fields: HOROSCOPE, optional: 'Add horoscope details' },
    ];
  }
  const hints: Record<string, string> = {
    work: 'Studies, job and income.',
    family: 'Parents, brothers and sisters, native place.',
    contact: 'How families can reach you.',
  };
  return [{ id: section.key, title: section.en, hint: hints[section.key], fields: section.fields }];
});

const BIODATA_DESIGNS: TemplateOption<BiodataTemplate>[] = [
  { value: 'classic', label: 'Classic', hint: 'Double border', thumb: { header: 'center', border: 'double', photo: 'right', rules: true } },
  { value: 'royal', label: 'Royal', hint: 'Ornate corners', thumb: { header: 'center', border: 'ornate', photo: 'center' }, tag: 'New' },
  { value: 'modern', label: 'Modern', hint: 'Two columns', thumb: { header: 'band', layout: 'two-col', photo: 'right', rules: true } },
  { value: 'two-column', label: 'Side panel', hint: 'Photo on the side', thumb: { header: 'left', layout: 'sidebar-right', photo: 'center', rules: true }, tag: 'New' },
  { value: 'boxed', label: 'Boxed', hint: 'Each part framed', thumb: { header: 'left', layout: 'table', photo: 'right' }, tag: 'New' },
  { value: 'simple', label: 'Simple', hint: 'Plain', thumb: { header: 'left', photo: 'right', rules: true } },
];

export default function BiodataScreen() {
  const [data, setData] = useState<BiodataData>(EMPTY_BIODATA);
  const [template, setTemplate] = useState<BiodataTemplate>('classic');
  const [language, setLanguage] = useState<BiodataLanguage>('en');
  const [photo, setPhoto] = useState<Saved['photo']>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!alive || !raw) return;
        const saved = JSON.parse(raw) as Partial<Saved>;
        if (saved.data) setData({ ...EMPTY_BIODATA, ...saved.data });
        if (saved.template) setTemplate(saved.template);
        if (saved.language) setLanguage(saved.language);
        if (saved.photo) setPhoto(saved.photo);
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const saved: Saved = { data, template, language, photo };
    void AsyncStorage.setItem(KEY, JSON.stringify(saved)).catch(() => undefined);
  }, [loaded, data, template, language, photo]);

  const set = (key: keyof BiodataData) => (value: string) => setData((current) => ({ ...current, [key]: value }));

  async function choosePhoto() {
    const [picked] = await pickPhotos();
    if (picked) setPhoto({ uri: picked.uri, mimeType: picked.mimeType });
  }

  async function print() {
    if (!data.name.trim()) {
      Alert.alert('Add a name first', 'The biodata needs at least the name at the top.');
      return;
    }
    setBusy(true);
    try {
      let photoData: string | undefined;
      if (photo) {
        try {
          photoData = await toDataUri(photo.uri, photo.mimeType);
        } catch {
          Alert.alert('Photo not found', 'The photo could not be read, so the biodata is made without it. Pick it again to add it back.');
          setPhoto(null);
        }
      }
      openPreview({
        title: `Biodata${data.name.trim() ? ` · ${data.name.trim()}` : ''}`,
        kind: 'document',
        html: marriageBiodataHtml(data, { template, language, photo: photoData }),
        preset: { content: photoData ? 'photo' : 'text' },
      });
    } finally {
      setBusy(false);
    }
  }

  const footer = <FormActionBar primary={{ label: 'Preview & print', icon: 'print', busy, onPress: () => void print() }} />;

  return (
    <Screen
      title="Marriage biodata"
      eyebrow="Documents"
      subtitle="Fill what you want to show. Empty fields are left out, and it always fits on one A4 page."
      tabBar={false}
      footer={footer}>
      <FormSections>
        <FormJumpBar
          items={[
            { id: 'design', title: 'Design', done: true },
            ...PARTS.filter((part) => !part.optional).map((part) => ({
              id: part.id,
              title: part.title.replace(' details', ''),
              done: part.fields.every((field) => data[field].trim() !== '') || (part.id === 'personal' && data.name.trim() !== '' && data.dob.trim() !== ''),
            })),
            { id: 'about', title: 'About', done: data.about.trim() !== '' },
          ]}
        />

        <FormSection id="design" title="Design" hint="How the page looks. You can change it any time." icon="color-palette-outline">
          <SettingGroup title="Layout">
            <TemplatePicker options={BIODATA_DESIGNS} value={template} onChange={setTemplate} />
          </SettingGroup>
          <SettingGroup title="Language">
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
          <ToggleRow
            title="Blessing line on top"
            hint={data.header.trim() || 'Off'}
            icon="sparkles"
            value={Boolean(data.header.trim())}
            onChange={(on) => set('header')(on ? DEFAULT_HEADER : '')}
          />
          {data.header.trim() ? (
            <FormField label="Blessing line" value={data.header} onChangeText={set('header')} hint="Change it to your own, e.g. || ॐ ||" />
          ) : null}
        </FormSection>

        <FormSection
          id="photo"
          title="Photo"
          hint="A clear passport-style photo prints best."
          icon="image-outline"
          optional={{ addLabel: 'Add a photo', filled: Boolean(photo) }}>
          <View style={styles.photoRow}>
            {photo ? <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" /> : null}
            <View style={styles.photoButtons}>
              <PrimaryButton label={photo ? 'Change photo' : 'Choose photo'} icon="image" variant="secondary" onPress={() => void choosePhoto()} />
              {photo ? <PrimaryButton label="Remove" icon="trash" variant="ghost" onPress={() => setPhoto(null)} /> : null}
            </View>
          </View>
        </FormSection>

        {PARTS.map((part) => {
          const count = filledCount(part.fields.map((field) => data[field]));
          return (
            <FormSection
              key={part.id}
              id={part.id}
              title={part.title}
              hint={part.hint}
              badge={count.filled ? `${count.filled} of ${count.total}` : undefined}
              optional={part.optional ? { addLabel: part.optional, filled: anyFilled(...part.fields.map((field) => data[field])) } : undefined}>
              {part.fields.map((field) => {
                const partner = PAIR_OF.get(field);
                const isSecondOfPair = PAIRS.some(([, b]) => b === field) && partner && part.fields.includes(partner);
                if (isSecondOfPair) return null;
                const one = (key: (typeof part.fields)[number]) => (
                  <FormField
                    key={key}
                    label={BIODATA_LABELS[key].en}
                    value={data[key]}
                    onChangeText={set(key)}
                    placeholder={HINTS[key]}
                    kind={KINDS[key] ?? 'name'}
                    required={key === 'name'}
                  />
                );
                return partner && part.fields.includes(partner) ? (
                  <FieldRow key={field}>
                    {one(field)}
                    {one(partner)}
                  </FieldRow>
                ) : (
                  one(field)
                );
              })}
            </FormSection>
          );
        })}

        <FormSection id="about" title={BIODATA_LABELS.about.en} hint="Optional, prints at the bottom." icon="chatbubble-ellipses-outline">
          <FormField label="In a few lines" value={data.about} onChangeText={set('about')} placeholder={HINTS.about} kind="multiline" />
        </FormSection>
      </FormSections>

      <ClearFormButton
        what="biodata"
        detail="Every field and the photo will be emptied."
        onClear={() => {
          setData(EMPTY_BIODATA);
          setPhoto(null);
        }}
      />
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  photo: { width: 72, height: 90, borderRadius: 8, borderWidth: 1, borderColor: Colors.light.text },
  photoButtons: { flex: 1, gap: Spacing.two },
})
);
