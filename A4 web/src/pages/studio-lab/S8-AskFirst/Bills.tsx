import { Check, FileDown, Plus, Printer, Search, Smartphone, X } from 'lucide-react';
import { AnimatePresence, animate, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

import { billHtml } from '@/lib/bills/bill-html';
import { billTotals } from '@/lib/bills/gst';
import type { BillLine, BillType } from '@/lib/bills/types';
import { BillPreview } from '~/mcp-app/BillPreview';

import { BUSINESS, CUSTOMERS, PRODUCTS, SAVED, STATUS_LABEL, TYPE_LABEL, lineOf } from './data';
import { CommandBox, EASE, Money, billFor, inr, rise, stagger, useS8 } from './parts';

type Stage = 'idle' | 'printing' | 'done';

export function Bills() {
  const { bills, active, setActive, patchBill, flash, printTick, toast } = useS8();
  const reduce = useReducedMotion();
  const [q, setQ] = useState('');
  const [typeF, setTypeF] = useState<BillType | 'all'>('all');
  const [statusF, setStatusF] = useState<'all' | 'unpaid' | 'paid' | 'partial'>('all');
  const [stage, setStage] = useState<Stage>('idle');
  const [progress, setProgress] = useState(0);
  const [zoom, setZoom] = useState(false);

  const state = bills[active];
  const bill = billFor(active, state);
  const totals = billTotals(bill, BUSINESS.state);
  const customer = CUSTOMERS.find((c) => c.id === state.customerId)!;
  const html = billHtml(bill, BUSINESS, { copies: ['original'], withQr: true, template: 'modern' });
  const saved = SAVED.find((b) => b.id === active)!;

  const setLine = (i: number, next: Partial<BillLine>) => patchBill({ lines: state.lines.map((l, j) => (j === i ? { ...l, ...next } : l)) });

  const print = () => {
    if (stage === 'printing') return;
    setStage('printing');
  };
  useEffect(() => {
    if (printTick) setStage('printing');
  }, [printTick]);
  useEffect(() => {
    if (stage === 'printing') {
      const c = animate(0, 1, { duration: reduce ? 0.2 : 2.2, ease: 'linear', onUpdate: setProgress, onComplete: () => setStage('done') });
      return () => c.stop();
    }
    if (stage === 'done') {
      const t = setTimeout(() => setStage('idle'), 2600);
      return () => clearTimeout(t);
    }
  }, [stage, reduce]);

  const rows = SAVED.map((b) => {
    const s = bills[b.id];
    const c = CUSTOMERS.find((x) => x.id === s.customerId)!;
    return { ...b, type: s.type, customer: c.name, total: billTotals(billFor(b.id, s), BUSINESS.state).total };
  }).filter(
    (b) =>
      (typeF === 'all' || b.type === typeF) &&
      (statusF === 'all' || b.status === statusF) &&
      (!q.trim() || `${b.customer} ${b.number}`.toLowerCase().includes(q.trim().toLowerCase())),
  );

  return (
    <motion.div variants={stagger} initial="hidden" animate="show">
      <motion.div variants={rise}>
        <CommandBox
          mode="command"
          eyebrow="Bills · say what to change"
          title="What do you want to print?"
          placeholder="Add 2 boxes of pens at ₹120"
          suggestions={['Add 2 boxes of pens at ₹120', 'Make it IGST for Mehta Builders', '5% discount on everything', 'Print 2 copies']}
        />
      </motion.div>

      <div className="s8-bills">
        <motion.aside className="s8-card s8-blist" variants={rise} aria-label="Bills">
          <label className="s8-search">
            <Search size={15} color="#8a8ea0" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customer or number" aria-label="Search bills" />
            {q ? (
              <button type="button" onClick={() => setQ('')} aria-label="Clear">
                <X size={14} />
              </button>
            ) : null}
          </label>
          <div className="s8-seg" role="group" aria-label="Bill type">
            {(['all', 'tax', 'supply', 'estimate'] as const).map((t) => (
              <button key={t} type="button" aria-pressed={typeF === t} onClick={() => setTypeF(t)}>
                {t === 'all' ? 'All' : t === 'tax' ? 'Invoice' : t === 'supply' ? 'Supply' : 'Estimate'}
              </button>
            ))}
          </div>
          <div className="s8-filters" role="group" aria-label="Status">
            {(['all', 'unpaid', 'partial', 'paid'] as const).map((s) => (
              <button key={s} type="button" aria-pressed={statusF === s} onClick={() => setStatusF(s)}>
                {s === 'all' ? 'Any' : STATUS_LABEL[s]}
              </button>
            ))}
          </div>
          <div className="s8-brows">
            <AnimatePresence initial={false}>
              {rows.map((b) => (
                <motion.button
                  key={b.id}
                  layout={!reduce}
                  type="button"
                  className="s8-brow"
                  aria-current={b.id === active}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setActive(b.id)}>
                  <b>{b.customer}</b>
                  <span className="amt s8-num">{inr(b.total, 0)}</span>
                  <small>
                    {b.number} · {b.date}
                  </small>
                  <span className="s8-badge" data-s={b.status}>
                    {STATUS_LABEL[b.status]}
                  </span>
                </motion.button>
              ))}
            </AnimatePresence>
            {rows.length === 0 ? <p className="s8-none">No bills match these filters.</p> : null}
          </div>
        </motion.aside>

        <motion.section className="s8-card s8-editor" variants={rise} aria-label="Bill editor">
          <div className="s8-ed-h">
            <div style={{ flex: 1, minWidth: 200 }}>
              <h2>
                {TYPE_LABEL[state.type]} {bill.number}
              </h2>
              <p>
                22 Dec 2026 · {saved.status === 'draft' ? 'Draft, made by the Assistant' : STATUS_LABEL[saved.status]} · saved and synced
              </p>
            </div>
            <div className="s8-seg" role="group" aria-label="Bill type">
              {(['tax', 'supply', 'estimate'] as const).map((t) => (
                <button key={t} type="button" aria-pressed={state.type === t} onClick={() => patchBill({ type: t })}>
                  {TYPE_LABEL[t]}
                </button>
              ))}
            </div>
          </div>

          <div className="s8-ed-sec">
            <div className="s8-ed-label">Customer</div>
            <div className="s8-fields">
              <div className="s8-f">
                <label htmlFor="s8-cust">Name</label>
                <select id="s8-cust" value={state.customerId} onChange={(e) => patchBill({ customerId: e.target.value })}>
                  {CUSTOMERS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="s8-f">
                <label>GSTIN</label>
                <input value={customer.gstin || 'Unregistered'} readOnly />
              </div>
              <div className="s8-f">
                <label>Place of supply</label>
                <input value={`${customer.state} · ${customer.stateName}`} readOnly />
                <span className="hint">{totals.interState ? 'Other state → IGST' : 'Same state → CGST + SGST'}</span>
              </div>
            </div>
          </div>

          <div className="s8-ed-sec">
            <div className="s8-ed-label">
              Items <span className="s8-sp" /> <span style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 500 }}>{totals.qty} units</span>
            </div>
            <table className="s8-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="r" style={{ width: 84 }}>
                    Qty
                  </th>
                  <th className="r" style={{ width: 104 }}>
                    Rate ₹
                  </th>
                  <th style={{ width: 82 }}>GST</th>
                  <th className="r" style={{ width: 110 }}>
                    Amount
                  </th>
                  <th style={{ width: 36 }} />
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {state.lines.map((l, i) => {
                    const amt = totals.lines[i]?.amount ?? 0;
                    return (
                      <motion.tr
                        key={`${l.name}-${i}`}
                        className={i === flash ? 's8-flash' : undefined}
                        initial={reduce ? false : { opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3, ease: EASE }}>
                        <td>
                          <b>{l.name}</b>
                          <small>
                            HSN {l.hsn}
                            {l.discount ? ` · ${l.discount}% off` : ''}
                          </small>
                        </td>
                        <td>
                          <input className="s8-cell" inputMode="numeric" value={l.qty} onChange={(e) => setLine(i, { qty: Number(e.target.value.replace(/\D/g, '')) || 0 })} aria-label={`Quantity of ${l.name}`} />
                        </td>
                        <td>
                          <input className="s8-cell" inputMode="decimal" value={l.rate} onChange={(e) => setLine(i, { rate: Number(e.target.value.replace(/[^\d.]/g, '')) || 0 })} aria-label={`Rate of ${l.name}`} />
                        </td>
                        <td>
                          <select className="s8-cell" value={l.gstRate} onChange={(e) => setLine(i, { gstRate: Number(e.target.value) })} aria-label={`GST of ${l.name}`} disabled={state.type === 'supply'}>
                            {[0, 5, 18, 40].map((r) => (
                              <option key={r} value={r}>
                                {r}%
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="r s8-amt">
                          <b>
                            <Money value={amt} />
                          </b>
                        </td>
                        <td className="s8-del">
                          <button type="button" className="s8-x" aria-label={`Remove ${l.name}`} onClick={() => patchBill({ lines: state.lines.filter((_, j) => j !== i) })}>
                            <X size={15} />
                          </button>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
            {state.lines.length === 0 ? <p className="s8-none" style={{ padding: '14px 8px' }}>No items. Add one below, or tell the Assistant.</p> : null}
            <div className="s8-addrow">
              <span>Add:</span>
              {PRODUCTS.filter((p) => !state.lines.some((l) => l.name === p.name))
                .slice(0, 4)
                .map((p) => (
                  <motion.button key={p.name} type="button" className="s8-btn s8-out s8-sm" whileTap={{ scale: 0.95 }} onClick={() => patchBill({ lines: [...state.lines, lineOf(p, 1)] })}>
                    <Plus size={14} /> {p.name.split(/[,(]/)[0].trim()} · {inr(p.rate, 0)}
                  </motion.button>
                ))}
            </div>
          </div>

          <div className="s8-totals">
            <button type="button" className="s8-mini" onClick={() => setZoom(true)} aria-label="Open the A4 preview">
              <BillPreview html={html} maxWidth={116} />
            </button>
            <div className="s8-breakdown">
              <div className="s8-kv">
                Taxable value <b className="s8-num">{inr(totals.taxable)}</b>
              </div>
              {state.type === 'supply' ? (
                <div className="s8-kv">
                  GST <b>Not charged</b>
                </div>
              ) : totals.interState ? (
                <div className="s8-kv">
                  IGST <b className="s8-num">{inr(totals.igst)}</b>
                </div>
              ) : (
                <>
                  <div className="s8-kv">
                    CGST <b className="s8-num">{inr(totals.cgst)}</b>
                  </div>
                  <div className="s8-kv">
                    SGST <b className="s8-num">{inr(totals.sgst)}</b>
                  </div>
                </>
              )}
              <div className="s8-kv">
                Round off <b className="s8-num">{inr(totals.roundOff)}</b>
              </div>
              <button type="button" className="s8-link" style={{ marginTop: 4 }} onClick={() => setZoom(true)}>
                A4 preview · 2 pages (original + duplicate)
              </button>
            </div>
            <div className="s8-grand" aria-live="polite">
              <span>Total</span>
              <b>
                <Money value={totals.total} d={0} />
              </b>
              <small>UPI QR to {BUSINESS.upiId}</small>
            </div>
          </div>

          <div className="s8-printbar">
            <motion.button type="button" className={`s8-btn s8-pri s8-lg s8-printbtn${stage === 'done' ? ' done' : ''}`} onClick={print} whileTap={{ scale: 0.97 }} aria-live="polite">
              {stage === 'printing' ? <i className="fill" style={{ width: `${progress * 100}%` }} /> : null}
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={stage} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
                  {stage === 'idle' ? (
                    <>
                      <Printer size={18} /> Print on Seznik
                    </>
                  ) : stage === 'printing' ? (
                    <>
                      <Printer size={18} /> Printing page {Math.min(2, Math.floor(progress * 2) + 1)} of 2…
                    </>
                  ) : (
                    <>
                      <Check size={18} /> Printed 2 pages
                    </>
                  )}
                </motion.span>
              </AnimatePresence>
            </motion.button>
            <button type="button" className="s8-btn s8-out s8-lg" onClick={() => toast('Opening the print dialog')}>
              <Printer size={16} /> Print…
            </button>
            <button type="button" className="s8-btn s8-out s8-lg" onClick={() => toast(`Saved ${bill.number.replace(/\//g, '-')}.pdf`)}>
              <FileDown size={16} /> Save PDF
            </button>
            <button type="button" className="s8-btn s8-out s8-lg" onClick={() => toast('Sent to OnePlus Nord 4')}>
              <Smartphone size={16} /> Send to phone
            </button>
          </div>
        </motion.section>
      </div>

      <AnimatePresence>
        {zoom ? (
          <motion.div key="z" className="s8-preview-modal" onClick={() => setZoom(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0.94, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96 }} transition={{ duration: 0.3, ease: EASE }} style={{ width: 'min(620px, 100%)' }}>
              <BillPreview html={html} maxWidth={620} />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}
