import { amountInWords, money, rupees, upiLink } from '@/lib/bills/gst';
import { escapeHtml, pageCss, printableBox, wrapPrintHtml } from '@/lib/documents/html';
import { qrSvg } from '@/lib/printables/codes';
import { signatureSvg } from '@/lib/signature-svg';

/* Office forms: rent receipts, salary slips, certificates and visiting cards. Black only. */

/** Printable area of A4 with 8 mm margins, from the shared A4 page system. */
const { width: PAGE_W, height: PAGE_H } = printableBox();

const e = (value: string) => escapeHtml(value.trim());

const BASE_CSS = `
  ${pageCss()}
  html, body { padding: 0; margin: 0; }
  body { font-family: system-ui, "Noto Sans Devanagari", sans-serif; color: #000; line-height: 1.35; }
  .page { width: ${PAGE_W}mm; height: ${PAGE_H}mm; box-sizing: border-box; position: relative; overflow: hidden; page-break-after: always; break-after: page; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  table { border-collapse: collapse; width: 100%; }
`;

const FINE_SERIF = '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, "Noto Serif", "Times New Roman", serif';

const r1 = (v: number) => Math.round(v * 100) / 100;

/* Plus ornaments: guilloche ropes and rosettes, laurel leaves. Plain black lines, sizes in mm. */

/** A guilloche rope: interlaced waves filling a `len` × `h` band along x. */
function waveRope(len: number, h: number, wave: number, sw: number) {
  const steps = Math.max(2, Math.round((len * 2) / wave));
  const half = len / steps;
  const mid = h / 2;
  const strand = (amp: number, phase: number) => {
    // Quadratic half-waves; the control point sits at twice the amplitude so each crest reaches it.
    const x0 = -2 * half + phase * 2 * half;
    let d = `M${r1(x0)} ${r1(mid)}Q${r1(x0 + half / 2)} ${r1(mid - 2 * amp)} ${r1(x0 + half)} ${r1(mid)}`;
    for (let x = x0 + 2 * half; x <= len + 2 * half; x += half) d += `T${r1(x)} ${r1(mid)}`;
    return `<path d="${d}" fill="none" stroke="#000" stroke-width="${sw}"/>`;
  };
  const amp = mid - sw;
  return [0, 1 / 3, 2 / 3].map((p) => strand(amp, p) + strand(amp * 0.45, p + 1 / 6)).join('');
}

/** A closed polar curve r(θ) around (cx, cy) as a path. */
function polarPath(cx: number, cy: number, radius: (t: number) => number, points: number) {
  const parts: string[] = [];
  for (let i = 0; i < points; i += 1) {
    const t = (i / points) * Math.PI * 2;
    const rr = radius(t);
    parts.push(`${i ? 'L' : 'M'}${r1(cx + rr * Math.cos(t))} ${r1(cy + rr * Math.sin(t))}`);
  }
  return `${parts.join('')}Z`;
}

/** A guilloche medallion: rings of interlaced lobes around a white centre of `inner` × r. */
function guillocheRings(cx: number, cy: number, r: number, sw: number, inner = 0.5) {
  const line = `fill="none" stroke="#000" stroke-width="${sw}"`;
  const out: string[] = [];
  for (let k = 0; k < 3; k += 1) {
    const phase = (k * Math.PI * 2) / 3;
    out.push(`<path d="${polarPath(cx, cy, (t) => r * (0.86 + 0.11 * Math.sin(18 * t + phase)), 216)}" ${line}/>`);
    out.push(`<path d="${polarPath(cx, cy, (t) => r * (inner + 0.2 + 0.09 * Math.sin(12 * t + phase)), 144)}" ${line}/>`);
  }
  out.push(`<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" ${line}/>`);
  out.push(`<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r * inner)}" fill="#fff" stroke="#000" stroke-width="${r1(sw * 2.4)}"/>`);
  return out.join('');
}

/** A pointed leaf from (x, y) towards `deg`. */
function leafPath(x: number, y: number, deg: number, len: number, width: number) {
  const a = (deg * Math.PI) / 180;
  const tx = x + Math.cos(a) * len;
  const ty = y + Math.sin(a) * len;
  const mx = x + Math.cos(a) * len * 0.5;
  const my = y + Math.sin(a) * len * 0.5;
  const px = -Math.sin(a) * width;
  const py = Math.cos(a) * width;
  return `M${r1(x)} ${r1(y)}Q${r1(mx + px)} ${r1(my + py)} ${r1(tx)} ${r1(ty)}Q${r1(mx - px)} ${r1(my - py)} ${r1(x)} ${r1(y)}Z`;
}

/** A laurel branch on a circle of radius r around (cx, cy), growing from angle a0 to a1 (degrees). */
function laurelBranch(cx: number, cy: number, r: number, a0: number, a1: number, leaf: number, sw: number) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const at = (d: number) => [cx + r * Math.cos(rad(d)), cy + r * Math.sin(rad(d))] as const;
  const [sx, sy] = at(a0);
  const [ex, ey] = at(a1);
  const sweep = a1 > a0 ? 1 : 0;
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const out = [`<path d="M${r1(sx)} ${r1(sy)}A${r1(r)} ${r1(r)} 0 ${large} ${sweep} ${r1(ex)} ${r1(ey)}" fill="none" stroke="#000" stroke-width="${sw}" stroke-linecap="round"/>`];
  const dir = a1 > a0 ? 1 : -1;
  const count = Math.max(3, Math.round((Math.abs(a1 - a0) * rad(1) * r) / (leaf * 0.62)));
  for (let i = 0; i < count; i += 1) {
    const d = a0 + ((a1 - a0) * (i + 0.3)) / count;
    const [x, y] = at(d);
    const heading = d + 90 * dir;
    out.push(`<path d="${leafPath(x, y, heading - 32 * dir, leaf, leaf * 0.24)}" fill="#000"/>`);
    out.push(`<path d="${leafPath(x, y, heading + 32 * dir, leaf * 0.92, leaf * 0.22)}" fill="none" stroke="#000" stroke-width="${sw}"/>`);
  }
  const [tx, ty] = at(a1 + 4 * dir);
  out.push(`<path d="${leafPath(ex, ey, Math.atan2(ty - ey, tx - ex) * (180 / Math.PI), leaf, leaf * 0.24)}" fill="#000"/>`);
  return out.join('');
}

/** Two laurel branches meeting at the top, around (cx, cy). */
function laurelWreath(cx: number, cy: number, r: number, leaf: number, sw: number) {
  return laurelBranch(cx, cy, r, 115, 250, leaf, sw) + laurelBranch(cx, cy, r, 65, -70, leaf, sw);
}

