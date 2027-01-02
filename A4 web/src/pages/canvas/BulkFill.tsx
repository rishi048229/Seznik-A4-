/**
 * "Fill from a list": a design and an Excel or CSV list make one page per row. Four steps over the editor:
 * the list, which column goes where, a look at the rows, print or PDF. The rules are in lib/canvas/bulk-fill.ts,
 * the drawing in ~/lib/bulk-pages.ts. The list stays in this tab and is gone when it closes.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router';

import {
  canFill,
  contentOf,
  fitsPerSheet,
  FREE_ROWS,
  guessHeadingRow,
  guessSlots,
  isBlankLine,
  isSerious,
  issueText,
  makeTable,
  openList,
  parseDelimited,
  planFill,
  planSheets,
  putSlot,
  rowDoc,
  rowName,
  sheetCount,
  tokensOf,
  validSlots,
  withBlankLines,
  type FillPlan,
  type ListFile,
  type ListTable,
  type RowIssue,
  type Slot,
} from '@/lib/canvas/bulk-fill';
import { imageUris } from '@/lib/canvas/html';
import type { Doc } from '@/lib/canvas/types';
import { isPaid } from '@/lib/plan';
import { pagesInRange } from '@/lib/printer/page-range';
import { officialMetaOf } from '@/lib/printer/thermal-notice';

import { Check, ChevronLeft, ChevronRight, ClipboardPaste, Download, FileSpreadsheet, Printer, TriangleAlert, X } from '~/components/icons/glyph';
import { PlusTag } from '~/components/PlusTag';
import { PrintBar } from '~/components/ui';
import { bulkPdf, bulkPrintHtml, BulkStopped, checkRows, measureBulk } from '~/lib/bulk-pages';
import { confirm, showError, toast } from '~/lib/dialog';
import { downloadBytes } from '~/lib/pdf/render';
import { freePrintFiles } from '~/lib/print-files';
import { getPrinter } from '~/lib/printer/session';
import { syncController, useSync } from '~/lib/sync/manager';

import { Seg } from './controls';
import { PageView } from './PageView';
import { useFontEpoch } from './render';
import { UpgradePanel } from './TemplatePreview';
import './bulk-fill.css';

type Step = 1 | 2 | 3 | 4;
type Source = { name: string; file: ListFile; sheet: string; grid: string[][]; headingRow: number };

const STEPS: { n: Step; label: string }[] = [
  { n: 1, label: 'List' },
  { n: 2, label: 'Match' },
  { n: 3, label: 'Check' },
  { n: 4, label: 'Print' },
];
const ACCEPT = '.xlsx,.xls,.xlsm,.ods,.csv,.tsv,.txt';

/** The last list and matching, for going back to the design and in again. Memory only: it is never saved. */
let last: { source: Source; docId: string; slots: Slot[]; texts: Record<string, string> } | null = null;

const textsOf = (doc: Doc, slots: Slot[]) =>
  Object.fromEntries(
    slots.flatMap((slot) => {
      const el = doc.pages[slot.page]?.elements.find((e) => e.id === slot.elId);
      return el && canFill(el) ? [[slot.elId, contentOf(el)]] : [];
    })
  );

