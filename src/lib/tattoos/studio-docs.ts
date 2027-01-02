import { escapeHtml, madeHere, wrapPrintHtml } from '@/lib/documents/html';

import { formatDate, rupees, sessionSize, type StudioProfile, type TattooSession } from './studio';

/**
 * Printable papers for a tattoo studio (phone app and website): consent & release form, aftercare card
 * (English and Hindi), appointment cards, price estimate, and the stencil-paper test strip.
 * Black on white only, with lines and borders instead of grey fills: thermal printers print no greys.
 */

const e = (value: string | number | undefined | null) => escapeHtml(String(value ?? ''));

/** A filled value, or a blank line to write on. */
const fill = (value: string | number | undefined | null, widthMm = 50) =>
  value !== undefined && value !== null && String(value).trim() !== '' && value !== 0
    ? `<span class="val">${e(value)}</span>`
    : `<span class="blank" style="min-width:${widthMm}mm"></span>`;

const BASE = `
  @page { size: A4; margin: 10mm; }
  body { padding: 0; font-size: 10pt; line-height: 1.35; }
  h1 { font-size: 16pt; margin: 0; }
  h2 { font-size: 11pt; margin: 4mm 0 1.5mm; text-transform: uppercase; letter-spacing: 0.04em; border-bottom: 0.4mm solid #000; padding-bottom: 0.8mm; }
  .head { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 0.8mm solid #000; padding-bottom: 2mm; margin-bottom: 2mm; }
  .head small { display: block; font-size: 8.5pt; }
  .val { font-weight: 600; border-bottom: 0.25mm solid #000; padding: 0 1mm; }
  .blank { display: inline-block; border-bottom: 0.25mm solid #000; height: 4.2mm; vertical-align: bottom; }
  .row { display: flex; flex-wrap: wrap; gap: 2mm 6mm; margin: 1.6mm 0; }
  .box { display: inline-block; width: 3.4mm; height: 3.4mm; border: 0.3mm solid #000; vertical-align: -0.6mm; margin-right: 1mm; text-align: center; font-size: 8pt; line-height: 3.2mm; }
  table { border-collapse: collapse; width: 100%; }
  td, th { border: 0.25mm solid #000; padding: 1.2mm 2mm; font-size: 9pt; vertical-align: top; }
  th { text-align: left; }
  .sig { display: flex; gap: 8mm; margin-top: 4mm; }
  .sig > div { flex: 1; }
  .sigline { border-bottom: 0.3mm solid #000; height: 16mm; display: flex; align-items: flex-end; }
  .sigline svg { max-height: 15mm; }
  .fine { font-size: 8pt; }
`;

function studioHead(studio: StudioProfile, title: string) {
  const contact = [studio.phone, studio.address].filter(Boolean).map(e).join(' · ');
  return `<div class="head">
    <div><h1>${e(studio.name || 'Tattoo studio')}</h1>${studio.artist ? `<small>Artist: ${e(studio.artist)}</small>` : ''}${contact ? `<small>${contact}</small>` : ''}</div>
    <div style="text-align:right"><b>${e(title)}</b></div>
  </div>`;
}

/* ---------- Consent & release ---------- */

/** Tighter than the other documents, so the signatures stay on the same sheet as the consent. */
const CONSENT_CSS = `
  body { line-height: 1.25; }
  h2 { font-size: 10pt; margin: 2.6mm 0 1.2mm; padding-bottom: 0.5mm; }
  td, th { padding: 0.75mm 2mm; font-size: 8.5pt; }
  .row { margin: 1.4mm 0; }
  .sig { margin-top: 2mm; }
`;

export const HEALTH_QUESTIONS = [
  'Diabetes',
  'Heart condition or high blood pressure',
  'Blood thinners, aspirin or steroids in the last 7 days',
  'Bleeding disorder or haemophilia',
  'Pregnant or breastfeeding',
  'Epilepsy or fainting spells',
  'Allergy to latex, ink, antiseptics or ointments',
  'Skin condition at the tattoo spot (eczema, psoriasis, sunburn, moles)',
  'Keloids or raised scars',
  'Hepatitis, HIV or another blood-borne infection',
  'Alcohol or drugs in the last 24 hours',
  'On medication now (write it below)',
] as const;

