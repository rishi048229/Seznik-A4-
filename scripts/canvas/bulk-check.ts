/* Checks for "Fill from a list" (src/lib/canvas/bulk-fill.ts). Bundle with esbuild (alias @=./src) and run with node, like check.ts. */
import { writeFileSync } from 'node:fs';
import * as XLSX from 'xlsx';

import {
  batchDoc,
  checkRow,
  decodeText,
  fitsPerSheet,
  guessHeadingRow,
  guessSlots,
  isBlankLine,
  issueText,
  makeTable,
  parseDelimited,
  planFill,
  planSheets,
  putSlot,
  rowDoc,
  sheetAt,
  sheetCount,
  sheetGrid,
  tokensOf,
  unfilledDoc,
  withBlankLines,
  type ListTable,
  type Slot,
} from '../../src/lib/canvas/bulk-fill';
import { estimateTextHeight, makeCode, makeLine, makeText } from '../../src/lib/canvas/factory';
import { designHtml } from '../../src/lib/canvas/html';
import { newDoc } from '../../src/lib/canvas/pages';
import { TEMPLATES } from '../../src/lib/canvas/templates';
import type { Doc, El, TextEl } from '../../src/lib/canvas/types';
import { readSheetBook } from '../../src/lib/convert/documents';

let failed = 0;
let count = 0;
function ok(cond: boolean, msg: string) {
  count += 1;
  if (!cond) {
    failed += 1;
    console.log('FAIL', msg);
  }
}
const measure = (el: TextEl) => estimateTextHeight(el);
const make = (els: El[], w = 210, h = 297): Doc => {
  const doc = newDoc({ id: 'custom', w, h });
  return { ...doc, w, h, pages: [{ ...doc.pages[0], elements: els }] };
};
const texts = (doc: Doc, page = 0) => doc.pages[page].elements.filter((e): e is TextEl => e.type === 'text').map((e) => e.text);
const listOf = (text: string) => {
  const grid = parseDelimited(text);
  return makeTable(grid, guessHeadingRow(grid));
};
/** What each slot replaces → the heading it takes, for easy comparing. */
const matched = (doc: Doc, table: ListTable, slots: Slot[]) =>
  Object.fromEntries(
    slots.map((s) => {
      const el = doc.pages[s.page].elements.find((e) => e.id === s.elId) as El;
      const text = el.type === 'text' ? el.text : el.type === 'code' ? el.value : '';
      return [s.whole ? text || '(blank line)' : text.slice(s.start, s.end), table.headings[s.col]];
    })
  );

