import { escapeHtml, pageCss, printableBox, wrapPrintHtml } from '@/lib/documents/html';

/** One A4 page inside 8 mm margins (shared A4 page system). */
const PAGE = printableBox();

/* Marriage biodata: one A4 page, black and white, English, Hindi or both. */

export type BiodataTemplate = 'classic' | 'modern' | 'simple' | 'royal' | 'two-column' | 'boxed';
export type BiodataLanguage = 'en' | 'hi' | 'both';

export type BiodataData = {
  /** Auspicious line at the top, e.g. "|| श्री गणेशाय नमः ||" ('' = none). */
  header: string;
  name: string;
  dob: string;
  birthTime: string;
  birthPlace: string;
  height: string;
  complexion: string;
  religion: string;
  caste: string;
  gotra: string;
  rashi: string;
  nakshatra: string;
  manglik: string;
  education: string;
  occupation: string;
  company: string;
  income: string;
  fatherName: string;
  fatherOccupation: string;
  motherName: string;
  motherOccupation: string;
  brothers: string;
  sisters: string;
  nativePlace: string;
  address: string;
  phone: string;
  email: string;
  about: string;
};

export const EMPTY_BIODATA: BiodataData = {
  header: '|| श्री गणेशाय नमः ||',
  name: '',
  dob: '',
  birthTime: '',
  birthPlace: '',
  height: '',
  complexion: '',
  religion: '',
  caste: '',
  gotra: '',
  rashi: '',
  nakshatra: '',
  manglik: '',
  education: '',
  occupation: '',
  company: '',
  income: '',
  fatherName: '',
  fatherOccupation: '',
  motherName: '',
  motherOccupation: '',
  brothers: '',
  sisters: '',
  nativePlace: '',
  address: '',
  phone: '',
  email: '',
  about: '',
};

type FieldKey = Exclude<keyof BiodataData, 'header'>;

/** Field labels in English and Hindi. */
export const BIODATA_LABELS: Record<FieldKey, { en: string; hi: string }> = {
  name: { en: 'Name', hi: 'नाम' },
  dob: { en: 'Date of birth', hi: 'जन्म तिथि' },
  birthTime: { en: 'Time of birth', hi: 'जन्म समय' },
  birthPlace: { en: 'Place of birth', hi: 'जन्म स्थान' },
  height: { en: 'Height', hi: 'ऊँचाई' },
  complexion: { en: 'Complexion', hi: 'रंग' },
  religion: { en: 'Religion', hi: 'धर्म' },
  caste: { en: 'Caste', hi: 'जाति' },
  gotra: { en: 'Gotra', hi: 'गोत्र' },
  rashi: { en: 'Rashi', hi: 'राशि' },
  nakshatra: { en: 'Nakshatra', hi: 'नक्षत्र' },
  manglik: { en: 'Manglik', hi: 'मांगलिक' },
  education: { en: 'Education', hi: 'शिक्षा' },
  occupation: { en: 'Occupation', hi: 'व्यवसाय' },
  company: { en: 'Company / work place', hi: 'कार्यस्थल' },
  income: { en: 'Income', hi: 'आय' },
  fatherName: { en: "Father's name", hi: 'पिता का नाम' },
  fatherOccupation: { en: "Father's occupation", hi: 'पिता का व्यवसाय' },
  motherName: { en: "Mother's name", hi: 'माता का नाम' },
  motherOccupation: { en: "Mother's occupation", hi: 'माता का व्यवसाय' },
  brothers: { en: 'Brothers', hi: 'भाई' },
  sisters: { en: 'Sisters', hi: 'बहन' },
  nativePlace: { en: 'Native place', hi: 'मूल निवास' },
  address: { en: 'Address', hi: 'पता' },
  phone: { en: 'Contact number', hi: 'संपर्क' },
  email: { en: 'Email', hi: 'ईमेल' },
  about: { en: 'About me / expectations', hi: 'मेरे बारे में / अपेक्षाएँ' },
};