const CONSENT_POINTS = [
  'I am 18 years of age or older, and the ID I have shown is mine.',
  'I have checked the design, its spelling, size and placement on the stencil, and I approve it.',
  'I understand a tattoo is permanent. Removal is costly, painful and may leave scars.',
  'I understand the risks: infection, allergic reaction, scarring, and colours or lines that heal differently on each skin.',
  'I have told the artist about every health condition above truthfully. I am not under the influence of alcohol or drugs.',
  'I have received aftercare instructions and will follow them. Healing problems from not following them are my responsibility.',
  'The studio uses sterile, single-use needles and fresh ink for every client.',
  'I release the studio and the artist from claims arising from this tattoo, except where caused by their negligence.',
];

export type ConsentOptions = {
  studio: StudioProfile;
  session?: Partial<TattooSession>;
  /** Answers to HEALTH_QUESTIONS (true = yes), when filled on the device. */
  health?: boolean[];
  medication?: string;
  idProof?: string;
  age?: string;
  emergency?: string;
  photoConsent?: boolean | null;
  /** Inline SVG of the client's signature (signatureSvg). */
  clientSignature?: string;
  artistSignature?: string;
};

export function consentFormHtml(options: ConsentOptions) {
  const s = options.session ?? {};
  const health = HEALTH_QUESTIONS.map((question, index) => {
    const answer = options.health?.[index];
    return `<tr><td>${e(question)}</td><td style="width:16mm;text-align:center"><span class="box">${answer === true ? '✓' : ''}</span>Yes</td><td style="width:16mm;text-align:center"><span class="box">${answer === false ? '✓' : ''}</span>No</td></tr>`;
  }).join('');
  const points = CONSENT_POINTS.map((point) => `<tr><td style="width:14mm"></td><td>${e(point)}</td></tr>`).join('');
  const photo = options.photoConsent;
  return madeHere(wrapPrintHtml(
    `${studioHead(options.studio, 'Tattoo consent & release form')}
    <h2>Client</h2>
    <div class="row"><span>Name ${fill(s.client, 70)}</span><span>Age ${fill(options.age, 14)}</span><span>Phone ${fill(s.phone, 40)}</span></div>
    <div class="row"><span>ID proof (type & last 4 digits) ${fill(options.idProof, 60)}</span><span>Emergency contact ${fill(options.emergency, 55)}</span></div>
    <h2>Tattoo</h2>
    <div class="row"><span>Design ${fill(s.designName, 60)}</span><span>Placement ${fill(s.placement, 35)}</span><span>Size ${fill(s.widthCm ? sessionSize({ widthCm: s.widthCm, heightCm: s.heightCm ?? 0 }) : '', 25)}</span></div>
    <div class="row"><span>Date ${fill(s.date ? formatDate(s.date) : '', 30)}</span><span>Price agreed ${fill(s.price ? rupees(s.price) : '', 25)}</span><span>Deposit paid ${fill(s.deposit ? rupees(s.deposit) : '', 25)}</span></div>
    <h2>Health (tick one for each)</h2>
    <table>${health}</table>
    <div class="row"><span>Medication / details ${fill(options.medication, 130)}</span></div>
    <h2>Please initial each line</h2>
    <table><tr><th style="width:14mm">Initials</th><th>I confirm</th></tr>${points}</table>
    <div class="row" style="margin-top:2.5mm"><span>Photos of my tattoo may be used on the studio's social media:</span>
      <span><span class="box">${photo === true ? '✓' : ''}</span>Yes</span><span><span class="box">${photo === false ? '✓' : ''}</span>No</span></div>
    <div class="sig">
      <div><div class="sigline">${options.clientSignature ?? ''}</div><span class="fine">Client signature &amp; date</span></div>
      <div><div class="sigline">${options.artistSignature ?? ''}</div><span class="fine">Artist signature</span></div>
    </div>
    <p class="fine">Keep this form with the studio's records. Thermal prints fade: keep a photocopy.</p>`,
    BASE + CONSENT_CSS
  ));
}

/* ---------- Aftercare ---------- */

export type AftercareLanguage = 'en' | 'hi' | 'both';

