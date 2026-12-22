import { Check, Download, FilePlus2, Plus, Printer, Search, Send, Smartphone, Trash2, User } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';

import { billHtml, type CopyLabel } from '@/lib/bills/bill-html';
import { amountInWords, billTotals } from '@/lib/bills/gst';
import type { BillLine, BillStatus, BillType } from '@/lib/bills/types';
import { A4Frame } from './A4Frame';
import { BILLS, CUSTOMERS, OPEN_LINES, PLACES, PROFILE, inr, makeBill } from './data';
import { EASE, Num, Tile, TileHead, grid } from './kit';

const TYPES: { id: 'all' | BillType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'tax', label: 'Invoice' },
  { id: 'supply', label: 'Supply' },
  { id: 'estimate', label: 'Estimate' },
];
const STATUS: { id: 'any' | BillStatus; label: string }[] = [
  { id: 'any', label: 'All' },
  { id: 'unpaid', label: 'Unpaid' },
  { id: 'partial', label: 'Part paid' },
  { id: 'paid', label: 'Paid' },
];
const TYPE_LABEL: Record<BillType, string> = { tax: 'Tax invoice', supply: 'Bill of supply', estimate: 'Estimate' };
const STATUS_LABEL: Record<BillStatus, string> = { paid: 'Paid', unpaid: 'Unpaid', partial: 'Part paid' };