export function BulkFill({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  const epoch = useFontEpoch();
  const sync = useSync();
  const location = useLocation();
  const design = useMemo(() => withBlankLines(doc), [doc]);
  const [source, setSource] = useState<Source | null>(() => last?.source ?? null);
  const [slots, setSlots] = useState<Slot[]>(() => {
    if (!last) return [];
    const table = makeTable(last.source.grid, last.source.headingRow);
    const kept = last.docId === doc.id ? validSlots(design, table, last.slots, last.texts) : [];
    return kept.length ? kept : guessSlots(design, table);
  });
  const [step, setStep] = useState<Step>(1);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState('');
  const [row, setRow] = useState(0);
  const [page, setPage] = useState(0);
  const [picked, setPicked] = useState<{ elId: string; start: number; end: number; whole: boolean } | null>(null);
  const [found, setFound] = useState<{ plan: FillPlan; issues: RowIssue[] } | null>(null);
  const [which, setWhich] = useState<'all' | 'some'>('all');
  const [range, setRange] = useState('1-10');
  const [many, setMany] = useState(true);
  const [busy, setBusy] = useState<{ what: 'pdf' | 'print'; done: number; total: number } | null>(null);
  const [made, setMade] = useState<{ key: string; html: string } | null>(null);
  const [upgrade, setUpgrade] = useState(false);
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState('');
  const stop = useRef<AbortController | null>(null);

  const paid = isPaid(sync.user?.plan);
  const table = useMemo(() => (source ? makeTable(source.grid, source.headingRow) : null), [source]);
  const plan = useMemo(() => {
    // Letters are measured again once the web font has loaded.
    void epoch;
    return table ? planFill(design, table, slots, measureBulk) : null;
  }, [design, table, slots, epoch]);

  const count = table?.rows.length ?? 0;
  const shownRow = Math.min(row, Math.max(0, count - 1));
  const shownPage = Math.min(page, design.pages.length - 1);
  const shown = useMemo(() => {
    if (!plan || !count) return design;
    const filled = rowDoc(plan, shownRow);
    return { ...filled, id: `${filled.id}-${epoch}-${JSON.stringify(slots)}-${(plan.table.rows[shownRow] ?? []).join('|')}` };
  }, [plan, count, design, shownRow, epoch, slots]);

  const free = !paid && count > FREE_ROWS;
  const rows = useMemo(() => {
    if (free) return Array.from({ length: FREE_ROWS }, (_, i) => i);
    return pagesInRange(count, which === 'all' ? 'all' : range || '0').map((n) => n - 1);
  }, [free, count, which, range]);
  const perSheet = fitsPerSheet(design);
  const sheets = useMemo(() => planSheets(design, many), [design, many]);
  const total = sheetCount(sheets, rows.length, design.pages.length);
  const key = `${JSON.stringify(slots)}|${rows.length}|${rows[0]}|${rows[rows.length - 1]}|${which === 'some' ? range : ''}|${many}|${epoch}`;
  const ready = made && made.key === key ? made.html : '';
  const issues = found && found.plan === plan ? found.issues : null;

  useEffect(() => {
    if (!source) return;
    last = { source, docId: doc.id, slots, texts: textsOf(design, slots) };
  }, [source, slots, doc.id, design]);

  useEffect(() => {
    if (step < 3 || !plan) return;
    const work = new AbortController();
    void checkRows(plan, work.signal).then((list) => list && setFound({ plan, issues: list }));
    return () => work.abort();
  }, [step, plan]);

  // The page pictures of a print are freed when they are replaced or the window closes.
  useEffect(() => {
    if (!made) return;
    return () => freePrintFiles(made.html);
  }, [made]);
  useEffect(() => () => stop.current?.abort(), []);

  function accept(next: Source) {
    const nextTable = makeTable(next.grid, next.headingRow);
    setSource(next);
    setSlots(guessSlots(design, nextTable));
    setPicked(null);
    setRow(0);
    setProblem('');
  }

  function take(name: string, file: ListFile, sheet: string) {
    const grid = file.grid(sheet);
    if (!grid.length) {
      setProblem('This list is empty.');
      return;
    }
    accept({ name, file, sheet, grid, headingRow: guessHeadingRow(grid) });
  }

  async function readFile(file: File | undefined) {
    if (!file) return;
    setReading(true);
    setProblem('');
    try {
      const list = await openList(new Uint8Array(await file.arrayBuffer()));
      if (!list.sheets.length) setProblem('There is nothing in this file.');
      else take(file.name, list, list.sheets[0]);
    } catch (error) {
      setProblem(/password|encrypt/i.test(String(error)) ? 'This file has a password. Open it in Excel, remove the password and save it again.' : 'This file could not be read. Save it from Excel as .xlsx or .csv and try again.');
    }
    setReading(false);
  }

  function paste(text: string) {
    const grid = parseDelimited(text);
    if (!grid.length) return setProblem('Nothing to read yet. Copy the rows in Excel or Google Sheets, then paste them here.');
    take('Pasted rows', { sheets: ['List'], grid: () => grid }, 'List');
  }

  async function checkPlan() {
    setChecking(true);
    setNote('');
    try {
      const me = await syncController().me();
      if (isPaid(me.plan)) setUpgrade(false);
      else setNote('Still on Starter. Your account does not have Professional yet.');
    } catch {
      setNote('Could not check. Check your internet connection and try again.');
    }
    setChecking(false);
  }

  /** Rows with an empty cell or text that is too long are asked about once, before hundreds of pages are made. */
  async function goodToGo() {
    const chosen = new Set(rows);
    const bad = (issues ?? []).filter((issue) => chosen.has(issue.row) && isSerious(issue));
    if (!bad.length) return true;
    return confirm({
      title: `${bad.length} ${bad.length === 1 ? 'row needs' : 'rows need'} a look`,
      message: `${bad
        .slice(0, 4)
        .map((issue) => `Row ${issue.row + 1}: ${issueText(issue)}`)
        .join('\n')}${bad.length > 4 ? `\nand ${bad.length - 4} more` : ''}`,
      confirmLabel: 'Make the pages anyway',
      cancelLabel: 'Go back',
    });
  }

  async function make(what: 'pdf' | 'print') {
    if (!plan || !rows.length || busy || !(await goodToGo())) return;
    const work = new AbortController();
    stop.current = work;
    setBusy({ what, done: 0, total });
    let shownAt = 0;
    const onProgress = (done: number, all: number) => {
      if (done < all && performance.now() - shownAt < 120) return;
      shownAt = performance.now();
      setBusy({ what, done, total: all });
    };
    const job = { plan, sheets, rows, signal: work.signal, onProgress };
    const title = doc.name || 'Design';
    try {
      if (what === 'pdf') {
        const bytes = await bulkPdf(job, title);
        downloadBytes(bytes, `${title.replace(/[\\/:*?"<>|]+/g, ' ').trim()} - ${rows.length} ${rows.length === 1 ? 'row' : 'rows'}.pdf`);
        toast({ message: `PDF saved: ${total} ${total === 1 ? 'page' : 'pages'}`, tone: 'success' });
        if (free) setUpgrade(true);
      } else {
        const html = await bulkPrintHtml(job, getPrinter().device?.family === 'a4-lite' ? 8 : 12, title);
        if (work.signal.aborted) freePrintFiles(html);
        else setMade({ key, html });
      }
    } catch (error) {
      if (!(error instanceof BulkStopped)) void showError('The pages could not be made', error);
    }
    stop.current = null;
    setBusy(null);
  }

  const canNext = step === 1 ? count > 0 : step === 2 ? slots.length > 0 : rows.length > 0;
  const go = (to: Step) => {
    if (busy) return;
    setPicked(null);
    setStep(to);
  };

  return createPortal(
    <div className="bf" role="dialog" aria-modal="true" aria-label="Fill from a list">
      <header className="bf-head">
        <h2>Fill from a list</h2>
        <nav className="bf-steps" aria-label="Steps">
          {STEPS.map(({ n, label }) => (
            <button
              key={n}
              type="button"
              className={step === n ? 'on' : n < step ? 'done' : ''}
              aria-current={step === n ? 'step' : undefined}
              disabled={!!busy || (n > 1 && !count) || (n > 2 && !slots.length)}
              onClick={() => go(n)}>
              {n < step ? <Check size={14} /> : <b>{n}</b>} {label}
            </button>
          ))}
        </nav>
        <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
          <X size={18} />
        </button>
      </header>

      {step === 1 ? (
        <ListStep source={source} table={table} reading={reading} problem={problem} onFile={(file) => void readFile(file)} onPaste={paste} onSheet={(sheet) => source && take(source.name, source.file, sheet)} onHeading={(headingRow) => source && accept({ ...source, headingRow })} onClear={() => setSource(null)} />
      ) : (
        <div className={`bf-work step-${step}`}>
          <DesignPane
            design={design}
            shown={shown}
            page={shownPage}
            onPage={(next) => {
              setPage(next);
              setPicked(null);
            }}
            slots={slots}
            picking={step === 2}
            scrollable={step < 4}
            picked={picked?.elId ?? ''}
            onPick={(elId) => {
              const own = slots.filter((s) => s.elId === elId);
              setPicked({ elId, start: own[0]?.start ?? 0, end: own[0]?.end ?? 0, whole: own.length === 1 ? own[0].whole : own.length === 0 && tokensOf(textOf(design, shownPage, elId)).length < 2 });
            }}
            row={shownRow}
            count={count}
            name={plan ? rowName(plan, shownRow) : ''}
            onRow={setRow}
          />
          <div className="bf-panel">
            {step === 2 && table ? <MatchPanel design={design} page={shownPage} table={table} slots={slots} sample={table.rows[shownRow] ?? []} picked={picked} onPicked={setPicked} onSlots={setSlots} onShow={(slot) => {
              setPage(slot.page);
              setPicked({ elId: slot.elId, start: slot.start, end: slot.end, whole: slot.whole });
            }} /> : null}
            {step >= 3 && plan && table ? (
              <>
                <section className="bf-box">
                  <h3>Rows to print</h3>
                  {free ? (
                    <>
                      <p className="bf-strong">First {FREE_ROWS} rows of {count}</p>
                      <p className="cv-note">Starter makes the first {FREE_ROWS} pages, so you can see how they come out.</p>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setUpgrade(true)}>
                        All {count} rows <PlusTag />
                      </button>
                    </>
                  ) : (
                    <>
                      <Seg<'all' | 'some'>
                        value={which}
                        label="Rows to print"
                        options={[
                          { key: 'all', label: `All ${count} rows` },
                          { key: 'some', label: 'Some rows' },
                        ]}
                        onChange={setWhich}
                      />
                      {which === 'some' ? (
                        <label className="bf-range">
                          Row numbers
                          <input className="input" value={range} placeholder="1-10, 25" inputMode="numeric" onChange={(event) => setRange(event.target.value)} />
                          <small>{rows.length ? `${rows.length} ${rows.length === 1 ? 'row' : 'rows'}` : 'No rows with these numbers'}</small>
                        </label>
                      ) : null}
                    </>
                  )}
                </section>
                {step === 3 ? <IssueList issues={issues} plan={plan} current={shownRow} onRow={setRow} /> : null}
                {step === 4 ? (
                  <section className="bf-box">
                    {perSheet > 1 ? (
                      <>
                        <h3>On the A4 sheet</h3>
                        <Seg<'many' | 'one'>
                          value={many ? 'many' : 'one'}
                          label="On the sheet"
                          options={[
                            { key: 'many', label: `${perSheet} on a sheet` },
                            { key: 'one', label: 'One on a sheet' },
                          ]}
                          onChange={(value) => setMany(value === 'many')}
                        />
                      </>
                    ) : null}
                    <p className="bf-strong">
                      {rows.length} {rows.length === 1 ? 'row' : 'rows'} make {total} A4 {total === 1 ? 'page' : 'pages'}
                    </p>
                    {perSheet > 1 && many && design.pages.length > 1 ? <p className="cv-note">Fronts come on one sheet and backs on the next.</p> : null}
                    {busy ? (
                      <div className="bf-busy" role="status">
                        <p>
                          {busy.what === 'pdf' ? 'Writing the PDF' : 'Getting the pages ready'}: {busy.done} of {busy.total}
                        </p>
                        <progress max={busy.total} value={busy.done} />
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => stop.current?.abort()}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="bf-make">
                        {ready ? (
                          <PrintBar html={ready} name={doc.name || 'Design'} kind="canvas" officialMeta={officialMetaOf(doc)} printOptions={imageUris(doc).length ? { dither: true } : undefined} />
                        ) : (
                          <button type="button" className="btn btn-primary" disabled={!rows.length} onClick={() => void make('print')}>
                            <Printer size={18} /> Get {total === 1 ? 'the page' : `${total} pages`} ready to print
                          </button>
                        )}
                        <button type="button" className="btn btn-ghost" disabled={!rows.length} onClick={() => void make('pdf')}>
                          <Download size={18} /> Save as one PDF
                        </button>
                      </div>
                    )}
                  </section>
                ) : null}
              </>
            ) : null}
          </div>
        </div>
      )}

      <footer className="bf-foot">
        <button type="button" className="btn btn-ghost" disabled={!!busy} onClick={() => (step === 1 ? onClose() : go((step - 1) as Step))}>
          {step === 1 ? 'Cancel' : 'Back'}
        </button>
        <span className="bf-foot-note">{step === 1 ? (count ? `${count} ${count === 1 ? 'row' : 'rows'}` : '') : step === 2 ? (slots.length ? `${slots.length} ${slots.length === 1 ? 'place' : 'places'} matched` : 'Match at least one text') : ''}</span>
        {step < 4 ? (
          <button type="button" className="btn btn-primary" disabled={!canNext} onClick={() => go((step + 1) as Step)}>
            {step === 1 ? 'Next: match' : step === 2 ? 'Next: check' : 'Next: print'}
          </button>
        ) : (
          <button type="button" className="btn btn-ghost" disabled={!!busy} onClick={onClose}>
            Done
          </button>
        )}
      </footer>

      {upgrade ? (
        <UpgradePanel
          tpl={{ id: 'fill-from-a-list', label: 'Fill from a list' }}
          noun="feature"
          title={`Print all ${count} rows with Professional`}
          text={`Starter fills the first ${FREE_ROWS} rows. Professional makes a page for every name in your list.`}
          signedIn={sync.configured && sync.mode === 'cloud' && !!sync.user}
          checking={checking}
          note={note}
          next={location.pathname}
          onClose={() => setUpgrade(false)}
          onCheck={() => void checkPlan()}
        />
      ) : null}
    </div>,
    document.body
  );
}