const AFTERCARE = {
  en: {
    title: 'Tattoo aftercare',
    sub: 'Your new tattoo is an open wound for the first days. Look after it and it will heal sharp and bright.',
    steps: [
      ['First 2–4 hours', 'Keep the wrap on. Then wash your hands and take it off gently.'],
      ['Wash', 'Wash 2–3 times a day with lukewarm water and mild, unscented soap. Pat dry with a clean paper towel. Never rub.'],
      ['Moisturise', 'A very thin layer of the cream your artist recommends, 2–3 times a day. Too much cream suffocates the skin.'],
      ['Let it peel', 'Days 4–14 it will flake and itch. Do not pick, scratch or peel. Tap it lightly instead.'],
      ['Avoid for 2 weeks', 'Swimming pools, sea, bathtubs, steam and gym sweat on the area. No direct sun.'],
      ['Clothes', 'Wear loose, clean cotton over the tattoo. Change bedsheets for clean ones.'],
      ['After healing', 'Use sunscreen (SPF 30+) on it whenever it is in the sun, to keep it from fading.'],
    ],
    warn: 'See a doctor if you get a fever, spreading redness, pus, a bad smell or swelling that grows after day 3.',
    contact: 'Questions? Call your artist',
  },
  hi: {
    title: 'टैटू की देखभाल',
    sub: 'शुरू के कुछ दिन नया टैटू एक खुले घाव जैसा होता है। सही देखभाल करें, तो यह साफ़ और चमकदार भरेगा।',
    steps: [
      ['पहले 2–4 घंटे', 'पट्टी/रैप लगा रहने दें। फिर हाथ धोकर उसे धीरे से उतारें।'],
      ['धोना', 'दिन में 2–3 बार गुनगुने पानी और हल्के, बिना खुशबू वाले साबुन से धोएं। साफ़ पेपर टॉवल से थपथपाकर सुखाएं। रगड़ें नहीं।'],
      ['क्रीम लगाना', 'आर्टिस्ट की बताई क्रीम की बहुत पतली परत, दिन में 2–3 बार। ज़्यादा क्रीम से त्वचा सांस नहीं ले पाती।'],
      ['पपड़ी उतरने दें', 'दिन 4–14 तक पपड़ी उतरेगी और खुजली होगी। नोचें, खुजाएं या छीलें नहीं। हल्के से थपथपाएं।'],
      ['2 हफ़्ते तक बचें', 'स्विमिंग पूल, समुद्र, टब, स्टीम और जिम का पसीना। सीधी धूप से बचाएं।'],
      ['कपड़े', 'टैटू पर ढीले, साफ़ सूती कपड़े पहनें। बिस्तर की चादर साफ़ रखें।'],
      ['भरने के बाद', 'धूप में जाते समय सनस्क्रीन (SPF 30+) लगाएं, ताकि रंग फीका न पड़े।'],
    ],
    warn: 'बुखार, फैलती लालिमा, मवाद, बदबू, या तीसरे दिन के बाद बढ़ती सूजन हो तो डॉक्टर को दिखाएं।',
    contact: 'कोई सवाल? अपने आर्टिस्ट को फ़ोन करें',
  },
} as const;

function aftercareCard(studio: StudioProfile, language: 'en' | 'hi') {
  const text = AFTERCARE[language];
  const steps = text.steps.map(([title, body], index) => `<li><b>${index + 1}. ${e(title)}</b> ${e(body)}</li>`).join('');
  return `<section class="card" lang="${language}">
    <div class="cardhead"><b>${e(studio.name || 'Tattoo studio')}</b><span>${e(text.title)}</span></div>
    <p class="sub">${e(text.sub)}</p>
    <ol>${steps}</ol>
    <p class="warn">⚠ ${e(text.warn)}</p>
    <p class="contact">${e(text.contact)}${studio.artist ? ` · ${e(studio.artist)}` : ''}${studio.phone ? ` · <b>${e(studio.phone)}</b>` : ''}</p>
  </section>`;
}