/** A small fleuron rule: lines, a diamond and dots. Width in mm. */
function fleuron(width: number) {
  const h = 4;
  const m = width / 2;
  return `<svg class="fleuron" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${h}" style="width:${width}mm;height:${h}mm"><path d="M0 2H${r1(m - 6)}M${r1(m + 6)} 2H${width}" stroke="#000" stroke-width="0.3"/><path d="M${r1(m)} 0.2L${r1(m + 1.8)} 2L${r1(m)} 3.8L${r1(m - 1.8)} 2Z" fill="#000"/><circle cx="${r1(m - 3.8)}" cy="2" r="0.6" fill="#000"/><circle cx="${r1(m + 3.8)}" cy="2" r="0.6" fill="#000"/><path d="M${r1(m - 6)} 2l-1.6 -1.2M${r1(m - 6)} 2l-1.6 1.2M${r1(m + 6)} 2l1.6 -1.2M${r1(m + 6)} 2l1.6 1.2" stroke="#000" stroke-width="0.3" stroke-linecap="round"/></svg>`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-01" → "January 2026". */
export function monthLabel(month: string) {
  const [y, m] = month.split('-').map(Number);
  if (!y || !m) return month;
  return `${MONTHS[m - 1]} ${y}`;
}

/** This month as "2026-01". */
export function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/** "2026-01" moved by a number of months. */
export function shiftMonth(month: string, by: number) {
  const [y, m] = month.split('-').map(Number);
  const index = y * 12 + (m - 1) + by;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

/** Every month from start to end, inclusive ("2026-01" … "2026-03"); at most 24. */
export function monthRange(start: string, end: string) {
  const [y1, m1] = start.split('-').map(Number);
  const [y2, m2] = (end || start).split('-').map(Number);
  if (!y1 || !m1) return [];
  const out: string[] = [];
  let y = y1;
  let m = m1;
  const lastY = y2 || y1;
  const lastM = m2 || m1;
  while ((y < lastY || (y === lastY && m <= lastM)) && out.length < 24) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out.length ? out : [`${y1}-${String(m1).padStart(2, '0')}`];
}

function lastDayOf(month: string) {
  const [y, m] = month.split('-').map(Number);
  const day = new Date(y, m, 0).getDate();
  return `${String(day).padStart(2, '0')} ${MONTHS[m - 1].slice(0, 3)} ${y}`;
}

/* Rent receipts */

export type RentTemplate = 'classic' | 'modern' | 'minimal' | 'boxed' | 'elegant' | 'counterfoil' | 'heritage' | 'banknote';
export const RENT_TEMPLATES: RentTemplate[] = ['classic', 'modern', 'minimal', 'boxed', 'elegant', 'counterfoil', 'heritage', 'banknote'];

export type RentReceiptInput = {
  tenant: string;
  landlord: string;
  landlordPan: string;
  address: string;
  rent: number;
  start: string;
  end: string;
  mode: 'Cash' | 'UPI' | 'Bank transfer' | 'Cheque';
  perPage: 2 | 3;
  stampBox: boolean;
  signature?: string[];
  template?: RentTemplate;
};

const BLANK = '________________';

/** A small corner bracket with a dot, drawn for the top-left corner. */
const CORNER_MARK = `<svg viewBox="0 0 10 10" xmlns="http://www.w3.org/2000/svg"><path d="M0.6 9.4V3.2Q0.6 0.6 3.2 0.6H9.4" fill="none" stroke="#000" stroke-width="0.7"/><path d="M2.6 9.4V4.4Q2.6 2.6 4.4 2.6H9.4" fill="none" stroke="#000" stroke-width="0.3"/><circle cx="5" cy="5" r="1" fill="#000"/></svg>`;
const CORNER_MARKS = ['tl', 'tr', 'bl', 'br'].map((c) => `<div class="cm ${c}">${CORNER_MARK}</div>`).join('');

/** A guilloche band 200 mm long; the box it sits in crops it to width. */
function ropeBand(h: number) {
  return `<svg class="rope" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 ${h}" preserveAspectRatio="xMinYMid slice">${waveRope(200, h, 7, 0.2)}</svg>`;
}

/** A guilloche medallion with the rupee sign in the middle. */
const RUPEE_SEAL = `<svg class="bseal" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${guillocheRings(50, 50, 48, 0.8, 0.46)}<text x="50" y="62" text-anchor="middle" font-size="34" font-weight="700" font-family="system-ui, sans-serif" fill="#000">₹</text></svg>`;

export function rentReceiptHtml(input: RentReceiptInput) {
  const template = input.template ?? 'classic';
  const months = monthRange(input.start, input.end);
  const sigWidth = template === 'counterfoil' ? 30 : 34;
  const sig = input.signature?.length ? signatureSvg(input.signature, sigWidth) : '<div style="height:12mm"></div>';
  const height = input.perPage === 3 ? 90 : 135;
  const tenant = e(input.tenant) || BLANK;
  const address = e(input.address) || BLANK;
  const landlord = e(input.landlord) || BLANK;
  const pan = input.landlordPan.trim() ? e(input.landlordPan.toUpperCase()) : '';
  const amount = rupees(input.rent);
  const words = escapeHtml(amountInWords(input.rent));
  const mode = escapeHtml(input.mode);
  const stamp = input.stampBox ? '<div class="stamp">Revenue<br/>stamp</div>' : '';
  const signBlock = `<div class="rright">${stamp}<div class="sign">${sig}<div class="line">Signature of landlord</div></div></div>`;
  const landlordBlock = `<div><div>Landlord: <b>${landlord}</b></div>${pan ? `<div>PAN: <b>${pan}</b></div>` : ''}</div>`;
  const foot = `<div class="rfoot">${landlordBlock}${signBlock}</div>`;

  const receipts = months.map((month, index) => {
    const no = index + 1;
    const date = escapeHtml(lastDayOf(month));
    const forMonth = escapeHtml(monthLabel(month));
    const sentence = `Received with thanks from <b>${tenant}</b> a sum of <b>${amount}</b> (<i>${words}</i>) by <b>${mode}</b> towards the rent for the month of <b>${forMonth}</b> for the premises at <b>${address}</b>.`;
    const style = `height:${height}mm`;
    switch (template) {
      case 'modern':
        return `<div class="receipt" style="${style}">
          <div class="mhead"><span class="rtitle">RENT RECEIPT</span><span>No. ${no} · ${date}</span></div>
          <div class="mbody">
            <p>Received with thanks from <b>${tenant}</b> by <b>${mode}</b> towards the rent for <b>${forMonth}</b> for the premises at <b>${address}</b>.</p>
            <div class="amt"><div class="lbl">AMOUNT</div><div class="v">${amount}</div><div class="w">${words}</div></div>
          </div>
          ${foot}
        </div>`;
      case 'minimal':
        return `<div class="receipt" style="${style}">
          <div class="nhead"><span class="cap">Rent receipt</span><span>No. ${no}</span><span>${date}</span></div>
          <div class="big">${amount}</div>
          <p>${sentence}</p>
          ${foot}
        </div>`;
      case 'boxed':
        return `<div class="receipt" style="${style}">
          <div class="btitle">RENT RECEIPT</div>
          <table class="form">
            <tr><th>Receipt no.</th><td>${no}</td><th>Date</th><td>${date}</td></tr>
            <tr><th>Received from</th><td colspan="3"><b>${tenant}</b></td></tr>
            <tr><th>Amount</th><td><b>${amount}</b></td><th>Paid by</th><td>${mode}</td></tr>
            <tr><th>In words</th><td colspan="3"><i>${words}</i></td></tr>
            <tr><th>Rent for</th><td><b>${forMonth}</b></td><th>Landlord PAN</th><td>${pan || '–'}</td></tr>
            <tr><th>Premises</th><td colspan="3">${address}</td></tr>
          </table>
          <div class="rfoot"><div>Landlord: <b>${landlord}</b></div>${signBlock}</div>
        </div>`;
      case 'elegant':
        return `<div class="receipt" style="${style}"><div class="einner">
          <div class="etitle"><span>Rent Receipt</span></div>
          <div class="emeta">No. ${no} &nbsp;·&nbsp; ${date}</div>
          <p>${sentence}</p>
          ${foot}
        </div></div>`;
      case 'heritage':
        return `<div class="receipt" style="${style}"><div class="hfr">${CORNER_MARKS}
          <div class="htop"><span>No. ${no}</span><span class="htitle">Rent Receipt</span><span>${date}</span></div>
          ${fleuron(64)}
          <p>${sentence}</p>
          ${foot}
        </div></div>`;
      case 'banknote':
        return `<div class="receipt" style="${style}">
          <div class="gband">${ropeBand(6)}<span>RENT RECEIPT</span></div>
          <div class="bmid">
            ${RUPEE_SEAL}
            <div class="btext">
              <div class="bmeta"><span>No. <b>${no}</b></span><span>Date <b>${date}</b></span><span>For <b>${forMonth}</b></span></div>
              <p>Received with thanks from <b>${tenant}</b> by <b>${mode}</b> towards the rent for the premises at <b>${address}</b>.</p>
            </div>
            <div class="bamt"><div class="lbl">Amount received</div><div class="v">${amount}</div><div class="w">${words}</div></div>
          </div>
          <div>${foot}<div class="micro">${'RENT RECEIPT ✦ RECEIVED WITH THANKS ✦ '.repeat(8)}</div></div>
        </div>`;
      case 'counterfoil':
        return `<div class="receipt" style="${style}">
          <div class="stub">
            <div class="stitle">COUNTERFOIL</div>
            <div>No. <b>${no}</b></div>
            <div>${date}</div>
            <div class="sk">Rent for</div><div><b>${forMonth}</b></div>
            <div class="sk">From</div><div><b>${tenant}</b></div>
            <div class="sk">Amount</div><div class="samt">${amount}</div>
            <div>${mode}</div>
          </div>
          <div class="main">
            <div class="rhead"><span class="rtitle">RENT RECEIPT</span><span>No. ${no} · ${date}</span></div>
            <p>${sentence}</p>
            ${foot}
          </div>
        </div>`;
      default:
        return `<div class="receipt" style="${style}">
          <div class="rhead"><span class="rtitle">RENT RECEIPT</span><span>No. ${no} · ${date}</span></div>
          <p>${sentence}</p>
          ${foot}
        </div>`;
    }
  });
  const pages: string[] = [];
  for (let i = 0; i < receipts.length; i += input.perPage) {
    pages.push(`<div class="page t-${template} per-${input.perPage}">${receipts.slice(i, i + input.perPage).join('')}</div>`);
  }
  return wrapPrintHtml(pages.join(''), `${BASE_CSS}${RENT_CSS}`);
}

const RENT_CSS = `
  body { font-size: 11pt; }
  .receipt { box-sizing: border-box; border: 0.5mm solid #000; padding: 6mm 8mm; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; }
  .receipt + .receipt { border-top: 0.5mm dashed #000; }
  .rhead { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 0.4mm solid #000; padding-bottom: 1.5mm; }
  .rtitle { font-weight: 900; font-size: 14pt; letter-spacing: 1.5pt; }
  p { margin: 3mm 0; line-height: 1.6; }
  .rfoot { display: flex; justify-content: space-between; align-items: flex-end; gap: 6mm; }
  .rright { display: flex; align-items: flex-end; gap: 6mm; }
  .stamp { width: 20mm; height: 22mm; border: 0.4mm dashed #000; font-size: 8pt; display: flex; align-items: center; justify-content: center; text-align: center; flex: none; }
  .sign { width: 55mm; text-align: center; }
  .sign .line { border-top: 0.4mm solid #000; padding-top: 1mm; font-size: 9pt; }

  /* Modern: black header strip and an amount panel. */
  .t-modern .receipt { padding: 0; border-width: 0.6mm; }
  .t-modern .receipt + .receipt { border-top: 0.6mm solid #000; margin-top: 4mm; }
  .t-modern .mhead { display: flex; justify-content: space-between; align-items: center; background: #000; color: #fff; padding: 2.2mm 6mm; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .t-modern .mbody { display: flex; gap: 6mm; padding: 0 6mm; align-items: center; }
  .t-modern .mbody p { flex: 1; }
  .t-modern .amt { width: 54mm; border: 0.6mm solid #000; padding: 2mm 3mm; flex: none; }
  .t-modern .amt .lbl { font-size: 7.5pt; font-weight: 800; letter-spacing: 1.2pt; }
  .t-modern .amt .v { font-size: 17pt; font-weight: 900; }
  .t-modern .amt .w { font-size: 7.5pt; font-style: italic; line-height: 1.3; }
  .t-modern .rfoot { padding: 0 6mm 4mm; }

  /* Minimal: hairlines only, big amount. */
  .t-minimal .receipt { border: none; border-bottom: 0.3mm dashed #000; padding: 5mm 4mm; }
  .t-minimal .receipt + .receipt { border-top: none; }
  .t-minimal .nhead { display: flex; gap: 6mm; font-size: 9pt; border-bottom: 0.25mm solid #000; padding-bottom: 1.2mm; }
  .t-minimal .nhead .cap { font-weight: 800; text-transform: uppercase; letter-spacing: 2pt; flex: 1; }
  .t-minimal .big { font-size: 20pt; font-weight: 300; margin-top: 2mm; }
  .t-minimal p { margin: 1mm 0 2mm; font-size: 10pt; }
  .t-minimal .stamp { border-width: 0.25mm; }
  .t-minimal .sign .line { border-top-width: 0.25mm; }

  /* Boxed: a filled-in form grid. */
  .t-boxed .receipt { padding: 4mm 6mm; border-width: 0.7mm; }
  .t-boxed .receipt + .receipt { margin-top: 0; border-top: 0.5mm dashed #000; }
  .t-boxed .btitle { text-align: center; font-weight: 900; letter-spacing: 3pt; font-size: 12.5pt; border: 0.5mm solid #000; align-self: center; padding: 0.6mm 6mm; }
  .t-boxed .form { table-layout: fixed; }
  .t-boxed .form th, .t-boxed .form td { border: 0.35mm solid #000; padding: 1mm 2mm; font-size: 9.5pt; vertical-align: top; }
  .t-boxed .form th { width: 28mm; text-align: left; font-size: 8pt; text-transform: uppercase; letter-spacing: 0.4pt; }

  /* Elegant: serif, double frame, centred title. */
  .t-elegant { font-family: Georgia, "Noto Serif", "Times New Roman", serif; }
  .t-elegant .receipt { border: 1.4mm double #000; padding: 1.4mm; }
  .t-elegant .receipt + .receipt { border-top: 1.4mm double #000; margin-top: 3mm; }
  .t-elegant .einner { height: 100%; box-sizing: border-box; border: 0.25mm solid #000; padding: 4mm 7mm; display: flex; flex-direction: column; justify-content: space-between; }
  .t-elegant .etitle { display: flex; align-items: center; gap: 4mm; font-style: italic; font-size: 16pt; }
  .t-elegant .etitle::before, .t-elegant .etitle::after { content: ''; flex: 1; border-top: 0.3mm solid #000; }
  .t-elegant .emeta { text-align: center; font-size: 9pt; letter-spacing: 1pt; }
  .t-elegant p { text-align: center; margin: 2mm 0; }

  /* Counterfoil: a stub the landlord keeps, like a receipt book. */
  .t-counterfoil .receipt { flex-direction: row; padding: 0; }
  .t-counterfoil .stub { width: 44mm; flex: none; border-right: 0.5mm dashed #000; padding: 4mm 3mm; font-size: 8.5pt; line-height: 1.3; display: flex; flex-direction: column; gap: 0.4mm; overflow: hidden; }
  .t-counterfoil .stitle { font-weight: 900; letter-spacing: 1pt; border-bottom: 0.4mm solid #000; padding-bottom: 1mm; margin-bottom: 1mm; }
  .t-counterfoil .sk { font-size: 7pt; text-transform: uppercase; letter-spacing: 0.6pt; margin-top: 1mm; }
  .t-counterfoil .samt { font-size: 12pt; font-weight: 900; }
  .t-counterfoil .main { flex: 1; padding: 4mm 6mm; display: flex; flex-direction: column; justify-content: space-between; min-width: 0; }
  .t-counterfoil p { font-size: 10pt; line-height: 1.5; }
  .t-counterfoil .sign { width: 46mm; }
  .t-counterfoil .stamp { width: 17mm; height: 19mm; }

  /* Heritage: serif, framed twice with corner brackets, a fleuron under the title. */
  .t-heritage { font-family: ${FINE_SERIF}; }
  .t-heritage .receipt { border: 0.9mm solid #000; padding: 1.3mm; }
  .t-heritage .receipt + .receipt { border-top: 0.9mm solid #000; margin-top: 3mm; }
  .t-heritage .hfr { position: relative; height: 100%; border: 0.3mm solid #000; padding: 4mm 10mm 3.5mm; display: flex; flex-direction: column; justify-content: space-between; }
  .t-heritage .cm { position: absolute; width: 6mm; height: 6mm; }
  .t-heritage .cm svg { display: block; width: 100%; height: 100%; }
  .t-heritage .tl { left: 1mm; top: 1mm; }
  .t-heritage .tr { right: 1mm; top: 1mm; transform: scaleX(-1); }
  .t-heritage .bl { left: 1mm; bottom: 1mm; transform: scaleY(-1); }
  .t-heritage .br { right: 1mm; bottom: 1mm; transform: scale(-1, -1); }
  .t-heritage .htop { display: flex; justify-content: space-between; align-items: baseline; font-size: 9.5pt; letter-spacing: 0.6pt; }
  .t-heritage .htitle { font-size: 17pt; font-variant: small-caps; letter-spacing: 3pt; font-weight: 600; }
  .t-heritage .fleuron { display: block; margin: 0.5mm auto 0; }
  .t-heritage.per-2 .htitle { font-size: 21pt; }
  .t-heritage.per-2 p { font-size: 12.5pt; line-height: 1.75; }
  .t-heritage.per-2 .hfr { padding: 6mm 12mm 5mm; }
  .t-heritage p { text-align: center; margin: 2mm 0; }
  .t-heritage .stamp { border-style: solid; border-width: 0.3mm; outline: 0.3mm solid #000; outline-offset: 0.6mm; }
  .t-heritage .sign .line { border-top-width: 0.3mm; font-style: italic; }

  /* Banknote: guilloche band and medallion, amount in a framed panel. */
  .t-banknote .receipt { border: 0.6mm solid #000; padding: 3mm 6mm 3.5mm; }
  .t-banknote .receipt + .receipt { border-top: 0.6mm solid #000; margin-top: 3mm; }
  .t-banknote .gband { position: relative; height: 6mm; border-top: 0.3mm solid #000; border-bottom: 0.3mm solid #000; display: flex; align-items: center; justify-content: center; }
  .t-banknote .rope { position: absolute; inset: 0; width: 100%; height: 100%; }
  .t-banknote .gband span { position: relative; background: #fff; border: 0.5mm solid #000; padding: 0.3mm 5mm; font-weight: 900; letter-spacing: 3pt; font-size: 10pt; }
  .t-banknote .bmid { display: flex; align-items: center; gap: 5mm; }
  .t-banknote .bseal { width: 25mm; height: 25mm; flex: none; }
  .t-banknote .btext { flex: 1; min-width: 0; }
  .t-banknote .bmeta { display: flex; gap: 5mm; flex-wrap: wrap; font-size: 9pt; border-bottom: 0.25mm solid #000; padding-bottom: 1mm; }
  .t-banknote .btext p { margin: 1.5mm 0 0; line-height: 1.45; font-size: 10pt; }
  .t-banknote .bamt { width: 50mm; flex: none; border: 1.2mm double #000; padding: 1.5mm 3mm; text-align: center; }
  .t-banknote .bamt .lbl { font-size: 7pt; font-weight: 800; letter-spacing: 1.2pt; text-transform: uppercase; }
  .t-banknote .bamt .v { font-size: 17pt; font-weight: 900; line-height: 1.2; }
  .t-banknote .bamt .w { font-size: 7.5pt; font-style: italic; line-height: 1.25; }
  .t-banknote.per-2 .bseal { width: 32mm; height: 32mm; }
  .t-banknote.per-2 .btext p { font-size: 11.5pt; line-height: 1.55; }
  .t-banknote.per-2 .bmeta { font-size: 10pt; }
  .t-banknote.per-2 .bamt { width: 56mm; padding: 3mm; }
  .t-banknote.per-2 .bamt .v { font-size: 20pt; }
  .t-banknote.per-2 .gband { height: 8mm; }
  .t-banknote .micro { margin-top: 1.6mm; border-top: 0.25mm solid #000; padding-top: 0.4mm; font-size: 4.6pt; letter-spacing: 0.8pt; white-space: nowrap; overflow: hidden; font-weight: 700; }
`;

/* Salary slip */

export type SlipRow = { label: string; amount: number };

export type SlipTemplate = 'classic' | 'modern' | 'minimal' | 'boxed' | 'elegant' | 'twin' | 'corporate' | 'crest';
export const SLIP_TEMPLATES: SlipTemplate[] = ['classic', 'modern', 'minimal', 'boxed', 'elegant', 'twin', 'corporate', 'crest'];

/** Up to two initials of a name, for monograms. */
function initialsOf(text: string, fallback = 'A4') {
  const letters = text
    .replace(/[^\p{L}\s]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 1 || /\p{Lu}/u.test(w))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  return letters || fallback;
}

/** A monogram in a ring inside a laurel wreath. */
function crestSvg(initials: string, size: number) {
  return `<svg class="crestmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" style="width:${size}mm;height:${size}mm">${laurelWreath(50, 52, 42, 10, 1)}<circle cx="50" cy="52" r="29" fill="none" stroke="#000" stroke-width="2.4"/><circle cx="50" cy="52" r="25.5" fill="none" stroke="#000" stroke-width="0.7"/><text x="50" y="${initials.length > 1 ? 61.5 : 62.5}" text-anchor="middle" font-family='${FINE_SERIF}' font-size="${initials.length > 1 ? 26 : 30}" font-weight="700" fill="#000">${escapeHtml(initials)}</text></svg>`;
}

export type SalarySlipInput = {
  company: string;
  companyAddress: string;
  month: string;
  employee: string;
  employeeId: string;
  designation: string;
  department: string;
  pan: string;
  bank: string;
  daysPaid: string;
  earnings: SlipRow[];
  deductions: SlipRow[];
  signature?: string[];
  template?: SlipTemplate;
};

export const DEFAULT_EARNINGS = ['Basic', 'HRA', 'Conveyance', 'Special allowance', 'Other'];
export const DEFAULT_DEDUCTIONS = ['Provident fund (PF)', 'ESI', 'Professional tax', 'TDS', 'Advance'];

export function salarySlipHtml(input: SalarySlipInput) {
  const template = input.template ?? 'classic';
  const earn = input.earnings.filter((row) => row.label.trim() && row.amount > 0);
  const ded = input.deductions.filter((row) => row.label.trim() && row.amount > 0);
  const gross = earn.reduce((sum, row) => sum + row.amount, 0);
  const totalDed = ded.reduce((sum, row) => sum + row.amount, 0);
  const net = gross - totalDed;
  const rows = Math.max(earn.length, ded.length, 1);
  const lines = Array.from({ length: rows }, (_, i) => {
    const a = earn[i];
    const b = ded[i];
    return `<tr><td>${a ? e(a.label) : ''}</td><td class="r">${a ? money(a.amount) : ''}</td><td>${b ? e(b.label) : ''}</td><td class="r">${b ? money(b.amount) : ''}</td></tr>`;
  }).join('');
  const info: [string, string][] = [
    ['Employee', input.employee],
    ['Employee ID', input.employeeId],
    ['Designation', input.designation],
    ['Department', input.department],
    ['PAN', input.pan.toUpperCase()],
    ['Bank A/c', input.bank],
    ['Days paid', input.daysPaid],
  ];
  const infoRows = info.filter(([, v]) => v.trim());
  const half = Math.ceil(infoRows.length / 2);
  const infoHtml = Array.from({ length: half }, (_, i) => {
    const a = infoRows[i];
    const b = infoRows[i + half];
    return `<tr><td class="k">${a[0]}</td><td>${e(a[1])}</td>${b ? `<td class="k">${b[0]}</td><td>${e(b[1])}</td>` : '<td></td><td></td>'}</tr>`;
  }).join('');
  const twin = template === 'twin';
  const sig = input.signature?.length ? signatureSvg(input.signature, twin ? 28 : 36) : `<div style="height:${twin ? 9 : 14}mm"></div>`;
  const company = e(input.company) || 'Company name';
  const address = input.companyAddress.trim() ? e(input.companyAddress).replaceAll('\n', ', ') : '';
  const monthText = escapeHtml(monthLabel(input.month).toUpperCase());
  const netText = rupees(net);
  const words = escapeHtml(amountInWords(Math.max(0, net)));
  const foot = (note = 'This is a computer generated salary slip.') =>
    `<div class="foot"><div class="note">${note}</div><div class="sign">${sig}<div class="line">Authorised signatory</div></div></div>`;
  const moneyTable = `<table class="money">
    <thead><tr><th>Earnings</th><th class="r">Amount (₹)</th><th>Deductions</th><th class="r">Amount (₹)</th></tr></thead>
    <tbody>${lines}</tbody>
    <tfoot><tr><td><b>Gross earnings</b></td><td class="r"><b>${money(gross)}</b></td><td><b>Total deductions</b></td><td class="r"><b>${money(totalDed)}</b></td></tr></tfoot>
  </table>`;

  const classicSlip = (copy?: string) => `<div class="slip">
    <div class="co">${company}</div>
    ${address ? `<div class="center">${address}</div>` : ''}
    <div class="bar">SALARY SLIP · ${monthText}${copy ? ` · ${copy}` : ''}</div>
    <table class="info">${infoHtml}</table>
    ${moneyTable}
    <div class="net"><span>NET PAY</span><span>${netText}</span></div>
    <div class="words">${words}</div>
    ${foot(copy ? 'Computer generated. Cut along the dashed line.' : undefined)}
  </div>`;

  const col = (title: string, list: SlipRow[], total: number, totalLabel: string) =>
    `<table class="col"><thead><tr><th>${title}</th><th class="r">₹</th></tr></thead><tbody>${
      list.length ? list.map((row) => `<tr><td>${e(row.label)}</td><td class="r">${money(row.amount)}</td></tr>`).join('') : '<tr><td>–</td><td></td></tr>'
    }</tbody><tfoot><tr><td>${totalLabel}</td><td class="r">${money(total)}</td></tr></tfoot></table>`;

  let body: string;
  if (template === 'modern') {
    body = `<div class="slip">
      <div class="mhead">
        <div><div class="co">${company}</div>${address ? `<div>${address}</div>` : ''}</div>
        <div class="ptitle"><div class="pt">PAYSLIP</div><div>${monthText}</div></div>
      </div>
      <table class="info">${infoHtml}</table>
      <div class="two">${col('Earnings', earn, gross, 'Gross earnings')}${col('Deductions', ded, totalDed, 'Total deductions')}</div>
      <div class="net"><span>NET PAY</span><span>${netText}</span></div>
      <div class="words">${words}</div>
      ${foot()}
    </div>`;
  } else if (template === 'corporate') {
    const cells = infoRows.map(([k, v]) => `<div class="cell"><div class="k">${k}</div><div class="v">${e(v)}</div></div>`).join('');
    body = `<div class="slip">
      <div class="chead">
        <div class="mark">${escapeHtml(initialsOf(input.company, 'CO'))}</div>
        <div class="cname"><div class="co">${company}</div>${address ? `<div class="addr">${address}</div>` : ''}</div>
        <div class="ptitle"><div class="pt">PAYSLIP</div><div class="pm">${monthText}</div></div>
      </div>
      <div class="cells">${cells}</div>
      <div class="stats">
        <div><div class="k">Gross earnings</div><div class="v">${rupees(gross)}</div></div>
        <div><div class="k">Total deductions</div><div class="v">${rupees(totalDed)}</div></div>
        <div class="netbox"><div class="k">Net pay</div><div class="v">${netText}</div></div>
      </div>
      <div class="two">${col('Earnings', earn, gross, 'Gross earnings')}${col('Deductions', ded, totalDed, 'Total deductions')}</div>
      <div class="words"><b>Net pay in words:</b> ${words}</div>
      ${foot()}
    </div>`;
  } else if (template === 'crest') {
    const infoList = infoRows.map(([k, v]) => `<tr><td class="k"><span>${k}</span></td><td>${e(v)}</td></tr>`).join('');
    body = `<div class="slip">${CORNER_MARKS}
      ${crestSvg(initialsOf(input.company, 'CO'), 24)}
      <div class="co">${company}</div>
      ${address ? `<div class="center addr">${address}</div>` : ''}
      <div class="ctitle"><span>Salary Slip</span></div>
      <div class="cmonth">${escapeHtml(monthLabel(input.month))}</div>
      <table class="info">${infoList}</table>
      ${moneyTable}
      <div class="net"><span>Net pay</span><span>${netText}</span></div>
      <div class="words">${words}</div>
      ${foot()}
    </div>`;
  } else if (twin) {
    body = `<div class="half">${classicSlip('EMPLOYEE COPY')}</div><div class="cut">cut here</div><div class="half">${classicSlip('OFFICE COPY')}</div>`;
  } else {
    body = classicSlip();
  }

  // One slip flows onto a second page when it holds more than fits; the twin halves are fixed.
  return wrapPrintHtml(`<div class="page t-${template}${twin ? '' : ' flow'}">${body}</div>`, `${BASE_CSS}${SLIP_CSS}`);
}

const SLIP_CSS = `
  body { font-size: 10.5pt; }
  .page.flow { height: auto; overflow: visible; }
  .slip { border: 0.6mm solid #000; padding: 8mm; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
  .money tr, .net, .words, .foot { break-inside: avoid; }
  .co { text-align: center; font-size: 18pt; font-weight: 900; }
  .center { text-align: center; }
  .bar { margin: 4mm -8mm; background: #000; color: #fff; text-align: center; font-weight: 800; letter-spacing: 1.5pt; padding: 2mm; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  td, th { border: none; padding: 1.2mm 1.6mm; text-align: left; vertical-align: top; }
  .info td.k { font-weight: 700; width: 30mm; }
  .money { margin-top: 4mm; border: 0.5mm solid #000; }
  .money th { border-bottom: 0.5mm solid #000; text-transform: uppercase; font-size: 9pt; }
  .money th:nth-child(2), .money td:nth-child(2) { border-right: 0.5mm solid #000; }
  .money tfoot td { border-top: 0.5mm solid #000; }
  .r { text-align: right; white-space: nowrap; }
  .net { display: flex; justify-content: space-between; border: 0.8mm solid #000; margin-top: 4mm; padding: 3mm 4mm; font-size: 15pt; font-weight: 900; }
  .words { margin-top: 2mm; font-style: italic; }
  .foot { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 14mm; }
  .note { font-size: 8.5pt; }
  .sign { width: 60mm; text-align: center; }
  .sign .line { border-top: 0.4mm solid #000; padding-top: 1mm; }

  /* Modern: left-aligned header, separate earning/deduction columns, black net bar. */
  .t-modern .slip { border: none; padding: 4mm 2mm; }
  .t-modern .mhead { display: flex; justify-content: space-between; align-items: flex-end; gap: 6mm; border-bottom: 1.6mm solid #000; padding-bottom: 3mm; margin-bottom: 4mm; }
  .t-modern .co { text-align: left; font-size: 20pt; line-height: 1.1; }
  .t-modern .ptitle { text-align: right; font-weight: 700; letter-spacing: 1pt; }
  .t-modern .pt { font-size: 24pt; font-weight: 900; letter-spacing: 4pt; line-height: 1; }
  .t-modern .info td { border-bottom: 0.25mm solid #000; }
  .t-modern .info td.k { font-size: 8pt; text-transform: uppercase; letter-spacing: 0.6pt; }
  .t-modern .two { display: flex; gap: 6mm; margin-top: 5mm; align-items: flex-start; }
  .t-modern .col th { background: #000; color: #fff; text-transform: uppercase; font-size: 8.5pt; letter-spacing: 0.8pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .t-modern .col td { border-bottom: 0.25mm solid #000; }
  .t-modern .col tfoot td { border-top: 0.6mm solid #000; border-bottom: none; font-weight: 800; }
  .t-modern .net { background: #000; color: #fff; border: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

  /* Minimal: no frame, light rules. */
  .t-minimal .slip { border: none; padding: 4mm 2mm; }
  .t-minimal .co { font-weight: 700; letter-spacing: 1pt; }
  .t-minimal .bar { margin: 4mm 0; background: none; color: #000; border-top: 0.25mm solid #000; border-bottom: 0.25mm solid #000; font-weight: 600; letter-spacing: 3pt; font-size: 9.5pt; padding: 1.5mm; }
  .t-minimal .money { border: none; }
  .t-minimal .money th { border-bottom: 0.25mm solid #000; font-weight: 600; letter-spacing: 1pt; }
  .t-minimal .money th:nth-child(2), .t-minimal .money td:nth-child(2) { border-right: none; padding-right: 8mm; }
  .t-minimal .money tfoot td { border-top: 0.25mm solid #000; }
  .t-minimal .net { border: none; border-top: 0.25mm solid #000; border-bottom: 1.2mm double #000; padding: 2.5mm 1.6mm; font-weight: 700; }
  .t-minimal .sign .line { border-top-width: 0.25mm; }

  /* Boxed: every cell ruled, like a printed register. */
  .t-boxed .slip { border-width: 0.8mm; padding: 6mm; }
  .t-boxed .bar { margin: 4mm 0 0; }
  .t-boxed .info { border: 0.4mm solid #000; border-top: none; }
  .t-boxed .info td { border: 0.3mm solid #000; }
  .t-boxed .money { margin-top: 0; border-width: 0.4mm; border-top: none; }
  .t-boxed .money th, .t-boxed .money td { border: 0.3mm solid #000; }
  .t-boxed .money tfoot td { border-top: 0.6mm solid #000; }
  .t-boxed .net { margin-top: 0; border-width: 0.6mm; border-top: none; }
  .t-boxed .words { border: 0.3mm solid #000; border-top: none; margin-top: 0; padding: 1.5mm 4mm; }

  /* Elegant: serif, double rules, centred. */
  .t-elegant { font-family: Georgia, "Noto Serif", "Times New Roman", serif; }
  .t-elegant .slip { border: 1.6mm double #000; padding: 9mm 10mm; }
  .t-elegant .co { font-weight: 700; font-size: 20pt; letter-spacing: 2pt; font-variant: small-caps; }
  .t-elegant .bar { margin: 4mm 0; background: none; color: #000; font-style: italic; font-weight: 400; letter-spacing: 1pt; border-top: 1.2mm double #000; border-bottom: 1.2mm double #000; font-size: 12pt; }
  .t-elegant .money { border: none; border-top: 0.3mm solid #000; border-bottom: 0.3mm solid #000; }
  .t-elegant .money th { font-variant: small-caps; text-transform: none; font-size: 10.5pt; border-bottom: 0.3mm solid #000; }
  .t-elegant .money th:nth-child(2), .t-elegant .money td:nth-child(2) { border-right: 0.3mm solid #000; }
  .t-elegant .money tfoot td { border-top: 0.3mm solid #000; }
  .t-elegant .net { border: 1.2mm double #000; font-weight: 700; font-variant: small-caps; }
  .t-elegant .sign .line { border-top-width: 0.3mm; font-style: italic; }

  /* Twin: an employee copy and an office copy, cut in half. */
  .t-twin { display: flex; flex-direction: column; }
  .t-twin .half { height: 136mm; overflow: hidden; }
  .t-twin .cut { border-top: 0.4mm dashed #000; text-align: center; font-size: 7pt; letter-spacing: 2pt; text-transform: uppercase; height: ${PAGE_H - 2 * 136}mm; line-height: 4mm; }
  .t-twin { font-size: 8.5pt; }
  .t-twin .slip { height: 100%; box-sizing: border-box; padding: 4mm 6mm; }
  .t-twin .co { font-size: 13pt; }
  .t-twin .bar { margin: 2mm -6mm; padding: 1.2mm; font-size: 8.5pt; }
  .t-twin td, .t-twin th { padding: 0.6mm 1.4mm; }
  .t-twin .money { margin-top: 2mm; }
  .t-twin .money th { font-size: 7.5pt; }
  .t-twin .net { margin-top: 2mm; padding: 1.6mm 3mm; font-size: 11.5pt; }
  .t-twin .words { margin-top: 1mm; }
  .t-twin .foot { margin-top: 3mm; }
  .t-twin .note { font-size: 7pt; }
  .t-twin .sign { width: 48mm; font-size: 8pt; }

  /* Corporate: monogram letterhead, a grid of details, three figures up top. */
  .t-corporate .slip { border: none; padding: 2mm; }
  .t-corporate .chead { display: flex; align-items: center; gap: 4mm; padding-bottom: 3mm; border-bottom: 0.3mm solid #000; }
  .t-corporate .mark { width: 15mm; height: 15mm; flex: none; background: #000; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 17pt; font-weight: 900; letter-spacing: 0.5pt; box-shadow: inset 0 0 0 0.8mm #000, inset 0 0 0 1.1mm #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .t-corporate .cname { flex: 1; min-width: 0; }
  .t-corporate .co { text-align: left; font-size: 16pt; line-height: 1.15; }
  .t-corporate .addr { font-size: 8.5pt; margin-top: 0.5mm; }
  .t-corporate .ptitle { text-align: right; flex: none; }
  .t-corporate .pt { font-size: 20pt; font-weight: 300; letter-spacing: 5pt; line-height: 1; margin-right: -5pt; }
  .t-corporate .pm { font-size: 9pt; font-weight: 800; letter-spacing: 1.5pt; margin-top: 1mm; border-top: 1mm solid #000; padding-top: 1mm; }
  .t-corporate .cells { display: grid; grid-template-columns: repeat(4, 1fr); border-left: 0.3mm solid #000; border-top: 0.3mm solid #000; margin-top: 4mm; }
  .t-corporate .cell { border-right: 0.3mm solid #000; border-bottom: 0.3mm solid #000; padding: 1.4mm 2mm; min-width: 0; }
  .t-corporate .cell .k, .t-corporate .stats .k { font-size: 7pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8pt; }
  .t-corporate .cell .v { font-weight: 600; }
  .t-corporate .stats { display: grid; grid-template-columns: 1fr 1fr 1.3fr; gap: 3mm; margin-top: 4mm; }
  .t-corporate .stats > div { border: 0.5mm solid #000; padding: 2mm 3mm; }
  .t-corporate .stats .v { font-size: 14pt; font-weight: 800; margin-top: 0.5mm; white-space: nowrap; }
  .t-corporate .stats .netbox { background: #000; color: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .t-corporate .stats .netbox .v { font-size: 17pt; font-weight: 900; }
  .t-corporate .two { display: flex; gap: 6mm; margin-top: 5mm; align-items: flex-start; }
  .t-corporate .col th { border-bottom: 0.6mm solid #000; text-transform: uppercase; font-size: 8.5pt; letter-spacing: 1pt; }
  .t-corporate .col td { border-bottom: 0.2mm dotted #000; }
  .t-corporate .col tfoot td { border-top: 0.5mm solid #000; border-bottom: 0.5mm solid #000; font-weight: 800; }
  .t-corporate .words { margin-top: 4mm; font-style: normal; }
  .t-corporate .words b { font-size: 8pt; text-transform: uppercase; letter-spacing: 0.6pt; }

  /* Crest: a wreathed monogram, serif lettering, dotted leaders and corner brackets. */
  .t-crest { font-family: ${FINE_SERIF}; }
  .t-crest .slip { position: relative; border: 0.8mm solid #000; outline: 0.3mm solid #000; outline-offset: -2.2mm; padding: 9mm 13mm 10mm; }
  .t-crest .cm { position: absolute; width: 8mm; height: 8mm; }
  .t-crest .cm svg { display: block; width: 100%; height: 100%; }
  .t-crest .tl { left: 3.2mm; top: 3.2mm; }
  .t-crest .tr { right: 3.2mm; top: 3.2mm; transform: scaleX(-1); }
  .t-crest .bl { left: 3.2mm; bottom: 3.2mm; transform: scaleY(-1); }
  .t-crest .br { right: 3.2mm; bottom: 3.2mm; transform: scale(-1, -1); }
  .t-crest .crestmark { display: block; margin: 0 auto 1mm; }
  .t-crest .co { font-size: 19pt; font-weight: 600; font-variant: small-caps; letter-spacing: 1.5pt; line-height: 1.15; }
  .t-crest .addr { font-style: italic; font-size: 9.5pt; margin-top: 0.5mm; }
  .t-crest .ctitle { display: flex; align-items: center; gap: 4mm; margin-top: 4mm; font-size: 13pt; letter-spacing: 4pt; text-transform: uppercase; }
  .t-crest .ctitle::before, .t-crest .ctitle::after { content: ''; flex: 1; border-top: 0.3mm solid #000; border-bottom: 0.3mm solid #000; height: 0.8mm; }
  .t-crest .cmonth { text-align: center; font-style: italic; font-size: 11pt; margin-bottom: 3mm; }
  .t-crest .info { width: auto; margin: 0 auto; min-width: 70%; }
  .t-crest .info td { padding: 0.7mm 1.6mm; }
  .t-crest .info td.k { width: 42mm; padding-left: 0; font-weight: 400; font-variant: small-caps; letter-spacing: 0.5pt; background: radial-gradient(circle, #000 0.25mm, transparent 0.3mm) bottom 1.6mm left 0 / 1.6mm 1.6mm repeat-x; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .t-crest .info td.k span { background: #fff; padding-right: 1.2mm; }
  .t-crest .info td:not(.k) { font-weight: 700; }
  .t-crest .money { border: none; border-top: 1.2mm double #000; border-bottom: 1.2mm double #000; margin-top: 5mm; }
  .t-crest .money th { font-variant: small-caps; text-transform: none; font-size: 11pt; letter-spacing: 0.6pt; border-bottom: 0.3mm solid #000; }
  .t-crest .money th:nth-child(2), .t-crest .money td:nth-child(2) { border-right: 0.3mm solid #000; }
  .t-crest .money tfoot td { border-top: 0.3mm solid #000; }
  .t-crest .net { position: relative; border: 0.4mm solid #000; outline: 0.4mm solid #000; outline-offset: 0.8mm; margin: 6mm 1mm 0; font-weight: 700; font-variant: small-caps; letter-spacing: 1pt; }
  .t-crest .net span + span { font-variant: normal; letter-spacing: 0; }
  .t-crest .words { text-align: center; margin-top: 3mm; }
  .t-crest .note { font-style: italic; }
  .t-crest .sign .line { border-top-width: 0.3mm; font-variant: small-caps; letter-spacing: 0.6pt; }
`;

/* Certificate */

export const CERTIFICATE_TITLES = ['Appreciation', 'Participation', 'Achievement', 'Completion', 'Excellence', 'Merit'] as const;

export type CertificateTemplate = 'classic' | 'ornate' | 'royal' | 'modern' | 'corners' | 'minimal' | 'guilloche' | 'laurel';
export const CERTIFICATE_TEMPLATES: CertificateTemplate[] = ['classic', 'ornate', 'royal', 'modern', 'corners', 'minimal', 'guilloche', 'laurel'];

export type CertificateInput = {
  title: string;
  recipient: string;
  forText: string;
  date: string;
  issuer: string;
  leftSigner: string;
  rightSigner: string;
  signature?: string[];
  template?: CertificateTemplate;
};

/** Landscape canvas size in mm (the page turned a quarter). */
const LW = PAGE_H;
const LH = PAGE_W;

function frameSvg(inner: string) {
  return `<svg class="art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LW} ${LH}" width="${LW}mm" height="${LH}mm">${inner}</svg>`;
}

/** Double rule with a band of diamonds and dots, plus round corner rosettes. */
function ornateFrame() {
  const parts: string[] = [
    `<rect x="4" y="4" width="${LW - 8}" height="${LH - 8}" fill="none" stroke="#000" stroke-width="1.3"/>`,
    `<rect x="6.5" y="6.5" width="${LW - 13}" height="${LH - 13}" fill="none" stroke="#000" stroke-width="0.35"/>`,
    `<rect x="14.5" y="14.5" width="${LW - 29}" height="${LH - 29}" fill="none" stroke="#000" stroke-width="0.35"/>`,
    `<rect x="16.5" y="16.5" width="${LW - 33}" height="${LH - 33}" fill="none" stroke="#000" stroke-width="0.9"/>`,
  ];
  const band = 10.5;
  const diamond = (x: number, y: number) => `<path d="M${r1(x)} ${r1(y - 2.2)} L${r1(x + 2.2)} ${r1(y)} L${r1(x)} ${r1(y + 2.2)} L${r1(x - 2.2)} ${r1(y)} Z" fill="#000"/>`;
  const dot = (x: number, y: number) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="0.7" fill="#000"/>`;
  const step = 6;
  for (let x = 24, i = 0; x <= LW - 24; x += step, i += 1) {
    parts.push(i % 2 ? dot(x, band) + dot(x, LH - band) : diamond(x, band) + diamond(x, LH - band));
  }
  for (let y = 24, i = 0; y <= LH - 24; y += step, i += 1) {
    parts.push(i % 2 ? dot(band, y) + dot(LW - band, y) : diamond(band, y) + diamond(LW - band, y));
  }
  for (const [cx, cy] of [
    [band, band],
    [LW - band, band],
    [band, LH - band],
    [LW - band, LH - band],
  ]) {
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="6.5" fill="#fff" stroke="#000" stroke-width="0.9"/><circle cx="${cx}" cy="${cy}" r="4.4" fill="none" stroke="#000" stroke-width="0.35"/><circle cx="${cx}" cy="${cy}" r="2.2" fill="#000"/>`
    );
  }
  return frameSvg(parts.join(''));
}

