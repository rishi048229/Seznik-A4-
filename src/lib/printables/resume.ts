import { escapeHtml, pageCss, printableBox, madeHere, wrapPrintHtml } from '@/lib/documents/html';

/** One A4 page inside 10 mm margins (shared A4 page system). */
const MARGIN = 10;
const PAGE = printableBox(MARGIN);

/* A one-page resume in black and white. */

export type ResumeTemplate = 'clean' | 'sidebar' | 'compact' | 'executive' | 'elegant' | 'timeline' | 'monogram' | 'metro';

export type ResumeJob = { role: string; company: string; from: string; to: string; points: string };
export type ResumeSchool = { course: string; school: string; year: string; score: string };

export type ResumeData = {
  name: string;
  title: string;
  phone: string;
  email: string;
  city: string;
  summary: string;
  experience: ResumeJob[];
  education: ResumeSchool[];
  /** Comma or line separated. */
  skills: string;
  languages: string;
};

export const EMPTY_JOB: ResumeJob = { role: '', company: '', from: '', to: '', points: '' };
export const EMPTY_SCHOOL: ResumeSchool = { course: '', school: '', year: '', score: '' };

export const EMPTY_RESUME: ResumeData = {
  name: '',
  title: '',
  phone: '',
  email: '',
  city: '',
  summary: '',
  experience: [{ ...EMPTY_JOB }],
  education: [{ ...EMPTY_SCHOOL }],
  skills: '',
  languages: '',
};

const e = (value: string) => escapeHtml(value.trim());

