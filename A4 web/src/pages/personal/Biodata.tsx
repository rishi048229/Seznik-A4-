import { useState } from 'react';
import { ImageIcon, MessageCircle, Palette, Sparkles } from '~/components/icons/glyph';

import {
  BIODATA_LABELS,
  BIODATA_SECTIONS,
  EMPTY_BIODATA,
  marriageBiodataHtml,
  type BiodataData,
  type BiodataLanguage,
  type BiodataTemplate,
} from '@/lib/printables/biodata';
import { ClearFormButton, Field, FieldRow } from '~/components/form';
import { DesignPicker } from '~/components/DesignPicker';
import { BIODATA_OPTIONS } from '@/lib/printables/template-options';
import { SAMPLE_BIODATA } from '@/lib/printables/template-previews';
import { confirm } from '~/lib/dialog';
import { EditorPage, Group, Segmented, Toggle, useStoredState } from '~/components/ui';
import { type FieldKind, anyFilled, filledCount } from '@/lib/forms/fields';
import { fileToDataUri } from '~/lib/print';

import { PhotoPicker } from './shared';

const DEFAULT_HEADER = EMPTY_BIODATA.header;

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

type BiodataField = (typeof BIODATA_SECTIONS)[number]['fields'][number];

const KINDS: Partial<Record<BiodataField, FieldKind>> = { phone: 'phone', email: 'email', address: 'multiline', name: 'name', fatherName: 'name', motherName: 'name' };

/** Horoscope details are split out of "Personal details" so people who do not need them can skip them. */
const HOROSCOPE: BiodataField[] = ['birthTime', 'birthPlace', 'gotra', 'rashi', 'nakshatra', 'manglik'];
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
const SECOND = new Set(PAIRS.map(([, b]) => b));
const PARTNER = new Map(PAIRS);

type Part = { id: string; title: string; hint: string; fields: BiodataField[]; optional?: string };
const HINTS_BY_SECTION: Record<string, string> = {
  work: 'Studies, job and income.',
  family: 'Parents, brothers and sisters, native place.',
  contact: 'How families can reach you.',
};
const PARTS: Part[] = BIODATA_SECTIONS.flatMap((section): Part[] =>
  section.key === 'personal'
    ? [
        { id: 'personal', title: section.en, hint: 'Name, date of birth and the basics.', fields: section.fields.filter((f) => !HOROSCOPE.includes(f)) },
        { id: 'horoscope', title: 'Horoscope details', hint: 'Birth time and place, gotra, rashi, nakshatra, manglik.', fields: HOROSCOPE, optional: 'Add horoscope details' },
      ]
    : [{ id: section.key, title: section.en, hint: HINTS_BY_SECTION[section.key] ?? '', fields: section.fields }]
);

export function Biodata() {
  const [data, setData] = useStoredState<BiodataData>('biodata.data', EMPTY_BIODATA);
  const [template, setTemplate] = useStoredState<BiodataTemplate>('biodata.template', 'classic');
  const [language, setLanguage] = useStoredState<BiodataLanguage>('biodata.language', 'en');
  // Photos stay in memory only: they are too big for localStorage.
  const [photo, setPhoto] = useState<string | null>(null);

  const set = (key: keyof BiodataData) => (value: string) => setData((current) => ({ ...current, [key]: value }));

  /** Fills the form with a worked example to edit (asks first if something is typed). */
  async function fillExample() {
    const typed = (Object.keys(data) as (keyof BiodataData)[]).some((key) => key !== 'header' && String(data[key] ?? '').trim() !== '');
    if (typed && !(await confirm({ title: 'Replace what you typed?', message: 'Every field gets the example text. You can change any of it after.', confirmLabel: 'Fill example' }))) return;
    setData(SAMPLE_BIODATA);
  }
  const html = marriageBiodataHtml(data, { template, language, photo: photo ?? undefined });
  const name = data.name.trim();

  return (
    <EditorPage
      title="Marriage biodata"
      caption="Fill what you want to show. Empty fields are left out, and it always fits on one A4 page."
      html={html}
      fileName={name ? `Biodata · ${name}` : 'Biodata'}>
      <button type="button" className="btn btn-ghost" onClick={() => void fillExample()}>
        <Sparkles size={16} /> Fill with an example
      </button>
      <Group title="Design" icon={<Palette />} hint="How the page looks. You can change it any time." done>
        <DesignPicker kind="biodata" value={template} onChange={setTemplate} options={BIODATA_OPTIONS} />
        <Segmented label="Language" value={language} options={LANGUAGES} onChange={setLanguage} />
        <Toggle label="Blessing line on top" checked={Boolean(data.header.trim())} onChange={(on) => set('header')(on ? DEFAULT_HEADER : '')} />
        {data.header.trim() ? <Field label="Blessing line" value={data.header} onChange={set('header')} hint="Change it to your own, e.g. || ॐ ||" /> : null}
      </Group>

      <Group title="Photo" icon={<ImageIcon />} hint="A clear passport-style photo prints best. It is not saved when you leave." optional={{ addLabel: 'Add a photo', filled: Boolean(photo) }}>
        <PhotoPicker photo={photo} onPick={(file) => void fileToDataUri(file).then(setPhoto)} onRemove={() => setPhoto(null)} />
      </Group>

      {PARTS.map((part) => {
        const count = filledCount(part.fields.map((field) => data[field]));
        const one = (field: BiodataField) => (
          <Field
            key={field}
            label={BIODATA_LABELS[field].en}
            value={data[field]}
            onChange={set(field)}
            placeholder={HINTS[field]}
            kind={KINDS[field] ?? 'name'}
            required={field === 'name'}
            rows={3}
          />
        );
        return (
          <Group
            key={part.id}
            id={`sec-${part.id}`}
            title={part.title}
            hint={part.hint}
            badge={count.filled ? `${count.filled} of ${count.total}` : undefined}
            done={part.id === 'personal' ? anyFilled(data.name) && anyFilled(data.dob) : count.filled === count.total}
            optional={part.optional ? { addLabel: part.optional, filled: anyFilled(...part.fields.map((field) => data[field])) } : undefined}>
            {part.fields.map((field) => {
              if (SECOND.has(field) && part.fields.some((f) => PARTNER.get(f) === field)) return null;
              const partner = PARTNER.get(field);
              return partner && part.fields.includes(partner) ? (
                <FieldRow key={field}>
                  {one(field)}
                  {one(partner)}
                </FieldRow>
              ) : (
                one(field)
              );
            })}
          </Group>
        );
      })}

      <Group title={BIODATA_LABELS.about.en} icon={<MessageCircle />} hint="Optional, prints at the bottom." done={anyFilled(data.about)}>
        <Field label="In a few lines" value={data.about} onChange={set('about')} placeholder={HINTS.about} kind="multiline" rows={4} />
      </Group>

      <ClearFormButton
        what="biodata"
        detail="Every field and the photo will be emptied."
        onClear={() => {
          setData(EMPTY_BIODATA);
          setPhoto(null);
        }}
      />
    </EditorPage>
  );
}