/** Scalloped edge and a heavy rule. */
function royalFrame() {
  const parts: string[] = [
    `<rect x="9" y="9" width="${LW - 18}" height="${LH - 18}" fill="none" stroke="#000" stroke-width="2.2"/>`,
    `<rect x="12.5" y="12.5" width="${LW - 25}" height="${LH - 25}" fill="none" stroke="#000" stroke-width="0.4"/>`,
  ];
  const r = 2.5;
  const arcs: string[] = [];
  for (let x = 9; x < LW - 9 - 0.1; x += r * 2) {
    arcs.push(`M${r1(x)} 9 A${r} ${r} 0 0 1 ${r1(x + 2 * r)} 9`);
    arcs.push(`M${r1(x)} ${LH - 9} A${r} ${r} 0 0 0 ${r1(x + 2 * r)} ${LH - 9}`);
  }
  for (let y = 9; y < LH - 9 - 0.1; y += r * 2) {
    arcs.push(`M9 ${r1(y)} A${r} ${r} 0 0 0 9 ${r1(y + 2 * r)}`);
    arcs.push(`M${LW - 9} ${r1(y)} A${r} ${r} 0 0 1 ${LW - 9} ${r1(y + 2 * r)}`);
  }
  // The arcs bulge outward from the heavy rule.
  parts.push(`<path d="${arcs.join(' ')}" fill="none" stroke="#000" stroke-width="0.6"/>`);
  for (const [cx, cy] of [
    [9, 9],
    [LW - 9, 9],
    [9, LH - 9],
    [LW - 9, LH - 9],
  ]) {
    parts.push(`<rect x="${cx - 4}" y="${cy - 4}" width="8" height="8" fill="#000" transform="rotate(45 ${cx} ${cy})"/>`);
  }
  return frameSvg(parts.join(''));
}