export const BIODATA_SECTIONS: { key: string; en: string; hi: string; fields: FieldKey[] }[] = [
  {
    key: 'personal',
    en: 'Personal details',
    hi: 'व्यक्तिगत विवरण',
    fields: ['name', 'dob', 'birthTime', 'birthPlace', 'height', 'complexion', 'religion', 'caste', 'gotra', 'rashi', 'nakshatra', 'manglik'],
  },
  { key: 'work', en: 'Education & work', hi: 'शिक्षा और व्यवसाय', fields: ['education', 'occupation', 'company', 'income'] },
  {
    key: 'family',
    en: 'Family details',
    hi: 'पारिवारिक विवरण',
    fields: ['fatherName', 'fatherOccupation', 'motherName', 'motherOccupation', 'brothers', 'sisters', 'nativePlace'],
  },
  { key: 'contact', en: 'Contact', hi: 'संपर्क विवरण', fields: ['address', 'phone', 'email'] },
];

function label(text: { en: string; hi: string }, language: BiodataLanguage) {
  if (language === 'hi') return text.hi;
  if (language === 'both') return `${text.en} / ${text.hi}`;
  return text.en;
}

const e = (value: string) => escapeHtml(value.trim()).replaceAll('\n', '<br/>');

function filled(data: BiodataData, fields: FieldKey[]) {
  return fields.filter((field) => data[field].trim().length > 0);
}

/* A curling corner ornament for the royal design, drawn as plain black lines. */
const CORNER_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#000" stroke-linecap="round">
  <path d="M4 96 V30 Q4 4 30 4 H96" stroke-width="2.6"/>
  <path d="M12 96 V36 Q12 12 36 12 H96" stroke-width="1.1"/>
  <path d="M22 60 Q22 22 60 22" stroke-width="1.4"/>
  <path d="M22 60 q-2 10 6 12 q8 1 8 -7 q0 -7 -7 -6" stroke-width="1.4"/>
  <path d="M60 22 q10 -2 12 6 q1 8 -7 8 q-7 0 -6 -7" stroke-width="1.4"/>
  <circle cx="30" cy="30" r="5" fill="#000" stroke="none"/>
  <path d="M30 30 L44 44" stroke-width="1.4"/>
  <path d="M44 44 q6 -2 8 4 q-6 2 -8 -4z" fill="#000" stroke-width="0.8"/>
</svg>`;

const CORNERS = ['c-tl', 'c-tr', 'c-bl', 'c-br'].map((c) => `<div class="corner ${c}">${CORNER_SVG}</div>`).join('');

const FLOURISH = `<svg viewBox="0 0 240 20" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#000" stroke-linecap="round">
  <path d="M6 10 H92 M148 10 H234" stroke-width="1.2"/>
  <path d="M92 10 q14 -12 28 0 q14 12 28 0" stroke-width="1.4"/>
  <path d="M92 10 q14 12 28 0 q14 -12 28 0" stroke-width="1.4"/>
  <circle cx="120" cy="10" r="3" fill="#000" stroke="none"/>
  <circle cx="6" cy="10" r="2" fill="#000" stroke="none"/>
  <circle cx="234" cy="10" r="2" fill="#000" stroke="none"/>
