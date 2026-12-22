import { Info, Plus, Search, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';

import { billHtml, type CopyLabel } from '@/lib/bills/bill-html';
import { amountInWords, billTotals } from '@/lib/bills/gst';
import type { BillLine, BillStatus, BillType } from '@/lib/bills/types';
import { BILLS, CUSTOMERS, OPEN_LINES, PLACES, PROFILE, inr, makeBill } from './data';
import { HtmlPage, Scaled } from './docs';
import { Desk, EASE, Num } from './kit';
import type { PrintDoc } from './Shell';

const TYPE_LABEL: Record<BillType, string> = { tax: 'Tax invoice', supply: 'Bill of supply', estimate: 'Estimate' };
const STATUS_LABEL: Record<BillStatus, string> = { paid: 'Paid', unpaid: 'Unpaid', partial: 'Part paid' };

export function Bills({ setDoc }: { setDoc: (d: PrintDoc) => void }) {
  const [type, setType] = useState<'all' | BillType>('all');
  const [status, setStatus] = useState<'any' | BillStatus>('any');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState('b148');
  const [billType, setBillType] = useState<BillType>('tax');
  const [cust, setCust] = useState(0);
  const [pos, setPos] = useState('29');
  const [lines, setLines] = useState<BillLine[]>(OPEN_LINES);
  const [pay, setPay] = useState<BillStatus>('unpaid');
  const [copies, setCopies] = useState<CopyLabel[]>(['original']);

  const rows = useMemo(
    () => BILLS.filter((b) => (type === 'all' || b.type === type) && (status === 'any' || b.status === status) && (!q || `${b.customer} ${b.number}`.toLowerCase().includes(q.toLowerCase()))),
    [type, status, q]
  );
  const bill = useMemo(() => ({ ...makeBill(lines, cust, pos, billType), status: pay }), [lines, cust, pos, billType, pay]);
  const totals = useMemo(() => billTotals(bill, PROFILE.state), [bill]);
  const html = useMemo(() => billHtml(bill, PROFILE, { copies }), [bill, copies]);
  const pages = billType === 'estimate' ? 1 : copies.length;

  useEffect(() => setDoc({ title: `${TYPE_LABEL[billType]} ${bill.number}`, pages }), [billType, bill.number, pages, setDoc]);

  const setLine = (i: number, patch: Partial<BillLine>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const pick = (id: string) => {
    setSelected(id);
    const row = BILLS.find((b) => b.id === id);
    if (!row) return;
    setBillType(row.type);
    const c = Math.max(0, CUSTOMERS.findIndex((x) => x.name === row.customer));
    setCust(c);
    setPos(CUSTOMERS[c].state);
    setPay(row.status);
  };
  const toggleCopy = (c: CopyLabel) => {
    const next = copies.includes(c) ? copies.filter((x) => x !== c) : [...copies, c];
    setCopies(next.length ? (['original', 'duplicate', 'triplicate'] as CopyLabel[]).filter((x) => next.includes(x)) : ['original']);
  };
  const placeName = PLACES.find((p) => p.code === pos)?.name ?? '';

  return (
    <div className="s10-split s10-bills">
      {/* ------------------------------------------------ list */}
      <motion.aside className="s10-rail" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, ease: EASE }} aria-label="Bills">
        <div className="s10-rail-head">
          <h1>Bills</h1>
          <button type="button" className="s10-btn s10-btn-green s10-btn-sm">
            <Plus size={15} /> New
          </button>
        </div>
        <label className="s10-search s10-search-sm">
          <Search size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Customer or number" aria-label="Search bills" />
        </label>
        <div className="s10-rail-filters">
          <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Status">
            <option value="any">Any status</option>
            <option value="unpaid">Unpaid</option>
            <option value="partial">Part paid</option>
            <option value="paid">Paid</option>
          </select>
        </div>
        <div className="s10-rail-types" role="tablist" aria-label="Bill type">
          {(['all', 'tax', 'supply', 'estimate'] as const).map((t) => (
            <button key={t} role="tab" aria-selected={type === t} className={type === t ? 'is-on' : ''} onClick={() => setType(t)}>
              {t === 'all' ? 'All' : t === 'tax' ? 'Invoice' : t === 'supply' ? 'Supply' : 'Estimate'}
            </button>
          ))}
        </div>
        <ul className="s10-rail-list">
          <AnimatePresence initial={false}>
            {rows.map((b) => (
              <motion.li key={b.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                <button type="button" className={selected === b.id ? 'is-on' : ''} onClick={() => pick(b.id)} aria-current={selected === b.id}>
                  <span className="s10-rl-top">
                    <b>{b.customer}</b>
                    <b className="s10-tnum">{inr(b.amount)}</b>
                  </span>
                  <span className="s10-rl-sub">
                    <span>
                      {b.number} · {b.date}
                    </span>
                    <span className={`s10-st s10-st-${b.type === 'estimate' ? 'est' : b.status}`}>{b.type === 'estimate' ? 'Estimate' : STATUS_LABEL[b.status]}</span>
                  </span>
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
          {!rows.length ? (
            <li className="s10-rail-empty">
              <b>No bills here.</b>
              <span>Clear the filters to see all 148.</span>
            </li>
          ) : null}
        </ul>
      </motion.aside>

      {/* ------------------------------------------------ editor */}
      <motion.div className="s10-left s10-editor" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE, delay: 0.05 }}>
        <div className="s10-ed-top">
          <div className="s10-types" role="group" aria-label="Bill type">
            {(['tax', 'supply', 'estimate'] as BillType[]).map((t) => (
              <button key={t} type="button" aria-pressed={billType === t} className={billType === t ? 'is-on' : ''} onClick={() => setBillType(t)}>
                {TYPE_LABEL[t]}
                {billType === t ? <motion.span layoutId="s10-type-u" className="s10-underline" transition={{ type: 'spring', stiffness: 520, damping: 40 }} /> : null}
              </button>
            ))}
          </div>
          <h2 className="s10-ed-title">
            {bill.number}
            <small>22 December 2026</small>
          </h2>
        </div>

        <fieldset className="s10-block">
          <legend>Bill to</legend>
          <div className="s10-row2">
            <label className="s10-field">
              <span>Customer</span>
              <select
                value={cust}
                onChange={(e) => {
                  const c = Number(e.target.value);
                  setCust(c);
                  setPos(CUSTOMERS[c].state);
                }}>
                {CUSTOMERS.map((c, i) => (
                  <option key={c.name} value={i}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="s10-field">
              <span>Place of supply</span>
              <select value={pos} onChange={(e) => setPos(e.target.value)}>
                {PLACES.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code} · {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="s10-meta">
            GSTIN <span className="s10-mono">{CUSTOMERS[cust].gstin}</span> · {CUSTOMERS[cust].address}
          </p>
          {billType !== 'supply' ? (
            <p className="s10-note">
              <Info size={14} /> {totals.interState ? `IGST applies: ${placeName} is outside Maharashtra.` : 'CGST and SGST apply: both in Maharashtra.'}
            </p>
          ) : null}
        </fieldset>

        <fieldset className="s10-block">
          <legend>Items</legend>
          <div className="s10-lines-list">
            <AnimatePresence initial={false}>
              {lines.map((l, i) => (
                <motion.div key={i} className="s10-line" layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.22, ease: EASE }}>
                  <div className="s10-line-top">
                    <span className="s10-line-n">{i + 1}</span>
                    <input className="s10-line-name" value={l.name} onChange={(e) => setLine(i, { name: e.target.value })} aria-label="Item" />
                    <button type="button" className="s10-icon-btn" aria-label={`Remove ${l.name}`} onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <div className="s10-line-nums">
                    <label>
                      <span>HSN</span>
                      <input value={l.hsn} onChange={(e) => setLine(i, { hsn: e.target.value })} />
                    </label>
                    <label>
                      <span>Qty ({l.unit})</span>
                      <input inputMode="numeric" value={l.qty} onChange={(e) => setLine(i, { qty: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
                    </label>
                    <label>
                      <span>Rate ₹</span>
                      <input inputMode="decimal" value={l.rate} onChange={(e) => setLine(i, { rate: Number(e.target.value.replace(/[^\d.]/g, '')) || 0 })} />
                    </label>
                    <label>
                      <span>Disc %</span>
                      <input inputMode="decimal" value={l.discount} onChange={(e) => setLine(i, { discount: Number(e.target.value.replace(/[^\d.]/g, '')) || 0 })} />
                    </label>
                    <label>
                      <span>GST</span>
                      <select value={l.gstRate} onChange={(e) => setLine(i, { gstRate: Number(e.target.value) })}>
                        {[0, 5, 18, 40].map((r) => (
                          <option key={r} value={r}>
                            {r}%
                          </option>
                        ))}
                      </select>
                    </label>
                    <span className="s10-line-amt">
                      <span>Amount</span>
                      <b className="s10-tnum">{inr(totals.lines[i]?.amount ?? 0, 2)}</b>
                    </span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            <button type="button" className="s10-add" onClick={() => setLines((ls) => [...ls, { name: 'PVC conduit pipe 20 mm', hsn: '3917', qty: 20, unit: 'pcs', rate: 62, discount: 0, gstRate: 18 }])}>
              <Plus size={16} /> Add an item <small>from 86 saved products</small>
            </button>
          </div>
        </fieldset>

        <fieldset className="s10-block s10-totals">
          <legend>Totals</legend>
          <dl>
            <div>
              <dt>Taxable value</dt>
              <dd>
                <Num value={totals.taxable} format={(n) => inr(n, 2)} />
              </dd>
            </div>
            {billType === 'supply' ? (
              <div>
                <dt>GST · not charged on a bill of supply</dt>
                <dd>₹0.00</dd>
              </div>
            ) : totals.interState ? (
              <div>
                <dt>IGST</dt>
                <dd>
                  <Num value={totals.igst} format={(n) => inr(n, 2)} />
                </dd>
              </div>
            ) : (
              <>
                <div>
                  <dt>CGST</dt>
                  <dd>
                    <Num value={totals.cgst} format={(n) => inr(n, 2)} />
                  </dd>
                </div>
                <div>
                  <dt>SGST</dt>
                  <dd>
                    <Num value={totals.sgst} format={(n) => inr(n, 2)} />
                  </dd>
                </div>
              </>
            )}
            <div>
              <dt>Round off</dt>
              <dd>
                {totals.roundOff >= 0 ? '+' : '−'}₹{Math.abs(totals.roundOff).toFixed(2)}
              </dd>
            </div>
            <div className="s10-grand">
              <dt>Total</dt>
              <dd>
                <Num value={totals.total} format={(n) => inr(n, 2)} />
              </dd>
            </div>
          </dl>
          <p className="s10-words">{amountInWords(totals.total)}</p>
          <div className="s10-pay" role="group" aria-label="Payment status">
            {(['unpaid', 'partial', 'paid'] as BillStatus[]).map((s) => (
              <button key={s} type="button" aria-pressed={pay === s} className={pay === s ? 'is-on' : ''} onClick={() => setPay(s)}>
                <span className={`s10-pdot s10-pdot-${s}`} /> {STATUS_LABEL[s]}
              </button>
            ))}
          </div>
        </fieldset>
      </motion.div>

      {/* ------------------------------------------------ preview */}
      <Desk
        label={`${TYPE_LABEL[billType]} · ${bill.number}`}
        meta={`Classic design · ${pages} ${pages === 1 ? 'page' : 'pages'}`}
        right={
          billType !== 'estimate' ? (
            <div className="s10-copies" role="group" aria-label="Copies to print">
              {(['original', 'duplicate', 'triplicate'] as CopyLabel[]).map((c) => (
                <button key={c} type="button" aria-pressed={copies.includes(c)} className={copies.includes(c) ? 'is-on' : ''} onClick={() => toggleCopy(c)}>
                  {c[0].toUpperCase() + c.slice(1)}
                </button>
              ))}
            </div>
          ) : null
        }>
        <div className="s10-sheet">
          <Scaled>
            <HtmlPage html={html} title="Bill preview" />
          </Scaled>
        </div>
      </Desk>
    </div>
  );
}