/** Solid black triangles in two corners, outlines in the other two. */
function cornersFrame() {
  const leg = 58;
  return frameSvg(`
    <rect x="7" y="7" width="${LW - 14}" height="${LH - 14}" fill="none" stroke="#000" stroke-width="0.5"/>
    <path d="M0 0 H${leg} L0 ${leg} Z" fill="#000"/>
    <path d="M${LW} ${LH} H${LW - leg} L${LW} ${LH - leg} Z" fill="#000"/>
    <path d="M${LW} 0 H${LW - leg * 0.6} L${LW} ${leg * 0.6} Z" fill="none" stroke="#000" stroke-width="0.8"/>
    <path d="M0 ${LH} H${leg * 0.6} L0 ${LH - leg * 0.6} Z" fill="none" stroke="#000" stroke-width="0.8"/>
    <path d="M${leg + 6} 0 L0 ${leg + 6}" stroke="#000" stroke-width="0.5"/>
    <path d="M${LW - leg - 6} ${LH} L${LW} ${LH - leg - 6}" stroke="#000" stroke-width="0.5"/>`);
}

/** A banknote border: a guilloche rope between fine rules, with medallions on the corners. */
function guillocheFrame() {
  const o = 5;
  const b0 = 8;
  const bw = 8;
  const b1 = b0 + bw;
  const rect = (at: number, sw: number) => `<rect x="${at}" y="${at}" width="${r1(LW - 2 * at)}" height="${r1(LH - 2 * at)}" fill="none" stroke="#000" stroke-width="${sw}"/>`;
  // Each side is its own clipped band, so the rope stops cleanly at the corners.
  const band = (len: number) => `<svg width="${r1(len)}" height="${bw}" viewBox="0 0 ${r1(len)} ${bw}">${waveRope(len, bw, 9, 0.22)}</svg>`;
  const hLen = LW - 2 * b0;
  const vLen = LH - 2 * b0;
  const parts = [
    rect(o, 1.2),
    rect(o + 1.6, 0.3),
    rect(b1 + 1.4, 0.3),
    rect(b1 + 2.6, 0.9),
    `<g transform="translate(${b0} ${b0})">${band(hLen)}</g>`,
    `<g transform="translate(${b0} ${r1(LH - b1)})">${band(hLen)}</g>`,
    `<g transform="translate(${b1} ${b0}) rotate(90)">${band(vLen)}</g>`,
    `<g transform="translate(${r1(LW - b0)} ${b0}) rotate(90)">${band(vLen)}</g>`,
  ];
  const c = b0 + bw / 2;
  for (const [cx, cy] of [
    [c, c],
    [LW - c, c],
    [c, LH - c],
    [LW - c, LH - c],
  ]) {
    parts.push(`<circle cx="${r1(cx)}" cy="${r1(cy)}" r="8.4" fill="#fff" stroke="#000" stroke-width="0.9"/>${guillocheRings(cx, cy, 7.2, 0.2, 0.36)}<circle cx="${r1(cx)}" cy="${r1(cy)}" r="1.1" fill="#000"/>`);
  }
  // Small cartouches in the middle of the long sides.
  for (const cy of [c, LH - c]) {
    parts.push(`<rect x="${r1(LW / 2 - 16)}" y="${r1(cy - 3.2)}" width="32" height="6.4" rx="3.2" fill="#fff" stroke="#000" stroke-width="0.6"/><path d="M${r1(LW / 2 - 11)} ${r1(cy)}H${r1(LW / 2 - 3)}M${r1(LW / 2 + 3)} ${r1(cy)}H${r1(LW / 2 + 11)}" stroke="#000" stroke-width="0.3"/><path d="M${r1(LW / 2)} ${r1(cy - 2)}L${r1(LW / 2 + 2)} ${r1(cy)}L${r1(LW / 2)} ${r1(cy + 2)}L${r1(LW / 2 - 2)} ${r1(cy)}Z" fill="#000"/>`);
  }
  return frameSvg(parts.join(''));
}

