/**
 * Seznik's own widgets, drawn inside other AI apps (MCP Apps). Same visual language as the chosen V1
 * "Workspace" design: site tokens, Switzer, green primary, mint tool icons, the sun-yellow approval card,
 * the four-step print status. They size themselves with container queries. Class prefix .icw-
 */
import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Circle, Lock, Maximize2, Minus, Pencil, Plus, Printer, Receipt, Search, Smartphone, Tags, X } from 'lucide-react';

import './widgets.css';
import { A4Page } from '../kit';
import { BILLS_TOTAL, DOCS, FOUND_BILLS, PHONE_NAME, PRINTERS, PRINT_STAGES, inr, totals, type Line, type PrinterId } from './model';

/* ------------------------------------------------------------------- page */

/** The invoice as a real A4 page that follows edits (same markup as the kit's A4Page). */
export function LiveInvoice({ lines, width, className = '' }: { lines: Line[]; width: number; className?: string }) {
  const s = width / 210;
  const t = totals(lines);
  return (
    <div className={`mk-a4 ${className}`} style={{ width, height: Math.round(width * (297 / 210)) }} role="img" aria-label={`INV-0042, total ₹${inr(t.total)}`}>
      <div className="mk-a4-in" style={{ transform: `scale(${s})` }}>
        <div className="mk-pg mk-pg-inv">
          <div className="mk-pg-row">
            <div>
              <b className="mk-pg-h">TAX INVOICE</b>
              <div className="mk-pg-s">Seznik Demo Store · GSTIN 27AAACS1234F1Z5</div>
            </div>
            <div className="mk-pg-r">
              <b>INV-0042</b>
              <div className="mk-pg-s">19 Dec 2026</div>
            </div>
          </div>
          <div className="mk-pg-to">
            <span className="mk-pg-s">Bill to</span>
            <b>Sharma Traders</b>
            <span className="mk-pg-s">14 Lajpat Nagar, New Delhi 110024</span>
          </div>
          <table className="mk-pg-t">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Rate</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.id}>
                  <td>{l.name || '—'}</td>
                  <td>{l.qty}</td>
                  <td>{inr(l.rate)}</td>
                  <td>{inr(l.qty * l.rate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mk-pg-sum">
            <span>Subtotal</span>
            <span>{inr(t.sub)}</span>
            <span>CGST 9%</span>
            <span>{inr(t.cgst)}</span>
            <span>SGST 9%</span>
            <span>{inr(t.sgst)}</span>
          </div>
          <div className="mk-pg-total">
            <span>Total</span>
            <b>₹{inr(t.total)}</b>
          </div>
          <div className="mk-pg-foot">
            <span>Thank you for your business</span>
            <span className="mk-pg-sig">Authorised signatory</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ atoms */

export function Stepper({ value, onChange, min = 1, max = 20, label }: { value: number; onChange: (n: number) => void; min?: number; max?: number; label: string }) {
  return (
    <div className="icw-step" role="group" aria-label={label}>
      <button aria-label={`Fewer ${label}`} onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min}>
        <Minus size={13} />
      </button>
      <output>{value}</output>
      <button aria-label={`More ${label}`} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max}>
        <Plus size={13} />
      </button>
    </div>
  );
}

export function PrinterSeg({ value, onChange }: { value: PrinterId; onChange: (p: PrinterId) => void }) {
  return (
    <div className="icw-seg" role="group" aria-label="Printer">
      {(Object.keys(PRINTERS) as PrinterId[]).map((p) => (
        <button key={p} aria-pressed={value === p} onClick={() => onChange(p)}>
          {PRINTERS[p]}
        </button>
      ))}
    </div>
  );
}

export function Brand({ sub }: { sub?: string }) {
  return (
    <span className="icw-brand">
      <i>S</i>
      <b>Seznik</b>
      {sub && <em>{sub}</em>}
    </span>
  );
}

/* ------------------------------------------------------------ print job */

/** queued → phone received → printing page by page → done, once `active` turns true. */
export function usePrintJob(active: boolean, total: number, reduced: boolean) {
  const [st, setSt] = useState<{ stage: 0 | 1 | 2 | 3; page: number }>({ stage: 0, page: 0 });
  useEffect(() => {
    if (!active) {
      setSt({ stage: 0, page: 0 });
      return;
    }
    if (reduced) {
      setSt({ stage: 3, page: total });
      return;
    }
    const ts: number[] = [];
    const at = (ms: number, v: { stage: 0 | 1 | 2 | 3; page: number }) => ts.push(window.setTimeout(() => setSt(v), ms));
    at(1000, { stage: 1, page: 0 });
    for (let p = 1; p <= total; p++) at(2000 + (p - 1) * 900, { stage: 2, page: p });
    at(2300 + total * 900, { stage: 3, page: total });
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, [active, total, reduced]);
  return st;
}

export function PrintStatus({ stage, page, total, copies, printer, code = 'INV-0042' }: { stage: 0 | 1 | 2 | 3; page: number; total: number; copies: number; printer: PrinterId; code?: string }) {
  const pct = stage === 3 ? 100 : stage === 2 ? 40 + (50 * page) / total : stage === 1 ? 25 : 8;
  return (
    <div className="icw-print" data-done={stage === 3}>
      <div className="icw-print-h">
        {stage === 3 ? <Check size={16} className="icw-ok" /> : <Printer size={16} />}
        <b>
          {stage === 3 ? 'Printed' : 'Printing'} {code}
        </b>
        <span>
          {copies} × · {PRINTERS[printer]}
        </span>
      </div>
      <div className="icw-bar">
        <motion.i animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }} />
      </div>
      <ol className="icw-stages">
        {PRINT_STAGES.map((s, i) => (
          <li key={s} data-on={i <= stage} data-now={i === stage && stage < 3}>
            <i>{i < stage || stage === 3 ? <Check size={10} strokeWidth={3} /> : null}</i>
            {i === 2 && stage === 2 ? `Page ${page} of ${total}` : s}
          </li>
        ))}
      </ol>
    </div>
  );
}

