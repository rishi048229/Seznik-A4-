import { pageCss, printableBox, madeHere, wrapPrintHtml } from '@/lib/documents/html';

/**
 * Blank A4 printables people fill in by hand. Drawn in black only (no light fills),
 * because the thermal printer drops pale greys.
 */
export type TemplateId =
  // Planners
  | 'daily-planner'
  | 'weekly-planner'
  | 'monthly-planner'
  | 'checklist'
  | 'habit-tracker'
  | 'meal-plan'
  | 'budget'
  // Business
  | 'receipt'
  | 'quotation'
  | 'delivery-challan'
  | 'attendance'
  | 'stock-register'
  | 'visitor-log'
  // Study
  | 'lined'
  | 'graph'
  | 'cornell'
  | 'timetable'
  | 'marks-sheet'
  // Letters & notes
  | 'letter'
  | 'notes';

export type TemplateGroup = 'Planners' | 'Business' | 'Study' | 'Letters & notes';

export const TEMPLATE_GROUPS: TemplateGroup[] = ['Planners', 'Business', 'Study', 'Letters & notes'];

export type TemplateInfo = { id: TemplateId; name: string; blurb: string; group: TemplateGroup };

export const TEMPLATES: TemplateInfo[] = [
  { id: 'daily-planner', name: 'Daily planner', blurb: 'Hours, priorities, to-do', group: 'Planners' },
  { id: 'weekly-planner', name: 'Weekly planner', blurb: 'Mon to Sun on one page', group: 'Planners' },
  { id: 'monthly-planner', name: 'Monthly calendar', blurb: 'Blank month grid', group: 'Planners' },
  { id: 'checklist', name: 'To-do list', blurb: '30 tick boxes', group: 'Planners' },
  { id: 'habit-tracker', name: 'Habit tracker', blurb: '20 habits × 31 days', group: 'Planners' },
  { id: 'meal-plan', name: 'Meal plan', blurb: 'Week of meals + shopping', group: 'Planners' },
  { id: 'budget', name: 'Budget sheet', blurb: 'Income, spends, savings', group: 'Planners' },
  { id: 'receipt', name: 'Receipt', blurb: 'Two cash memos a page', group: 'Business' },
  { id: 'quotation', name: 'Quotation', blurb: 'Price quote with GST', group: 'Business' },
  { id: 'delivery-challan', name: 'Delivery challan', blurb: 'Goods sent, receiver sign', group: 'Business' },
  { id: 'attendance', name: 'Attendance register', blurb: '30 names × 31 days', group: 'Business' },
  { id: 'stock-register', name: 'Stock register', blurb: 'In, out and balance', group: 'Business' },
  { id: 'visitor-log', name: 'Visitor log', blurb: 'Name, purpose, in/out', group: 'Business' },
  { id: 'lined', name: 'Lined paper', blurb: 'Notebook ruling, 8 mm', group: 'Study' },
  { id: 'graph', name: 'Graph paper', blurb: '5 mm grid, bold every 1 cm', group: 'Study' },
  { id: 'cornell', name: 'Cornell notes', blurb: 'Cues, notes, summary', group: 'Study' },
  { id: 'timetable', name: 'Class timetable', blurb: '6 days × 8 periods', group: 'Study' },
  { id: 'marks-sheet', name: 'Marks sheet', blurb: 'Subjects, marks, grade', group: 'Study' },
  { id: 'letter', name: 'Letter', blurb: 'From, to, subject, body', group: 'Letters & notes' },
  { id: 'notes', name: 'Meeting notes', blurb: 'Agenda, notes, actions', group: 'Letters & notes' },
];

export function templateInfo(id: TemplateId) {
  return TEMPLATES.find((item) => item.id === id) ?? TEMPLATES[0];
}

// ---------------------------------------------------------------------------
// Building blocks (sizes in mm; the page box is 190 × 276 inside 10 mm margins).

const PAGE = printableBox(10);