/** Two A5 cards on one A4 (cut across the middle). */
export function aftercareHtml(studio: StudioProfile, language: AftercareLanguage) {
  const halves = language === 'both' ? [aftercareCard(studio, 'en'), aftercareCard(studio, 'hi')] : [aftercareCard(studio, language), aftercareCard(studio, language)];
  return madeHere(wrapPrintHtml(
    `<div class="pair">${halves.join('<div class="cut">✂ cut here</div>')}</div>`,
    `${BASE}
    body { font-family: system-ui, 'Noto Sans Devanagari', 'Nirmala UI', 'Mangal', sans-serif; }
    .pair { display: flex; flex-direction: column; height: 275mm; }
    .card { flex: 1; border: 0.5mm solid #000; border-radius: 3mm; padding: 4mm 5mm; display: flex; flex-direction: column; gap: 1.2mm; }
    .cardhead { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 0.5mm solid #000; padding-bottom: 1.2mm; font-size: 12pt; }
    .cardhead span { font-size: 14pt; font-weight: 800; }
    .sub { margin: 0; font-size: 9.5pt; }
    ol { margin: 0; padding-left: 0; list-style: none; display: grid; gap: 1mm; font-size: 9.5pt; }
    .warn { margin: auto 0 0; border: 0.4mm solid #000; padding: 1.5mm 2mm; font-size: 9pt; font-weight: 600; }
    .contact { margin: 0; font-size: 9pt; }
    .cut { text-align: center; font-size: 7pt; border-top: 0.3mm dashed #000; margin: 2mm 0; padding-top: 0.5mm; }
    `
  ));
}

/* ---------- Appointment cards ---------- */

export function appointmentCardsHtml(studio: StudioProfile, session: Partial<TattooSession>, count = 10) {
  const card = `<div class="appt">
    <div class="top"><b>${e(studio.name || 'Tattoo studio')}</b><span>Appointment</span></div>
    <div class="line">Name ${fill(session.client, 40)}</div>
    <div class="line">Date ${fill(session.date ? formatDate(session.date) : '', 24)} Time ${fill(session.time, 14)}</div>
    <div class="line">Design ${fill(session.designName, 38)}</div>
    <div class="line">Deposit ${fill(session.deposit ? rupees(session.deposit) : '', 18)} Artist ${fill(studio.artist, 18)}</div>
    <div class="tip">Eat well, sleep well, no alcohol 24 h before. Wear loose clothes.${studio.phone ? ` Call ${e(studio.phone)} to reschedule.` : ''}</div>
  </div>`;
  const total = Math.max(1, Math.min(10, count));
  return wrapPrintHtml(
    `<div class="grid">${Array.from({ length: total }, () => card).join('')}</div>`,
    `${BASE}
    .grid { display: grid; grid-template-columns: 90mm 90mm; grid-auto-rows: 54mm; gap: 0; justify-content: center; }
    .appt { border: 0.3mm dashed #000; padding: 3mm 4mm; display: flex; flex-direction: column; gap: 1mm; font-size: 8.5pt; overflow: hidden; }
    .top { display: flex; justify-content: space-between; border-bottom: 0.4mm solid #000; padding-bottom: 1mm; font-size: 10pt; }
    .top span { font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; font-size: 8pt; }
    .line { white-space: nowrap; }
    .tip { margin-top: auto; font-size: 7pt; }
    `
  );
}

/* ---------- Price estimate ---------- */

export type EstimateLine = { label: string; amount: number };