/** A fine double rule with notched corners, laurel sprigs in each corner. */
function laurelFrame() {
  const inset = 15;
  const notch = 9;
  const x0 = inset;
  const y0 = inset;
  const x1 = LW - inset;
  const y1 = LH - inset;
  const inner = `M${x0 + notch} ${y0}H${x1 - notch}A${notch} ${notch} 0 0 0 ${x1} ${y0 + notch}V${y1 - notch}A${notch} ${notch} 0 0 0 ${x1 - notch} ${y1}H${x0 + notch}A${notch} ${notch} 0 0 0 ${x0} ${y1 - notch}V${y0 + notch}A${notch} ${notch} 0 0 0 ${x0 + notch} ${y0}Z`;
  const sprig = laurelBranch(2, 2, 21, 45, 8, 3.6, 0.3) + laurelBranch(2, 2, 21, 45, 82, 3.6, 0.3);
  const parts = [
    `<rect x="7" y="7" width="${LW - 14}" height="${LH - 14}" fill="none" stroke="#000" stroke-width="1.6"/>`,
    `<rect x="9.4" y="9.4" width="${r1(LW - 18.8)}" height="${r1(LH - 18.8)}" fill="none" stroke="#000" stroke-width="0.35"/>`,
    `<path d="${inner}" fill="none" stroke="#000" stroke-width="0.35"/>`,
    `<path d="${inner}" fill="none" stroke="#000" stroke-width="0.35" transform="translate(${LW / 2} ${LH / 2}) scale(${r1((LW - 2 * inset - 3) / (LW - 2 * inset))} ${r1((LH - 2 * inset - 3) / (LH - 2 * inset))}) translate(${-LW / 2} ${-LH / 2})"/>`,
  ];
  // A laurel swag curls round each corner notch.
  for (const [cx, cy, sx, sy] of [
    [x0, y0, 1, 1],
    [x1, y0, -1, 1],
    [x0, y1, 1, -1],
    [x1, y1, -1, -1],
  ]) {
    parts.push(`<g transform="translate(${cx} ${cy}) scale(${sx} ${sy})"><circle cx="0" cy="0" r="1.6" fill="#000"/>${sprig}<circle cx="16.85" cy="16.85" r="1.5" fill="#000"/></g>`);
  }
  // A crest on the top rule.
  parts.push(`<rect x="${LW / 2 - 18}" y="4" width="36" height="9" fill="#fff"/>${laurelBranch(LW / 2, 31, 22, 261, 236, 2.6, 0.25)}${laurelBranch(LW / 2, 31, 22, 279, 304, 2.6, 0.25)}<path d="M${LW / 2} 6.2L${LW / 2 + 1.1} 8.6L${LW / 2 + 3.6} 8.8L${LW / 2 + 1.7} 10.4L${LW / 2 + 2.3} 12.8L${LW / 2} 11.5L${LW / 2 - 2.3} 12.8L${LW / 2 - 1.7} 10.4L${LW / 2 - 3.6} 8.8L${LW / 2 - 1.1} 8.6Z" fill="#000"/>`);
  return frameSvg(parts.join(''));
}

