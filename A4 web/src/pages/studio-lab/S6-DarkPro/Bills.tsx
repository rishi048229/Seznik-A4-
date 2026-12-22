import { FileDown, Maximize, Minus, Plus, Printer, Search, Send, Smartphone, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';

import { billHtml } from '@/lib/bills/bill-html';
import { amountInWords, billTotals, GST_RATES, rupees, stateName, STATES } from '@/lib/bills/gst';
import type { Bill, BillLine, BillStatus, BillTemplate, BillType } from '@/lib/bills/types';
import { BillPreview } from '~/mcp-app/BillPreview';

import type { StudioPage } from '../types';
import { BILLS, BUSINESS, CATALOGUE, CUSTOMERS, STATUS_LABEL, TYPE_LABEL, billFor, type BillRow, type CustomerKey } from './data';
import { EASE, Section, usePrint } from './shell';

function Amount({ value, decimals = 2 }: { value: number; decimals?: number }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => rupees(v, decimals));
  useEffect(() => {
    if (reduce) return void mv.set(value);
    const c = animate(mv, value, { duration: 0.45, ease: EASE });
    return () => c.stop();
  }, [value, reduce, mv]);
  return <motion.span className="mono">{text}</motion.span>;
}

const TYPES: { id: 'all' | BillType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'tax', label: 'Invoice' },
  { id: 'supply', label: 'Supply' },
  { id: 'estimate', label: 'Estimate' },
];
const DESIGNS: BillTemplate[] = ['classic', 'modern', 'billbook', 'minimal', 'elegant', 'compact'];

