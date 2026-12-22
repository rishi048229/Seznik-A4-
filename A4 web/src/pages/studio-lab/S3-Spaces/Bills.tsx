import { Check, Download, Eye, FileText, List, Pencil, Plus, Printer, Search, Send, Smartphone, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';

import { billHtml } from '@/lib/bills/bill-html';
import { amountInWords, billTotals, formatDate } from '@/lib/bills/gst';
import type { Bill, BillLine, BillType } from '@/lib/bills/types';
import { BillPreview } from '~/mcp-app/BillPreview';

import { BILLS, BILL_STATUS, BUSINESS, STATE_OPTIONS, TYPE_LABEL } from './data';
import { EASE, Num, Tone, inr } from './parts';

type TypeFilter = 'all' | BillType;
type StatusFilter = 'all' | 'paid' | 'unpaid' | 'partial';
type Pane = 'list' | 'edit' | 'preview';

const total = (b: Bill) => billTotals(b, BUSINESS.state).total;
const fmt0 = (v: number) => inr(v, 0);
const fmt2 = (v: number) => inr(v, 2);

export function BillsScreen() {
  const [bills, setBills] = useState<Bill[]>(BILLS);
  const [sel, setSel] = useState(BILLS[0].id);
  const [tf, setTf] = useState<TypeFilter>('all');
  const [sf, setSf] = useState<StatusFilter>('all');
  const [q, setQ] = useState('');
  const [pane, setPane] = useState<Pane>('edit');

  const bill = bills.find((b) => b.id === sel) ?? bills[0];
  const update = (patch: Partial<Bill>) => setBills((all) => all.map((b) => (b.id === bill.id ? { ...b, ...patch } : b)));
  const setLine = (i: number, patch: Partial<BillLine>) => update({ lines: bill.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) });

  const needle = q.trim().toLowerCase();
  const list = bills.filter(
    (b) =>
      (tf === 'all' || b.type === tf) &&
      (sf === 'all' || (b.type !== 'estimate' && b.status === sf)) &&
      (!needle || `${b.customer.name} ${b.number}`.toLowerCase().includes(needle))
  );
  const counts = { all: bills.length, tax: 0, supply: 0, estimate: 0 } as Record<TypeFilter, number>;
  bills.forEach((b) => (counts[b.type] += 1));
  const due = bills.filter((b) => b.type !== 'estimate' && b.status !== 'paid').reduce((n, b) => n + total(b) - (b.status === 'partial' ? b.paid : 0), 0);

  return (
    <div className="s3-bills">
      <div className="s3-panes" role="tablist" aria-label="Bill view">
        {(
          [
            ['list', 'Bills', List],
            ['edit', 'Edit', Pencil],
            ['preview', 'Preview', Eye],
          ] as const
        ).map(([k, l, Icon]) => (
          <button key={k} type="button" role="tab" aria-selected={pane === k} className={pane === k ? 'is-on' : ''} onClick={() => setPane(k)}>
            <Icon size={15} /> {l}
          </button>
        ))}
      </div>

      <div className="s3-bills-grid" data-pane={pane}>
        {/* ------------------------------------------------------------ list */}
        <section className="s3-blist s3-card">
          <header className="s3-blist-h">
            <div>
              <h1>Bills</h1>
              <small className="s3-muted">
                {inr(due, 0)} still to collect · FY 26-27
              </small>
            </div>
            <motion.button type="button" className="s3-ibtn is-sp" whileTap={{ scale: 0.92 }} aria-label="New bill">
              <Plus size={18} />
            </motion.button>
          </header>
          <label className="s3-insearch">
            <Search size={15} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Customer or bill number" />
            {q ? (
              <button type="button" onClick={() => setQ('')} aria-label="Clear">
                <X size={14} />
              </button>
            ) : null}
          </label>
          <div className="s3-typechips" role="group" aria-label="Bill type">
            {(
              [
                ['all', 'All'],
                ['tax', 'Invoice'],
                ['supply', 'Supply'],
                ['estimate', 'Estimate'],
              ] as const
            ).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={tf === k} className={tf === k ? 'is-on' : ''} onClick={() => setTf(k)}>
                {l} <span>{counts[k]}</span>
              </button>
            ))}
          </div>
          <div className="s3-statusrow" role="group" aria-label="Payment status">
            {(
              [
                ['all', 'Any status'],
                ['unpaid', 'Not paid'],
                ['partial', 'Part paid'],
                ['paid', 'Paid'],
              ] as const
            ).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={sf === k} className={sf === k ? 'is-on' : ''} onClick={() => setSf(k)}>
                {l}
              </button>
            ))}
          </div>
          <ul className="s3-brows">
            <AnimatePresence initial={false}>
              {list.map((b, i) => {
                const st = b.type === 'estimate' ? { label: 'Estimate', tone: 'muted' as const } : BILL_STATUS[b.status];
                return (
                  <motion.li key={b.id} layout initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.22, delay: i * 0.02, ease: EASE }}>
                    <button
                      type="button"
                      className={`s3-brow${b.id === bill.id ? ' is-on' : ''}`}
                      onClick={() => {
                        setSel(b.id);
                        setPane('edit');
                      }}>
                      {b.id === bill.id ? <motion.span layoutId="s3-brow-bar" className="s3-brow-bar" /> : null}
                      <span className="s3-brow-top">
                        <b>{b.customer.name || 'New customer'}</b>
                        <strong>{fmt0(total(b))}</strong>
                      </span>
                      <span className="s3-brow-sub">
                        <span>
                          {b.number} · {formatDate(b.date).replace(/ \d{4}$/, '')}
                        </span>
                        <Tone tone={st.tone}>{st.label}</Tone>
                      </span>
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
            {list.length === 0 ? (
              <li className="s3-empty">
                <FileText size={22} />
                <b>No bills match</b>
                <small>Clear the search or pick another type.</small>
              </li>
            ) : null}
          </ul>
        </section>

        {/* ---------------------------------------------------------- editor */}
        <Editor bill={bill} update={update} setLine={setLine} />

        {/* --------------------------------------------------------- preview */}
        <PreviewPane bill={bill} />
      </div>
    </div>
  );
}