/** A guilloche seal with ribbon tails and a star in the middle. */
function guillocheSeal(size: number) {
  const tails = `<path d="M34 76 L24 118 L33 111 L40 121 L47 84 Z" fill="#000"/><path d="M66 76 L76 118 L67 111 L60 121 L53 84 Z" fill="#000"/>`;
  const star = `<path d="M50 36 L54.1 45.6 L64.5 46.6 L56.6 53.4 L59 63.6 L50 58.3 L41 63.6 L43.4 53.4 L35.5 46.6 L45.9 45.6 Z" fill="#000"/>`;
  return `<svg class="gseal" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 124" style="width:${size}mm;height:${r1(size * 1.24)}mm">${tails}<circle cx="50" cy="50" r="49" fill="#fff" stroke="#000" stroke-width="1.6"/>${guillocheRings(50, 50, 46, 0.7, 0.44)}<circle cx="50" cy="50" r="17" fill="none" stroke="#000" stroke-width="0.8"/>${star}</svg>`;
}

/** A round seal in a laurel wreath, with the title lettered around the top. */
function laurelSeal(size: number, title: string) {
  const word = escapeHtml(title.trim().toUpperCase() || 'MERIT');
  const font = r1(Math.min(6.4, 120 / Math.max(6, word.length + 4)));
  const star = `<path d="M50 39 L53.5 47.2 L62.4 48 L55.6 53.8 L57.7 62.5 L50 58 L42.3 62.5 L44.4 53.8 L37.6 48 L46.5 47.2 Z" fill="#000"/>`;
  return `<svg class="lseal" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" style="width:${size}mm;height:${size}mm">
    ${laurelWreath(50, 52, 44, 11, 1.1)}
    <circle cx="50" cy="52" r="33" fill="#000"/><circle cx="50" cy="52" r="30.5" fill="none" stroke="#fff" stroke-width="0.8"/>
    <circle cx="50" cy="52" r="19" fill="#fff"/><circle cx="50" cy="52" r="17" fill="none" stroke="#000" stroke-width="0.6"/>
    <defs><path id="lseal-arc" d="M26.5 52 A23.5 23.5 0 0 1 73.5 52"/></defs>
    <text font-family='${FINE_SERIF}' font-size="${font}" font-weight="700" letter-spacing="1" fill="#fff" text-anchor="middle"><textPath href="#lseal-arc" startOffset="50%">${word}</textPath></text>
    <g transform="translate(0 2)">${star}</g>
    <circle cx="27" cy="62" r="1.3" fill="#fff"/><circle cx="73" cy="62" r="1.3" fill="#fff"/><circle cx="50" cy="80" r="1.3" fill="#fff"/>
  </svg>`;
}

/** A starburst seal; with ribbons for the royal look. */
function rosette(size: number, ribbons: boolean) {
  const points: string[] = [];
  const n = 28;
  for (let i = 0; i < n * 2; i += 1) {
    const a = (Math.PI * i) / n;
    const rad = i % 2 ? 42 : 50;
    points.push(`${r1(50 + rad * Math.cos(a))},${r1(50 + rad * Math.sin(a))}`);
  }
  const tails = ribbons
    ? `<path d="M34 78 L22 122 L32 114 L40 124 L48 82 Z" fill="#000"/><path d="M66 78 L78 122 L68 114 L60 124 L52 82 Z" fill="#000"/>`
    : '';
  const h = ribbons ? 126 : 100;
  return `<svg class="rosette" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ${h}" style="width:${size}mm;height:${r1((size * h) / 100)}mm">${tails}<polygon points="${points.join(' ')}" fill="#000"/><circle cx="50" cy="50" r="34" fill="#fff"/><circle cx="50" cy="50" r="30" fill="none" stroke="#000" stroke-width="1.6"/><path d="M50 30 L55.9 43.9 L70.9 45.3 L59.5 55.2 L62.9 69.9 L50 62.2 L37.1 69.9 L40.5 55.2 L29.1 45.3 L44.1 43.9 Z" fill="#000"/></svg>`;
}

export function certificateHtml(input: CertificateInput) {
  const template = input.template ?? 'classic';
  const sig = input.signature?.length ? signatureSvg(input.signature, 40) : '<div style="height:14mm"></div>';
  const title = e(input.title) || 'Appreciation';
  const left = `<div class="s"><div class="space"></div><div class="line">${e(input.leftSigner) || 'Date'}${input.date.trim() && !input.leftSigner.trim() ? `: ${e(input.date)}` : ''}</div></div>`;
  const right = `<div class="s">${sig}<div class="line">${e(input.rightSigner) || 'Signature'}</div></div>`;
  const seal =
    template === 'ornate'
      ? rosette(24, false)
      : template === 'royal'
        ? rosette(26, true)
        : template === 'guilloche'
          ? guillocheSeal(25)
          : template === 'laurel'
            ? laurelSeal(34, input.title)
            : template === 'classic'
              ? '<div class="seal">★</div>'
              : '<div class="gap"></div>';
  const fine = template === 'guilloche' || template === 'laurel';
  const content = `
    ${input.issuer.trim() ? `<div class="issuer">${e(input.issuer)}</div>` : ''}
    <div class="cert">CERTIFICATE</div>
    <div class="of">of ${title}</div>${fine ? fleuron(70) : ''}
    <div class="pre">This certificate is proudly presented to</div>
    <div class="who">${e(input.recipient) || '____________________'}</div>
    ${input.forText.trim() ? `<div class="for">${e(input.forText).replaceAll('\n', '<br/>')}</div>` : ''}
    <div class="signs">${left}${seal}${right}</div>
    ${input.date.trim() && input.leftSigner.trim() ? `<div class="date">${e(input.date)}</div>` : ''}`;

  let inner: string;
  switch (template) {
    case 'ornate':
      inner = `${ornateFrame()}<div class="area">${content}</div>`;
      break;
    case 'royal':
      inner = `${royalFrame()}<div class="area">${content}</div>`;
      break;
    case 'corners':
      inner = `${cornersFrame()}<div class="area">${content}</div>`;
      break;
    case 'guilloche':
      inner = `${guillocheFrame()}<div class="area">${content}</div>`;
      break;
    case 'laurel':
      inner = `${laurelFrame()}<div class="area">${content}</div>`;
      break;
    case 'modern':
      inner = `<div class="band"><div class="vt">CERTIFICATE</div></div><div class="area">${content}</div>`;
      break;
    case 'minimal':
      inner = `<div class="hair"></div><div class="area">${content}</div>`;
      break;
    default:
      inner = `<div class="frame"><div class="frame2">${content}</div></div>`;
  }
  return wrapPrintHtml(`<div class="page t-${template}"><div class="turn">${inner}</div></div>`, `${BASE_CSS}${CERT_CSS}`);
}

const SERIF = 'Georgia, "Noto Serif", "Times New Roman", serif';

