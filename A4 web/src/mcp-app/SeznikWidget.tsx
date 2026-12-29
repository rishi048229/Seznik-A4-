/**
 * Seznik inside AI apps (MCP App, "Expanded workspace" design IC4). One component for every host:
 *   inline      a compact card in the chat: page thumbnail, total, copies, Approve print, Edit
 *   fullscreen  the full workspace: customer and lines on the left, the live A4 page, print panel on the right
 * Edits save through update_bill (debounced); Approve print calls print_document and follows the job with
 * get_print_job every 2 s. Everything the widget does goes through `host` (see bridge.ts).
 */
import { Morph, AlertTriangle, Check, CircleAlert, ExternalLink, LoaderCircle, Maximize2, Minimize2, Minus, Pencil, Plus, Printer, RefreshCw, Smartphone, Trash2, X } from '~/components/icons/glyph';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { billHtml } from '@/lib/bills/bill-html';
import { billTotals, formatDate, GST_RATES, rupees } from '@/lib/bills/gst';
import type { Bill, BillLine, BillTotals, BusinessProfile } from '@/lib/bills/types';
import { isBillResult, isJobResult, isPrinterResult, type BillToolResult, type McpPrintJob, type PrinterStatusResult } from '~/lib/mcp/types';
import { BillPreview } from './BillPreview';
import { toolErrorText, type WidgetHost } from './bridge';
import './widget.css';

export type WidgetView =
  | { kind: 'waiting'; tool?: string }
  | { kind: 'bill'; result: BillToolResult }
  | { kind: 'job'; job: McpPrintJob }
  | { kind: 'printers'; status: PrinterStatusResult }
  | { kind: 'record'; record: SavedRecord }
  | { kind: 'error'; text: string };

/** get_document for a saved customer or product: `{ document: { id, kind, data } }`, no bill/profile/totals. */
export type SavedRecord = { id: string; kind: 'customer' | 'product' | 'design'; data: Record<string, unknown> };

function recordOf(value: unknown): SavedRecord | null {
  const d = (value as { document?: { id?: unknown; kind?: unknown; data?: unknown; name?: unknown; pages?: unknown; docKind?: unknown } } | null)?.document;
  // A document an AI made (create_document / get_document on a design): its name and pages.
  if (d && typeof d.id === 'string' && d.kind === 'design') return { id: d.id, kind: 'design', data: { name: d.name, pages: d.pages, type: typeof d.docKind === 'string' ? d.docKind : '' } };
  if (!d || typeof d.id !== 'string' || (d.kind !== 'customer' && d.kind !== 'product')) return null;
  const data = d.data && typeof d.data === 'object' ? (d.data as Record<string, unknown>) : {};
  return { id: d.id, kind: d.kind, data };
}

/** Turns a tool result's structuredContent into what the widget shows. */
export function viewOf(structured: unknown, isError: boolean, text: string): WidgetView {
  if (isError) return { kind: 'error', text: toolErrorText({ text }) };
  if (isBillResult(structured)) return { kind: 'bill', result: structured };
  if (isJobResult(structured)) return { kind: 'job', job: structured.job };
  if (isPrinterResult(structured)) return { kind: 'printers', status: structured };
  const record = recordOf(structured);
  if (record) return { kind: 'record', record };
  return { kind: 'error', text: text.trim() ? text.trim().slice(0, 300) : 'Seznik sent something this view cannot show.' };
}