export type LockState = 'wait' | 'ok' | 'no';

/** The two locks: the AI app's own permission prompt, and the user's approval inside Seznik. */
export function Locks({ app, mine, appName = 'AI app' }: { app: LockState; mine: LockState; appName?: string }) {
  const icon = (s: LockState) => (s === 'ok' ? <Check size={12} strokeWidth={3} /> : s === 'no' ? <X size={12} strokeWidth={3} /> : <Circle size={9} />);
  return (
    <div className="icw-locks" aria-label="Both must say yes before anything prints">
      <span className="icw-locks-t">
        <Lock size={12} /> Prints only when both say yes
      </span>
      <span className="icw-lock" data-s={app}>
        <i>{icon(app)}</i> {appName} permission
      </span>
      <span className="icw-lock" data-s={mine}>
        <i>{icon(mine)}</i> Your approval in Seznik
      </span>
    </div>
  );
}

/* ---------------------------------------------------------------- cards */

export function BillsCard({ onMake, compact = false }: { onMake?: () => void; compact?: boolean }) {
  return (
    <div className="icw icw-card">
      <div className="icw-head">
        <span className="icw-ico">
          <Search size={15} />
        </span>
        <div className="icw-head-t">
          <b>Found 3 bills</b>
          <span>Sharma Traders · 1-19 Dec 2026</span>
        </div>
        <Brand />
      </div>
      <ul className="icw-found">
        {FOUND_BILLS.map((d, i) => (
          <motion.li key={d.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 * i }}>
            <A4Page doc={d} width={22} />
            <b>{d.code}</b>
            <span>
              {d.date} · {d.subtitle}
            </span>
            <em>{d.amount}</em>
          </motion.li>
        ))}
        <li className="icw-found-total">
          <span>Total</span>
          <em>{BILLS_TOTAL}</em>
        </li>
      </ul>
      {!compact && (
        <div className="icw-actions">
          <button className="icw-btn icw-btn-primary" onClick={onMake}>
            <Receipt size={15} /> Make GST invoice
          </button>
          <button className="icw-btn">Open in Studio</button>
        </div>
      )}
    </div>
  );
}