const CERT_CSS = `
  .turn { position: absolute; left: 0; top: 0; width: ${LW}mm; height: ${LH}mm; transform-origin: top left; transform: translateX(${LH}mm) rotate(90deg); }
  .art { position: absolute; left: 0; top: 0; }
  .frame { position: absolute; inset: 4mm; border: 2.2mm double #000; padding: 3mm; }
  .frame2, .area { height: 100%; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 8mm 18mm; }
  .frame2 { border: 0.5mm solid #000; }
  .area { position: absolute; inset: 0; }
  .issuer { font-size: 14pt; font-weight: 700; letter-spacing: 1pt; margin-bottom: 4mm; }
  .cert { font-size: 40pt; font-weight: 900; letter-spacing: 8pt; line-height: 1; }
  .of { font-size: 18pt; font-style: italic; margin-top: 2mm; }
  .pre { margin-top: 9mm; font-size: 12pt; }
  .who { margin-top: 4mm; font-size: 30pt; font-weight: 800; border-bottom: 0.5mm solid #000; padding: 0 10mm 1mm; min-width: 140mm; }
  .for { margin-top: 5mm; font-size: 13pt; max-width: 200mm; line-height: 1.5; }
  .signs { margin-top: 12mm; width: 100%; display: flex; justify-content: space-between; align-items: flex-end; }
  .s { width: 70mm; text-align: center; }
  .s .space { height: 14mm; }
  .s .line { border-top: 0.5mm solid #000; padding-top: 1.5mm; font-weight: 600; }
  .seal { width: 26mm; height: 26mm; border: 1mm double #000; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 22pt; }
  .gap { width: 20mm; }
  .date { margin-top: 3mm; }

  /* Ornate: diamond band frame, serif lettering. */
  .t-ornate .area { padding: 22mm 30mm 20mm; font-family: ${SERIF}; }
  .t-ornate .cert { font-weight: 400; letter-spacing: 10pt; font-size: 36pt; }
  .t-ornate .of { font-size: 22pt; }
  .t-ornate .pre { font-style: italic; margin-top: 6mm; }
  .t-ornate .who { font-weight: 700; font-style: italic; border-bottom-width: 0.3mm; }
  .t-ornate .issuer { font-variant: small-caps; letter-spacing: 2pt; }
  .t-ornate .signs { margin-top: 8mm; }
  .t-ornate .s .line { border-top-width: 0.3mm; font-weight: 400; font-style: italic; }

  /* Royal: scalloped frame, ribbon seal. */
  .t-royal .area { padding: 22mm 30mm 18mm; font-family: ${SERIF}; }
  .t-royal .issuer { font-size: 12pt; letter-spacing: 4pt; text-transform: uppercase; }
  .t-royal .cert { font-size: 44pt; letter-spacing: 12pt; font-weight: 700; }
  .t-royal .of { font-size: 16pt; text-transform: uppercase; letter-spacing: 6pt; font-style: normal; border-top: 0.3mm solid #000; border-bottom: 0.3mm solid #000; padding: 1mm 8mm; margin-top: 3mm; }
  .t-royal .pre { margin-top: 6mm; font-style: italic; }
  .t-royal .who { font-style: italic; font-weight: 700; border-bottom: 1.2mm double #000; }
  .t-royal .signs { margin-top: 6mm; align-items: flex-end; }

  /* Modern: black side band, left-aligned. */
  .t-modern .band { position: absolute; left: 0; top: 0; bottom: 0; width: 58mm; background: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .t-modern .vt { position: absolute; left: 29mm; top: 50%; transform: translate(-50%, -50%) rotate(-90deg); color: #fff; font-size: 34pt; font-weight: 900; letter-spacing: 10pt; white-space: nowrap; }
  .t-modern .area { left: 58mm; align-items: flex-start; text-align: left; padding: 16mm 18mm 14mm 20mm; }
  .t-modern .cert { display: none; }
  .t-modern .issuer { font-size: 11pt; text-transform: uppercase; letter-spacing: 3pt; border-bottom: 1.2mm solid #000; padding-bottom: 2mm; }
  .t-modern .of { font-style: normal; font-weight: 900; font-size: 30pt; text-transform: uppercase; letter-spacing: 2pt; }
  .t-modern .who { font-size: 34pt; min-width: 0; padding: 0 0 1mm; border-bottom-width: 1mm; }
  .t-modern .for { max-width: 170mm; }
  .t-modern .signs { justify-content: flex-start; gap: 16mm; }
  .t-modern .s { width: 62mm; text-align: left; }

  /* Corners: geometric black corners. */
  .t-corners .area { padding: 18mm 40mm; }
  .t-corners .cert { font-size: 44pt; letter-spacing: 6pt; }
  .t-corners .of { font-style: normal; font-weight: 600; text-transform: uppercase; letter-spacing: 6pt; font-size: 14pt; }
  .t-corners .who { border-bottom-width: 1mm; }

  /* Minimal: one hairline, lots of white. */
  .t-minimal .hair { position: absolute; inset: 10mm; border: 0.25mm solid #000; }
  .t-minimal .area { align-items: flex-start; text-align: left; padding: 22mm 30mm; }
  .t-minimal .issuer { font-size: 10pt; font-weight: 600; letter-spacing: 3pt; text-transform: uppercase; }
  .t-minimal .cert { font-size: 13pt; letter-spacing: 6pt; font-weight: 600; margin-top: 8mm; }
  .t-minimal .of { font-style: normal; font-size: 13pt; letter-spacing: 6pt; text-transform: uppercase; margin-top: 0; }
  .t-minimal .pre { margin-top: 12mm; font-size: 11pt; }
  .t-minimal .who { font-size: 40pt; font-weight: 300; border-bottom: none; padding: 0; min-width: 0; margin-top: 1mm; }
  .t-minimal .for { font-size: 12pt; }
  .t-minimal .signs { justify-content: flex-start; gap: 20mm; margin-top: auto; }
  .t-minimal .s { width: 60mm; text-align: left; }
  .t-minimal .s .line { border-top-width: 0.25mm; font-weight: 400; }

  /* Guilloche: banknote rope border, engraved serif lettering, guilloche seal. */
  .fleuron { display: block; margin: 2.5mm auto 0; }
  .t-guilloche .area { padding: 27mm 36mm 24mm; font-family: ${FINE_SERIF}; }
  .t-guilloche .issuer { font-size: 11pt; font-weight: 600; letter-spacing: 3.5pt; text-transform: uppercase; }
  .t-guilloche .cert { font-size: 42pt; font-weight: 400; letter-spacing: 14pt; margin-right: -14pt; }
  .t-guilloche .of { font-size: 19pt; margin-top: 1mm; }
  .t-guilloche .pre { margin-top: 5mm; font-size: 11pt; letter-spacing: 1.5pt; text-transform: uppercase; }
  .t-guilloche .who { font-size: 31pt; font-weight: 700; font-style: italic; border-bottom: 0.3mm solid #000; box-shadow: 0 1.2mm 0 -0.85mm #000; padding-bottom: 1.4mm; margin-top: 3mm; }
  .t-guilloche .for { font-size: 12pt; margin-top: 4mm; }
  .t-guilloche .signs { margin-top: 5mm; }
  .t-guilloche .s .line { border-top-width: 0.3mm; font-weight: 600; font-variant: small-caps; letter-spacing: 0.6pt; }
  .t-guilloche .date { margin-top: 1mm; font-style: italic; }

  /* Laurel: notched double rule, laurel sprigs, a wreathed seal. */
  .t-laurel .area { padding: 24mm 34mm 20mm; font-family: ${FINE_SERIF}; }
  .t-laurel .issuer { font-size: 12pt; font-weight: 400; font-variant: small-caps; letter-spacing: 3pt; margin-bottom: 3mm; }
  .t-laurel .cert { font-size: 46pt; font-weight: 400; letter-spacing: 10pt; margin-right: -10pt; }
  .t-laurel .of { font-size: 13pt; font-style: normal; letter-spacing: 7pt; text-transform: uppercase; margin-top: 2mm; margin-right: -7pt; }
  .t-laurel .pre { margin-top: 6mm; font-style: italic; font-size: 12pt; }
  .t-laurel .who { font-size: 32pt; font-weight: 400; font-style: italic; border-bottom: none; padding: 0; margin-top: 2mm; }
  .t-laurel .who::after { content: ''; display: block; width: 60%; margin: 1.5mm auto 0; border-top: 0.3mm solid #000; }
  .t-laurel .for { font-size: 12pt; margin-top: 3mm; font-style: italic; }
  .t-laurel .signs { margin-top: 4mm; }
  .t-laurel .s .line { border-top-width: 0.3mm; font-weight: 400; letter-spacing: 1pt; font-variant: small-caps; }
  .t-laurel .date { margin-top: 0; font-style: italic; }
`;

/* Visiting cards */

export type CardLayout = 'classic' | 'centered' | 'bold' | 'header' | 'monogram' | 'minimal' | 'deco' | 'prestige';

/** Layouts with room for a UPI QR. */
export function cardLayoutHasQr(layout: CardLayout) {
  return layout === 'classic' || layout === 'bold' || layout === 'header' || layout === 'minimal' || layout === 'prestige';
}

/** Tiny contact icons in a 10 × 10 box. */
const CONTACT_ICONS = {
  phone: '<path d="M2.6 1.2h1.7l.8 2.4-1.2 1a6.4 6.4 0 0 0 2.5 2.5l1-1.2 2.4.8v1.7a1 1 0 0 1-1 1A8.2 8.2 0 0 1 1.6 2.2a1 1 0 0 1 1-1z" fill="#000"/>',
  email: '<rect x="1" y="2.2" width="8" height="5.6" rx="0.6" fill="none" stroke="#000" stroke-width="0.9"/><path d="M1.3 2.6 5 5.6l3.7-3" fill="none" stroke="#000" stroke-width="0.9"/>',
  website: '<circle cx="5" cy="5" r="3.9" fill="none" stroke="#000" stroke-width="0.8"/><ellipse cx="5" cy="5" rx="1.7" ry="3.9" fill="none" stroke="#000" stroke-width="0.7"/><path d="M1.2 5h7.6" stroke="#000" stroke-width="0.7"/>',
  address: '<path d="M5 9.4S1.8 6 1.8 3.9a3.2 3.2 0 0 1 6.4 0C8.2 6 5 9.4 5 9.4z" fill="#000"/><circle cx="5" cy="3.9" r="1.2" fill="#fff"/>',
} as const;

/** Deco card art: a double frame with stepped corners and sunray fans (90 × 50 mm). */
const DECO_ART = (() => {
  const fan = (cx: number, cy: number, sx: number, sy: number) => {
    const rays: string[] = [];
    for (let i = 0; i <= 6; i += 1) {
      const a = (i * Math.PI) / 12;
      rays.push(`M0 0L${r1(Math.cos(a) * 4.4)} ${r1(Math.sin(a) * 4.4)}`);
    }
    return `<g transform="translate(${cx} ${cy}) scale(${sx} ${sy})"><path d="${rays.join('')}" stroke="#000" stroke-width="0.22"/><path d="M5.2 0A5.2 5.2 0 0 1 0 5.2" fill="none" stroke="#000" stroke-width="0.3"/><path d="M1.6 0A1.6 1.6 0 0 1 0 1.6L0 0Z" fill="#000"/></g>`;
  };
  return `<svg class="art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 50" width="90mm" height="50mm">
    <rect x="2.2" y="2.2" width="85.6" height="45.6" fill="none" stroke="#000" stroke-width="0.6"/>
    <path d="M6.2 3.8H83.8V5.4H85.4V44.6H83.8V46.2H6.2V44.6H4.6V5.4H6.2Z" fill="none" stroke="#000" stroke-width="0.25"/>
    ${fan(4.6, 5.4, 1, 1)}${fan(85.4, 5.4, -1, 1)}${fan(4.6, 44.6, 1, -1)}${fan(85.4, 44.6, -1, -1)}
  </svg>`;
})();