async function main() {
  /* reading lists */
  {
    const grid = parseDelimited('Name,Roll,Date\r\n"Sharma, Riya",007,04/08/2026\r\n"Say ""hi""",010,1/2/26\r\n\r\n,,\r\n');
    ok(grid.length === 3, `empty rows are dropped: ${grid.length}`);
    ok(grid[1].join('|') === 'Sharma, Riya|007|04/08/2026', `CSV as written: ${grid[1].join('|')}`);
    ok(grid[2][0] === 'Say "hi"', 'quotes in quotes');
    const pasted = parseDelimited('नाम\tकक्षा\nरिया शर्मा\t8\n"two\nlines"\t9');
    ok(pasted[1][0] === 'रिया शर्मा' && pasted[2][0] === 'two\nlines', 'pasted Hindi rows and a cell of two lines');
    ok(parseDelimited('a;b\n1,5;2')[1][0] === '1,5', 'semicolons with decimal commas');
    ok(decodeText(new Uint8Array([0xff, 0xfe, 0x28, 0x09, 0x41, 0])) === '\u0928A', 'UTF-16');
    ok(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x41])) === 'A', 'UTF-8 mark is dropped');
    ok(decodeText(new Uint8Array([0x4a, 0x6f, 0x73, 0xe9])) === 'José', 'old Windows letters');
    ok(guessHeadingRow(parseDelimited('Riya Sharma\t8\nAman Gupta\t9')) === -1, 'a list without headings');
    ok(guessHeadingRow(parseDelimited('Name\nRiya\nAman')) === 0, 'one column with a heading');
    ok(guessHeadingRow(parseDelimited('Riya\nAman')) === -1, 'one column without a heading');
    const titled = parseDelimited('Class 8 result,,\nS.No.,Student Name,Marks\n1,Riya,90');
    ok(guessHeadingRow(titled) === 1, 'a title over the table is skipped');
    ok(makeTable(titled, 1).rows.length === 1, 'rows start under the headings');
    const again = makeTable([['Name', 'Name', ''], ['a', 'b', 'c']], 0);
    ok(again.headings.join() === 'Name,Name (2),Column C', `headings are told apart: ${again.headings.join()}`);
    ok(makeTable(parseDelimited(Array.from({ length: 2500 }, (_, i) => `n${i},1`).join('\n')), -1).cut === 500, 'a very long list is cut and counted');
    ok(parseDelimited('').length === 0 && makeTable([], -1).rows.length === 0, 'an empty list');
  }
  for (const type of ['xlsx', 'biff8'] as const) {
    const ws = XLSX.utils.aoa_to_sheet([['Name', 'Roll', 'Date', 'Code', 'Aadhaar', 'Fee', 'Long date']]);
    const serial = 46238; // 4 August 2026
    const cells: XLSX.CellObject[] = [
      { t: 's', v: 'रिया शर्मा' },
      { t: 's', v: '007' },
      { t: 'n', v: serial, z: 'dd/mm/yyyy' },
      { t: 'n', v: 7, z: '000' },
      { t: 'n', v: 123456789012 },
      { t: 'n', v: 1250.5, z: '#,##0.00' },
      { t: 'n', v: serial, z: 'd mmmm yyyy' },
    ];
    cells.forEach((cell, c) => (ws[XLSX.utils.encode_cell({ r: 1, c })] = cell));
    ws['!ref'] = 'A1:G2';
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Class 8');
    const bytes = new Uint8Array(XLSX.write(wb, { type: 'array', bookType: type }) as ArrayBuffer);
    const book = await readSheetBook({ bytes });
    const row = sheetGrid(book, book.names[0])[1];
    ok(row.join('|') === 'रिया शर्मा|007|04/08/2026|007|123456789012|1,250.50|4 August 2026', `${type} as Excel shows it: ${row.join('|')}`);
  }

  /* words that can be picked */
  {
    const at = tokensOf('This is to certify that Riya Sharma, of Class 8. {Roll No} ____/____/20____').map((t) => t.text);
    ok(at.includes('Sharma') && at.includes('8') && at.includes('{Roll No}') && at.includes('____/____/20____'), `tokens: ${at.join('|')}`);
    const hi = tokensOf('प्रमाणित किया जाता है कि रिया, कक्षा 8').map((t) => t.text);
    ok(hi.includes('रिया') && hi.includes('8'), `Hindi tokens: ${hi.join('|')}`);
  }

  /* matching and filling */
  {
    const line = makeText({ text: 'This is to certify that Riya Sharma of Class 8', x: 20, y: 100, w: 170, h: 8, size: 16 });
    const date = makeText({ text: 'Date: 01/01/2026', x: 20, y: 130, w: 60, h: 6, size: 12 });
    const doc = make([line, date]);
    const table = listOf('Name,Class,Date\nAman Gupta,10,04/08/2026\nपूजा,007,\n,,x');
    const slots = guessSlots(doc, table);
    const m = matched(doc, table, slots);
    ok(m['Riya Sharma'] === 'Name' && m['8'] === 'Class' && m['01/01/2026'] === 'Date' && slots.length === 3, `sentence guessed: ${JSON.stringify(m)}`);
    const plan = planFill(doc, table, slots, measure);
    ok(texts(rowDoc(plan, 0)).join('|') === 'This is to certify that Aman Gupta of Class 10|Date: 04/08/2026', `two parts filled: ${texts(rowDoc(plan, 0)).join('|')}`);
    ok(texts(rowDoc(plan, 1))[0] === 'This is to certify that पूजा of Class 007', 'Hindi and 007');
    ok(checkRow(plan, 0) === null, 'a good row has nothing to say');
    ok(issueText(checkRow(plan, 1)!) === 'Empty: Date', `empty cell: ${JSON.stringify(checkRow(plan, 1))}`);
    ok(checkRow(plan, 2)!.empty.length === 2, 'two empty cells');
    ok(line.text.includes('Riya'), 'the design itself is not changed');
    ok(texts(unfilledDoc(plan)).length === 0, 'the fixed part has no filled texts');
    const spelled = listOf('Name,Class\nAman,Class 9');
    const p2 = planFill(doc, spelled, guessSlots(doc, spelled), measure);
    ok(texts(rowDoc(p2, 0))[0].endsWith('of Class 9'), `no "Class Class": ${texts(rowDoc(p2, 0))[0]}`);
    const whole = putSlot(slots, { page: 0, elId: line.id, start: 0, end: line.text.length, whole: true, col: 0 });
    ok(whole.filter((s) => s.elId === line.id).length === 1, 'the whole text replaces its parts');
    ok(putSlot(whole, { page: 0, elId: line.id, start: 24, end: 28, whole: false, col: 0 }).filter((s) => s.elId === line.id).length === 1, 'and the other way round');
  }
  {
    const name = makeText({ text: 'Riya Sharma', x: 20, y: 50, w: 60, h: 10, size: 24 });
    const doc = make([name]);
    const table = listOf('Name\nAman\nVenkata Rajagopalan\n' + 'Very '.repeat(40));
    const plan = planFill(doc, table, guessSlots(doc, table), measure);
    ok(checkRow(plan, 0) === null, 'a short name keeps its size');
    const small = rowDoc(plan, 1).pages[0].elements[0] as TextEl;
    ok(small.size < 24 && small.size >= 24 * 0.6 - 0.01 && checkRow(plan, 1)!.smaller, `a long name is made smaller: ${small.size}`);
    ok(checkRow(plan, 2)!.long.length === 1, 'far too long is reported');
  }
  {
    const label = makeText({ text: 'Name', x: 10, y: 20, w: 20, h: 5, size: 11 });
    const rule = makeLine({ x: 32, y: 25, w: 60 });
    const marks = makeText({ text: '{Name} - {{ Roll No }} <<Class>>', x: 10, y: 60, w: 100, h: 6, size: 12 });
    const qr = makeCode({ x: 10, y: 80, value: 'https://example.com' });
    const doc = withBlankLines(make([label, rule, marks, qr]));
    ok(doc.pages[0].elements.some((e) => isBlankLine(e.id)), 'a blank line can be filled');
    const table = listOf('Student Name,Roll No.,Class,QR\nAman,12,7B,https://a.in/1\n,13,7B,');
    const slots = guessSlots(doc, table);
    const plan = planFill(doc, table, slots, measure);
    const row = rowDoc(plan, 0);
    ok(texts(row).includes('Aman - 12 7B'), `placeholders: ${texts(row).join('|')}`);
    ok(row.pages[0].elements.some((e) => e.type === 'code' && e.value === 'https://a.in/1'), 'the QR takes its value');
    ok(!rowDoc(plan, 1).pages[0].elements.some((e) => e.type === 'code'), 'no value, no QR');
    const bar = makeCode({ kind: 'barcode', symbology: 'ean13', x: 0, y: 0, value: '8901234567890' });
    const codes = make([bar]);
    const list = listOf('Barcode\n8901234567890\nhello');
    const bp = planFill(codes, list, guessSlots(codes, list), measure);
    ok(checkRow(bp, 0) === null && !!checkRow(bp, 1)?.code, 'a wrong barcode is reported');
    const blanks = make([makeText({ text: 'Roll No. ________', x: 0, y: 0, w: 60, h: 6, size: 12 })]);
    const rolls = listOf('Name,Roll No\nA,5\nB,');
    const rp = planFill(blanks, rolls, guessSlots(blanks, rolls), measure);
    ok(texts(rowDoc(rp, 0))[0] === 'Roll No. 5' && texts(rowDoc(rp, 1))[0] === 'Roll No. ________', 'a blank stays a blank without a value');
  }

  /* sheets */
  {
    const card = make([makeText({ text: '{Name}', x: 5, y: 5, w: 60, h: 6, size: 12 })], 86, 54);
    const back = { ...card, pages: [...card.pages, { ...card.pages[0], id: 'back', elements: [makeText({ text: 'BACK', x: 5, y: 5, w: 40, h: 6 })] }] };
    const per = fitsPerSheet(card);
    ok(per >= 8, `ID cards on a sheet: ${per}`);
    const table = listOf(`Name\n${Array.from({ length: 23 }, (_, i) => `N${i}x`).join('\n')}`);
    const plan = planFill(back, table, guessSlots(back, table), measure);
    const sheets = planSheets(back, true);
    const rows = table.rows.map((_, i) => i);
    const total = sheetCount(sheets, rows.length, 2);
    ok(total === Math.ceil(23 / per) * 2, `sheets of fronts and backs: ${total}`);
    const seen = Array.from({ length: total }, (_, i) => sheetAt(sheets, rows, 2, i)).filter((s) => s.page === 0).flatMap((s) => s.rows);
    ok(seen.join() === rows.join(), 'every row once, in order');
    const batch = batchDoc(plan, sheets, rows, 0, total);
    const html = designHtml(batch.doc, { images: {}, fontCss: '' }, batch.options);
    ok(rows.every((i) => html.includes(`N${i}x`)), 'every name is in the print');
    ok((html.match(/<section class="sheet">/g) ?? []).length === total, 'one section per sheet');
    ok((html.match(/BACK/g) ?? []).length === 23, 'one back per card, none in empty places');
    ok(planSheets(make([]), true).perSheet === 1, 'a full page goes one to a sheet');
    writeFileSync(`${process.env.OUT ?? '.'}/bulk-cards.html`, html);
  }

  /* real designs with a school's list */
  const school = listOf(
    "S.No.,Student Name,Father's Name,Class,Roll No.,Date of Birth,Mobile No.,Address,Date\n1,Riya Verma,Anil Verma,8 B,007,04/08/2013,9812345678,Rohini Delhi,04/08/2026"
  );
  const staff = listOf('Employee Name,Designation,Department,Employee ID,Blood Group,Phone\nAman Gupta,Clerk,Accounts,EMP-007,B+,9812345678');
  let named = 0;
  let certs = 0;
  for (const tpl of TEMPLATES) {
    const isCard = /id-?card/.test(tpl.id);
    if (!isCard && !/cert/.test(tpl.id)) continue;
    const doc = withBlankLines(tpl.build());
    const best = [school, staff].map((table) => ({ table, slots: guessSlots(doc, table) })).sort((a, b) => b.slots.length - a.slots.length)[0];
    const m = matched(doc, best.table, best.slots);
    certs += 1;
    const hasName = Object.values(m).some((h) => /^(student|employee) name/i.test(h));
    if (hasName) named += 1;
    if (process.env.SHOW || !hasName) console.log(hasName ? '  ' : '? ', tpl.id, JSON.stringify(m));
    const plan = planFill(doc, best.table, best.slots, measure);
    ok(rowDoc(plan, 0).pages.length === doc.pages.length, `${tpl.id} fills`);
  }
  console.log(`name found on ${named} of ${certs} certificates and ID cards`);
  ok(named >= certs * 0.8, 'most certificates and cards find the name by themselves');

  /* 500 rows */
  {
    const doc = withBlankLines(TEMPLATES.find((t) => /cert/.test(t.id))!.build());
    const table = listOf(`Name,Class,Date\n${Array.from({ length: 500 }, (_, i) => `Student ${String.fromCharCode(65 + (i % 26))}arma,${i % 12},04/08/2026`).join('\n')}`);
    const start = Date.now();
    const plan = planFill(doc, table, guessSlots(doc, table), measure);
    for (let i = 0; i < 500; i += 1) checkRow(plan, i);
    console.log(`500 rows checked in ${Date.now() - start} ms`);
    ok(Date.now() - start < 3000, 'checking 500 rows is quick');
  }
  console.log(failed ? `${failed} of ${count} FAILED` : `${count} bulk checks passed`);
  process.exit(failed ? 1 : 0);
}
void main();