export function Bills() {
  const [type, setType] = useState<'all' | BillType>('all');
  const [status, setStatus] = useState<'any' | BillStatus>('any');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState('b148');
  const [billType, setBillType] = useState<BillType>('tax');
  const [cust, setCust] = useState(0);
  const [pos, setPos] = useState('29');
  const [lines, setLines] = useState<BillLine[]>(OPEN_LINES);
  const [payState, setPayState] = useState<BillStatus>('unpaid');
  const [copies, setCopies] = useState<CopyLabel[]>(['original']);

  const rows = useMemo(
    () =>
      BILLS.filter((b) => (type === 'all' || b.type === type) && (status === 'any' || b.status === status) && (q === '' || `${b.customer} ${b.number}`.toLowerCase().includes(q.toLowerCase()))),
    [type, status, q]
  );

  const bill = useMemo(() => ({ ...makeBill(lines, cust, pos, billType), status: payState }), [lines, cust, pos, billType, payState]);
  const totals = useMemo(() => billTotals(bill, PROFILE.state), [bill]);
  const html = useMemo(() => billHtml(bill, PROFILE, { copies, template: 'classic' }), [bill, copies]);

  const pick = (id: string) => {
    setSelected(id);
    const row = BILLS.find((b) => b.id === id);
    if (!row) return;
    setBillType(row.type);
    const c = row.customer === 'Patil Hardware' ? 1 : 0;
    setCust(c);
    setPos(CUSTOMERS[c].state);
    setPayState(row.status);
  };

  const setLine = (i: number, patch: Partial<BillLine>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  return (
    <motion.div className="s9-bento s9-bills" variants={grid} initial="hidden" animate="show">
      {/* ---------------------------------------------- list */}
      <Tile area="list" className="s9-blist">
        <TileHead
          title="Bills"
          sub="148 this year · ₹4.86 lakh"
          right={
            <motion.button type="button" className="s9-btn s9-btn-green s9-btn-sm" whileTap={{ scale: 0.96 }}>
              <FilePlus2 size={15} /> New
            </motion.button>
          }
        />
        <label className="s9-mini-search">
          <Search size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Customer or bill number" aria-label="Search bills" />
        </label>
        <div className="s9-tabs" role="tablist" aria-label="Bill type">
          {TYPES.map((t) => (
            <button key={t.id} role="tab" aria-selected={type === t.id} className={type === t.id ? 'is-on' : ''} onClick={() => setType(t.id)}>
              {type === t.id ? <motion.span layoutId="s9-bt" className="s9-tabs-bubble" transition={{ type: 'spring', stiffness: 500, damping: 38 }} /> : null}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
        <div className="s9-status-row" role="group" aria-label="Status">
          {STATUS.map((s) => (
            <button key={s.id} type="button" aria-pressed={status === s.id} className={`s9-filter${status === s.id ? ' is-on' : ''}`} onClick={() => setStatus(s.id)}>
              {s.id !== 'any' ? <span className={`s9-dot s9-dot-${s.id}`} /> : null}
              {s.label}
            </button>
          ))}
        </div>
        <ul className="s9-bl">
          <AnimatePresence initial={false}>
            {rows.map((b) => (
              <motion.li key={b.id} layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.2, ease: EASE }}>
                <button type="button" className={`s9-bl-row${selected === b.id ? ' is-on' : ''}`} onClick={() => pick(b.id)} aria-current={selected === b.id}>
                  <span className="s9-bl-top">
                    <b>{b.customer}</b>
                    <b className="s9-tabnum">{inr(b.amount)}</b>
                  </span>
                  <span className="s9-bl-sub">
                    <span>
                      {b.number} · {b.date}
                    </span>
                    <span className={`s9-st s9-st-${b.status}`}>{b.type === 'estimate' ? 'Estimate' : STATUS_LABEL[b.status]}</span>
                  </span>
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
          {!rows.length ? (
            <li className="s9-bl-empty">
              <Search size={20} />
              <b>No bills match</b>
              <small>Change the filters or search for another name.</small>
            </li>
          ) : null}
        </ul>
      </Tile>

      {/* ---------------------------------------------- editor */}
      <Tile area="editor" className="s9-editor">
        <div className="s9-ed-head">
          <div>
            <small>Editing</small>
            <h2>
              {bill.number} <span>· 22 Dec 2026</span>
            </h2>
          </div>
          <div className="s9-seg s9-seg-type" role="group" aria-label="Bill type">
            {(['tax', 'supply', 'estimate'] as BillType[]).map((t) => (
              <button key={t} type="button" aria-pressed={billType === t} className={billType === t ? 'is-on' : ''} onClick={() => setBillType(t)}>
                {billType === t ? <motion.span layoutId="s9-ed-type" className="s9-seg-bubble" transition={{ type: 'spring', stiffness: 500, damping: 38 }} /> : null}
                <span>{TYPE_LABEL[t]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="s9-cust">
          <span className="s9-cust-icon">
            <User size={18} />
          </span>
          <label className="s9-field s9-grow">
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
          <label className="s9-field">
            <span>Place of supply</span>
            <select value={pos} onChange={(e) => setPos(e.target.value)}>
              {PLACES.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.code} · {p.name}
                </option>
              ))}
            </select>
          </label>
          <p className="s9-cust-meta">
            GSTIN {CUSTOMERS[cust].gstin} · {CUSTOMERS[cust].address}
          </p>
        </div>

        <div className="s9-items" role="table" aria-label="Items">
          <div className="s9-items-head" role="row">
            <span role="columnheader">Item</span>
            <span role="columnheader">Qty</span>
            <span role="columnheader">Rate ₹</span>
            <span role="columnheader">GST</span>
            <span role="columnheader" className="s9-r">
              Amount
            </span>
            <span />
          </div>
          <AnimatePresence initial={false}>
            {lines.map((l, i) => (
              <motion.div key={l.name + i} role="row" className="s9-item" layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.22, ease: EASE }}>
                <span className="s9-item-name" role="cell">
                  <input value={l.name} onChange={(e) => setLine(i, { name: e.target.value })} aria-label="Item name" />
                  <small>
                    HSN {l.hsn} · {l.unit}
                    {l.discount ? <em className="s9-off"> · {l.discount}% off</em> : null}
                  </small>
                </span>
                <span role="cell" className="s9-cell" data-label="Qty">
                  <input inputMode="numeric" value={l.qty} onChange={(e) => setLine(i, { qty: Number(e.target.value.replace(/\D/g, '')) || 0 })} aria-label="Quantity" />
                </span>
                <span role="cell" className="s9-cell" data-label="Rate ₹">
                  <input inputMode="decimal" value={l.rate} onChange={(e) => setLine(i, { rate: Number(e.target.value.replace(/[^\d.]/g, '')) || 0 })} aria-label="Rate" />
                </span>
                <span role="cell" className="s9-cell" data-label="GST">
                  <select value={l.gstRate} onChange={(e) => setLine(i, { gstRate: Number(e.target.value) })} aria-label="GST rate">
                    {[0, 5, 18, 40].map((r) => (
                      <option key={r} value={r}>
                        {r}%
                      </option>
                    ))}
                  </select>
                </span>
                <b role="cell" className="s9-r s9-tabnum s9-item-amt">
                  {inr(totals.lines[i]?.amount ?? 0, 2)}
                </b>
                <button type="button" className="s9-icon-btn s9-item-del" aria-label={`Remove ${l.name}`} onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>
                  <Trash2 size={15} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
          <button type="button" className="s9-add" onClick={() => setLines((ls) => [...ls, { name: 'Ceiling fan 1200 mm, white', hsn: '8414', qty: 2, unit: 'pcs', rate: 1890, discount: 0, gstRate: 18 }])}>
            <Plus size={16} /> Add item <small>or pick from your 86 saved products</small>
          </button>
        </div>
      </Tile>

      {/* ---------------------------------------------- totals */}
      <Tile area="totals" tone="mint" className="s9-totals">
        <div className="s9-tot-rows">
          <div>
            <span>Taxable value</span>
            <b className="s9-tabnum">
              <Num value={totals.taxable} format={(n) => inr(n, 2)} />
            </b>
          </div>
          {billType === 'supply' ? (
            <div>
              <span>No GST · bill of supply</span>
              <b>₹0.00</b>
            </div>
          ) : totals.interState ? (
            <div>
              <span>IGST · to {PLACES.find((p) => p.code === pos)?.name}</span>
              <b className="s9-tabnum">
                <Num value={totals.igst} format={(n) => inr(n, 2)} />
              </b>
            </div>
          ) : (
            <>
              <div>
                <span>CGST</span>
                <b className="s9-tabnum">
                  <Num value={totals.cgst} format={(n) => inr(n, 2)} />
                </b>
              </div>
              <div>
                <span>SGST</span>
                <b className="s9-tabnum">
                  <Num value={totals.sgst} format={(n) => inr(n, 2)} />
                </b>
              </div>
            </>
          )}
          <div>
            <span>Round off</span>
            <b className="s9-tabnum">{totals.roundOff >= 0 ? '+' : '−'}₹{Math.abs(totals.roundOff).toFixed(2)}</b>
          </div>
        </div>
        <div className="s9-tot-big">
          <span>Total</span>
          <b className="s9-tabnum">
            <Num value={totals.total} format={(n) => inr(n, 2)} />
          </b>
          <small>{amountInWords(totals.total)}</small>
        </div>
        <div className="s9-seg s9-seg-pay" role="group" aria-label="Payment">
          {(['unpaid', 'partial', 'paid'] as BillStatus[]).map((s) => (
            <button key={s} type="button" aria-pressed={payState === s} className={payState === s ? 'is-on' : ''} onClick={() => setPayState(s)}>
              {payState === s ? <motion.span layoutId="s9-pay" className="s9-seg-bubble" transition={{ type: 'spring', stiffness: 500, damping: 38 }} /> : null}
              <span>{STATUS_LABEL[s]}</span>
            </button>
          ))}
        </div>
      </Tile>

      {/* ---------------------------------------------- preview */}
      <Tile area="preview" className="s9-preview">
        <TileHead title="Live preview" sub="A4 · 1 page · Classic design" right={<span className="s9-badge s9-badge-green">Updates as you type</span>} />
        <div className="s9-sheet-wrap">
          <A4Frame html={html} title="Bill preview" />
        </div>
      </Tile>

      {/* ---------------------------------------------- actions */}
      <PrintActions copies={copies} setCopies={setCopies} />
    </motion.div>
  );
}

function PrintActions({ copies, setCopies }: { copies: CopyLabel[]; setCopies: (c: CopyLabel[]) => void }) {
  const [state, setState] = useState<'idle' | 'printing' | 'done'>('idle');
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (state === 'idle') return;
    const t = setTimeout(() => setState(state === 'printing' ? 'done' : 'idle'), state === 'printing' ? 1800 : 2000);
    return () => clearTimeout(t);
  }, [state]);
  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(false), 2200);
    return () => clearTimeout(t);
  }, [sent]);

  const toggle = (c: CopyLabel) => {
    const next = copies.includes(c) ? copies.filter((x) => x !== c) : [...copies, c];
    setCopies(next.length ? (['original', 'duplicate', 'triplicate'] as CopyLabel[]).filter((x) => next.includes(x)) : ['original']);
  };

  return (
    <Tile area="actions" tone="ink" className="s9-actions">
      <div className="s9-copies" role="group" aria-label="Copies">
        {(['original', 'duplicate', 'triplicate'] as CopyLabel[]).map((c) => (
          <button key={c} type="button" aria-pressed={copies.includes(c)} className={copies.includes(c) ? 'is-on' : ''} onClick={() => toggle(c)}>
            <span className="s9-check">{copies.includes(c) ? <Check size={12} strokeWidth={3} /> : null}</span>
            {c[0].toUpperCase() + c.slice(1)}
          </button>
        ))}
      </div>
      <motion.button type="button" className={`s9-btn s9-btn-green s9-btn-wide s9-btn-lg s9-print-btn is-${state}`} whileTap={{ scale: 0.98 }} onClick={() => state === 'idle' && setState('printing')}>
        {state === 'printing' ? <motion.span className="s9-print-progress" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 1.7, ease: 'linear' }} /> : null}
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={state} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}>
            {state === 'idle' ? (
              <>
                <Printer size={18} /> Print on Seznik · {copies.length} {copies.length === 1 ? 'page' : 'pages'}
              </>
            ) : state === 'printing' ? (
              `Printing page 1 of ${copies.length}…`
            ) : (
              <>
                <Check size={18} /> Printed on A4 Lite
              </>
            )}
          </motion.span>
        </AnimatePresence>
      </motion.button>
      <div className="s9-act-row">
        <button type="button" className="s9-btn s9-btn-glass">
          <Printer size={16} /> Print…
        </button>
        <button type="button" className="s9-btn s9-btn-glass">
          <Download size={16} /> Save PDF
        </button>
        <button type="button" className="s9-btn s9-btn-glass" onClick={() => setSent(true)}>
          {sent ? <Check size={16} /> : <Send size={16} />} {sent ? 'Sent' : 'Send to phone'}
        </button>
      </div>
      <p className="s9-act-note">
        <Smartphone size={14} /> Send to phone prints on Pixel 8, which is next to the printer.
      </p>
    </Tile>
  );
}