const CSS = `
  ${pageCss(10)}
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { padding: 0; font-size: 3.4mm; line-height: 1.3; }
  .pg { width: ${PAGE.width}mm; height: ${PAGE.height}mm; display: flex; flex-direction: column; gap: 3.5mm; overflow: hidden; }
  .top { display: flex; align-items: flex-end; justify-content: space-between; gap: 6mm; border-bottom: 0.7mm solid #000; padding-bottom: 2mm; }
  .top h1 { margin: 0; font-size: 8mm; line-height: 1; font-weight: 800; letter-spacing: 0.01em; white-space: nowrap; }
  .top.center { flex-direction: column; align-items: center; }
  .meta { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 2mm 5mm; }
  .f { white-space: nowrap; font-weight: 600; }
  .f i { display: inline-block; border-bottom: 0.3mm solid #000; height: 4mm; vertical-align: bottom; margin-left: 1mm; }
  .row { display: flex; gap: 4mm; }
  .col { display: flex; flex-direction: column; gap: 3mm; }
  .grow { flex: 1; min-height: 0; }
  h2 { margin: 0; font-size: 4mm; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; }
  table.t { width: 100%; border-collapse: collapse; table-layout: fixed; }
  table.t th, table.t td { border: 0.3mm solid #000; padding: 0 1.2mm; font-size: 3.1mm; overflow: hidden; white-space: nowrap; }
  table.t th { font-weight: 800; text-align: left; border-bottom: 0.7mm solid #000; height: 7mm; }
  table.t.tiny th, table.t.tiny td { font-size: 2.3mm; padding: 0; text-align: center; }
  table.t td.n, table.t th.n { text-align: center; }
  table.t td.r { text-align: right; font-weight: 700; }
  .ln { border-bottom: 0.25mm solid #222; }
  .box { display: inline-block; width: 4.2mm; height: 4.2mm; border: 0.35mm solid #000; border-radius: 0.6mm; vertical-align: middle; flex: none; }
  .dot { display: inline-block; width: 6mm; height: 6mm; border: 0.35mm solid #000; border-radius: 50%; }
  .frame { border: 0.4mm solid #000; border-radius: 1.5mm; padding: 2mm 3mm; }
  .label { font-size: 2.8mm; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; }
  .cut { border-top: 0.35mm dashed #000; position: relative; margin: 2mm 0; }
  .cut span { position: absolute; left: 50%; top: -2mm; transform: translateX(-50%); background: #fff; padding: 0 2mm; font-size: 2.6mm; letter-spacing: 0.1em; }
  .sign { display: flex; justify-content: space-between; align-items: flex-end; gap: 8mm; }
  .sign div { flex: 1; text-align: center; border-top: 0.3mm solid #000; padding-top: 1mm; font-weight: 600; font-size: 3mm; }
`;

function blank(label: string, width = 30) {
  return `<span class="f">${label}<i style="width:${width}mm"></i></span>`;
}

function top(title: string, fields: string[] = [], center = false) {
  return `<div class="top${center ? ' center' : ''}"><h1>${title}</h1><div class="meta">${fields.join('')}</div></div>`;
}

/** Ruled lines, each `h` mm tall, with optional leading tick box or number. */
function ruled(count: number, h = 8, lead: 'box' | 'number' | 'none' = 'none') {
  return Array.from({ length: count }, (_, i) => {
    const head = lead === 'box' ? '<span class="box"></span>' : lead === 'number' ? `<b style="width:5mm">${i + 1}.</b>` : '';
    return `<div class="ln" style="height:${h}mm;display:flex;align-items:flex-end;gap:2mm;padding-bottom:0.8mm">${head}</div>`;
  }).join('');
}

type Col = { label: string; width?: number; align?: 'n' | 'r' };

