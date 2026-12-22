import { Check, FileDown, Minus, Plus, Printer, Search, Send, Smartphone, Trash2 } from 'lucide-react';
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { billHtml } from '@/lib/bills/bill-html';
import { amountInWords, billTotals, GST_RATES, rupees, stateName } from '@/lib/bills/gst';
import type { Bill, BillLine, BillStatus, BillTemplate, BillType } from '@/lib/bills/types';
import { BillPreview } from '~/mcp-app/BillPreview';

import type { StudioPage } from '../types';
import { BILLS, BUSINESS, CATALOGUE, CUSTOMERS, STATUS_LABEL, TYPE_LABEL, billFor, type BillRow } from './data';
import { EASE, usePrint } from './shell';

export function Amount({ value, decimals = 2 }: { value: number; decimals?: number }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => rupees(v, decimals));
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const c = animate(mv, value, { duration: 0.5, ease: EASE });
    return () => c.stop();
  }, [value, reduce, mv]);
  return <motion.span className="s5-num">{text}</motion.span>;
}

const TYPES: { id: 'all' | BillType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'tax', label: 'Tax invoice' },
  { id: 'supply', label: 'Bill of supply' },
  { id: 'estimate', label: 'Estimate' },
];
const STATUSES: { id: 'any' | BillStatus; label: string }[] = [
  { id: 'any', label: 'Any status' },
  { id: 'unpaid', label: 'Due' },
  { id: 'partial', label: 'Part paid' },
  { id: 'paid', label: 'Paid' },
];
const TEMPLATES: { id: BillTemplate; label: string }[] = [
  { id: 'classic', label: 'Classic' },
  { id: 'modern', label: 'Modern' },
  { id: 'billbook', label: 'Bill book' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'elegant', label: 'Elegant' },
  { id: 'compact', label: 'Compact' },
];

