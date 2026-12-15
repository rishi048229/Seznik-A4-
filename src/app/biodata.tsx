import { Alert } from '@/lib/dialog';
import AsyncStorage from '@/lib/sync/synced-storage';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Field } from '@/components/bill-fields';
import { Segmented, SettingGroup, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { TemplatePicker, type TemplateOption } from '@/components/template-picker';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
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

const MULTILINE = new Set<keyof BiodataData>(['address', 'about']);
const KEYBOARD: Partial<Record<keyof BiodataData, 'phone-pad' | 'email-address'>> = { phone: 'phone-pad', email: 'email-address' };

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

  const footer = <PrimaryButton label={busy ? 'Preparing…' : 'Preview & print'} icon="print" disabled={busy} onPress={() => void print()} />;

  return (
    <Screen
      title="Marriage biodata"
      eyebrow="Documents"
      subtitle="Fill what you want to show. Empty fields are left out, and it always fits on one A4 page."
      tabBar={false}
      footer={footer}>
      <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={controlStyles.card}>
        <SettingGroup title="Design">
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
          <Field label="Blessing line" value={data.header} onChangeText={set('header')} hint="Change it to your own, e.g. || ॐ ||" />
        ) : null}
      </Animated.View>

      <View style={controlStyles.card}>
        <SettingGroup title="Photo" note="Optional. A clear passport-style photo prints best.">
          <View style={styles.photoRow}>
            {photo ? <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" /> : null}
            <View style={styles.photoButtons}>
              <PrimaryButton label={photo ? 'Change photo' : 'Add photo'} icon="image" variant="secondary" onPress={() => void choosePhoto()} />
              {photo ? <PrimaryButton label="Remove" icon="trash" variant="ghost" onPress={() => setPhoto(null)} /> : null}
            </View>
          </View>
        </SettingGroup>
      </View>

      {BIODATA_SECTIONS.map((section) => (
        <View key={section.key} style={controlStyles.card}>
          <ThemedText type="subheading">{section.en}</ThemedText>
          {section.fields.map((field) => (
            <Field
              key={field}
              label={BIODATA_LABELS[field].en}
              value={data[field]}
              onChangeText={set(field)}
              hint={HINTS[field]}
              multiline={MULTILINE.has(field)}
              keyboardType={KEYBOARD[field]}
              autoCapitalize={field === 'email' ? 'none' : 'words'}
            />
          ))}
        </View>
      ))}

      <View style={controlStyles.card}>
        <ThemedText type="subheading">{BIODATA_LABELS.about.en}</ThemedText>
        <Field label="In a few lines" value={data.about} onChangeText={set('about')} hint={HINTS.about} multiline autoCapitalize="sentences" />
      </View>

      <PrimaryButton
        label="Clear everything"
        icon="trash"
        variant="ghost"
        onPress={() =>
          Alert.alert('Clear the biodata?', 'Every field and the photo will be emptied.', [
            { text: 'Keep', style: 'cancel' },
            {
              text: 'Clear',
              style: 'destructive',
              onPress: () => {
                setData(EMPTY_BIODATA);
                setPhoto(null);
              },
            },
          ])
        }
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