export type VisitingCardInput = {
  name: string;
  title: string;
  business: string;
  phone: string;
  email: string;
  address: string;
  website: string;
  upiId: string;
  showQr: boolean;
  layout: CardLayout;
};

export function visitingCardsHtml(input: VisitingCardInput) {
  const qr = input.showQr && cardLayoutHasQr(input.layout) && input.upiId.trim() ? qrSvg(upiLink({ upiId: input.upiId, name: input.business || input.name }), 64) : '';
  const contact = [input.phone, input.email, input.website, input.address].map((v) => v.trim()).filter(Boolean);
  const withIcons = (['phone', 'email', 'website', 'address'] as const)
    .filter((key) => input[key].trim())
    .map((key) => `<div class="ic"><svg viewBox="0 0 10 10" xmlns="http://www.w3.org/2000/svg">${CONTACT_ICONS[key]}</svg><span>${e(input[key])}</span></div>`)
    .join('');
  const stacked = contact.map((c) => `<div>${escapeHtml(c)}</div>`).join('');
  const initials = (input.business || input.name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  const name = e(input.name) || 'Your name';
  const title = input.title.trim() ? `<div class="tt">${e(input.title)}</div>` : '';
  const biz = input.business.trim() ? `<div class="biz">${e(input.business)}</div>` : '';

  let card: string;
  switch (input.layout) {
    case 'centered':
      card = `<div class="card centered">${biz}<div class="nm">${name}</div>${title}<div class="rule"></div><div class="ct">${contact.map(escapeHtml).join(' · ')}</div></div>`;
      break;
    case 'bold':
      card = `<div class="card bold">
        <div class="band">${escapeHtml(initials || 'A4')}</div>
        <div class="body"><div class="nm">${name}</div>${title}${biz}<div class="ct">${stacked}</div></div>
        ${qr ? `<div class="qr">${qr}</div>` : ''}
      </div>`;
      break;
    case 'header':
      card = `<div class="card header">
        <div class="hb">${e(input.business) || name}</div>
        <div class="hbody">
          <div class="hmain">${input.business.trim() ? `<div class="nm">${name}</div>` : ''}${title}<div class="ct">${stacked}</div></div>
          ${qr ? `<div class="qr">${qr}</div>` : ''}
        </div>
      </div>`;
      break;
    case 'monogram':
      card = `<div class="card monogram">
        <div class="ring">${escapeHtml(initials || 'A4')}</div>
        <div class="vr"></div>
        <div class="mbody"><div class="nm">${name}</div>${title}${biz}<div class="ct">${stacked}</div></div>
      </div>`;
      break;
    case 'minimal':
      card = `<div class="card minimal">
        <div class="mtop"><div class="ct">${stacked}</div>${qr ? `<div class="qr">${qr}</div>` : ''}</div>
        <div class="mbot"><div class="nm">${name}</div><div class="tt">${[input.title, input.business].map((v) => v.trim()).filter(Boolean).map(escapeHtml).join(' · ')}</div></div>
      </div>`;
      break;
    case 'deco':
      card = `<div class="card deco">${DECO_ART}
        <div class="dbody">${biz}<div class="nm">${name}</div>${title}
          <div class="drule"><i></i></div>
          <div class="ct">${[input.phone, input.email].map((v) => v.trim()).filter(Boolean).map(escapeHtml).join(' &nbsp;◆&nbsp; ')}</div>
          <div class="ct">${[input.website, input.address].map((v) => v.trim()).filter(Boolean).map(escapeHtml).join(' &nbsp;◆&nbsp; ')}</div>
        </div>
      </div>`;
      break;
    case 'prestige':
      card = `<div class="card prestige">
        <div class="pside"><div class="pmono">${escapeHtml(initialsOf(input.business || input.name))}</div>${qr ? `<div class="pqr">${qr}<div>Pay by UPI</div></div>` : ''}</div>
        <div class="pmain"><div class="nm">${name}</div>${title}${biz}<div class="prule"></div><div class="pct">${withIcons}</div></div>
      </div>`;
      break;
    default:
      card = `<div class="card classic">
        <div class="top"><div><div class="nm">${name}</div>${title}</div>${biz}</div>
        <div class="bottom"><div class="ct">${stacked}</div>${qr ? `<div class="qr">${qr}<div class="qrl">Pay by UPI</div></div>` : ''}</div>
      </div>`;
  }

  return wrapPrintHtml(
    `<div class="page"><div class="grid">${Array.from({ length: 10 }, () => `<div class="cell">${card}</div>`).join('')}</div></div>`,
    `${BASE_CSS}
    .grid { display: grid; grid-template-columns: 90mm 90mm; grid-auto-rows: 50mm; justify-content: center; align-content: center; height: 100%; }
    .cell { position: relative; border: 0.2mm dashed #000; box-sizing: border-box; }
    .card { position: absolute; inset: 0; padding: 5mm 6mm; box-sizing: border-box; font-size: 8pt; overflow: hidden; }
    .nm { font-size: 13pt; font-weight: 900; line-height: 1.1; }
    .tt { font-size: 8.5pt; margin-top: 0.6mm; }
    .biz { font-weight: 800; font-size: 9.5pt; }
    .ct { line-height: 1.45; }
    .qr svg { width: 17mm; height: 17mm; display: block; }
    .qrl { font-size: 6pt; text-align: center; }

    .classic { display: flex; flex-direction: column; justify-content: space-between; }
    .classic .top { display: flex; justify-content: space-between; gap: 3mm; }
    .classic .top .biz { text-align: right; max-width: 34mm; }
    .classic .bottom { display: flex; justify-content: space-between; align-items: flex-end; gap: 3mm; border-top: 0.4mm solid #000; padding-top: 1.6mm; }

    .centered { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    .centered .biz { letter-spacing: 1.2pt; text-transform: uppercase; margin-bottom: 1.5mm; }
    .centered .rule { width: 20mm; border-top: 0.5mm solid #000; margin: 2mm 0; }

    .bold { display: flex; padding: 0; }
    .bold .band { width: 20mm; background: #000; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 17pt; font-weight: 900; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .bold .body { flex: 1; padding: 4.5mm 4mm; display: flex; flex-direction: column; gap: 0.8mm; min-width: 0; }
    .bold .ct { margin-top: auto; }
    .bold .qr { align-self: flex-end; padding: 0 3mm 3mm 0; }

    .header { padding: 0; display: flex; flex-direction: column; }
    .header .hb { background: #000; color: #fff; font-weight: 900; font-size: 11pt; letter-spacing: 1.5pt; text-transform: uppercase; padding: 2.6mm 6mm; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .header .hbody { flex: 1; display: flex; justify-content: space-between; align-items: flex-end; gap: 3mm; padding: 3mm 6mm 3.5mm; min-height: 0; }
    .header .hmain { display: flex; flex-direction: column; height: 100%; min-width: 0; }
    .header .nm { font-size: 12pt; }
    .header .ct { margin-top: auto; }

    .monogram { display: flex; align-items: center; gap: 4mm; padding: 4mm 5mm; }
    .monogram .ring { width: 19mm; height: 19mm; flex: none; border: 0.7mm solid #000; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 15pt; font-weight: 900; letter-spacing: 0.5pt; box-shadow: inset 0 0 0 0.9mm #fff, inset 0 0 0 1.2mm #000; }
    .monogram .vr { align-self: stretch; border-left: 0.35mm solid #000; margin: 2mm 0; }
    .monogram .mbody { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.5mm; }
    .monogram .ct { margin-top: 1.4mm; font-size: 7.5pt; }

    .minimal { display: flex; flex-direction: column; justify-content: space-between; padding: 5mm 6mm; }
    .minimal .mtop { display: flex; justify-content: space-between; align-items: flex-start; gap: 3mm; }
    .minimal .ct { font-size: 7pt; line-height: 1.4; }
    .minimal .qr svg { width: 14mm; height: 14mm; }
    .minimal .mbot { border-top: 0.25mm solid #000; padding-top: 1.6mm; }
    .minimal .nm { font-weight: 300; font-size: 15pt; letter-spacing: 0.5pt; }
    .minimal .tt { font-size: 7.5pt; text-transform: uppercase; letter-spacing: 1.4pt; }

    .deco { padding: 0; font-family: ${FINE_SERIF}; }
    .deco .art { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
    .deco .dbody { position: absolute; inset: 5.5mm 9.5mm; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 0.5mm; }
    .deco .biz { font-size: 7pt; font-weight: 700; letter-spacing: 2pt; text-transform: uppercase; }
    .deco .nm { font-size: 13pt; font-weight: 600; letter-spacing: 1.6pt; text-transform: uppercase; }
    .deco .tt { font-style: italic; font-size: 7.5pt; margin: 0; }
    .deco .drule { display: flex; align-items: center; gap: 1.5mm; width: 46mm; margin: 0.8mm 0; }
    .deco .drule::before, .deco .drule::after { content: ''; flex: 1; border-top: 0.25mm solid #000; border-bottom: 0.25mm solid #000; height: 0.7mm; }
    .deco .drule i { width: 1.8mm; height: 1.8mm; background: #000; transform: rotate(45deg); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .deco .ct { font-size: 6.8pt; line-height: 1.35; }

    .prestige { display: flex; padding: 0; }
    .prestige .pside { width: 27mm; flex: none; background: #000; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: space-evenly; padding: 2.5mm 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .prestige .pmono { width: 14mm; height: 14mm; border: 0.5mm solid #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-family: ${FINE_SERIF}; font-size: 14pt; font-weight: 700; box-shadow: 0 0 0 0.6mm #000, 0 0 0 0.85mm #fff; }
    .prestige .pqr { background: #fff; color: #000; padding: 1mm 1mm 0.4mm; border-radius: 0.8mm; font-size: 5.5pt; text-align: center; font-weight: 700; letter-spacing: 0.3pt; }
    .prestige .pqr svg { width: 16mm; height: 16mm; }
    .prestige .pmain { flex: 1; min-width: 0; padding: 4mm 4.5mm 3.5mm; display: flex; flex-direction: column; }
    .prestige .nm { font-family: ${FINE_SERIF}; font-size: 13pt; font-weight: 700; letter-spacing: 0.3pt; }
    .prestige .tt { font-style: italic; font-size: 7.5pt; line-height: 1.25; }
    .prestige .biz { font-size: 6.8pt; font-weight: 700; letter-spacing: 1pt; text-transform: uppercase; margin-top: 0.8mm; }
    .prestige .prule { border-top: 0.6mm solid #000; width: 10mm; margin: 1.6mm 0 1.4mm; }
    .prestige .pct { margin-top: auto; display: flex; flex-direction: column; gap: 0.5mm; }
    .prestige .ic { display: flex; align-items: flex-start; gap: 1.4mm; font-size: 7pt; line-height: 1.25; }
    .prestige .ic svg { width: 2.6mm; height: 2.6mm; flex: none; margin-top: 0.2mm; }
    `
  );
}