function Ledger({ selected, onPick }: { selected: string; onPick: (row: BillRow) => void }) {
  const [type, setType] = useState<'all' | BillType>('all');
  const [status, setStatus] = useState<'any' | BillStatus>('any');
  const [q, setQ] = useState('');
  const reduce = useReducedMotion();
  const rows = BILLS.filter(
    (b) =>
      (type === 'all' || b.type === type) &&
      (status === 'any' || b.status === status) &&
      (!q.trim() || `${b.number} ${CUSTOMERS[b.customer].name}`.toLowerCase().includes(q.trim().toLowerCase()))
  );
  const due = BILLS.filter((b) => b.status !== 'paid' && b.type !== 'estimate').reduce((n, b) => n + (b.status === 'partial' ? b.amount / 2 : b.amount), 0);
  const billed = BILLS.filter((b) => b.type !== 'estimate').reduce((n, b) => n + b.amount, 0);

  return (
    <aside className="s5-ledger" aria-label="Bill book">
      <header className="s5-ledger-h">
        <div>
          <p className="s5-eyebrow">Bill book · FY 25-26</p>
          <h2>December</h2>
        </div>
        <button type="button" className="s5-btn green sm">
          <Plus size={15} /> New bill
        </button>
      </header>
      <label className="s5-field s5-ledger-search">
        <Search size={15} />
        <span className="sr">Search bills</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Customer or bill no." />
      </label>
      <div className="s5-seg" role="tablist" aria-label="Bill type">
        {TYPES.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={type === t.id} className={type === t.id ? 'on' : ''} onClick={() => setType(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="s5-status-row" role="radiogroup" aria-label="Status">
        {STATUSES.map((s) => (
          <button key={s.id} type="button" role="radio" aria-checked={status === s.id} className={`s5-pill ${s.id}${status === s.id ? ' on' : ''}`} onClick={() => setStatus(s.id)}>
            {s.label}
          </button>
        ))}
      </div>

      <ul className="s5-rows">
        <AnimatePresence initial={false}>
          {rows.map((b, i) => (
            <motion.li key={b.id} layout={!reduce} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }} transition={{ delay: i * 0.025, duration: 0.25 }}>
              <button type="button" className={`s5-row${selected === b.id ? ' on' : ''}`} onClick={() => onPick(b)} aria-current={selected === b.id ? 'true' : undefined}>
                <span className="s5-row-a">
                  <b>{CUSTOMERS[b.customer].name}</b>
                  <small>
                    {b.number} · {b.date}
                  </small>
                </span>
                <span className="s5-row-b">
                  <b>{rupees(b.amount, 0)}</b>
                  <em className={`s5-stamp ${b.type === 'estimate' ? 'est' : b.status}`}>{b.type === 'estimate' ? 'Estimate' : STATUS_LABEL[b.status]}</em>
                </span>
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
        {rows.length === 0 ? (
          <li className="s5-rows-empty">
            <b>No bills here</b>
            <small>Try another type or status, or clear the search.</small>
          </li>
        ) : null}
      </ul>
      <footer className="s5-ledger-f">
        <span>
          <small>Billed</small>
          <b>{rupees(billed, 0)}</b>
        </span>
        <span>
          <small>Due</small>
          <b className="due">{rupees(due, 0)}</b>
        </span>
      </footer>
    </aside>
  );
}

function LineCard({ line, index, onChange, onRemove, amount }: { line: BillLine; index: number; onChange: (p: Partial<BillLine>) => void; onRemove: () => void; amount: number }) {
  return (
    <motion.li className="s5-line" layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginBottom: 0 }} transition={{ duration: 0.25 }}>
      <div className="s5-line-top">
        <span className="s5-line-n">{index + 1}</span>
        <input className="s5-line-name" value={line.name} onChange={(e) => onChange({ name: e.target.value })} aria-label={`Item ${index + 1}`} />
        <small className="s5-line-hsn">HSN {line.hsn}</small>
        <button type="button" className="s5-icon-btn" aria-label={`Remove item ${index + 1}`} onClick={onRemove}>
          <Trash2 size={14} />
        </button>
      </div>
      <div className="s5-line-nums">
        <div className="s5-step" role="group" aria-label="Quantity">
          <button type="button" aria-label="One less" onClick={() => onChange({ qty: Math.max(0, line.qty - 1) })}>
            <Minus size={13} />
          </button>
          <span>
            {line.qty} <small>{line.unit}</small>
          </span>
          <button type="button" aria-label="One more" onClick={() => onChange({ qty: line.qty + 1 })}>
            <Plus size={13} />
          </button>
        </div>
        <label className="s5-mini">
          <small>Rate ₹</small>
          <input inputMode="decimal" value={line.rate} onChange={(e) => onChange({ rate: Number(e.target.value.replace(/[^\d.]/g, '')) || 0 })} />
        </label>
        <label className="s5-mini">
          <small>GST</small>
          <select value={line.gstRate} onChange={(e) => onChange({ gstRate: Number(e.target.value) })}>
            {GST_RATES.map((r) => (
              <option key={r} value={r}>
                {r}%
              </option>
            ))}
          </select>
        </label>
        <span className="s5-line-amt">
          <small>Amount</small>
          <Amount value={amount} />
        </span>
      </div>
    </motion.li>
  );
}

export function Bills({ onNavigate: _onNavigate }: { onNavigate: (p: StudioPage) => void }) {
  const { print, busy } = usePrint();
  const [selected, setSelected] = useState('b142');
  const [bill, setBill] = useState<Bill>(() => billFor(BILLS[0]));
  const [template, setTemplate] = useState<BillTemplate>('classic');
  const [copies, setCopies] = useState(1);
  const [sent, setSent] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pages, setPages] = useState(1);
  const sheetRef = useRef<HTMLDivElement>(null);
  const totals = useMemo(() => billTotals(bill, BUSINESS.state), [bill]);
  const html = useMemo(
    () => billHtml(bill, BUSINESS, { template, copies: (['original', 'duplicate', 'triplicate'] as const).slice(0, copies), withQr: true }),
    [bill, template, copies]
  );

  const pick = (row: BillRow) => {
    setSelected(row.id);
    setBill(billFor(row));
    setSent(false);
  };
  const patchLine = (i: number, p: Partial<BillLine>) => setBill((b) => ({ ...b, lines: b.lines.map((l, j) => (j === i ? { ...l, ...p } : l)) }));
  const removeLine = (i: number) => setBill((b) => ({ ...b, lines: b.lines.filter((_, j) => j !== i) }));
  const addLine = () =>
    setBill((b) => {
      const next = CATALOGUE.find((c) => !b.lines.some((l) => l.name === c.name)) ?? CATALOGUE[0];
      return { ...b, lines: [...b.lines, { ...next, qty: 1 }] };
    });
  const setType = (type: BillType) => setBill((b) => ({ ...b, type }));
  const custKey = (Object.keys(CUSTOMERS) as (keyof typeof CUSTOMERS)[]).find((k) => CUSTOMERS[k].name === bill.customer.name) ?? 'gupta';
  const setCustomer = (k: keyof typeof CUSTOMERS) => setBill((b) => ({ ...b, customer: CUSTOMERS[k], placeOfSupply: CUSTOMERS[k].state }));

  const printing = busy && busy.title === bill.number;
  const doPrint = () => print({ title: bill.number, kind: 'invoice', pages }, sheetRef.current, 0);
  const taxed = bill.type !== 'supply';
  const halfRate = (r: number) => (r / 2).toString();
  const rates = [...new Set(bill.lines.map((l) => l.gstRate).filter((r) => r > 0))].sort((a, b) => a - b);

  return (
    <div className="s5-bills">
      <Ledger selected={selected} onPick={pick} />

      <section className="s5-bigsheet" aria-label="Bill preview">
        <div className="s5-bigsheet-bar">
          <div>
            <b>{bill.number}</b>
            <small>
              {TYPE_LABEL[bill.type]} · {pages} page{pages > 1 ? 's' : ''} · saved to cloud
            </small>
          </div>
          <label className="s5-select">
            <span className="sr">Design</span>
            <select value={template} onChange={(e) => setTemplate(e.target.value as BillTemplate)}>
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label} design
                </option>
              ))}
            </select>
          </label>
        </div>
        <motion.div
          ref={sheetRef}
          className="s5-bigsheet-paper"
          key={selected}
          initial={{ opacity: 0, y: 24, rotate: -1.5 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ duration: 0.5, ease: EASE }}>
          <BillPreview html={html} maxWidth={600} onPages={setPages} />
        </motion.div>
      </section>

      <section className="s5-clip" aria-label="Edit bill">
        <span className="s5-clip-metal" aria-hidden="true" />
        <div className="s5-seg big" role="tablist" aria-label="Kind of bill">
          {(['tax', 'supply', 'estimate'] as BillType[]).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={bill.type === t} className={bill.type === t ? 'on' : ''} onClick={() => setType(t)}>
              {TYPE_LABEL[t]}
            </button>
          ))}
        </div>

        <fieldset className="s5-fs">
          <legend>Customer</legend>
          <div className="s5-grid2">
            <label className="s5-lf wide">
              <small>Name</small>
              <select value={custKey} onChange={(e) => setCustomer(e.target.value as keyof typeof CUSTOMERS)}>
                {(Object.keys(CUSTOMERS) as (keyof typeof CUSTOMERS)[]).map((k) => (
                  <option key={k} value={k}>
                    {CUSTOMERS[k].name}
                  </option>
                ))}
              </select>
            </label>
            <label className="s5-lf">
              <small>GSTIN</small>
              <input value={bill.customer.gstin} readOnly placeholder="Unregistered" className="mono" />
            </label>
            <label className="s5-lf">
              <small>Place of supply</small>
              <input value={`${bill.placeOfSupply} · ${stateName(bill.placeOfSupply)}`} readOnly />
            </label>
          </div>
          <p className={`s5-hint${totals.interState ? ' warn' : ''}`}>
            {totals.interState ? `Another state (${stateName(bill.placeOfSupply)}): IGST instead of CGST + SGST.` : 'Same state as you (Rajasthan): CGST + SGST.'}
          </p>
        </fieldset>

        <fieldset className="s5-fs">
          <legend>
            Items <small>{bill.lines.length}</small>
          </legend>
          <ul className="s5-lines">
            <AnimatePresence initial={false}>
              {bill.lines.map((line, i) => (
                <LineCard key={`${line.name}-${i}`} line={line} index={i} amount={totals.lines[i]?.amount ?? 0} onChange={(p) => patchLine(i, p)} onRemove={() => removeLine(i)} />
              ))}
            </AnimatePresence>
          </ul>
          <button type="button" className="s5-add" onClick={addLine}>
            <Plus size={15} /> Add item
          </button>
        </fieldset>

        <div className="s5-totals" aria-live="polite">
          <div>
            <span>Taxable value</span>
            <Amount value={totals.taxable} />
          </div>
          {taxed && !totals.interState ? (
            <>
              <div>
                <span>CGST {rates.length === 1 ? `${halfRate(rates[0])}%` : `(${rates.map(halfRate).join(' / ')}%)`}</span>
                <Amount value={totals.cgst} />
              </div>
              <div>
                <span>SGST {rates.length === 1 ? `${halfRate(rates[0])}%` : `(${rates.map(halfRate).join(' / ')}%)`}</span>
                <Amount value={totals.sgst} />
              </div>
            </>
          ) : null}
          {taxed && totals.interState ? (
            <div>
              <span>IGST ({rates.join(' / ')}%)</span>
              <Amount value={totals.igst} />
            </div>
          ) : null}
          {!taxed ? (
            <div>
              <span>No GST on a bill of supply</span>
              <span>—</span>
            </div>
          ) : null}
          <div>
            <span>Round off</span>
            <span className="s5-num">{totals.roundOff >= 0 ? '+' : '−'}{rupees(Math.abs(totals.roundOff))}</span>
          </div>
          <div className="grand">
            <span>{bill.type === 'estimate' ? 'Estimate total' : 'Total'}</span>
            <Amount value={totals.total} decimals={0} />
          </div>
          <p className="s5-words">{amountInWords(totals.total)}</p>
        </div>

        <div className="s5-printopts">
          <label className="s5-lf">
            <small>Copies</small>
            <select value={copies} onChange={(e) => setCopies(Number(e.target.value))} disabled={bill.type === 'estimate'}>
              <option value={1}>Original</option>
              <option value={2}>+ Duplicate</option>
              <option value={3}>+ Triplicate</option>
            </select>
          </label>
          <label className="s5-lf">
            <small>Payment</small>
            <select value={bill.status} onChange={(e) => setBill((b) => ({ ...b, status: e.target.value as BillStatus }))}>
              <option value="unpaid">Due</option>
              <option value="partial">Part paid</option>
              <option value="paid">Paid</option>
            </select>
          </label>
        </div>

        <div className="s5-actions">
          <motion.button type="button" className={`s5-printbig${printing ? ' busy' : ''}`} onClick={doPrint} whileTap={{ scale: 0.98 }} disabled={!!printing}>
            <span className="s5-printbig-ico">
              <Printer size={20} />
            </span>
            <span>
              <b>{printing ? (busy?.state === 'sending' ? 'Sending to printer…' : 'Printing…') : 'Print on Seznik'}</b>
              <small>
                A4 Lite · Bluetooth · {pages} page{pages > 1 ? 's' : ''}
              </small>
            </span>
            {printing ? <span className="s5-printbig-bar" /> : null}
          </motion.button>
          <div className="s5-actions-row">
            <button type="button" className="s5-btn paper">
              <Printer size={15} /> Print…
            </button>
            <button type="button" className="s5-btn paper" onClick={() => setSaved(true)}>
              {saved ? <Check size={15} /> : <FileDown size={15} />} {saved ? 'Saved' : 'Save PDF'}
            </button>
            <button type="button" className="s5-btn paper" onClick={() => setSent(true)}>
              {sent ? <Check size={15} /> : <Send size={15} />} {sent ? 'Sent' : 'Send to phone'}
            </button>
          </div>
          <AnimatePresence>
            {sent ? (
              <motion.p className="s5-sent" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Smartphone size={14} /> Sent to Pixel 8. It prints there if the printer is with the phone.
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>
      </section>

      <div className="s5-mprint">
        <div>
          <small>{bill.number}</small>
          <Amount value={totals.total} decimals={0} />
        </div>
        <button type="button" className="s5-btn green" onClick={doPrint}>
          <Printer size={16} /> {printing ? 'Printing…' : 'Print on Seznik'}
        </button>
      </div>
    </div>
  );
}
