import { ArrowLeft, ArrowRight, Check, FileDown, Minus, Plus, Printer, Search, Smartphone, Trash2, UserPlus, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';

import { billHtml } from '@/lib/bills/bill-html';
import { billTotals } from '@/lib/bills/gst';
import type { BillLine } from '@/lib/bills/types';
import { BillPreview } from '~/mcp-app/BillPreview';

import { BUSINESS, CUSTOMERS, DRAFT_LINES, KIND_LABEL, PRODUCTS, SAVED_BILLS, STATUS_LABEL, draftBill, type BillKind, type BillState, type Customer, type SavedBill } from './data';
import { EASE, Hi, Money, Switch, inr, rise, stagger, useS7 } from './parts';

type Step = 'customer' | 'items' | 'review';
const STEPS: { id: Step; label: string; hi: string }[] = [
  { id: 'customer', label: 'Customer', hi: 'ग्राहक' },
  { id: 'items', label: 'Items', hi: 'सामान' },
  { id: 'review', label: 'Review & Print', hi: 'देखें और प्रिंट' },
];

type Edit = { customerId: string; kind: BillKind; lines: BillLine[]; paid: boolean };

const EXTRA: Customer[] = [
  { id: 'c6', name: 'Joshi Xerox Centre', phone: '98811 20456', gstin: '', city: 'Shivajinagar, Pune', state: '27', stateName: 'Maharashtra', bills: 6 },
  { id: 'c7', name: 'Deshmukh Classes', phone: '95525 61190', gstin: '27AAQFD2231K1Z9', city: 'Karve Nagar, Pune', state: '27', stateName: 'Maharashtra', bills: 3 },
];
const ALL_CUSTOMERS = [...CUSTOMERS, ...EXTRA];

/** Sample lines for the saved bills, so list amounts and the open bill always agree. */
function sampleLines(b: SavedBill, seed: number): BillLine[] {
  if (b.id === 'b0') return DRAFT_LINES;
  return Array.from({ length: b.items }, (_, i) => {
    const p = PRODUCTS[(seed * 3 + i * 2) % PRODUCTS.length];
    return { name: p.name, hsn: p.hsn, qty: ((seed + i) % 5) + 1, unit: p.unit, rate: p.rate, discount: 0, gstRate: p.gst };
  });
}

function initialEdits(): Record<string, Edit> {
  const out: Record<string, Edit> = {};
  SAVED_BILLS.forEach((b, i) => {
    const c = ALL_CUSTOMERS.find((x) => x.name === b.customer) ?? CUSTOMERS[4];
    out[b.id] = { customerId: c.id, kind: b.kind, lines: sampleLines(b, i + 1), paid: b.status === 'paid' };
  });
  return out;
}

function makeBill(id: string, e: Edit) {
  const customer = ALL_CUSTOMERS.find((c) => c.id === e.customerId) ?? CUSTOMERS[0];
  const saved = SAVED_BILLS.find((b) => b.id === id)!;
  const bill = draftBill(customer, e.lines.filter((l) => l.name && l.qty > 0));
  return { ...bill, id, type: e.kind, number: saved.number, status: e.paid ? ('paid' as const) : ('unpaid' as const) };
}

export function Bills() {
  const { openPrinter, toast } = useS7();
  const reduce = useReducedMotion();
  const [edits, setEdits] = useState<Record<string, Edit>>(initialEdits);
  const [active, setActive] = useState('b0');
  const [step, setStep] = useState<Step>('items');
  const [kindFilter, setKindFilter] = useState<BillKind | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<BillState | 'all'>('all');
  const [q, setQ] = useState('');
  const [view, setView] = useState<'bill' | 'list'>('bill');

  const edit = edits[active];
  const bill = makeBill(active, edit);
  const totals = billTotals(bill, BUSINESS.state);
  const customer = ALL_CUSTOMERS.find((c) => c.id === edit.customerId)!;
  const html = billHtml(bill, BUSINESS, { copies: ['original'], withQr: true });
  const patch = (next: Partial<Edit>) => setEdits((all) => ({ ...all, [active]: { ...all[active], ...next } }));
  const setLine = (i: number, next: Partial<BillLine>) => patch({ lines: edit.lines.map((l, j) => (j === i ? { ...l, ...next } : l)) });

  const rows = SAVED_BILLS.map((b) => {
    const e = edits[b.id];
    const t = billTotals(makeBill(b.id, e), BUSINESS.state).total;
    const status: BillState = b.status === 'draft' ? 'draft' : e.paid ? 'paid' : b.status === 'paid' ? 'unpaid' : b.status;
    const name = ALL_CUSTOMERS.find((c) => c.id === e.customerId)?.name ?? b.customer;
    return { ...b, total: t, status, customer: name, kind: e.kind };
  }).filter(
    (b) =>
      (kindFilter === 'all' || b.kind === kindFilter) &&
      (statusFilter === 'all' || b.status === statusFilter) &&
      (!q.trim() || `${b.customer} ${b.number}`.toLowerCase().includes(q.trim().toLowerCase())),
  );

  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const tax = totals.interState ? `IGST ${inr(totals.igst, 2)}` : `CGST ${inr(totals.cgst, 2)} + SGST ${inr(totals.sgst, 2)}`;
  const printJob = { title: `bill ${bill.number}`, pages: 1 };

  return (
    <motion.div variants={stagger} initial="hidden" animate="show">
      <motion.div className="s7-head" variants={rise}>
        <div>
          <span className="s7-eyebrow">GST bills · बिल</span>
          <h1>Bills</h1>
        </div>
        <span className="s7-head-sp" />
        <motion.button
          type="button"
          className="s7-btn primary big"
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            setActive('b0');
            setStep('customer');
            setView('bill');
          }}>
          <Plus size={24} strokeWidth={2.6} /> New bill
        </motion.button>
      </motion.div>

      <div className="s7-mobile-switch" role="group" aria-label="Show">
        <button type="button" aria-pressed={view === 'bill'} onClick={() => setView('bill')}>
          This bill
        </button>
        <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>
          All bills ({SAVED_BILLS.length})
        </button>
      </div>

      <div className="s7-bills" data-view={view}>
        {/* ------------------------------------------------------------ list */}
        <motion.aside className="s7-card s7-list" variants={rise} aria-label="Saved bills">
          <div className="s7-list-h">
            <h2>All bills</h2>
            <span className="n">{rows.length} shown</span>
          </div>
          <label className="s7-search sm">
            <Search size={22} color="#6b6458" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Customer or bill no." aria-label="Search bills" />
            {q ? (
              <button type="button" className="clear" onClick={() => setQ('')} aria-label="Clear" style={{ width: 40, height: 40 }}>
                <X size={20} />
              </button>
            ) : null}
          </label>
          <div className="s7-seg" role="group" aria-label="Bill type">
            {(['all', 'tax', 'supply', 'estimate'] as const).map((k) => (
              <button key={k} type="button" aria-pressed={kindFilter === k} onClick={() => setKindFilter(k)}>
                {k === 'all' ? 'All' : k === 'tax' ? 'Tax' : k === 'supply' ? 'Supply' : 'Estimate'}
              </button>
            ))}
          </div>
          <div className="s7-seg status" role="group" aria-label="Status">
            {(['all', 'unpaid', 'partial', 'paid'] as const).map((s) => (
              <button key={s} type="button" aria-pressed={statusFilter === s} onClick={() => setStatusFilter(s)}>
                {s === 'all' ? 'Any' : STATUS_LABEL[s]}
              </button>
            ))}
          </div>
          <motion.div className="s7-rows" layout={!reduce}>
            <AnimatePresence initial={false}>
              {rows.map((b) => (
                <motion.button
                  key={b.id}
                  layout={!reduce}
                  type="button"
                  className="s7-row"
                  aria-current={b.id === active}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setActive(b.id);
                    setStep(b.status === 'draft' ? 'items' : 'review');
                    setView('bill');
                  }}>
                  <b>{b.customer}</b>
                  <span className="amt num">{inr(b.total)}</span>
                  <small>
                    {KIND_LABEL[b.kind]} · {b.date}
                  </small>
                  <span className="s7-pill" data-s={b.status}>
                    {STATUS_LABEL[b.status]}
                  </span>
                </motion.button>
              ))}
            </AnimatePresence>
            {rows.length === 0 ? <p className="s7-nobills">No bills match. Try another filter.</p> : null}
          </motion.div>
        </motion.aside>

        {/* ---------------------------------------------------------- editor */}
        <motion.section className="s7-card s7-editor" variants={rise} aria-label="Open bill">
          <div className="s7-editor-top">
            <div>
              <h2>{KIND_LABEL[edit.kind]} for {customer.name}</h2>
              <span className="meta">
                {bill.number} · 22 Dec 2026 · {customer.stateName}
              </span>
            </div>
            <span className="sp" />
            <button type="button" className="s7-btn ghost" onClick={() => openPrinter(printJob)}>
              <Printer size={20} /> Quick print
            </button>
          </div>

          <div className="s7-steps" role="list">
            {STEPS.map((s, i) => {
              const state = i < stepIndex ? 'done' : i === stepIndex ? 'now' : 'next';
              return (
                <button key={s.id} type="button" role="listitem" className="s7-step" data-state={state} aria-current={state === 'now' ? 'step' : undefined} onClick={() => setStep(s.id)}>
                  {state === 'now' ? <motion.span layoutId="s7-step-bg" className="s7-step-bg" transition={{ type: 'spring', stiffness: 380, damping: 34 }} /> : null}
                  <span className="n">{state === 'done' ? <Check size={20} strokeWidth={3} /> : i + 1}</span>
                  <span>
                    <b>{s.label}</b>
                    <span className="hi opt">{s.hi}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${active}-${step}`}
              className="s7-pane"
              initial={reduce ? false : { opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: -24 }}
              transition={{ duration: 0.28, ease: EASE }}>
              {step === 'customer' ? (
                <CustomerStep edit={edit} patch={patch} customer={customer} />
              ) : step === 'items' ? (
                <div className="s7-items-grid">
                  <div className="s7-items">
                    <AnimatePresence initial={false}>
                      {edit.lines.map((l, i) => {
                        const amount = billTotals({ ...bill, lines: [l] }, BUSINESS.state).lines[0]?.amount ?? 0;
                        return (
                          <motion.div
                            key={`${l.name}-${i}`}
                            className="s7-item"
                            layout={!reduce}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: -30, transition: { duration: 0.18 } }}>
                            <div className="s7-item-name">
                              <b>{l.name}</b>
                              <span>
                                HSN {l.hsn} · {inr(l.rate)} per {l.unit === 'pcs' ? 'piece' : l.unit}
                                {l.discount ? ` · ${l.discount}% off` : ''}
                              </span>
                            </div>
                            <div className="s7-item-amt">
                              <b>
                                <Money value={amount} />
                              </b>
                              <span>{edit.kind === 'supply' ? 'no GST' : `with ${l.gstRate}% GST`}</span>
                            </div>
                            <button type="button" className="s7-del" aria-label={`Remove ${l.name}`} onClick={() => patch({ lines: edit.lines.filter((_, j) => j !== i) })}>
                              <Trash2 size={22} />
                            </button>
                            <div className="s7-item-ctrls">
                              <div className="s7-stepper" role="group" aria-label={`Quantity of ${l.name}`}>
                                <button type="button" aria-label="One less" onClick={() => setLine(i, { qty: Math.max(1, l.qty - 1) })}>
                                  <Minus size={22} />
                                </button>
                                <output className="num">{l.qty}</output>
                                <button type="button" aria-label="One more" onClick={() => setLine(i, { qty: l.qty + 1 })}>
                                  <Plus size={22} />
                                </button>
                              </div>
                              <label className="s7-money">
                                ₹
                                <input inputMode="decimal" value={l.rate} onChange={(e) => setLine(i, { rate: Number(e.target.value.replace(/[^\d.]/g, '')) || 0 })} aria-label={`Rate of ${l.name}`} />
                                <small>each</small>
                              </label>
                              {edit.kind !== 'supply' ? (
                                <div className="s7-gst" role="group" aria-label="GST rate">
                                  {[5, 18, 40].map((r) => (
                                    <button key={r} type="button" aria-pressed={l.gstRate === r} onClick={() => setLine(i, { gstRate: r })}>
                                      {r}%
                                    </button>
                                  ))}
                                </div>
                              ) : null}
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                    {edit.lines.length === 0 ? (
                      <div className="s7-empty" style={{ marginTop: 0, padding: '34px 20px' }}>
                        <b>No items yet</b>
                        <p>Tap a product below or add a new one.</p>
                      </div>
                    ) : null}
                    <button type="button" className="s7-add" onClick={() => toast('Type the item name, price and GST')}>
                      <Plus size={26} /> Add an item <span className="hi opt">· सामान जोड़ें</span>
                    </button>
                    <p className="s7-label">Your products · tap to add</p>
                    <div className="s7-quick">
                      {PRODUCTS.filter((p) => !edit.lines.some((l) => l.name === p.name)).map((p) => (
                        <motion.button
                          key={p.id}
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={() => patch({ lines: [...edit.lines, { name: p.name, hsn: p.hsn, qty: 1, unit: p.unit, rate: p.rate, discount: 0, gstRate: p.gst }] })}>
                          <Plus size={18} /> {p.name.split(',')[0]} <span>{inr(p.rate)}</span>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                  <aside className="s7-sum" aria-label="Bill summary">
                    <div className="s7-sum-prev">
                      <BillPreview html={html} maxWidth={220} />
                    </div>
                    <div className="s7-kv">
                      <span>{edit.lines.length} items, {totals.qty} pieces</span>
                    </div>
                    <div className="s7-kv">
                      <span>Before tax</span>
                      <b className="num">{inr(totals.taxable, 2)}</b>
                    </div>
                    {edit.kind === 'supply' ? null : totals.interState ? (
                      <div className="s7-kv">
                        <span>IGST</span>
                        <b className="num">{inr(totals.igst, 2)}</b>
                      </div>
                    ) : (
                      <>
                        <div className="s7-kv">
                          <span>CGST</span>
                          <b className="num">{inr(totals.cgst, 2)}</b>
                        </div>
                        <div className="s7-kv">
                          <span>SGST</span>
                          <b className="num">{inr(totals.sgst, 2)}</b>
                        </div>
                      </>
                    )}
                    <div className="s7-kv">
                      <span>Round off</span>
                      <b className="num">{inr(totals.roundOff, 2)}</b>
                    </div>
                  </aside>
                </div>
              ) : (
                <div className="s7-review">
                  <div className="s7-paper">
                    <BillPreview html={html} maxWidth={470} />
                  </div>
                  <div className="s7-actions">
                    <motion.button type="button" className="s7-btn primary big block" whileTap={{ scale: 0.97 }} onClick={() => openPrinter(printJob)}>
                      <Printer size={26} /> Print on Seznik
                    </motion.button>
                    <div className="s7-actions-row">
                      <button type="button" className="s7-act" onClick={() => toast('Opening the print window')}>
                        <Printer size={26} /> Print…
                      </button>
                      <button type="button" className="s7-act" onClick={() => toast(`Saved ${bill.number}.pdf`)}>
                        <FileDown size={26} /> Save PDF
                      </button>
                      <button type="button" className="s7-act" onClick={() => toast('Sent to Redmi Note 13 Pro')}>
                        <Smartphone size={26} /> Send to phone
                      </button>
                    </div>
                    <div className="s7-switch-row" style={{ background: '#fff', border: '1.5px solid var(--line)', padding: '14px 16px', borderRadius: 20 }}>
                      <span>
                        Customer has paid
                        <br />
                        <span className="s7-sub" style={{ fontSize: 14, fontWeight: 600 }}>
                          {edit.paid ? 'Marked paid, prints “PAID”' : 'Bill shows the UPI QR to pay'}
                        </span>
                      </span>
                      <Switch on={edit.paid} onChange={(v) => patch({ paid: v })} label="Customer has paid" />
                    </div>
                    <div className="s7-check">
                      <span className="tick">
                        <Check size={16} strokeWidth={3} />
                      </span>
                      {customer.gstin ? `Customer GSTIN ${customer.gstin} is valid` : 'No GSTIN: a B2C bill'}
                    </div>
                    <div className="s7-check">
                      <span className="tick">
                        <Check size={16} strokeWidth={3} />
                      </span>
                      {totals.interState ? `Other state (${customer.stateName}): IGST` : 'Same state: CGST + SGST'}
                    </div>
                    <div className="s7-check">
                      <span className="tick">
                        <Check size={16} strokeWidth={3} />
                      </span>
                      UPI QR for {BUSINESS.upiId}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="s7-totalbar">
            <div className="s7-total" aria-live="polite">
              <span>Total · कुल</span>
              <b>
                <Money value={totals.total} decimals={0} />
              </b>
              <small>{edit.kind === 'supply' ? 'Bill of supply, no GST' : `${inr(totals.taxable, 2)} + ${tax}`}</small>
            </div>
            <span className="sp" />
            {stepIndex > 0 ? (
              <button type="button" className="s7-btn ghost big" onClick={() => setStep(STEPS[stepIndex - 1].id)} aria-label="Back">
                <ArrowLeft size={24} /> <span>Back</span>
              </button>
            ) : null}
            {stepIndex < 2 ? (
              <motion.button type="button" className="s7-btn primary big" whileTap={{ scale: 0.97 }} onClick={() => setStep(STEPS[stepIndex + 1].id)}>
                {stepIndex === 0 ? 'Next: Items' : 'Next: Print'} <ArrowRight size={24} />
              </motion.button>
            ) : (
              <motion.button type="button" className="s7-btn primary big" whileTap={{ scale: 0.97 }} onClick={() => openPrinter(printJob)}>
                <Printer size={24} /> Print
              </motion.button>
            )}
          </div>
        </motion.section>
      </div>
    </motion.div>
  );
}

function CustomerStep({ edit, patch, customer }: { edit: Edit; patch: (e: Partial<Edit>) => void; customer: Customer }) {
  return (
    <>
      <p className="s7-label" style={{ marginTop: 0 }}>
        Who is this bill for? <span className="hi opt">· बिल किसके लिए है?</span>
      </p>
      <div className="s7-cust-grid" style={{ marginTop: 10 }}>
        {CUSTOMERS.map((c) => (
          <motion.button key={c.id} type="button" className="s7-cust" aria-pressed={edit.customerId === c.id} onClick={() => patch({ customerId: c.id })} whileTap={{ scale: 0.97 }}>
            {edit.customerId === c.id ? (
              <motion.span className="check" initial={{ scale: 0 }} animate={{ scale: 1 }}>
                <Check size={18} strokeWidth={3} />
              </motion.span>
            ) : null}
            <b>{c.name}</b>
            <span>{c.city}</span>
            <span>{c.gstin ? `GSTIN ${c.gstin}` : 'No GSTIN'} · {c.bills} bills</span>
          </motion.button>
        ))}
        <button type="button" className="s7-cust new">
          <UserPlus size={28} /> New customer
        </button>
      </div>

      <div className="s7-fields">
        <div className="s7-field">
          <label>
            Phone <span className="hi opt">फ़ोन</span>
          </label>
          <div className="s7-fake">{customer.phone || '—'}</div>
        </div>
        <div className="s7-field">
          <label>
            GSTIN <span className="hi opt">जीएसटी नंबर</span>
          </label>
          <div className="s7-fake">
            {customer.gstin || 'Not registered'}
            {customer.gstin ? (
              <span className="ok">
                <Check size={16} strokeWidth={3} /> Valid
              </span>
            ) : null}
          </div>
        </div>
        <div className="s7-field">
          <label>
            Address <span className="hi opt">पता</span>
          </label>
          <div className="s7-fake">{customer.city}</div>
        </div>
        <div className="s7-field">
          <label>
            Place of supply <span className="hi opt">राज्य</span>
          </label>
          <div className="s7-fake">
            {customer.state} · {customer.stateName}
          </div>
        </div>
      </div>

      <p className="s7-label" style={{ marginTop: 22 }}>
        Type of bill <span className="hi opt">· बिल का प्रकार</span>
      </p>
      <div className="s7-types">
        {(
          [
            { k: 'tax', t: 'Tax invoice', s: 'With GST' },
            { k: 'supply', t: 'Bill of supply', s: 'No GST' },
            { k: 'estimate', t: 'Estimate', s: 'Quotation' },
          ] as const
        ).map((o) => (
          <button key={o.k} type="button" className="s7-type" aria-pressed={edit.kind === o.k} onClick={() => patch({ kind: o.k })}>
            <span className="s7-radio" />
            <span>
              <b>{o.t}</b>
              <span>{o.s}</span>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