function BillList({ sel, onPick }: { sel: string; onPick: (r: BillRow) => void }) {
  const reduce = useReducedMotion();
  const [type, setType] = useState<'all' | BillType>('all');
  const [status, setStatus] = useState<'any' | BillStatus>('any');
  const [q, setQ] = useState('');
  const rows = BILLS.filter(
    (b) => (type === 'all' || b.type === type) && (status === 'any' || b.status === status) && (!q || `${b.number} ${CUSTOMERS[b.customer].name}`.toLowerCase().includes(q.toLowerCase()))
  );
  return (
    <aside className="s6-panel s6-blist" aria-label="Bills">
      <div className="s6-panel-h">
        <b>
          Bills <em>{BILLS.length}</em>
        </b>
        <button type="button" className="s6-ib solid" aria-label="New bill">
          <Plus size={15} />
        </button>
      </div>
      <div className="s6-input">
        <Search size={14} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search bills" aria-label="Search bills" />
      </div>
      <div className="s6-seg" role="tablist" aria-label="Type">
        {TYPES.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={type === t.id} className={type === t.id ? 'on' : ''} onClick={() => setType(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="s6-statusf" role="radiogroup" aria-label="Status">
        {(['any', 'unpaid', 'partial', 'paid'] as const).map((s) => (
          <button key={s} type="button" role="radio" aria-checked={status === s} className={status === s ? 'on' : ''} onClick={() => setStatus(s)}>
            {s !== 'any' ? <i className={`s6-sdot ${s}`} /> : null}
            {s === 'any' ? 'Any' : STATUS_LABEL[s]}
          </button>
        ))}
      </div>
      <ul className="s6-blist-rows">
        <AnimatePresence initial={false}>
          {rows.map((b, i) => (
            <motion.li key={b.id} layout={!reduce} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} transition={{ delay: i * 0.02, duration: 0.2 }}>
              <button type="button" className={`s6-brow${sel === b.id ? ' on' : ''}`} onClick={() => onPick(b)}>
                <span className="s6-brow-1">
                  <span className="mono">{b.number}</span>
                  <b className="mono">{rupees(b.amount, 0)}</b>
                </span>
                <span className="s6-brow-2">
                  <span>{CUSTOMERS[b.customer].name}</span>
                  <span className={`s6-st-tag ${b.type === 'estimate' ? 'est' : b.status}`}>{b.type === 'estimate' ? 'Estimate' : STATUS_LABEL[b.status]}</span>
                </span>
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
        {rows.length === 0 ? (
          <li className="s6-empty sm">
            <b>No bills match</b>
            <p>Change the type or status filter.</p>
          </li>
        ) : null}
      </ul>
    </aside>
  );
}

export function Bills({ onCrumb }: { onNavigate: (p: StudioPage) => void; onCrumb?: (c: string) => void }) {
  const { print, job } = usePrint();
  const [sel, setSel] = useState('k087');
  const [bill, setBill] = useState<Bill>(() => billFor(BILLS[0]));
  const [design, setDesign] = useState<BillTemplate>('classic');
  const [zoom, setZoom] = useState(1);
  const [copies, setCopies] = useState(1);
  const [density, setDensity] = useState(7);
  const [paper, setPaper] = useState('a4-sheet');
  const [qr, setQr] = useState(true);
  const [pages, setPages] = useState(1);
  const [mpane, setMpane] = useState<'list' | 'page' | 'edit'>('edit');
  const [sent, setSent] = useState(false);

  const totals = useMemo(() => billTotals(bill, BUSINESS.state), [bill]);
  const html = useMemo(() => billHtml(bill, BUSINESS, { template: design, withQr: qr, copies: (['original', 'duplicate', 'triplicate'] as const).slice(0, copies) }), [bill, design, qr, copies]);
  useEffect(() => onCrumb?.(bill.number), [bill.number, onCrumb]);

  const pick = (r: BillRow) => {
    setSel(r.id);
    setBill(billFor(r));
    setSent(false);
    setMpane('edit');
  };
  const patchLine = (i: number, p: Partial<BillLine>) => setBill((b) => ({ ...b, lines: b.lines.map((l, j) => (j === i ? { ...l, ...p } : l)) }));
  const custKey = (Object.keys(CUSTOMERS) as CustomerKey[]).find((k) => CUSTOMERS[k].name === bill.customer.name) ?? 'deshpande';
  const printing = !!job && job.title === bill.number && job.state !== 'done';
  const doPrint = () => print(bill.number, pages);
  const taxed = bill.type !== 'supply';
  const rates = [...new Set(bill.lines.map((l) => l.gstRate).filter((r) => r > 0))].sort((a, b) => a - b);
  const pageW = Math.round(560 * zoom);

  return (
    <div className="s6-bills" data-m={mpane}>
      <div className="s6-mseg s6-mobile-only" role="tablist" aria-label="Pane">
        {(['list', 'page', 'edit'] as const).map((p) => (
          <button key={p} type="button" role="tab" aria-selected={mpane === p} className={mpane === p ? 'on' : ''} onClick={() => setMpane(p)}>
            {p === 'list' ? 'Bills' : p === 'page' ? 'Preview' : 'Edit'}
          </button>
        ))}
      </div>

      <BillList sel={sel} onPick={pick} />

      <section className="s6-canvas" aria-label="Page">
        <div className="s6-canvas-bar">
          <div className="s6-zoom">
            <button type="button" className="s6-ib" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(1)))}>
              <ZoomOut size={14} />
            </button>
            <span className="mono">{Math.round(zoom * 100)}%</span>
            <button type="button" className="s6-ib" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(1.3, +(z + 0.1).toFixed(1)))}>
              <ZoomIn size={14} />
            </button>
            <button type="button" className="s6-ib" aria-label="Fit" onClick={() => setZoom(1)}>
              <Maximize size={14} />
            </button>
          </div>
          <span className="s6-canvas-meta mono">
            A4 · 210 × 297 mm · {pages} page{pages > 1 ? 's' : ''}
          </span>
          <select className="s6-select" value={design} onChange={(e) => setDesign(e.target.value as BillTemplate)} aria-label="Design">
            {DESIGNS.map((d) => (
              <option key={d} value={d}>
                {d === 'billbook' ? 'Bill book' : d[0].toUpperCase() + d.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div className="s6-canvas-stage">
          <motion.div key={sel} className="s6-page" style={{ width: pageW }} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35, ease: EASE }}>
            <BillPreview html={html} maxWidth={pageW} onPages={setPages} />
            <AnimatePresence>
              {printing ? (
                <motion.div className="s6-head" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <span className="s6-head-mask" style={{ top: `${job.progress * 100}%` }} />
                  <span className="s6-head-line" style={{ top: `${job.progress * 100}%` }} />
                </motion.div>
              ) : null}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>

      <aside className="s6-panel s6-insp s6-binsp" aria-label="Properties">
        <div className="s6-insp-scroll">
          <Section title="Document" meta={TYPE_LABEL[bill.type]}>
            <div className="s6-seg full" role="tablist" aria-label="Type">
              {(['tax', 'supply', 'estimate'] as BillType[]).map((t) => (
                <button key={t} type="button" role="tab" aria-selected={bill.type === t} className={bill.type === t ? 'on' : ''} onClick={() => setBill((b) => ({ ...b, type: t }))}>
                  {TYPE_LABEL[t]}
                </button>
              ))}
            </div>
            <div className="s6-prop2">
              <label className="s6-f">
                <span>Number</span>
                <input className="mono" value={bill.number} onChange={(e) => setBill((b) => ({ ...b, number: e.target.value }))} />
              </label>
              <label className="s6-f">
                <span>Date</span>
                <input type="date" value={bill.date} onChange={(e) => setBill((b) => ({ ...b, date: e.target.value }))} />
              </label>
            </div>
          </Section>

          <Section title="Customer" meta={bill.customer.gstin ? 'B2B' : 'B2C'}>
            <label className="s6-f">
              <span>Name</span>
              <select value={custKey} onChange={(e) => setBill((b) => ({ ...b, customer: CUSTOMERS[e.target.value as CustomerKey], placeOfSupply: CUSTOMERS[e.target.value as CustomerKey].state }))}>
                {(Object.keys(CUSTOMERS) as CustomerKey[]).map((k) => (
                  <option key={k} value={k}>
                    {CUSTOMERS[k].name}
                  </option>
                ))}
              </select>
            </label>
            <div className="s6-prop2">
              <label className="s6-f">
                <span>GSTIN</span>
                <input className="mono" readOnly value={bill.customer.gstin || 'Unregistered'} />
              </label>
              <label className="s6-f">
                <span>Place of supply</span>
                <select value={bill.placeOfSupply} onChange={(e) => setBill((b) => ({ ...b, placeOfSupply: e.target.value }))}>
                  {STATES.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code} · {s.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </Section>

          <Section title="Items" meta={`${bill.lines.length} · ${totals.qty} qty`}>
            <div className="s6-items">
              <div className="s6-it s6-it-h">
                <span>Item</span>
                <span>Qty</span>
                <span>Rate</span>
                <span>GST</span>
                <span />
              </div>
              <AnimatePresence initial={false}>
                {bill.lines.map((l, i) => (
                  <motion.div key={`${l.name}-${i}`} className="s6-it" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }}>
                    <span className="s6-it-name" title={l.name}>
                      <b>{l.name}</b>
                      <small className="mono">
                        HSN {l.hsn} · <Amount value={totals.lines[i]?.amount ?? 0} />
                      </small>
                    </span>
                    <input className="mono" inputMode="numeric" aria-label={`Quantity, ${l.name}`} value={l.qty} onChange={(e) => patchLine(i, { qty: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
                    <input className="mono" inputMode="decimal" aria-label={`Rate, ${l.name}`} value={l.rate} onChange={(e) => patchLine(i, { rate: Number(e.target.value.replace(/[^\d.]/g, '')) || 0 })} />
                    <select className="mono" aria-label={`GST, ${l.name}`} value={l.gstRate} onChange={(e) => patchLine(i, { gstRate: Number(e.target.value) })}>
                      {GST_RATES.map((r) => (
                        <option key={r} value={r}>
                          {r}%
                        </option>
                      ))}
                    </select>
                    <button type="button" className="s6-ib" aria-label={`Remove ${l.name}`} onClick={() => setBill((b) => ({ ...b, lines: b.lines.filter((_, j) => j !== i) }))}>
                      <Trash2 size={13} />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            <button
              type="button"
              className="s6-add"
              onClick={() =>
                setBill((b) => {
                  const next = CATALOGUE.find((c) => !b.lines.some((l) => l.name === c.name)) ?? CATALOGUE[0];
                  return { ...b, lines: [...b.lines, { ...next, qty: 1 }] };
                })
              }>
              <Plus size={13} /> Add item
            </button>
          </Section>

          <Section title="Tax" meta={totals.interState ? 'IGST · inter-state' : 'CGST + SGST'}>
            <dl className="s6-tax">
              <div>
                <dt>Taxable value</dt>
                <dd>
                  <Amount value={totals.taxable} />
                </dd>
              </div>
              {taxed && !totals.interState ? (
                <>
                  <div>
                    <dt>CGST {rates.map((r) => `${r / 2}%`).join(' / ')}</dt>
                    <dd>
                      <Amount value={totals.cgst} />
                    </dd>
                  </div>
                  <div>
                    <dt>SGST {rates.map((r) => `${r / 2}%`).join(' / ')}</dt>
                    <dd>
                      <Amount value={totals.sgst} />
                    </dd>
                  </div>
                </>
              ) : null}
              {taxed && totals.interState ? (
                <div>
                  <dt>IGST {rates.map((r) => `${r}%`).join(' / ')}</dt>
                  <dd>
                    <Amount value={totals.igst} />
                  </dd>
                </div>
              ) : null}
              {!taxed ? (
                <div>
                  <dt>Bill of supply, no GST</dt>
                  <dd className="mono">—</dd>
                </div>
              ) : null}
              <div>
                <dt>Round off</dt>
                <dd className="mono">
                  {totals.roundOff >= 0 ? '+' : '−'}
                  {Math.abs(totals.roundOff).toFixed(2)}
                </dd>
              </div>
              <div className="grand">
                <dt>Total</dt>
                <dd>
                  <Amount value={totals.total} decimals={0} />
                </dd>
              </div>
            </dl>
            <p className="s6-words">{amountInWords(totals.total)}</p>
            <p className="s6-note">
              {totals.interState ? `Supply to ${stateName(bill.placeOfSupply)}: IGST applies.` : `Supply within ${stateName(BUSINESS.state)}: tax split into CGST and SGST.`}
            </p>
          </Section>

          <Section title="Print" meta="A4 HD">
            <div className="s6-prop2">
              <label className="s6-f">
                <span>Copies</span>
                <span className="s6-stepper">
                  <button type="button" aria-label="Fewer copies" onClick={() => setCopies((c) => Math.max(1, c - 1))}>
                    <Minus size={12} />
                  </button>
                  <b className="mono">{copies}</b>
                  <button type="button" aria-label="More copies" onClick={() => setCopies((c) => Math.min(3, c + 1))}>
                    <Plus size={12} />
                  </button>
                </span>
              </label>
              <label className="s6-f">
                <span>Paper</span>
                <select value={paper} onChange={(e) => setPaper(e.target.value)}>
                  <option value="a4-sheet">A4 thermal sheet</option>
                  <option value="a4-roll">A4 thermal roll</option>
                </select>
              </label>
            </div>
            <label className="s6-f">
              <span>
                Density <b className="mono">{density}</b> <em>{density <= 3 ? 'Draft' : density <= 8 ? 'Standard' : 'Best'}</em>
              </span>
              <input type="range" min={1} max={15} value={density} onChange={(e) => setDensity(Number(e.target.value))} className="s6-range" />
            </label>
            <label className="s6-toggle">
              <input type="checkbox" checked={qr} onChange={(e) => setQr(e.target.checked)} />
              <span className="s6-toggle-ui" aria-hidden="true" />
              UPI QR on the bill
            </label>
            <label className="s6-f">
              <span>Payment</span>
              <select value={bill.status} onChange={(e) => setBill((b) => ({ ...b, status: e.target.value as BillStatus }))}>
                <option value="unpaid">Due</option>
                <option value="partial">Part paid</option>
                <option value="paid">Paid</option>
              </select>
            </label>
          </Section>
        </div>

        <div className="s6-bactions">
          <button type="button" className={`s6-btn green wide big${printing ? ' busy' : ''}`} onClick={doPrint} disabled={printing}>
            <Printer size={15} />
            {printing ? (job?.state === 'sending' ? 'Sending…' : `Printing · ${Math.round((job?.progress ?? 0) * 100)}%`) : 'Print on Seznik'}
            <span className="s6-kbd-in">Ctrl P</span>
            {printing ? <span className="s6-btn-prog" style={{ width: `${(job?.progress ?? 0) * 100}%` }} /> : null}
          </button>
          <div className="s6-insp-row three">
            <button type="button" className="s6-btn">
              <Printer size={13} /> Print…
            </button>
            <button type="button" className="s6-btn">
              <FileDown size={13} /> PDF
            </button>
            <button type="button" className="s6-btn" onClick={() => setSent(true)}>
              {sent ? <Smartphone size={13} /> : <Send size={13} />} {sent ? 'Sent' : 'To phone'}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