</svg>`;

export function marriageBiodataHtml(
  data: BiodataData,
  options: { template: BiodataTemplate; language: BiodataLanguage; photo?: string }
) {
  const { template, language, photo } = options;
  // The name is the title; it is not repeated as a row.
  const sections = BIODATA_SECTIONS.map((section) => ({
    ...section,
    rows: filled(data, section.fields.filter((field) => field !== 'name')),
  })).filter((section) => section.rows.length > 0);
  const rowCount = sections.reduce((sum, section) => sum + section.rows.length, 0) + (data.about.trim() ? 3 : 0);
  // Shrink the type a little as the page fills up so everything stays on one sheet.
  // The bordered design and two-language labels take more room, as does the photo beside the name.
  const both = language === 'both';
  const extra: Record<BiodataTemplate, number> = { classic: 4, modern: -6, simple: 0, royal: 10, 'two-column': -2, boxed: 3 };
  const density = rowCount + extra[template] + (both ? 3 : 0) + (photo ? 2 : 0);
  const base = density > 38 ? 8.8 : density > 32 ? 9.4 : density > 26 ? 10.2 : density > 20 ? 11 : 12;
  const title = label({ en: 'Biodata', hi: 'बायोडाटा' }, language);

  const sectionHtml = (section: (typeof sections)[number]) => `
    <div class="section">
      <div class="sh">${escapeHtml(label(section, language))}</div>
      <table>${section.rows
        .map(
          (field) =>
            `<tr><td class="k">${escapeHtml(label(BIODATA_LABELS[field], language))}</td><td class="c">:</td><td class="v">${e(data[field])}</td></tr>`
        )
        .join('')}</table>
    </div>`;

  const about = data.about.trim()
    ? `<div class="section"><div class="sh">${escapeHtml(label(BIODATA_LABELS.about, language))}</div><p class="about">${e(data.about)}</p></div>`
    : '';
  const photoHtml = photo ? `<div class="photo"><img src="${photo}" alt="" /></div>` : '';
  const header = data.header.trim() ? `<div class="om">${escapeHtml(data.header.trim())}</div>` : '';
  const name = escapeHtml(data.name.trim() || label({ en: 'Your name', hi: 'आपका नाम' }, language));

  let body: string;
  if (template === 'modern') {
    const left = sections.filter((s) => s.key === 'personal');
    const right = sections.filter((s) => s.key !== 'personal');
    body = `
      <div class="page modern">
        <div class="band">
          <div>
            ${header}
            <div class="title">${escapeHtml(title)}</div>
            <div class="name">${name}</div>
          </div>
          ${photoHtml}
        </div>
        <div class="cols">
          <div class="col">${left.map(sectionHtml).join('')}</div>
          <div class="col">${right.map(sectionHtml).join('')}</div>
        </div>
        ${about}
      </div>`;
  } else if (template === 'royal') {
    body = `
      <div class="page royal">
        ${CORNERS}
        <div class="inner">
          ${header}
          <div class="title">${escapeHtml(title)}</div>
          <div class="flourish">${FLOURISH}</div>
          ${photo ? `<div class="hero">${photoHtml}</div>` : ''}
          <div class="name">${name}</div>
          ${sections.map(sectionHtml).join('')}
          ${about}
        </div>
      </div>`;
  } else if (template === 'two-column') {
    const main = sections.filter((s) => s.key === 'personal' || s.key === 'work');
    const side = sections.filter((s) => s.key === 'family' || s.key === 'contact');
    body = `
      <div class="page two-column">
        <div class="main">
          ${header}
          <div class="title">${escapeHtml(title)}</div>
          <div class="name">${name}</div>
          ${main.map(sectionHtml).join('')}
          ${about}
        </div>
        <div class="side">
          ${photoHtml}
          ${side.map(sectionHtml).join('')}
        </div>
      </div>`;
  } else if (template === 'boxed') {
    body = `
      <div class="page boxed">
        ${header}
        <div class="top">
          <div>
            <div class="title">${escapeHtml(title)}</div>
            <div class="name">${name}</div>
          </div>
          ${photoHtml}
        </div>
        ${sections.map(sectionHtml).join('')}
        ${about}
      </div>`;
  } else {
    body = `
      <div class="page ${template}">
        ${template === 'classic' ? '<div class="inner">' : ''}
        ${header}
        <div class="title">${escapeHtml(title)}</div>
        <div class="top">
          <div class="name">${name}</div>
          ${photoHtml}
        </div>
        ${sections.map(sectionHtml).join('')}
        ${about}
        ${template === 'classic' ? '</div>' : ''}
      </div>`;
  }

  return wrapPrintHtml(
    body,
    `
    ${pageCss()}
    html, body { padding: 0; margin: 0; }
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; font-family: system-ui, "Noto Sans Devanagari", sans-serif; color: #000; font-size: ${base}pt; line-height: 1.32; }
    /* A full page; a biodata too long for one sheet continues on the next instead of being cut off. */
    .page { width: ${PAGE.width}mm; min-height: ${PAGE.height}mm; position: relative; padding: 8mm 10mm; overflow-wrap: anywhere; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
    .om { text-align: center; font-weight: 700; font-size: ${base + 1}pt; margin-bottom: 1.5mm; }
    .title { text-align: center; font-weight: 900; font-size: ${base + 8}pt; letter-spacing: ${both ? 0.5 : 2}pt; text-transform: uppercase; }
    .top { display: flex; align-items: center; justify-content: space-between; gap: 6mm; margin: 3mm 0 2mm; }
    .name { font-size: ${base + 9}pt; font-weight: 900; line-height: 1.15; }
    .photo { width: ${density > 32 ? 30 : 36}mm; height: ${density > 32 ? 37.5 : 45}mm; border: 0.8mm solid #000; flex-shrink: 0; overflow: hidden; }
    .photo img { width: 100%; height: 100%; object-fit: cover; }
    /* Rows and headings stay whole; a section longer than the rest of the page carries on over the break. */
    .section { margin-top: ${density > 32 ? 2.2 : 3.2}mm; }
    .sh { break-after: avoid; }
    tr, .about { break-inside: avoid; }
    .sh { font-weight: 800; font-size: ${base + 1.5}pt; border-bottom: 0.4mm solid #000; padding-bottom: 0.8mm; margin-bottom: 1.2mm; }
    table { width: 100%; border-collapse: collapse; }
    td { border: none; padding: 0.6mm 0; vertical-align: top; }
    td.k { width: ${both ? 68 : 46}mm; font-weight: 600; }
    td.c { width: 4mm; }
    .about { margin: 0; }

    .classic { padding: 3mm; border: 0.7mm solid #000; display: flex; flex-direction: column; }
    .classic .inner { flex: 1 0 auto; -webkit-box-decoration-break: clone; box-decoration-break: clone; border: 0.3mm solid #000; outline: 0.3mm solid #000; outline-offset: -2.2mm; padding: 7mm 10mm; }
    .classic .sh { text-align: center; border-bottom: none; }
    .classic .sh::before, .classic .sh::after { content: ''; display: inline-block; width: 18mm; border-top: 0.4mm solid #000; vertical-align: middle; margin: 0 3mm; }

    .modern { padding: 0; }
    .modern .band { display: flex; justify-content: space-between; align-items: center; gap: 6mm; padding: 6mm 10mm; border-bottom: 1.2mm solid #000; }
    .modern .band .title { text-align: left; font-size: ${base + 2}pt; }
    .modern .band .om { text-align: left; }
    .modern .cols { display: flex; gap: 8mm; padding: 2mm 10mm 0; }
    .modern .col { flex: 1; min-width: 0; }
    .modern .col td.k { width: ${both ? 38 : 30}mm; }
    .modern > .section { padding: 0 10mm; }

    .simple .title { text-align: left; }
    .simple .om { text-align: left; }

    .royal { padding: 5mm; border: 1.2mm solid #000; display: flex; flex-direction: column; }
    .royal .inner { flex: 1 0 auto; -webkit-box-decoration-break: clone; box-decoration-break: clone; border: 0.35mm solid #000; padding: 7mm 14mm 5mm; text-align: center; }
    .royal .corner { position: absolute; width: 26mm; height: 26mm; }
    .royal .c-tl { left: 3.2mm; top: 3.2mm; }
    .royal .c-tr { right: 3.2mm; top: 3.2mm; transform: scaleX(-1); }
    .royal .c-bl { left: 3.2mm; bottom: 3.2mm; transform: scaleY(-1); }
    .royal .c-br { right: 3.2mm; bottom: 3.2mm; transform: scale(-1, -1); }
    .royal .title { font-family: Georgia, "Noto Serif", "Noto Serif Devanagari", serif; font-variant: small-caps; text-transform: none; letter-spacing: 3pt; }
    .royal .flourish { margin: 0.5mm auto 1.5mm; width: 60mm; }
    .royal .flourish svg { display: block; width: 100%; height: auto; }
    .royal .hero { display: flex; justify-content: center; margin-bottom: 2mm; }
    .royal .photo { width: ${density > 32 ? 25 : 32}mm; height: ${density > 32 ? 31 : 40}mm; border-width: 0.5mm; outline: 0.3mm solid #000; outline-offset: 1mm; }
    .royal .name { font-family: Georgia, "Noto Serif", "Noto Serif Devanagari", serif; font-size: ${base + 8}pt; margin-bottom: 1mm; }
    .royal .sh { border: none; display: flex; align-items: center; justify-content: center; gap: 3mm; font-variant: small-caps; letter-spacing: 1pt; }
    .royal .sh::before, .royal .sh::after { content: '◆'; font-size: ${base - 3}pt; }
    .royal table { width: auto; margin: 0 auto; text-align: left; }
    .royal td.k { width: ${both ? 66 : 50}mm; }
    .royal td.v { min-width: 60mm; }
    .royal .about { text-align: center; }

    .two-column { display: flex; padding: 0; }
    .two-column .main { flex: 1; min-width: 0; padding: 9mm 7mm 6mm 10mm; }
    .two-column .main .title, .two-column .main .om { text-align: left; }
    .two-column .main .title { font-size: ${base + 1}pt; letter-spacing: ${language === 'en' ? 3 : 0.5}pt; }
    .two-column .main .name { margin: 1mm 0 1mm; padding-bottom: 2mm; border-bottom: 1.2mm solid #000; }
    .two-column .side { width: 66mm; flex-shrink: 0; box-sizing: border-box; border-left: 0.5mm solid #000; padding: 9mm 7mm 6mm; }
    .two-column .side .photo { width: 100%; height: 66mm; margin-bottom: 2mm; border-width: 0.5mm; }
    .two-column .side table, .two-column .side tbody, .two-column .side tr, .two-column .side td { display: block; width: auto; }
    .two-column .side td.c { display: none; }
    .two-column .side td.k { font-weight: 700; font-size: ${base - 1}pt; padding: 0.8mm 0 0; text-transform: uppercase; letter-spacing: 0.5pt; }
    .two-column .side td.v { padding: 0 0 0.6mm; }
    .two-column .main td.k { width: ${both ? 58 : 42}mm; }

    .boxed .title { text-align: left; font-size: ${base + 4}pt; letter-spacing: ${language === 'en' ? 4 : 0.5}pt; }
    .boxed .om { margin-bottom: 2mm; }
    .boxed .top { margin: 0 0 2mm; padding-bottom: 2mm; border-bottom: 0.4mm dashed #000; }
    .boxed .section { position: relative; border: 0.45mm solid #000; border-radius: 1.5mm; padding: 4.2mm 4mm 2mm; margin-top: ${density > 32 ? 4.4 : 5.6}mm; }
    .boxed .sh { position: absolute; top: -3mm; left: 4mm; background: #000; color: #fff; border: none; margin: 0; padding: 0.6mm 3mm; border-radius: 1mm; font-size: ${base}pt; letter-spacing: 0.6pt; }
    .boxed td { padding: 0.5mm 0; border-bottom: 0.2mm dotted #000; }
    .boxed tr:last-child td { border-bottom: none; }
    `
  );
}