export function LabelCard({ printed = true }: { printed?: boolean }) {
  return (
    <div className="icw icw-card">
      <div className="icw-doc">
        <A4Page doc={DOCS.labels} width={78} className="icw-thumb" />
        <div className="icw-doc-t">
          <div className="icw-head-row">
            <span className="icw-ico">
              <Tags size={15} />
            </span>
            <Brand />
          </div>
          <b>LBL-0012 · 24 shipping labels</b>
          <span>3 × 8 on one A4 sheet · today's hamper orders</span>
          {printed ? (
            <span className="icw-donepill">
              <Check size={13} /> Printed 1 copy on A4 Lite · 10:38
            </span>
          ) : null}
          <div className="icw-actions icw-actions-tight">
            <button className="icw-btn">
              <Printer size={14} /> Print again
            </button>
            <button className="icw-btn icw-btn-ghost">Open in Studio</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export type CardPhase = 'review' | 'printing' | 'done' | 'cancelled' | 'blocked';

/**
 * The main inline card: the invoice with copies, printer, Approve / Edit / Cancel, the two locks, then the
 * print status. Controlled by the variation.
 */
export function InvoiceCard(p: {
  lines: Line[];
  setLines?: (l: Line[]) => void;
  copies: number;
  setCopies: (n: number) => void;
  printer: PrinterId;
  setPrinter: (p: PrinterId) => void;
  phase: CardPhase;
  app: LockState;
  mine: LockState;
  job: { stage: 0 | 1 | 2 | 3; page: number };
  onApprove: () => void;
  onCancel: () => void;
  onOpen?: () => void;
  showLocks?: boolean;
  appName?: string;
}) {
  const [editing, setEditing] = useState(false);
  const t = totals(p.lines);
  const locked = p.phase !== 'review';
  const total = p.copies * 1;
  return (
    <div className="icw icw-card icw-inv">
      <div className="icw-doc">
        <button className="icw-thumbbtn" onClick={p.onOpen} aria-label="Open the page large" disabled={!p.onOpen}>
          <LiveInvoice lines={p.lines} width={96} className="icw-thumb" />
          {p.onOpen && (
            <span className="icw-zoom">
              <Maximize2 size={12} />
            </span>
          )}
        </button>
        <div className="icw-doc-t">
          <div className="icw-head-row">
            <span className="icw-ico">
              <Receipt size={15} />
            </span>
            <Brand sub="GST invoice" />
          </div>
          <div className="icw-titleline">
            <b>INV-0042 · Sharma Traders</b>
            <motion.strong key={t.total} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }}>
              ₹{inr(t.total)}
            </motion.strong>
          </div>
          <span>
            {p.lines.length} items · ₹{inr(t.sub)} + 18% GST (₹{inr(t.cgst + t.sgst)}) · 19 Dec 2026
          </span>
          {!locked && (
            <div className="icw-controls">
              <label>
                Copies <Stepper value={p.copies} onChange={p.setCopies} label="copies" />
              </label>
              <label>
                Printer <PrinterSeg value={p.printer} onChange={p.setPrinter} />
              </label>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {editing && !locked && p.setLines && (
          <motion.div className="icw-lines" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            {p.lines.map((l) => (
              <div key={l.id} className="icw-line">
                <span>{l.name}</span>
                <em>₹{inr(l.rate)}</em>
                <Stepper value={l.qty} min={0} max={99} label={`quantity of ${l.name}`} onChange={(q) => p.setLines!(p.lines.map((x) => (x.id === l.id ? { ...x, qty: q } : x)))} />
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {p.phase === 'review' && (
        <div className="icw-approve">
          <div className="icw-approve-h">
            <span className="icw-approve-i">
              <Printer size={16} />
            </span>
            <div>
              <b>
                Print {p.copies} {p.copies === 1 ? 'copy' : 'copies'} on {PRINTERS[p.printer]} via your phone?
              </b>
              <span>
                {p.mine === 'ok'
                  ? `Approved. Waiting for the ${p.appName ?? 'AI app'}'s permission prompt.`
                  : p.app === 'ok'
                    ? `${p.appName ?? 'The AI app'} allowed it. Your turn: approve here.`
                    : `${PHONE_NAME} receives it and prints. Nothing prints until you approve.`}
              </span>
            </div>
          </div>
          {p.showLocks !== false && <Locks app={p.app} mine={p.mine} appName={p.appName} />}
          <div className="icw-actions">
            <button className="icw-btn icw-btn-primary" onClick={p.onApprove} disabled={p.mine === 'ok'}>
              <Check size={15} /> {p.mine === 'ok' ? 'Approved' : 'Approve'}
            </button>
            <button className="icw-btn" aria-pressed={editing} onClick={() => setEditing((v) => !v)} disabled={p.mine === 'ok'}>
              <Pencil size={14} /> Edit
            </button>
            <button className="icw-btn icw-btn-ghost" onClick={p.onCancel}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {(p.phase === 'printing' || p.phase === 'done') && (
        <div className="icw-after">
          <Locks app="ok" mine="ok" appName={p.appName} />
          <PrintStatus stage={p.job.stage} page={p.job.page} total={total} copies={p.copies} printer={p.printer} />
        </div>
      )}
      {p.phase === 'cancelled' && (
        <div className="icw-note">
          <X size={14} /> Print cancelled · INV-0042 is saved in your documents
        </div>
      )}
      {p.phase === 'blocked' && (
        <div className="icw-note icw-note-bad">
          <X size={14} /> The AI app did not allow print_document. Nothing printed.
        </div>
      )}
      <footer className="icw-foot">
        <Smartphone size={12} /> {PRINTERS[p.printer]} ready via {PHONE_NAME} · 78%
      </footer>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="icw-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