/** A ruled table: header row + `rows` empty rows of `h` mm. `cell` can pre-fill a cell. */
function table(cols: Col[], rows: number, h: number, options: { tiny?: boolean; cell?: (row: number, col: number) => string } = {}) {
  const colgroup = cols.map((c) => `<col${c.width ? ` style="width:${c.width}mm"` : ''}/>`).join('');
  const head = cols.map((c) => `<th class="${c.align ?? ''}">${c.label}</th>`).join('');
  const body = Array.from(
    { length: rows },
    (_, r) => `<tr style="height:${h}mm">${cols.map((c, ci) => `<td class="${c.align ?? ''}">${options.cell?.(r, ci) ?? ''}</td>`).join('')}</tr>`
  ).join('');
  return `<table class="t${options.tiny ? ' tiny' : ''}"><colgroup>${colgroup}</colgroup><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function page(content: string, extraCss = '') {
  return madeHere(wrapPrintHtml(`<div class="pg">${content}</div>`, CSS + extraCss));
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SHORT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// ---------------------------------------------------------------------------

export function templateHtml(id: TemplateId) {
  switch (id) {
    case 'daily-planner': {
      const hours = Array.from({ length: 17 }, (_, i) => {
        const h = 6 + i;
        const label = h === 12 ? '12 pm' : h > 12 ? `${h - 12} pm` : `${h} am`;
        return `<div class="ln" style="height:12.6mm;display:flex;gap:2mm;padding-top:1mm"><b style="width:12mm;font-size:3mm">${label}</b></div>`;
      }).join('');
      return page(
        `${top('Daily planner', [blank('Date', 30), blank('Day', 24)])}
        <div class="row grow">
          <div class="col" style="width:104mm"><h2>Schedule</h2><div>${hours}</div></div>
          <div class="col grow">
            <div class="frame col"><h2>Top 3 priorities</h2>${ruled(3, 9, 'number')}</div>
            <div class="col"><h2>To-do</h2>${ruled(10, 8.5, 'box')}</div>
            <div class="col grow"><h2>Notes</h2>${ruled(6, 8.5)}</div>
            <div class="frame"><div class="label" style="margin-bottom:1.5mm">Water</div><div style="display:flex;gap:2mm">${'<span class="dot"></span>'.repeat(8)}</div></div>
          </div>
        </div>`
      );
    }
    case 'weekly-planner': {
      const cells = [...DAYS, 'Notes']
        .map((day) => `<div class="frame col" style="height:63mm;gap:0"><h2>${day}</h2>${ruled(6, 8.4)}</div>`)
        .join('');
      return page(
        `${top('Weekly planner', [blank('Week of', 40)])}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:3.5mm">${cells}</div>`
      );
    }
    case 'monthly-planner': {
      const cell = '<div style="position:absolute;top:1mm;right:1.2mm;width:6mm;height:5mm;border:0.3mm solid #000;border-radius:1mm"></div>';
      const grid = table(
        SHORT_DAYS.map((d) => ({ label: d, align: 'n' as const })),
        6,
        35,
        { cell: () => `<div style="position:relative;height:35mm">${cell}</div>` }
      );
      return page(
        `${top('Monthly calendar', [blank('Month', 36), blank('Year', 18)])}
        ${grid}
        <div class="col"><h2>Notes & goals</h2>${ruled(3, 8)}</div>`
      );
    }
    case 'checklist':
      return page(
        `${top('To-do list', [blank('Date', 30)])}
        ${table(
          [
            { label: '✓', width: 9, align: 'n' },
            { label: 'Task' },
            { label: 'Due', width: 26 },
            { label: 'Priority', width: 20, align: 'n' },
          ],
          30,
          8.1,
          { cell: (_, c) => (c === 0 ? '<span class="box"></span>' : '') }
        )}`
      );
    case 'habit-tracker': {
      const days = Array.from({ length: 31 }, (_, i) => ({ label: String(i + 1), align: 'n' as const }));
      return page(
        `${top('Habit tracker', [blank('Month', 36)])}
        ${table([{ label: 'Habit', width: 46 }, ...days], 22, 10.6, { tiny: true })}
        <div class="label">Tick or fill the box on each day you keep the habit.</div>`,
        `table.t.tiny td:first-child, table.t.tiny th:first-child { text-align: left; padding-left: 1.5mm; font-size: 3mm; }`
      );
    }
    case 'meal-plan':
      return page(
        `${top('Meal plan', [blank('Week of', 40)])}
        ${table(
          [{ label: 'Day', width: 24 }, { label: 'Breakfast' }, { label: 'Lunch' }, { label: 'Snack' }, { label: 'Dinner' }],
          7,
          22,
          { cell: (r, c) => (c === 0 ? `<b>${DAYS[r]}</b>` : '') }
        )}
        <div class="col grow"><h2>Shopping list</h2>
          <div style="display:grid;grid-template-columns:1fr 1fr;column-gap:8mm">${ruled(16, 8, 'box')}</div>
        </div>`
      );
    case 'budget': {
      const tile = (label: string) =>
        `<div class="frame grow" style="height:22mm"><div class="label">${label}</div><div style="font-size:6mm;font-weight:800;margin-top:4mm">₹</div></div>`;
      return page(
        `${top('Monthly budget', [blank('Month', 36)])}
        <div class="row">${tile('Income')}${tile('Spent')}${tile('Saved')}</div>
        ${table(
          [
            { label: 'Date', width: 22 },
            { label: 'Spent on' },
            { label: 'Category', width: 34 },
            { label: 'Paid by', width: 24 },
            { label: 'Amount ₹', width: 28, align: 'r' },
          ],
          29,
          7.6
        )}
        <div class="row" style="justify-content:flex-end">${blank('Total ₹', 40)}</div>`
      );
    }
    case 'receipt': {
      const memo = `<div class="col" style="height:132mm;gap:2.5mm">
        <div style="text-align:center"><div style="font-size:6.5mm;font-weight:800;letter-spacing:0.06em">CASH MEMO / RECEIPT</div>
        <div class="ln" style="height:8mm;margin:0 30mm"></div><div class="label" style="margin-top:1mm">Shop / business name</div></div>
        <div class="row" style="justify-content:space-between">${blank('No.', 26)}${blank('Date', 32)}</div>
        <div>${blank('Received from', 140)}</div>
        ${table(
          [
            { label: '#', width: 9, align: 'n' },
            { label: 'Item' },
            { label: 'Qty', width: 18, align: 'n' },
            { label: 'Rate', width: 24, align: 'r' },
            { label: 'Amount', width: 28, align: 'r' },
          ],
          10,
          6.6,
          { cell: (r, c) => (c === 0 ? String(r + 1) : '') }
        )}
        <div class="row" style="justify-content:space-between;align-items:flex-end">${blank('Rupees in words', 92)}<b style="font-size:4mm">Total ₹ <i style="display:inline-block;width:30mm;border-bottom:0.4mm solid #000"></i></b></div>
        <div class="sign" style="margin-top:auto"><span style="flex:1"></span><div style="flex:0 0 50mm">Signature</div></div>
      </div>`;
      return page(`${memo}<div class="cut"><span>CUT</span></div>${memo}`, `.pg { gap: 1mm; }`);
    }
    case 'quotation':
      return page(
        `${top('QUOTATION', [blank('Quote no.', 26), blank('Date', 30)])}
        <div class="row">
          <div class="frame grow col" style="gap:0"><div class="label">From</div>${ruled(4, 7)}</div>
          <div class="frame grow col" style="gap:0"><div class="label">To</div>${ruled(4, 7)}</div>
        </div>
        <div>${blank('Subject', 160)}</div>
        ${table(
          [
            { label: '#', width: 9, align: 'n' },
            { label: 'Description' },
            { label: 'HSN/SAC', width: 22 },
            { label: 'Qty', width: 16, align: 'n' },
            { label: 'Rate ₹', width: 24, align: 'r' },
            { label: 'Amount ₹', width: 28, align: 'r' },
          ],
          13,
          8,
          { cell: (r, c) => (c === 0 ? String(r + 1) : '') }
        )}
        <div class="row">
          <div class="col grow" style="gap:0"><div class="label">Terms</div>${ruled(4, 7, 'number')}</div>
          <div style="width:72mm">
            ${['Sub-total', 'GST', 'Discount', 'Total'].map((l) => `<div class="row ln" style="height:7mm;align-items:flex-end;justify-content:space-between;font-weight:${l === 'Total' ? 800 : 600}"><span>${l}</span><span>₹</span></div>`).join('')}
          </div>
        </div>
        <div>${blank('Valid till', 40)}</div>
        <div class="sign" style="margin-top:auto"><span style="flex:1"></span><div style="flex:0 0 60mm">Authorised signatory</div></div>`
      );
    case 'delivery-challan':
      return page(
        `${top('DELIVERY CHALLAN', [blank('Challan no.', 26), blank('Date', 30)])}
        <div class="row">
          <div class="frame grow col" style="gap:0"><div class="label">From (sender)</div>${ruled(4, 7)}</div>
          <div class="frame grow col" style="gap:0"><div class="label">To (receiver)</div>${ruled(4, 7)}</div>
        </div>
        <div class="row" style="justify-content:space-between">${blank('Vehicle no.', 34)}${blank('Order / PO no.', 30)}${blank('Mode', 26)}</div>
        ${table(
          [
            { label: 'S.No', width: 12, align: 'n' },
            { label: 'Description of goods' },
            { label: 'Qty', width: 18, align: 'n' },
            { label: 'Unit', width: 18, align: 'n' },
            { label: 'Remarks', width: 40 },
          ],
          17,
          8,
          { cell: (r, c) => (c === 0 ? String(r + 1) : '') }
        )}
        <div class="row" style="justify-content:flex-end">${blank('Total quantity', 30)}</div>
        <div class="label" style="text-transform:none;letter-spacing:0;font-size:3.2mm">Received the above goods in good condition.</div>
        <div class="sign" style="margin-top:auto"><div>Receiver's signature & stamp</div><div>For sender (authorised signatory)</div></div>`
      );
    case 'attendance': {
      const days = Array.from({ length: 31 }, (_, i) => ({ label: String(i + 1), align: 'n' as const }));
      return page(
        `${top('Attendance register', [blank('Month', 30), blank('Class / Dept', 30)])}
        ${table([{ label: '#', width: 7, align: 'n' }, { label: 'Name', width: 42 }, ...days, { label: 'Total', width: 11, align: 'n' }], 30, 8.2, {
          tiny: true,
          cell: (r, c) => (c === 0 ? String(r + 1) : ''),
        })}
        <div class="label">P = Present · A = Absent · L = Leave · H = Holiday</div>`,
        `table.t.tiny th:nth-child(2) { text-align: left; padding-left: 1.5mm; font-size: 3mm; }`
      );
    }
    case 'stock-register':
      return page(
        `${top('Stock register', [blank('Item / Godown', 44), blank('Month', 28)])}
        ${table(
          [
            { label: 'Date', width: 20 },
            { label: 'Particulars' },
            { label: 'Opening', width: 20, align: 'r' },
            { label: 'Received', width: 20, align: 'r' },
            { label: 'Issued', width: 20, align: 'r' },
            { label: 'Balance', width: 20, align: 'r' },
            { label: 'Sign', width: 18 },
          ],
          30,
          8.4
        )}`
      );
    case 'visitor-log':
      return page(
        `${top('Visitor log', [blank('Date', 30), blank('Place', 36)])}
        ${table(
          [
            { label: '#', width: 8, align: 'n' },
            { label: 'Visitor name' },
            { label: 'Phone', width: 26 },
            { label: 'Purpose', width: 30 },
            { label: 'To meet', width: 26 },
            { label: 'In', width: 13, align: 'n' },
            { label: 'Out', width: 13, align: 'n' },
            { label: 'Sign', width: 18 },
          ],
          29,
          8.2,
          { cell: (r, c) => (c === 0 ? String(r + 1) : '') }
        )}`
      );
    case 'lined':
      return page(
        `<div class="row" style="justify-content:space-between;align-items:flex-end;height:9mm">${blank('Subject', 70)}${blank('Date', 30)}</div>
        <div style="position:relative">
          <div style="position:absolute;left:18mm;top:0;bottom:0;border-left:0.35mm solid #000"></div>
          ${ruled(33, 8)}
        </div>`,
        `.pg { gap: 2mm; }`
      );
    case 'graph': {
      const W = 190;
      const H = 265;
      const minor: string[] = [];
      for (let x = 0; x <= W; x += 5) minor.push(`<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke-width="${x % 10 === 0 ? 0.32 : 0.14}"/>`);
      for (let y = 0; y <= H; y += 5) minor.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke-width="${y % 10 === 0 ? 0.32 : 0.14}"/>`);
      return page(
        `<div class="row" style="justify-content:space-between;align-items:flex-end;height:8mm">${blank('Name', 60)}${blank('Date', 30)}</div>
        <svg viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm" xmlns="http://www.w3.org/2000/svg"><g stroke="#000">${minor.join('')}</g></svg>`,
        `.pg { gap: 2mm; }`
      );
    }
    case 'cornell':
      return page(
        `${top('Cornell notes', [blank('Topic', 60), blank('Date', 28)])}
        <div class="row grow" style="gap:0;border-bottom:0.7mm solid #000">
          <div class="col" style="width:52mm;border-right:0.7mm solid #000;padding-right:3mm;gap:1mm"><h2>Cues & questions</h2>${ruled(21, 8.2)}</div>
          <div class="col grow" style="padding-left:3mm;gap:1mm"><h2>Notes</h2>${ruled(21, 8.2)}</div>
        </div>
        <div class="col" style="gap:1mm"><h2>Summary</h2>${ruled(5, 8.4)}</div>`
      );
    case 'timetable': {
      const periods = Array.from({ length: 8 }, (_, i) => ({ label: `P${i + 1}`, align: 'n' as const }));
      const times = `<tr style="height:9mm"><td><b>Time</b></td>${'<td></td>'.repeat(8)}</tr>`;
      const html = table([{ label: 'Day', width: 22 }, ...periods], 6, 30, { cell: (r, c) => (c === 0 ? `<b>${DAYS[r]}</b>` : '') }).replace(
        '<tbody>',
        `<tbody>${times}`
      );
      return page(
        `${top('Class timetable', [blank('Name', 40), blank('Class', 20)])}
        ${html}
        <div class="col"><h2>Exams & reminders</h2>${ruled(5, 8)}</div>`,
        `table.t th.n { text-align: center; }`
      );
    }
    case 'marks-sheet':
      return page(
        `${top('Marks sheet', [blank('Exam', 40), blank('Year', 18)], false)}
        <div class="frame" style="display:grid;grid-template-columns:1fr 1fr;gap:3mm 8mm;padding:3mm">
          ${blank('Name', 66)}${blank('Roll no.', 50)}${blank('Class & section', 48)}${blank('School', 54)}
        </div>
        ${table(
          [
            { label: '#', width: 9, align: 'n' },
            { label: 'Subject' },
            { label: 'Max marks', width: 26, align: 'n' },
            { label: 'Marks got', width: 26, align: 'n' },
            { label: 'Grade', width: 18, align: 'n' },
            { label: 'Remarks', width: 40 },
          ],
          12,
          10.5,
          { cell: (r, c) => (c === 0 ? String(r + 1) : '') }
        )}
        <div class="row">
          ${['Total', 'Percentage', 'Rank', 'Result'].map((l) => `<div class="frame grow" style="height:18mm"><div class="label">${l}</div></div>`).join('')}
        </div>
        <div class="col"><h2>Teacher's remarks</h2>${ruled(3, 8)}</div>
        <div class="sign" style="margin-top:auto"><div>Class teacher</div><div>Principal</div><div>Parent</div></div>`
      );
    case 'letter':
      return page(
        `<div class="row" style="justify-content:space-between">
          <div class="col" style="width:80mm;gap:0"><div class="label">From</div>${ruled(4, 7)}</div>
          <div style="padding-top:4mm">${blank('Date', 36)}</div>
        </div>
        <div class="col" style="width:80mm;gap:0"><div class="label">To</div>${ruled(4, 7)}</div>
        <div>${blank('Subject', 164)}</div>
        <div>${blank('Dear', 60)},</div>
        <div class="grow">${ruled(18, 8.4)}</div>
        <div class="col" style="align-self:flex-end;width:70mm;gap:0">
          <div>Yours sincerely,</div><div style="height:14mm"></div>
          <div class="ln" style="height:6mm"></div><div class="label" style="margin-top:1mm">Name & signature</div>
        </div>`
      );
    case 'notes':
    default:
      return page(
        `${top('Meeting notes', [blank('Date', 28), blank('Time', 20)])}
        <div class="row">${blank('Title', 90)}${blank('Place', 50)}</div>
        <div>${blank('Attendees', 160)}</div>
        <div class="col" style="gap:0"><h2>Agenda</h2>${ruled(4, 7.5, 'number')}</div>
        <div class="col grow" style="gap:0"><h2>Notes</h2>${ruled(17, 7.5)}</div>
        <div class="col" style="gap:1mm"><h2>Action items</h2>
        ${table(
          [
            { label: '✓', width: 9, align: 'n' },
            { label: 'Action' },
            { label: 'Owner', width: 36 },
            { label: 'Due', width: 26 },
          ],
          6,
          7.5,
          { cell: (_, c) => (c === 0 ? '<span class="box"></span>' : '') }
        )}</div>`
      );
  }
}