export function SeznikWidget({ view, host }: { view: WidgetView; host: WidgetHost }) {
  const full = host.displayMode === 'fullscreen';
  return (
    <div className="szw" data-layout={full ? 'full' : 'inline'}>
      {view.kind === 'bill' ? (
        <BillWorkspace key={view.result.document.id} initial={view.result} host={host} full={full} />
      ) : view.kind === 'job' ? (
        <JobCard initial={view.job} host={host} />
      ) : view.kind === 'printers' ? (
        <PrintersCard status={view.status} />
      ) : view.kind === 'record' ? (
        <RecordCard record={view.record} />
      ) : view.kind === 'error' ? (
        <div className="szw-card">
          <Head />
          <div className="szw-note szw-note-bad" role="alert">
            <CircleAlert size={15} /> {view.text}
          </div>
        </div>
      ) : (
        <div className="szw-card szw-waiting" role="status">
          <Head />
          <div className="szw-skel">
            <span className="szw-skel-page" />
            <span className="szw-skel-lines">
              <i />
              <i />
              <i />
            </span>
          </div>
          <span className="szw-dim">
            <LoaderCircle size={14} className="szw-spin" /> Seznik is preparing the page…
          </span>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ atoms */

function Head({ sub, right }: { sub?: string; right?: ReactNode }) {
  return (
    <div className="szw-head">
      <span className="szw-brand">
        <i>S</i>
        <b>Seznik</b>
        {sub ? <em>{sub}</em> : null}
      </span>
      <span className="szw-grow" />
      {right}
    </div>
  );
}

function Stepper({ value, onChange, min = 1, max = 20, label, disabled }: { value: number; onChange: (n: number) => void; min?: number; max?: number; label: string; disabled?: boolean }) {
  return (
    <div className="szw-step" role="group" aria-label={label}>
      <button type="button" aria-label={`Fewer ${label}`} onClick={() => onChange(Math.max(min, value - 1))} disabled={disabled || value <= min}>
        <Minus size={13} />
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label={`More ${label}`} onClick={() => onChange(Math.min(max, value + 1))} disabled={disabled || value >= max}>
        <Plus size={13} />
      </button>
    </div>
  );
}

const TYPE_LABEL: Record<Bill['type'], string> = { tax: 'Tax invoice', supply: 'Bill of supply', estimate: 'Estimate' };

function num(value: string) {
  const n = Number(value.replace(/,/g, ''));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/* ------------------------------------------------------------- print jobs */

const TERMINAL = new Set(['done', 'failed', 'cancelled']);
const STAGES = ['Queued', 'Phone received', 'Printing', 'Done'] as const;
const STAGE_OF: Record<string, number> = { queued: 0, received: 1, printing: 2, done: 3 };

/** Follows a print job: get_print_job every 2 s until it is done, failed or cancelled. */
function useJobPolling(host: WidgetHost, job: McpPrintJob | null, setJob: (j: McpPrintJob) => void) {
  const id = job?.id;
  const finished = !job || TERMINAL.has(job.status);
  const setRef = useRef(setJob);
  setRef.current = setJob;
  useEffect(() => {
    if (!id || finished) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const res = await host.callTool('get_print_job', { id });
        if (alive && !res.isError && isJobResult(res.structured)) setRef.current(res.structured.job);
      } catch {
        // A missed poll is retried on the next tick.
      }
      if (alive) timer = setTimeout(tick, 2000);
    };
    timer = setTimeout(tick, 2000);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [host, id, finished]);
}

function PrintStatus({ job, label }: { job: McpPrintJob; label: string }) {
  if (job.status === 'failed' || job.status === 'cancelled') {
    return (
      <div className="szw-note szw-note-bad" role="alert">
        <X size={15} /> {job.status === 'cancelled' ? 'The print was cancelled on your phone.' : `The print failed${job.error ? `: ${job.error}` : '.'}`}
      </div>
    );
  }
  const stage = STAGE_OF[job.status] ?? 0;
  const pct = stage === 3 ? 100 : [12, 38, 70][stage];
  return (
    <div className="szw-print" data-done={stage === 3} role="status" aria-live="polite">
      <div className="szw-print-h">
        {stage === 3 ? <Check size={16} className="szw-ok" /> : <Printer size={16} />}
        <b>
          {stage === 3 ? 'Printed' : 'Printing'} {label}
        </b>
        <span>
          {job.copies} {job.copies === 1 ? 'copy' : 'copies'}
        </span>
      </div>
      <div className="szw-bar">
        <i style={{ width: `${pct}%` }} />
      </div>
      <ol className="szw-stages">
        {STAGES.map((s, i) => (
          <li key={s} data-on={i <= stage} data-now={i === stage && stage < 3}>
            <i>{i < stage || stage === 3 ? <Check size={10} strokeWidth={3} /> : null}</i>
            {s}
          </li>
        ))}
      </ol>
    </div>
  );
}

function phoneLine(printers: PrinterStatusResult | null, error: boolean): { text: string; ok: boolean | null } {
  if (error) return { text: 'Could not check your phone', ok: false };
  if (!printers) return { text: 'Checking your phone…', ok: null };
  const online = printers.devices.find((d) => d.online);
  if (online) return { text: `via ${online.name || 'your phone'} · online`, ok: true };
  if (printers.devices.length) return { text: `${printers.devices[0].name || 'Your phone'} is offline · prints when Seznik opens on it`, ok: false };
  return { text: 'No phone linked yet · sign in to the Seznik app on your phone', ok: false };
}

/* --------------------------------------------------------------- the bill */

type Row = { key: string; line: BillLine };
let rowSeq = 0;
const toRows = (lines: BillLine[], keep?: Row[]): Row[] => lines.map((line, i) => ({ key: keep && keep.length === lines.length ? keep[i].key : `r${++rowSeq}`, line }));

type SaveState = 'saved' | 'pending' | 'saving' | 'error';

function BillWorkspace({ initial, host, full }: { initial: BillToolResult; host: WidgetHost; full: boolean }) {
  const docId = initial.document.id;
  const profile: BusinessProfile = initial.profile;
  const [base, setBase] = useState<Bill>(initial.document.bill);
  const [customer, setCustomer] = useState<Bill['customer']>(initial.document.bill.customer);
  const [rows, setRows] = useState<Row[]>(() => toRows(initial.document.bill.lines));
  const [save, setSave] = useState<SaveState>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copies, setCopies] = useState(1);
  const [pages, setPages] = useState(1);
  const [job, setJob] = useState<McpPrintJob | null>(null);
  const [printBusy, setPrintBusy] = useState(false);
  const [printError, setPrintError] = useState<string | null>(null);
  const [printers, setPrinters] = useState<PrinterStatusResult | null>(null);
  const [printersError, setPrintersError] = useState(false);
  const [editing, setEditing] = useState(false);

  const lines = useMemo(() => rows.map((r) => r.line), [rows]);
  const bill = useMemo<Bill>(() => ({ ...base, customer, lines }), [base, customer, lines]);
  const totals: BillTotals = useMemo(() => billTotals(bill, profile.state), [bill, profile.state]);
  const html = useMemo(() => billHtml(bill, profile), [bill, profile]);
  const label = bill.number || 'this bill';
  const printing = !!job && !TERMINAL.has(job.status);
  const locked = printing || printBusy;

  // ---- saving: debounced update_bill, one at a time ----------------------------------------
  const latest = useRef({ customer, lines });
  latest.current = { customer, lines };
  const version = useRef(0);
  const savedVersion = useRef(0);
  const chain = useRef<Promise<boolean>>(Promise.resolve(true));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback((): Promise<boolean> => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    chain.current = chain.current.then(async () => {
      const v = version.current;
      if (v === savedVersion.current) return true;
      setSave('saving');
      try {
        const res = await host.callTool('update_bill', { id: docId, patch: { customer: latest.current.customer, lines: latest.current.lines } });
        if (res.isError) {
          setSave('error');
          setSaveError(toolErrorText(res, 'Could not save your changes.'));
          return false;
        }
        savedVersion.current = v;
        // Take the server's copy (numbers it normalised, totals) unless more edits came in meanwhile.
        if (version.current === v && isBillResult(res.structured)) {
          const next = res.structured.document.bill;
          setBase(next);
          setCustomer(next.customer);
          setRows((old) => toRows(next.lines, old));
        }
        setSave(version.current === v ? 'saved' : 'pending');
        setSaveError(null);
        return true;
      } catch {
        setSave('error');
        setSaveError('Could not reach Seznik. Your changes are kept here; try again.');
        return false;
      }
    });
    return chain.current;
  }, [host, docId]);

  const changed = () => {
    version.current += 1;
    setSave('pending');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 700);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const setCustomerField = (field: keyof Bill['customer'], value: string) => {
    setCustomer((c) => ({ ...c, [field]: value }));
    changed();
  };
  const setLine = (key: string, patch: Partial<BillLine>) => {
    setRows((list) => list.map((r) => (r.key === key ? { ...r, line: { ...r.line, ...patch } } : r)));
    changed();
  };
  const addLine = () => {
    const last = rows[rows.length - 1]?.line;
    setRows((list) => [...list, { key: `r${++rowSeq}`, line: { name: '', hsn: '', qty: 1, unit: last?.unit || 'pcs', rate: 0, discount: 0, gstRate: last?.gstRate ?? 18 } }]);
    changed();
  };
  const removeLine = (key: string) => {
    setRows((list) => list.filter((r) => r.key !== key));
    changed();
  };

  // ---- phone and printer ---------------------------------------------------------------------
  const loadPrinters = useCallback(() => {
    setPrintersError(false);
    host.callTool('printer_status', {}).then(
      (res) => {
        if (!res.isError && isPrinterResult(res.structured)) setPrinters(res.structured);
        else setPrintersError(true);
      },
      () => setPrintersError(true),
    );
  }, [host]);
  useEffect(loadPrinters, [loadPrinters]);
  const phone = phoneLine(printers, printersError);

  // ---- printing ------------------------------------------------------------------------------
  useJobPolling(host, job, setJob);
  const approve = async () => {
    if (locked) return;
    setPrintBusy(true);
    setPrintError(null);
    try {
      if (!(await flush())) {
        setPrintError('Save your changes first: Seznik could not save them.');
        return;
      }
      const res = await host.callTool('print_document', { id: docId, copies });
      if (res.isError || !isJobResult(res.structured)) setPrintError(toolErrorText(res, 'Seznik could not send the print.'));
      else {
        setJob(res.structured.job);
        setEditing(false);
      }
    } catch {
      setPrintError('Could not reach Seznik. Nothing was printed. Try again.');
    } finally {
      setPrintBusy(false);
    }
  };

  const open = () => void host.openLink(initial.links.studio).catch(() => undefined);
  const saveChip = (
    <span className="szw-save" data-s={save} aria-live="polite">
      {save === 'saving' || save === 'pending' ? <LoaderCircle size={12} className="szw-spin" /> : save === 'error' ? <AlertTriangle size={12} /> : <Check size={12} />}
      {save === 'saving' || save === 'pending' ? 'Saving…' : save === 'error' ? 'Not saved' : 'Saved'}
    </span>
  );
  const title = `${bill.number || TYPE_LABEL[bill.type]} · ${customer.name || 'No customer yet'}`;
  const taxLine = totals.tax > 0 ? ` + GST ${rupees(totals.tax, 0)}` : '';

  const editor = (
    <Editor customer={customer} setField={setCustomerField} rows={rows} totals={totals} locked={locked} setLine={setLine} addLine={addLine} removeLine={removeLine} />
  );

  const printBlock = (
    <>
      {saveError ? (
        <div className="szw-note szw-note-bad" role="alert">
          <AlertTriangle size={15} /> <span className="szw-grow">{saveError}</span>
          <button type="button" className="szw-btn szw-btn-sm" onClick={() => void flush()}>
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      ) : null}
      {job ? (
        <>
          <PrintStatus job={job} label={label} />
          {TERMINAL.has(job.status) ? (
            <button type="button" className="szw-btn" onClick={() => setJob(null)}>
              <Printer size={14} /> {job.status === 'done' ? 'Print again' : 'Try again'}
            </button>
          ) : null}
        </>
      ) : (
        <div className="szw-approve">
          <div className="szw-approve-h">
            <span className="szw-approve-i">
              <Printer size={16} />
            </span>
            <div>
              <b>
                Print {copies} {copies === 1 ? 'copy' : 'copies'} {phone.ok ? `on your phone's printer` : 'through your phone'}?
              </b>
              <span>Nothing prints until you approve. Your phone sends it to your Seznik printer.</span>
            </div>
          </div>
          {printError ? (
            <div className="szw-note szw-note-bad" role="alert">
              <X size={14} /> {printError}
            </div>
          ) : null}
          <div className="szw-actions">
            <button type="button" className="szw-btn szw-btn-primary szw-go" onClick={() => void approve()} disabled={locked || rows.length === 0}>
              <Morph when={printBusy} on={LoaderCircle} off={Check} size={15} /> {printBusy ? 'Sending…' : `Approve print · ${rupees(totals.total, 0)}`}
            </button>
            {!full ? (
              <button type="button" className="szw-btn" aria-pressed={editing} onClick={() => setEditing((v) => !v)}>
                <Pencil size={14} /> {editing ? 'Done editing' : 'Edit'}
              </button>
            ) : null}
          </div>
        </div>
      )}
    </>
  );

  if (!full) {
    return (
      <div className="szw-card">
        <div className="szw-doc">
          <button type="button" className="szw-thumb" onClick={() => (host.canFullscreen ? void host.setDisplayMode('fullscreen') : setEditing(true))} aria-label={host.canFullscreen ? 'Open the full workspace' : 'Edit the bill'}>
            <BillPreview html={html} maxWidth={104} onPages={setPages} />
            {host.canFullscreen ? (
              <span className="szw-zoom">
                <Maximize2 size={12} />
              </span>
            ) : null}
          </button>
          <div className="szw-doc-t">
            <Head sub={TYPE_LABEL[bill.type]} right={saveChip} />
            <div className="szw-titleline">
              <b>{title}</b>
              <strong>{rupees(totals.total, 0)}</strong>
            </div>
            <span className="szw-dim">
              {rows.length} {rows.length === 1 ? 'item' : 'items'} · {rupees(totals.taxable, 0)}
              {taxLine} · {formatDate(bill.date)}
            </span>
            <div className="szw-controls">
              <label>
                Copies <Stepper value={copies} onChange={setCopies} label="copies" disabled={locked} />
              </label>
              <span className="szw-links">
                {host.canFullscreen ? (
                  <button type="button" className="szw-link" onClick={() => void host.setDisplayMode('fullscreen')}>
                    <Maximize2 size={13} /> Expand
                  </button>
                ) : null}
                <button type="button" className="szw-link" onClick={open}>
                  Open in Seznik <ExternalLink size={13} />
                </button>
              </span>
            </div>
          </div>
        </div>
        {editing && !locked ? <div className="szw-inline-edit">{editor}</div> : null}
        {printBlock}
        <footer className="szw-foot" data-ok={phone.ok}>
          <Smartphone size={12} /> {phone.text}
        </footer>
      </div>
    );
  }

  return (
    <div className="szw-ws">
      <header className="szw-ws-h">
        <Head sub={TYPE_LABEL[bill.type]} />
        <h2>{title}</h2>
        {saveChip}
        <span className="szw-grow" />
        <button type="button" className="szw-btn szw-btn-ghost" onClick={open}>
          Open in Seznik <ExternalLink size={14} />
        </button>
        <button type="button" className="szw-btn szw-btn-icon" onClick={() => void host.setDisplayMode('inline')} aria-label="Exit full screen" title="Exit full screen">
          <Minimize2 size={15} />
        </button>
      </header>
      <div className="szw-grid">
        <section className="szw-panel szw-form" aria-label="Bill details">
          {editor}
        </section>
        <section className="szw-prev" aria-label="Page preview">
          <BillPreview html={html} maxWidth={380} onPages={setPages} />
          <span className="szw-dim szw-cap">
            A4 · {pages} {pages === 1 ? 'page' : 'pages'} · updates as you type
          </span>
        </section>
        <section className="szw-panel szw-printp" aria-label="Print">
          <h3>
            <Printer size={16} /> Print
          </h3>
          <div className="szw-phone" data-ok={phone.ok}>
            <Smartphone size={15} />
            <span className="szw-grow">{phone.text}</span>
            {printersError || phone.ok === false ? (
              <button type="button" className="szw-link" onClick={loadPrinters} aria-label="Check again">
                <RefreshCw size={13} />
              </button>
            ) : null}
          </div>
          <div className="szw-copies">
            <span>Copies</span>
            <Stepper value={copies} onChange={setCopies} label="copies" disabled={locked} />
          </div>
          <div className="szw-dim szw-sheets">
            {copies} × {pages} {pages === 1 ? 'page' : 'pages'} = {copies * pages} {copies * pages === 1 ? 'sheet' : 'sheets'}
          </div>
          {printBlock}
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ editor */

function Editor(p: {
  customer: Bill['customer'];
  setField: (field: keyof Bill['customer'], value: string) => void;
  rows: Row[];
  totals: BillTotals;
  locked: boolean;
  setLine: (key: string, patch: Partial<BillLine>) => void;
  addLine: () => void;
  removeLine: (key: string) => void;
}) {
  const t = p.totals;
  return (
    <div className="szw-editor">
      <div className="szw-row2">
        <label className="szw-field">
          <span>Bill to</span>
          <input value={p.customer.name} onChange={(e) => p.setField('name', e.target.value)} placeholder="Customer name" disabled={p.locked} />
        </label>
        <label className="szw-field">
          <span>Phone</span>
          <input value={p.customer.phone} onChange={(e) => p.setField('phone', e.target.value)} placeholder="Optional" inputMode="tel" disabled={p.locked} />
        </label>
      </div>
      <div className="szw-row2">
        <label className="szw-field">
          <span>Address</span>
          <input value={p.customer.address} onChange={(e) => p.setField('address', e.target.value)} placeholder="Optional" disabled={p.locked} />
        </label>
        <label className="szw-field">
          <span>GSTIN</span>
          <input value={p.customer.gstin} onChange={(e) => p.setField('gstin', e.target.value.toUpperCase())} placeholder="Optional" maxLength={15} disabled={p.locked} />
        </label>
      </div>

      <div className="szw-lines" role="table" aria-label="Bill lines">
        <div className="szw-lh" role="row">
          <span>Item</span>
          <span>Qty</span>
          <span>Rate ₹</span>
          <span>GST</span>
          <span>Amount</span>
          <span />
        </div>
        {p.rows.map((r, i) => {
          const rates = (GST_RATES as readonly number[]).includes(r.line.gstRate) ? GST_RATES : [...GST_RATES, r.line.gstRate].sort((a, b) => a - b);
          const amount = t.lines[i] ? t.lines[i].gross - t.lines[i].discount : r.line.qty * r.line.rate;
          return (
            <div key={r.key} className="szw-line" role="row">
              <input aria-label="Item" value={r.line.name} placeholder="Item name" onChange={(e) => p.setLine(r.key, { name: e.target.value })} disabled={p.locked} />
              <input aria-label="Quantity" type="number" min={0} step="any" value={r.line.qty} onChange={(e) => p.setLine(r.key, { qty: num(e.target.value) })} disabled={p.locked} />
              <input aria-label="Rate" type="number" min={0} step="any" value={r.line.rate} onChange={(e) => p.setLine(r.key, { rate: num(e.target.value) })} disabled={p.locked} />
              <select aria-label="GST rate" value={r.line.gstRate} onChange={(e) => p.setLine(r.key, { gstRate: Number(e.target.value) })} disabled={p.locked}>
                {rates.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}%
                  </option>
                ))}
              </select>
              <b>{rupees(amount, 0).slice(1)}</b>
              <button type="button" aria-label={`Remove ${r.line.name || 'line'}`} className="szw-del" onClick={() => p.removeLine(r.key)} disabled={p.locked || p.rows.length <= 1}>
                <Trash2 size={14} />
              </button>
            </div>
          );
        })}
        <button type="button" className="szw-btn szw-btn-ghost szw-add" onClick={p.addLine} disabled={p.locked}>
          <Plus size={14} /> Add line
        </button>
      </div>

      <dl className="szw-tot">
        <div>
          <dt>Taxable value</dt>
          <dd>{rupees(t.taxable)}</dd>
        </div>
        {t.interState ? (
          t.igst > 0 ? (
            <div>
              <dt>IGST</dt>
              <dd>{rupees(t.igst)}</dd>
            </div>
          ) : null
        ) : t.tax > 0 ? (
          <>
            <div>
              <dt>CGST</dt>
              <dd>{rupees(t.cgst)}</dd>
            </div>
            <div>
              <dt>SGST</dt>
              <dd>{rupees(t.sgst)}</dd>
            </div>
          </>
        ) : null}
        {t.roundOff ? (
          <div>
            <dt>Round off</dt>
            <dd>{rupees(t.roundOff)}</dd>
          </div>
        ) : null}
        <div data-total="true">
          <dt>Total</dt>
          <dd>{rupees(t.total, 0)}</dd>
        </div>
      </dl>
    </div>
  );
}

/* --------------------------------------------------- other tool results */

function JobCard({ initial, host }: { initial: McpPrintJob; host: WidgetHost }) {
  const [job, setJob] = useState(initial);
  useJobPolling(host, job, setJob);
  return (
    <div className="szw-card">
      <Head sub="Print" />
      <PrintStatus job={job} label={job.title || 'your page'} />
    </div>
  );
}

/** Plain read-only card for a saved customer or product (never crashes on unknown fields). */
const RECORD_LABELS: Record<string, string> = {
  name: 'Name', phone: 'Phone', email: 'Email', address: 'Address', gstin: 'GSTIN', state: 'State', stateCode: 'State code',
  hsn: 'HSN/SAC', rate: 'Rate', price: 'Price', gst: 'GST %', gstRate: 'GST %', unit: 'Unit', sku: 'SKU', notes: 'Notes',
};
const RECORD_HIDDEN = new Set(['id', 'createdAt', 'updatedAt', 'deletedAt', 'userId', 'version']);

function RecordCard({ record }: { record: SavedRecord }) {
  const title = typeof record.data.name === 'string' && record.data.name.trim() ? record.data.name.trim() : record.kind === 'customer' ? 'Customer' : record.kind === 'design' ? 'Document' : 'Product';
  const rows = Object.entries(record.data)
    .filter(([k, v]) => k !== 'name' && !RECORD_HIDDEN.has(k) && (typeof v === 'string' || typeof v === 'number') && String(v).trim() !== '')
    .slice(0, 10)
    .map(([k, v]) => [RECORD_LABELS[k] ?? k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase()), String(v)] as const);
  return (
    <div className="szw-card">
      <Head sub={record.kind === 'customer' ? 'Saved customer' : record.kind === 'design' ? 'Saved document · open it in the Seznik app to print' : 'Saved product'} />
      <b className="szw-record-title">{title}</b>
      {rows.length ? (
        <dl className="szw-record">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <span className="szw-dim">No other details saved.</span>
      )}
    </div>
  );
}

function PrintersCard({ status }: { status: PrinterStatusResult }) {
  return (
    <div className="szw-card">
      <Head sub="Phones and printers" />
      {status.devices.length === 0 ? (
        <div className="szw-note">
          <Smartphone size={15} /> No phone is linked yet. Sign in to the Seznik app on your phone to print from here.
        </div>
      ) : (
        <ul className="szw-devices">
          {status.devices.map((d) => (
            <li key={d.deviceId} data-online={d.online}>
              <Smartphone size={16} />
              <b>{d.name || d.platform}</b>
              <span>{d.online ? 'Online' : 'Offline'}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