function list(value: string) {
  return value
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function points(value: string) {
  return value
    .split('\n')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
}

export function resumeHtml(data: ResumeData, options: { template: ResumeTemplate; photo?: string }) {
  const { template, photo } = options;
  const jobs = data.experience.filter((job) => job.role.trim() || job.company.trim());
  const schools = data.education.filter((school) => school.course.trim() || school.school.trim());
  const skills = list(data.skills);
  const languages = list(data.languages);
  const contact = [data.phone, data.email, data.city].map((v) => v.trim()).filter(Boolean);

  const weight = jobs.reduce((sum, job) => sum + 2 + points(job.points).length, 0) + schools.length * 2 + data.summary.length / 90 + skills.length / 4;
  // The executive bar, the serif design and the date column use more room than the clean layout.
  const extra = template === 'executive' || template === 'metro' ? 4 : template === 'elegant' || template === 'timeline' || template === 'monogram' ? 3 : 0;
  const load = weight + extra;
  const base = template === 'compact' ? (weight > 30 ? 9 : 9.8) : load > 34 ? 9.4 : load > 24 ? 10.2 : 11;

  const timeline = template === 'timeline';
  const sectionHead = (text: string) => `<div class="sh"><span>${text}</span></div>`;

  const jobsHtml = jobs.length
    ? `<div class="section">${sectionHead('Experience')}${jobs
        .map((job) => {
          const dates = [job.from.trim(), job.to.trim()].filter(Boolean).join(' – ');
          const bullet = points(job.points);
          const what = `${job.role.trim() && job.company.trim() ? `<div class="sub">${e(job.company)}</div>` : ''}
            ${bullet.length ? `<ul>${bullet.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>` : ''}`;
          if (timeline) {
            return `<div class="tl"><div class="tl-date">${escapeHtml(dates)}</div><div class="tl-body"><b>${e(job.role) || e(job.company)}</b>${what}</div></div>`;
          }
          return `<div class="item">
            <div class="row"><b>${e(job.role) || e(job.company)}</b><span>${escapeHtml(dates)}</span></div>
            ${what}
          </div>`;
        })
        .join('')}</div>`
    : '';

  const schoolsHtml = schools.length
    ? `<div class="section">${sectionHead('Education')}${schools
        .map((school) => {
          const sub = [school.course.trim() ? school.school.trim() : '', school.score.trim()].filter(Boolean).map(escapeHtml).join(' · ');
          if (timeline) {
            return `<div class="tl"><div class="tl-date">${e(school.year)}</div><div class="tl-body"><b>${e(school.course) || e(school.school)}</b><div class="sub">${sub}</div></div></div>`;
          }
          return `<div class="item">
            <div class="row"><b>${e(school.course) || e(school.school)}</b><span>${e(school.year)}</span></div>
            <div class="sub">${sub}</div>
          </div>`;
        })
        .join('')}</div>`
    : '';

  const stacked = template === 'sidebar';
  // The Plus designs show skills and languages as outlined chips.
  const chips = template === 'monogram' || template === 'metro';
  const tags = (items: string[]) =>
    chips
      ? `<div class="chips">${items.map((s) => `<span>${escapeHtml(s)}</span>`).join('')}</div>`
      : stacked
        ? `<ul class="plain">${items.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>`
        : `<p>${items.map(escapeHtml).join(' · ')}</p>`;
  const summaryHtml = data.summary.trim() ? `<div class="section">${sectionHead('Profile')}<p>${e(data.summary).replaceAll('\n', '<br/>')}</p></div>` : '';
  const skillsHtml = skills.length ? `<div class="section">${sectionHead('Skills')}${tags(skills)}</div>` : '';
  const languagesHtml = languages.length ? `<div class="section">${sectionHead('Languages')}${tags(languages)}</div>` : '';
  const photoHtml = photo ? `<div class="photo"><img src="${photo}" alt="" /></div>` : '';
  const head = `
    <div class="name">${e(data.name) || 'Your name'}</div>
    ${data.title.trim() ? `<div class="title">${e(data.title)}</div>` : ''}`;

  let body: string;
  if (template === 'sidebar') {
    body = `<div class="page sidebar">
      <div class="side">
        ${photoHtml}
        <div class="section">${sectionHead('Contact')}${contact.map((c) => `<div class="contact">${escapeHtml(c)}</div>`).join('')}</div>
        ${skillsHtml}${languagesHtml}
      </div>
      <div class="main">${head}${summaryHtml}${jobsHtml}${schoolsHtml}</div>
    </div>`;
  } else if (template === 'elegant') {
    body = `<div class="page elegant">
      <div class="header">
        ${photoHtml}
        ${head}
        <div class="contacts">${contact.map(escapeHtml).join('<i>◆</i>')}</div>
      </div>
      ${summaryHtml}${jobsHtml}${schoolsHtml}
      <div class="pair">${skillsHtml}${languagesHtml}</div>
    </div>`;
  } else if (template === 'monogram') {
    const initials =
      data.name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .filter((_, i, all) => i === 0 || i === all.length - 1)
        .join('') || 'CV';
    body = `<div class="page monogram">
      <div class="header">
        ${photo ? photoHtml : `<div class="mono"><span>${escapeHtml(initials)}</span></div>`}
        <div class="who">${head}</div>
        <div class="contacts">${contact.map((c) => `<div>${escapeHtml(c)}</div>`).join('')}</div>
      </div>
      ${summaryHtml}${jobsHtml}${schoolsHtml}${skillsHtml}${languagesHtml}
    </div>`;
  } else if (template === 'metro') {
    body = `<div class="page metro">
      <div class="band"><div class="who">${head}</div>${photoHtml}</div>
      ${contact.length ? `<div class="strip">${contact.map((c) => `<span>${escapeHtml(c)}</span>`).join('')}</div>` : ''}
      <div class="cols">
        <div class="main">${summaryHtml}${jobsHtml}</div>
        <div class="rail">${schoolsHtml}${skillsHtml}${languagesHtml}</div>
      </div>
    </div>`;
  } else if (template === 'timeline') {
    body = `<div class="page timeline">
      <div class="header">
        ${photoHtml}
        <div class="who">${head}</div>
        <div class="contacts">${contact.map((c) => `<div>${escapeHtml(c)}</div>`).join('')}</div>
      </div>
      ${summaryHtml}${jobsHtml}${schoolsHtml}
      <div class="pair">${skillsHtml}${languagesHtml}</div>
    </div>`;
  } else {
    body = `<div class="page ${template}">
      <div class="header">
        <div>${head}<div class="contacts">${contact.map(escapeHtml).join('  ·  ')}</div></div>
        ${photoHtml}
      </div>
      <div class="content">
        ${summaryHtml}${jobsHtml}${schoolsHtml}
        <div class="pair">${skillsHtml}${languagesHtml}</div>
      </div>
    </div>`;
  }

  return madeHere(wrapPrintHtml(
    body,
    `
    ${pageCss(MARGIN)}
    html, body { padding: 0; margin: 0; }
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; font-family: system-ui, "Noto Sans Devanagari", sans-serif; color: #000; font-size: ${base}pt; line-height: 1.35; }
    /* A full page; a resume too long for one sheet continues on the next instead of being cut off. */
    .page { width: ${PAGE.width}mm; min-height: ${PAGE.height}mm; position: relative; overflow-wrap: anywhere; }
    .name { font-size: ${base + 13}pt; font-weight: 900; line-height: 1.05; }
    .title { font-size: ${base + 2}pt; font-weight: 600; margin-top: 1mm; }
    .contacts { margin-top: 2mm; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 6mm; padding-bottom: 3mm; border-bottom: 0.8mm solid #000; }
    .photo { width: 30mm; height: 37mm; border: 0.5mm solid #000; overflow: hidden; flex-shrink: 0; }
    .photo img { width: 100%; height: 100%; object-fit: cover; }
    /* Items and headings stay whole; a section longer than the rest of the page carries on over the break. */
    .section { margin-top: 4mm; }
    .sh { break-after: avoid; }
    .sh { font-weight: 900; text-transform: uppercase; letter-spacing: 1.2pt; font-size: ${base}pt; border-bottom: 0.3mm solid #000; padding-bottom: 0.8mm; margin-bottom: 1.6mm; }
    .item { margin-bottom: 2.4mm; break-inside: avoid; }
    .row { display: flex; justify-content: space-between; gap: 4mm; }
    .row span { white-space: nowrap; }
    .sub { font-style: italic; }
    ul { margin: 1mm 0 0; padding-left: 5mm; }
    li { margin: 0.4mm 0; }
    ul.plain { list-style: none; padding-left: 0; }
    p { margin: 0; }
    .pair { display: flex; gap: 8mm; }
    .pair .section { flex: 1; }

    .compact .section { margin-top: 2.6mm; }
    .compact .item { margin-bottom: 1.6mm; }

    .sidebar { display: flex; gap: 7mm; }
    .sidebar .side { width: 55mm; flex-shrink: 0; border-right: 0.5mm solid #000; padding-right: 6mm; }
    .sidebar .side .photo { width: 100%; height: 60mm; margin-bottom: 2mm; }
    .sidebar .main { flex: 1; min-width: 0; }
    .sidebar .main .name { padding-bottom: 1mm; }
    .contact { word-break: break-word; margin-bottom: 1mm; }

    .executive .header { background: #000; color: #fff; margin: 0 0 1mm; padding: 7mm 8mm; border: none; align-items: center; }
    .executive .name { font-size: ${base + 15}pt; letter-spacing: 0.5pt; }
    .executive .title { text-transform: uppercase; letter-spacing: 2pt; font-size: ${base + 1}pt; }
    .executive .contacts { margin-top: 3mm; font-weight: 600; }
    .executive .photo { border: 0.8mm solid #fff; }
    .executive .content { padding: 0 2mm; }
    .executive .sh { border-bottom: 0.6mm solid #000; padding-bottom: 0; }
    .executive .sh span { display: inline-block; background: #000; color: #fff; padding: 0.8mm 3mm 0.5mm; letter-spacing: 1.5pt; }

    .elegant { font-family: Georgia, "Noto Serif", "Noto Serif Devanagari", serif; }
    .elegant .header { display: block; text-align: center; border-bottom: none; padding-bottom: 2mm; }
    .elegant .header::after { content: ''; display: block; margin: 3mm auto 0; height: 1.6mm; border-top: 0.3mm solid #000; border-bottom: 0.3mm solid #000; }
    .elegant .photo { margin: 0 auto 3mm; width: 28mm; height: 35mm; border-radius: 1mm; }
    .elegant .name { font-variant: small-caps; font-weight: 700; letter-spacing: 3pt; font-size: ${base + 14}pt; }
    .elegant .title { font-style: italic; font-weight: 400; margin-top: 1.5mm; }
    .elegant .contacts i { font-style: normal; font-size: ${base - 4}pt; margin: 0 2.5mm; vertical-align: middle; }
    .elegant .sh { text-align: center; border: none; font-weight: 700; font-variant: small-caps; text-transform: none; letter-spacing: 2.5pt; font-size: ${base + 2}pt; display: flex; align-items: center; gap: 4mm; }
    .elegant .sh::before, .elegant .sh::after { content: ''; flex: 1; border-top: 0.3mm solid #000; }
    .elegant .sub { font-style: italic; }
    .elegant p { text-align: justify; }

    .timeline .header { align-items: center; border-bottom: 1.2mm solid #000; }
    .timeline .who { flex: 1; min-width: 50%; }
    .timeline .name { text-transform: uppercase; letter-spacing: 1pt; }
    .timeline .contacts { margin: 0; text-align: right; font-size: ${base - 0.5}pt; line-height: 1.5; }
    .timeline .photo { width: 26mm; height: 32mm; }
    .timeline .sh { border: none; display: flex; align-items: center; gap: 2.5mm; }
    .timeline .sh::before { content: ''; width: 3.2mm; height: 3.2mm; background: #000; flex-shrink: 0; }
    .timeline .section > p { padding-left: 5.7mm; }
    .tl { display: flex; break-inside: avoid; }
    .tl-date { width: 27mm; flex-shrink: 0; text-align: right; padding: 0 4mm 0 0; font-weight: 700; font-size: ${base - 0.5}pt; }
    .tl-body { flex: 1; min-width: 0; border-left: 0.5mm solid #000; padding: 0 0 2.6mm 4.5mm; position: relative; }
    .tl-body::before { content: ''; position: absolute; left: -1.85mm; top: 1mm; width: 2.4mm; height: 2.4mm; border-radius: 50%; background: #fff; border: 0.5mm solid #000; }
    .tl:last-child .tl-body { padding-bottom: 0.5mm; }

    .chips { display: flex; flex-wrap: wrap; gap: 1.2mm; }
    .chips span { border: 0.3mm solid #000; border-radius: 1mm; padding: 0.3mm 1.8mm; font-size: ${base - 1}pt; line-height: 1.35; }

    /* Monogram: initials block, serif name, section heads in a left margin beside a hairline. */
    .monogram .header { align-items: center; gap: 5mm; border-bottom: none; padding-bottom: 3mm; position: relative; }
    .monogram .header::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 1.4mm; border-top: 0.8mm solid #000; border-bottom: 0.25mm solid #000; }
    .monogram .mono { width: 22mm; height: 22mm; flex: none; border: 0.8mm solid #000; display: flex; align-items: center; justify-content: center; padding: 1mm; }
    .monogram .mono span { width: 100%; height: 100%; border: 0.25mm solid #000; display: flex; align-items: center; justify-content: center; font-family: Georgia, "Noto Serif", serif; font-size: 22pt; font-weight: 700; letter-spacing: 1pt; }
    .monogram .photo { width: 24mm; height: 30mm; outline: 0.25mm solid #000; outline-offset: 0.8mm; }
    .monogram .who { flex: 1; min-width: 0; }
    .monogram .name { font-family: Georgia, "Noto Serif", serif; font-weight: 700; text-transform: uppercase; letter-spacing: 2pt; font-size: ${base + 11}pt; }
    .monogram .title { font-weight: 400; font-style: italic; font-family: Georgia, "Noto Serif", serif; }
    .monogram .contacts { margin: 0; text-align: right; font-size: ${base - 0.5}pt; line-height: 1.5; flex: none; max-width: 62mm; }
    .monogram .section { position: relative; padding-left: 38mm; margin-top: 3.6mm; background: linear-gradient(#000, #000) 34.5mm 0.6mm / 0.3mm calc(100% - 0.6mm) no-repeat; }
    .monogram .sh { position: absolute; left: 0; top: 0; width: 31mm; text-align: right; border: none; padding: 0; margin: 0; font-family: Georgia, "Noto Serif", serif; font-variant: small-caps; text-transform: none; font-size: ${base + 1}pt; letter-spacing: 1pt; }
    .monogram .sh::after { content: ''; display: block; width: 8mm; margin: 1mm 0 0 auto; border-top: 0.6mm solid #000; }
    .monogram .item { margin-bottom: 2mm; }
    .monogram .row b { font-size: ${base + 0.5}pt; }

    /* Metro: a black name band, a ruled contact strip, numbered heads, a rail for education and skills. */
    .metro { counter-reset: sec; }
    .metro .band { background: #000; color: #fff; display: flex; justify-content: space-between; align-items: center; gap: 6mm; padding: 6mm 7mm; }
    .metro .name { font-size: ${base + 16}pt; letter-spacing: -0.3pt; }
    .metro .title { font-weight: 400; text-transform: uppercase; letter-spacing: 2.5pt; font-size: ${base}pt; margin-top: 2mm; }
    .metro .photo { width: 26mm; height: 32mm; border: 0.8mm solid #fff; }
    .metro .strip { display: flex; flex-wrap: wrap; border-bottom: 0.6mm solid #000; }
    .metro .strip span { padding: 1.8mm 4mm; font-weight: 600; font-size: ${base - 0.5}pt; border-right: 0.3mm solid #000; }
    .metro .strip span:first-child { padding-left: 0; }
    .metro .strip span:last-child { border-right: none; }
    .metro .cols { display: flex; gap: 6mm; }
    .metro .main { flex: 1; min-width: 0; }
    .metro .rail { width: 56mm; flex: none; border-left: 0.6mm solid #000; padding-left: 5mm; }
    .metro .rail .row { flex-direction: column; gap: 0; }
    .metro .rail .row span { font-weight: 700; font-size: ${base - 1}pt; }
    .metro .sh { border-bottom: 0.25mm solid #000; padding-bottom: 1mm; display: flex; }
    .metro .sh span::before { counter-increment: sec; content: counter(sec, decimal-leading-zero); display: inline-block; background: #000; color: #fff; padding: 0.4mm 1.4mm; margin-right: 2.2mm; font-size: ${base - 1}pt; letter-spacing: 0.5pt; }
    `
  ));
}