export function estimateHtml(studio: StudioProfile, session: Partial<TattooSession>, lines: EstimateLine[], options: { validDays: number; terms: string }) {
  const total = lines.reduce((sum, line) => sum + (Number.isFinite(line.amount) ? line.amount : 0), 0);
  const deposit = session.deposit ?? 0;
  const rows = lines
    .filter((line) => line.label.trim() || line.amount)
    .map((line) => `<tr><td>${e(line.label)}</td><td style="text-align:right;width:35mm">${rupees(line.amount)}</td></tr>`)
    .join('');
  const terms = options.terms
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<li>${e(line)}</li>`)
    .join('');
  return madeHere(wrapPrintHtml(
    `${studioHead(studio, 'Price estimate')}
    <div class="row"><span>Client ${fill(session.client, 70)}</span><span>Phone ${fill(session.phone, 40)}</span><span>Date ${fill(formatDate(session.date ?? ''), 28)}</span></div>
    <div class="row"><span>Design ${fill(session.designName, 70)}</span><span>Placement ${fill(session.placement, 35)}</span><span>Size ${fill(session.widthCm ? sessionSize({ widthCm: session.widthCm, heightCm: session.heightCm ?? 0 }) : '', 25)}</span></div>
    <h2>Estimate</h2>
    <table><tr><th>Item</th><th style="text-align:right">Amount</th></tr>${rows}
      <tr><th>Total</th><th style="text-align:right">${rupees(total)}</th></tr>
      ${deposit ? `<tr><td>Deposit paid</td><td style="text-align:right">− ${rupees(deposit)}</td></tr><tr><th>Balance on the day</th><th style="text-align:right">${rupees(total - deposit)}</th></tr>` : ''}
    </table>
    <p class="fine">This estimate is valid for ${Math.max(1, options.validDays)} days. The final price can change if the design, size or placement changes.</p>
    ${terms ? `<h2>Terms</h2><ul class="fine">${terms}</ul>` : ''}
    <div class="sig"><div><div class="sigline"></div><span class="fine">Client</span></div><div><div class="sigline"></div><span class="fine">Artist</span></div></div>`,
    BASE
  ));
}

export const DEFAULT_TERMS = [
  'Deposits hold your date and are not refundable; they come off the final price.',
  'Give 48 hours notice to move an appointment, or the deposit is lost.',
  'One free touch-up within 2 months when aftercare was followed.',
].join('\n');

/* ---------- Stencil paper test strip ---------- */

/**
 * The top strip of an A4: line weights, dots, fine text, a solid patch and lettering that must read
 * the right way on skin. Print it on a sheet of stencil paper at the chosen heat, transfer it on your
 * own forearm or practice skin, and keep the setting that gives clean, unsmudged lines.
 */
export function testStripHtml(options: { presetLabel: string; density: number; mirroredNote: string }) {
  const weights = [0.15, 0.25, 0.35, 0.5, 0.8, 1.2]
    .map((mm) => `<div class="w"><i style="height:${mm}mm"></i><span>${mm} mm</span></div>`)
    .join('');
  const dots = Array.from({ length: 6 }, (_, row) =>
    Array.from({ length: 10 }, (_, col) => `<b style="width:${0.3 + row * 0.15}mm;height:${0.3 + row * 0.15}mm;left:${col * 2.6}mm;top:${row * 2.6}mm"></b>`).join('')
  ).join('');
  return wrapPrintHtml(
    `<div class="strip">
      <div class="col"><div class="cap">Line weights</div>${weights}</div>
      <div class="col"><div class="cap">Dotwork</div><div class="dots">${dots}</div><div class="cap" style="margin-top:2mm">Solid</div><div class="solid"></div></div>
      <div class="col"><div class="cap">Fine text</div><p style="font-size:6pt">6 pt fine script</p><p style="font-size:8pt">8 pt lettering</p><p style="font-size:12pt;font-weight:700">12 pt BOLD</p>
        <div class="read">SEZNIK →</div><div class="cap">${options.mirroredNote}</div></div>
      <div class="col meta"><b>Stencil test</b><span>${options.presetLabel}</span><span>Heat ${options.density} / 15</span><span>${new Date().toLocaleDateString('en-IN')}</span></div>
    </div>
    <div class="cutline">✂ Cut here and keep the rest of the sheet for a stencil</div>`,
    `@page { size: A4; margin: 8mm; }
    body { padding: 0; font-size: 8pt; }
    .strip { display: flex; gap: 5mm; height: 52mm; border: 0.4mm solid #000; padding: 3mm; }
    .col { flex: 1; display: flex; flex-direction: column; gap: 1.2mm; }
    .cap { font-size: 7pt; font-weight: 700; text-transform: uppercase; }
    .w { display: flex; align-items: center; gap: 2mm; }
    .w i { display: block; width: 26mm; background: #000; }
    .w span { font-size: 6.5pt; }
    .dots { position: relative; height: 16mm; }
    .dots b { position: absolute; border-radius: 50%; background: #000; }
    .solid { width: 14mm; height: 10mm; background: #000; }
    p { margin: 0; }
    .read { font-size: 16pt; font-weight: 900; letter-spacing: 0.08em; }
    .meta { flex: 0 0 34mm; border-left: 0.3mm solid #000; padding-left: 3mm; justify-content: center; font-size: 8pt; }
    .meta b { font-size: 11pt; }
    .cutline { margin-top: 2mm; border-top: 0.3mm dashed #000; padding-top: 1mm; font-size: 7pt; }
    `
  );
}