function textOf(design: Doc, page: number, elId: string) {
  const el = design.pages[page]?.elements.find((e) => e.id === elId);
  return el && canFill(el) ? contentOf(el) : '';
}

/* ------------------------------------------------------------------ 1. the list */

function ListStep({
  source,
  table,
  reading,
  problem,
  onFile,
  onPaste,
  onSheet,
  onHeading,
  onClear,
}: {
  source: Source | null;
  table: ListTable | null;
  reading: boolean;
  problem: string;
  onFile: (file: File | undefined) => void;
  onPaste: (text: string) => void;
  onSheet: (sheet: string) => void;
  onHeading: (row: number) => void;
  onClear: () => void;
}) {
  const [over, setOver] = useState(false);
  const [pasted, setPasted] = useState('');
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    onFile(event.dataTransfer.files[0]);
  };
  if (!source || !table) {
    return (
      <div className="bf-list">
        <p className="bf-lead">One design and a list make a page for every row: each certificate, card or label with its own name, class and date.</p>
        <label className={`bf-drop${over ? ' over' : ''}`} onDragOver={(event) => (event.preventDefault(), setOver(true))} onDragLeave={() => setOver(false)} onDrop={drop}>
          <input type="file" accept={ACCEPT} onChange={(event) => onFile(event.target.files?.[0])} />
          <FileSpreadsheet size={34} />
          <b>{reading ? 'Reading the list…' : 'Choose an Excel or CSV file'}</b>
          <small>.xlsx, .xls or .csv, or drop it here</small>
        </label>
        <div className="bf-paste">
          <textarea className="input" value={pasted} rows={4} placeholder="Or copy rows in Excel or Google Sheets and paste them here" aria-label="Paste rows" onChange={(event) => setPasted(event.target.value)} onPaste={(event) => {
            const text = event.clipboardData.getData('text/plain');
            if (!pasted && text.includes('\n')) {
              event.preventDefault();
              onPaste(text);
            }
          }} />
          <button type="button" className="btn btn-ghost btn-sm" disabled={!pasted.trim()} onClick={() => onPaste(pasted)}>
            <ClipboardPaste size={16} /> Use these rows
          </button>
        </div>
        {problem ? <p className="bf-warn" role="alert">{problem}</p> : null}
        <p className="cv-note">Your list stays in this browser. It is not uploaded or saved.</p>
      </div>
    );
  }
  const headed = source.headingRow >= 0;
  return (
    <div className="bf-list">
      <div className="bf-file">
        <FileSpreadsheet size={22} />
        <span>
          <b>{source.name}</b>
          <small>
            {table.rows.length} {table.rows.length === 1 ? 'row' : 'rows'}, {table.headings.length} {table.headings.length === 1 ? 'column' : 'columns'}
          </small>
        </span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClear}>
          Change list
        </button>
      </div>
      {source.file.sheets.length > 1 ? (
        <label className="bf-range">
          Sheet
          <select className="input" value={source.sheet} onChange={(event) => onSheet(event.target.value)}>
            {source.file.sheets.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      ) : null}
      <div className="bf-heading">
        <label className="cv-check">
          <input type="checkbox" checked={headed} onChange={(event) => onHeading(event.target.checked ? 0 : -1)} /> This list has a row of headings
        </label>
        {headed && source.grid.length > 2 ? (
          <label className="cv-check">
            Headings are in row
            <select className="input bf-small" value={source.headingRow} onChange={(event) => onHeading(Number(event.target.value))}>
              {source.grid.slice(0, 8).map((_, i) => (
                <option key={i} value={i}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      <div className="bf-table">
        <table>
          <thead>
            <tr>
              <th aria-label="Row" />
              {table.headings.map((heading, c) => (
                <th key={c}>{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.slice(0, 8).map((cells, r) => (
              <tr key={r}>
                <td>{r + 1}</td>
                {cells.map((cell, c) => (
                  <td key={c}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.rows.length > 8 ? <p className="cv-note">and {table.rows.length - 8} more rows</p> : null}
      {table.cut ? <p className="bf-warn">This list is very long. The last {table.cut} rows are left out: make them in a second list.</p> : null}
      {problem ? <p className="bf-warn" role="alert">{problem}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ the design */

function DesignPane({
  design,
  shown,
  page,
  onPage,
  slots,
  picking,
  scrollable,
  picked,
  onPick,
  row,
  count,
  name,
  onRow,
}: {
  design: Doc;
  shown: Doc;
  page: number;
  onPage: (page: number) => void;
  slots: Slot[];
  picking: boolean;
  scrollable: boolean;
  picked: string;
  onPick: (elId: string) => void;
  row: number;
  count: number;
  name: string;
  onRow: (row: number) => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const node = stage.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setRoom({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  // On a phone a tall page fills the width and scrolls: shrunk to fit, its texts are too small to tap.
  const scrolls = scrollable && room.w < 600 && (room.w * design.h) / design.w > room.h;
  const width = Math.floor(scrolls ? room.w : Math.min(room.w, (room.h * design.w) / design.h));
  const k = width / design.w;
  useEffect(() => {
    if (picked) stage.current?.querySelector('.bf-spot.on')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [picked]);
  return (
    <div className="bf-design">
      <div className={`bf-stage${scrolls ? ' scrolls' : ''}`} ref={stage}>
        {width > 0 ? (
          <div className="bf-page" style={{ width, height: design.h * k }}>
            <PageView doc={shown} pageIndex={page} width={width} />
            {picking
              ? design.pages[page].elements.filter(canFill).map((el) => {
                  const used = slots.some((s) => s.elId === el.id);
                  const style: CSSProperties = { left: el.x * k, top: el.y * k, width: el.w * k, height: Math.max(el.h * k, 12), transform: el.rot ? `rotate(${el.rot}deg)` : undefined };
                  return (
                    <button
                      key={el.id}
                      type="button"
                      className={`bf-spot${used ? ' used' : ''}${picked === el.id ? ' on' : ''}`}
                      style={style}
                      aria-label={isBlankLine(el.id) ? 'Blank line' : el.type === 'code' ? (el.kind === 'qr' ? 'QR code' : 'Barcode') : contentOf(el)}
                      aria-pressed={picked === el.id}
                      onClick={() => onPick(el.id)}
                    />
                  );
                })
              : null}
          </div>
        ) : null}
      </div>
      <div className="bf-rows">
        <button type="button" className="cv-icon-btn" aria-label="Previous row" disabled={row <= 0} onClick={() => onRow(row - 1)}>
          <ChevronLeft size={20} />
        </button>
        <label>
          Row
          <input
            type="number"
            min={1}
            max={count}
            value={row + 1}
            aria-label="Row number"
            onChange={(event) => {
              const n = Math.round(Number(event.target.value));
              if (n >= 1 && n <= count) onRow(n - 1);
            }}
          />
          of {count}
        </label>
        <b>{name}</b>
        <button type="button" className="cv-icon-btn" aria-label="Next row" disabled={row >= count - 1} onClick={() => onRow(row + 1)}>
          <ChevronRight size={20} />
        </button>
        {design.pages.length > 1 ? (
          <Seg<string> value={String(page)} label="Page of the design" options={design.pages.map((_, i) => ({ key: String(i), label: `Page ${i + 1}` }))} onChange={(value) => onPage(Number(value))} />
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 2. matching */

type Picked = { elId: string; start: number; end: number; whole: boolean };

function MatchPanel({
  design,
  page,
  table,
  slots,
  sample,
  picked,
  onPicked,
  onSlots,
  onShow,
}: {
  design: Doc;
  page: number;
  table: ListTable;
  slots: Slot[];
  sample: string[];
  picked: Picked | null;
  onPicked: (picked: Picked | null) => void;
  onSlots: (slots: Slot[]) => void;
  onShow: (slot: Slot) => void;
}) {
  const el = picked ? design.pages[page].elements.find((e) => e.id === picked.elId) : undefined;
  if (!picked || !el || !canFill(el)) {
    const used = new Set(slots.map((s) => s.col));
    const unused = table.headings.filter((_, c) => !used.has(c));
    return (
      <section className="bf-box">
        <h3>What changes on each page</h3>
        {slots.length ? (
          <ul className="bf-slots">
            {slots.map((slot) => {
              const text = textOf(design, slot.page, slot.elId);
              const code = design.pages[slot.page].elements.find((e) => e.id === slot.elId)?.type === 'code';
              return (
                <li key={slot.id}>
                  <button type="button" onClick={() => onShow(slot)}>
                    <span>{code ? 'Code' : text ? text.slice(slot.start, slot.end) : 'Blank line'}</span>
                    <b>{table.headings[slot.col]}</b>
                  </button>
                  <button type="button" className="cv-icon-btn" aria-label={`Do not fill ${table.headings[slot.col]}`} onClick={() => onSlots(slots.filter((s) => s.id !== slot.id))}>
                    <X size={16} />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="bf-strong">Nothing is matched yet.</p>
        )}
        <p className="cv-note">Pick a text, QR code or barcode on the design, then choose its column.</p>
        {unused.length ? <p className="cv-note">Not used: {unused.join(', ')}</p> : null}
      </section>
    );
  }
  const text = contentOf(el);
  const tokens = el.type === 'text' ? tokensOf(text) : [];
  const own = slots.filter((s) => s.elId === el.id);
  const chosen = picked.whole || picked.end > picked.start;
  const current = own.find((s) => (picked.whole ? s.whole : !s.whole && s.start === picked.start && s.end === picked.end));
  const words = picked.whole ? text : text.slice(picked.start, picked.end);
  const tap = (start: number, end: number) => {
    const slot = own.find((s) => !s.whole && s.start < end && s.end > start);
    if (slot) onPicked({ elId: el.id, start: slot.start, end: slot.end, whole: false });
    // A second word next to the first makes one part of both: "Riya", then "Sharma".
    else if (!picked.whole && picked.end > picked.start && !current && (start < picked.start || end > picked.end)) onPicked({ elId: el.id, start: Math.min(start, picked.start), end: Math.max(end, picked.end), whole: false });
    else onPicked({ elId: el.id, start, end, whole: false });
  };
  const choose = (col: number) => onSlots(putSlot(slots, { page, elId: el.id, start: picked.whole ? 0 : picked.start, end: picked.whole ? text.length : picked.end, whole: picked.whole, col }));
  return (
    <section className="bf-box">
      <div className="bf-between">
        <h3>{el.type === 'code' ? (el.kind === 'qr' ? 'This QR code' : 'This barcode') : text ? 'Which part changes?' : 'This blank line'}</h3>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => onPicked(null)}>
          OK
        </button>
      </div>
      {tokens.length > 1 ? (
        <>
          <div className="bf-words" role="group" aria-label="Words of this text">
            {tokens.map((token) => {
              const slot = own.find((s) => s.whole || (s.start < token.end && s.end > token.start));
              const on = picked.whole || (token.start < picked.end && token.end > picked.start);
              return (
                <button key={token.start} type="button" className={`${on ? 'on' : ''}${slot ? ' used' : ''}`} aria-pressed={on} onClick={() => tap(token.start, token.end)}>
                  {token.text}
                </button>
              );
            })}
          </div>
          <div className="cv-row">
            <button type="button" className={`btn btn-ghost btn-sm${picked.whole ? ' bf-on' : ''}`} onClick={() => onPicked({ elId: el.id, start: 0, end: text.length, whole: true })}>
              The whole text
            </button>
            {!current && picked.end > picked.start && !picked.whole ? <span className="cv-note">Pick the next word to add it.</span> : null}
          </div>
        </>
      ) : null}
      <h4>{chosen || el.type === 'code' || !text ? (words && el.type === 'text' ? `“${words.replace(/\s+/g, ' ').slice(0, 60)}” becomes` : 'Filled with') : 'First pick the words above'}</h4>
      <div className="bf-cols" role="radiogroup" aria-label="Column">
        {table.headings.map((heading, c) => (
          <button key={c} type="button" role="radio" aria-checked={current?.col === c} className={current?.col === c ? 'on' : ''} disabled={!chosen && el.type !== 'code' && !!text} onClick={() => choose(c)}>
            <b>{heading}</b>
            <small>{sample[c] || '(empty)'}</small>
          </button>
        ))}
      </div>
      {current ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onSlots(slots.filter((s) => s.id !== current.id))}>
          Do not fill this
        </button>
      ) : null}
    </section>
  );
}

/* ------------------------------------------------------------------ 3. checking */

function IssueList({ issues, plan, current, onRow }: { issues: RowIssue[] | null; plan: FillPlan; current: number; onRow: (row: number) => void }) {
  const sorted = useMemo(() => [...(issues ?? [])].sort((a, b) => Number(isSerious(b)) - Number(isSerious(a)) || a.row - b.row), [issues]);
  if (!issues) return <p className="cv-note">Checking the rows…</p>;
  if (!issues.length) {
    return (
      <p className="bf-good">
        <Check size={18} /> Every row fits and nothing is empty.
      </p>
    );
  }
  const serious = issues.filter(isSerious).length;
  return (
    <section className="bf-box">
      <h3>{serious ? `${serious} ${serious === 1 ? 'row needs' : 'rows need'} a look` : 'Good to print'}</h3>
      {issues.length > serious ? <p className="cv-note">{issues.length - serious} long {issues.length - serious === 1 ? 'text was' : 'texts were'} made smaller to fit.</p> : null}
      <ul className="bf-issues">
        {sorted.slice(0, 200).map((issue) => (
          <li key={issue.row}>
            <button type="button" className={issue.row === current ? 'on' : ''} onClick={() => onRow(issue.row)}>
              {isSerious(issue) ? <TriangleAlert size={16} /> : null}
              <span>
                <b>
                  Row {issue.row + 1}
                  {rowName(plan, issue.row) ? `, ${rowName(plan, issue.row)}` : ''}
                </b>
                <small>{issueText(issue)}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {sorted.length > 200 ? <p className="cv-note">and {sorted.length - 200} more</p> : null}
    </section>
  );
}