function Editor({ bill, update, setLine }: { bill: Bill; update: (p: Partial<Bill>) => void; setLine: (i: number, p: Partial<BillLine>) => void }) {
  const t = useMemo(() => billTotals(bill, BUSINESS.state), [bill]);
  const taxed = bill.type !== 'supply';
  const rates = [...new Set(bill.lines.map((l) => l.gstRate))].filter((r) => r > 0);
  const rateLabel = rates.length === 1 ? `${rates[0] / 2}%` : 'mixed';

  return (
    <section className="s3-editor s3-card">
      <header className="s3-ed-h">
        <div className="s3-grow">
          <span className="s3-eyebrow">
            <i className="s3-dot" /> {TYPE_LABEL[bill.type]}
          </span>
          <h2>{bill.number}</h2>
        </div>
        <div className="s3-seg" role="group" aria-label="Bill type">
          {(['tax', 'supply', 'estimate'] as BillType[]).map((k) => (
            <button key={k} type="button" aria-pressed={bill.type === k} className={bill.type === k ? 'is-on' : ''} onClick={() => update({ type: k })}>
              {TYPE_LABEL[k]}
            </button>
          ))}
        </div>
      </header>

      <div className="s3-form">
        <fieldset className="s3-fs">
          <legend>Customer</legend>
          <div className="s3-fgrid">
            <label className="s3-f is-wide">
              <span>Name</span>
              <input value={bill.customer.name} onChange={(e) => update({ customer: { ...bill.customer, name: e.target.value } })} />
            </label>
            <label className="s3-f">
              <span>GSTIN</span>
              <input value={bill.customer.gstin} placeholder="Unregistered" onChange={(e) => update({ customer: { ...bill.customer, gstin: e.target.value.toUpperCase() } })} />
            </label>
            <label className="s3-f">
              <span>Place of supply</span>
              <select value={bill.placeOfSupply} onChange={(e) => update({ placeOfSupply: e.target.value, customer: { ...bill.customer, state: e.target.value } })}>
                {STATE_OPTIONS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </label>
            <label className="s3-f">
              <span>Phone</span>
              <input value={bill.customer.phone} onChange={(e) => update({ customer: { ...bill.customer, phone: e.target.value } })} />
            </label>
            <label className="s3-f">
              <span>Bill date</span>
              <input type="date" value={bill.date} onChange={(e) => update({ date: e.target.value })} />
            </label>
          </div>
        </fieldset>

        <fieldset className="s3-fs">
          <legend>
            Items <span className="s3-muted">· {bill.lines.length}</span>
          </legend>
          <div className="s3-lines" role="table" aria-label="Line items">
            <div className="s3-line is-head" role="row">
              <span>Item & HSN</span>
              <span>Qty</span>
              <span>Rate ₹</span>
              <span>GST</span>
              <span className="r">Amount</span>
              <span />
            </div>
            <AnimatePresence initial={false}>
              {bill.lines.map((l, i) => (
                <motion.div
                  key={i}
                  role="row"
                  className="s3-line"
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.24, ease: EASE }}>
                  <span className="s3-line-name">
                    <input aria-label="Item" value={l.name} onChange={(e) => setLine(i, { name: e.target.value })} />
                    <small>
                      HSN {l.hsn || '—'}
                      {l.discount ? ` · ${l.discount}% off` : ''}
                    </small>
                  </span>
                  <span className="s3-line-qty">
                    <input aria-label="Quantity" inputMode="decimal" value={l.qty} onChange={(e) => setLine(i, { qty: Number(e.target.value) || 0 })} />
                    <small>{l.unit}</small>
                  </span>
                  <span>
                    <input aria-label="Rate" inputMode="decimal" value={l.rate} onChange={(e) => setLine(i, { rate: Number(e.target.value) || 0 })} />
                  </span>
                  <span>
                    <select aria-label="GST rate" value={l.gstRate} disabled={!taxed} onChange={(e) => setLine(i, { gstRate: Number(e.target.value) })}>
                      {[0, 5, 18, 40].map((r) => (
                        <option key={r} value={r}>
                          {r}%
                        </option>
                      ))}
                    </select>
                  </span>
                  <span className="r s3-line-amt">{fmt2(t.lines[i]?.amount ?? 0)}</span>
                  <span>
                    <button type="button" className="s3-ibtn is-quiet" aria-label="Remove item" onClick={() => update({ lines: bill.lines.filter((_, j) => j !== i) })}>
                      <Trash2 size={15} />
                    </button>
                  </span>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <button
            type="button"
            className="s3-addline"
            onClick={() => update({ lines: [...bill.lines, { name: 'Wall socket 16A', hsn: '8536', qty: 10, unit: 'pcs', rate: 64, discount: 0, gstRate: 18 }] })}>
            <Plus size={16} /> Add item <span className="s3-muted">from 86 saved products</span>
          </button>
        </fieldset>

        <div className="s3-totals">
          <div className="s3-totals-l">
            <span className="s3-eyebrow">Amount in words</span>
            <p>{amountInWords(t.total)}</p>
            <span className={`s3-supply ${t.interState ? 'is-igst' : ''}`}>
              {!taxed ? 'No GST on a bill of supply' : t.interState ? 'Inter-state supply · IGST applies' : 'Within Maharashtra · CGST + SGST'}
            </span>
          </div>
          <dl className="s3-totals-r">
            <div>
              <dt>Taxable value</dt>
              <dd>
                <Num value={t.taxable} format={fmt2} />
              </dd>
            </div>
            <AnimatePresence initial={false} mode="popLayout">
              {taxed && !t.interState ? (
                <motion.div key="cs" className="s3-tax2" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}>
                  <div>
                    <dt>CGST {rateLabel}</dt>
                    <dd>
                      <Num value={t.cgst} format={fmt2} />
                    </dd>
                  </div>
                  <div>
                    <dt>SGST {rateLabel}</dt>
                    <dd>
                      <Num value={t.sgst} format={fmt2} />
                    </dd>
                  </div>
                </motion.div>
              ) : taxed ? (
                <motion.div key="ig" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}>
                  <dt>IGST {rates.length === 1 ? `${rates[0]}%` : 'mixed'}</dt>
                  <dd>
                    <Num value={t.igst} format={fmt2} />
                  </dd>
                </motion.div>
              ) : null}
            </AnimatePresence>
            <div>
              <dt>Round off</dt>
              <dd>{fmt2(t.roundOff)}</dd>
            </div>
            <div className="s3-grand">
              <dt>Total</dt>
              <dd>
                <Num value={t.total} format={fmt0} />
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}

type PrintState = 'idle' | 'sending' | 'printing' | 'done';

function PreviewPane({ bill }: { bill: Bill }) {
  const html = useMemo(() => billHtml(bill, BUSINESS, { withQr: true, template: 'classic' }), [bill]);
  const [ps, setPs] = useState<PrintState>('idle');
  const [pct, setPct] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (ps === 'sending') {
      const t = setTimeout(() => setPs('printing'), 650);
      return () => clearTimeout(t);
    }
    if (ps === 'printing') {
      setPct(0);
      const id = setInterval(() => setPct((p) => (p >= 100 ? 100 : p + 7)), 90);
      const t = setTimeout(() => setPs('done'), 1600);
      return () => {
        clearInterval(id);
        clearTimeout(t);
      };
    }
    if (ps === 'done') {
      const t = setTimeout(() => setPs('idle'), 2400);
      return () => clearTimeout(t);
    }
  }, [ps]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <section className="s3-preview">
      <div className="s3-preview-sheet">
        <div className="s3-preview-h">
          <span>
            <b>Live preview</b> · A4 · Original for recipient
          </span>
          <Tone tone="muted">Classic</Tone>
        </div>
        <div className="s3-paper">
          <BillPreview html={html} />
          <AnimatePresence>
            {ps === 'printing' ? (
              <motion.div className="s3-scan" initial={{ top: '0%' }} animate={{ top: '100%' }} exit={{ opacity: 0 }} transition={{ duration: 1.5, ease: 'linear' }} />
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <div className="s3-printbar">
        <motion.button
          type="button"
          className={`s3-print is-${ps}`}
          onClick={() => ps === 'idle' && setPs('sending')}
          whileTap={ps === 'idle' ? { scale: 0.97 } : undefined}
          aria-live="polite">
          <span className="s3-print-fill" style={{ width: ps === 'printing' ? `${pct}%` : ps === 'done' ? '100%' : '0%' }} />
          <span className="s3-print-t">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={ps} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.16 }}>
                {ps === 'idle' ? (
                  <>
                    <Printer size={18} /> Print on Seznik A4 HD
                  </>
                ) : ps === 'sending' ? (
                  <>Sending to printer…</>
                ) : ps === 'printing' ? (
                  <>Printing page 1 of 1 · {Math.min(pct, 100)}%</>
                ) : (
                  <>
                    <Check size={18} strokeWidth={3} /> Printed · saved to bills
                  </>
                )}
              </motion.span>
            </AnimatePresence>
          </span>
        </motion.button>
        <div className="s3-print-row">
          <button type="button" className="s3-btn s3-btn-ghost" onClick={() => setToast("Opening the system print dialog…")}>
            <Printer size={15} /> Print…
          </button>
          <button type="button" className="s3-btn s3-btn-ghost" onClick={() => setToast('Saved ST-26-27-148.pdf to Downloads')}>
            <Download size={15} /> Save PDF
          </button>
          <button type="button" className="s3-btn s3-btn-ghost" onClick={() => setToast('Sent to Rohit’s Pixel 8 · it prints there')}>
            <Smartphone size={15} /> Send to phone
          </button>
        </div>
        <p className="s3-print-note">
          <Send size={12} /> Not near the printer? Send to phone prints it from wherever your phone is.
        </p>
      </div>

      <AnimatePresence>
        {toast ? (
          <motion.div className="s3-toast" role="status" initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }}>
            <Check size={16} strokeWidth={3} /> {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
