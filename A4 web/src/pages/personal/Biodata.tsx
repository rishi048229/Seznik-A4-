import { useState } from 'react';

import {
  BIODATA_LABELS,
  BIODATA_SECTIONS,
  EMPTY_BIODATA,
  marriageBiodataHtml,
  type BiodataData,
  type BiodataLanguage,
  type BiodataTemplate,
} from '@/lib/printables/biodata';
import { ChoiceGrid, EditorPage, Group, Segmented, TextField, Toggle, useStoredState } from '~/components/ui';
import { fileToDataUri } from '~/lib/print';

import { ClearButton, PhotoPicker } from './shared';

const DEFAULT_HEADER = EMPTY_BIODATA.header;

const DESIGNS: { value: BiodataTemplate; label: string; hint: string }[] = [
  { value: 'classic', label: 'Classic', hint: 'Double border' },
  { value: 'royal', label: 'Royal', hint: 'Ornate corners' },
  { value: 'modern', label: 'Modern', hint: 'Two columns' },
  { value: 'two-column', label: 'Side panel', hint: 'Photo on the side' },
  { value: 'boxed', label: 'Boxed', hint: 'Each part framed' },
  { value: 'simple', label: 'Simple', hint: 'Plain' },
];

const LANGUAGES: { value: BiodataLanguage; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिंदी' },
  { value: 'both', label: 'Both' },
];

const HINTS: Partial<Record<keyof BiodataData, string>> = {
  dob: 'e.g. 14 March 1998',
  birthTime: 'e.g. 6:45 AM',
  height: `e.g. 5' 6"`,
  income: 'e.g. ₹8 lakh per year',
  brothers: 'e.g. 1 elder, married',
  about: 'A few lines about yourself and the partner you hope for.',
};

const MULTILINE = new Set<keyof BiodataData>(['address', 'about']);
const TYPES: Partial<Record<keyof BiodataData, 'tel' | 'email'>> = { phone: 'tel', email: 'email' };

export function Biodata() {
  const [data, setData] = useStoredState<BiodataData>('biodata.data', EMPTY_BIODATA);
  const [template, setTemplate] = useStoredState<BiodataTemplate>('biodata.template', 'classic');
  const [language, setLanguage] = useStoredState<BiodataLanguage>('biodata.language', 'en');
  // Photos stay in memory only: they are too big for localStorage.
  const [photo, setPhoto] = useState<string | null>(null);

  const set = (key: keyof BiodataData) => (value: string) => setData((current) => ({ ...current, [key]: value }));
  const html = marriageBiodataHtml(data, { template, language, photo: photo ?? undefined });
  const name = data.name.trim();

  return (
    <EditorPage
      title="Marriage biodata"
      caption="Fill what you want to show. Empty fields are left out, and it always fits on one A4 page."
      html={html}
      fileName={name ? `Biodata · ${name}` : 'Biodata'}>
      <Group title="Design">
        <ChoiceGrid value={template} onChange={setTemplate} options={DESIGNS} />
        <Segmented label="Language" value={language} options={LANGUAGES} onChange={setLanguage} />
        <Toggle label="Blessing line on top" checked={Boolean(data.header.trim())} onChange={(on) => set('header')(on ? DEFAULT_HEADER : '')} />
        {data.header.trim() ? (
          <TextField label="Blessing line" value={data.header} onChange={set('header')} hint="change it to your own, e.g. || ॐ ||" />
        ) : null}
      </Group>

      <Group title="Photo">
        <p className="caption">Optional. A clear passport-style photo prints best. The photo is not saved when you leave.</p>
        <PhotoPicker photo={photo} onPick={(file) => void fileToDataUri(file).then(setPhoto)} onRemove={() => setPhoto(null)} />
      </Group>

      {BIODATA_SECTIONS.map((section) => (
        <Group key={section.key} title={section.en}>
          {section.fields.map((field) => (
            <TextField
              key={field}
              label={BIODATA_LABELS[field].en}
              value={data[field]}
              onChange={set(field)}
              placeholder={HINTS[field]}
              type={TYPES[field]}
              multiline={MULTILINE.has(field)}
              rows={3}
            />
          ))}
        </Group>
      ))}

      <Group title={BIODATA_LABELS.about.en}>
        <TextField label="In a few lines" value={data.about} onChange={set('about')} placeholder={HINTS.about} multiline rows={4} />
      </Group>

      <ClearButton
        question="Clear the biodata? Every field and the photo will be emptied."
        onClear={() => {
          setData(EMPTY_BIODATA);
          setPhoto(null);
        }}
      />
    </EditorPage>
  );
}
