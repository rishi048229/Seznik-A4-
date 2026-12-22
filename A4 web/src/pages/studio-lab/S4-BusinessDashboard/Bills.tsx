import { Check, ChevronDown, Download, Eye, FileText, List, Pencil, Plus, Printer, Search, Smartphone, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';

import { billHtml, type CopyLabel } from '@/lib/bills/bill-html';
import { amountInWords, billTotals, formatDate } from '@/lib/bills/gst';
import type { Bill, BillLine, BillType } from '@/lib/bills/types';
import { BillPreview } from '~/mcp-app/BillPreview';

import { BILLS, BUSINESS, STATE_OPTIONS, TYPE_LABEL, billTotal } from './data';
import { EASE, Num, Status, inr, type Tone } from './parts';

type TypeFilter = 'all' | BillType;
type StatusFilter = 'all' | 'unpaid' | 'partial' | 'paid';
type Pane = 'list' | 'edit' | 'preview';

const f2 = (v: number) => inr(v, 2);
const f0 = (v: number) => inr(Math.round(v));
const COPY_SETS: { k: string; label: string; copies: CopyLabel[] }[] = [
  { k: '1', label: 'Original', copies: ['original'] },
  { k: '2', label: '+ Duplicate', copies: ['original', 'duplicate'] },
  { k: '3', label: '+ Triplicate', copies: ['original', 'duplicate', 'triplicate'] },
];

function statusOf(b: Bill): { label: string; tone: Tone } {
  if (b.type === 'estimate') return { label: 'Open', tone: 'muted' };
  if (b.status === 'paid') return { label: 'Paid', tone: 'good' };
  if (b.status === 'partial') return { label: 'Part paid', tone: 'info' };
  return { label: 'Unpaid', tone: 'warn' };
}

export function BillsScreen() {
  const [bills, setBills] = useState<Bill[]>(BILLS);
  const [sel, setSel] = useState(BILLS[0].id);
  const [tf, setTf] = useState<TypeFilter>('all');
  const [sf, setSf] = useState<StatusFilter>('all');
  const [q, setQ] = useState('');
  const [pane, setPane] = useState<Pane>('edit');
  const [copies, setCopies] = useState('1');

  const bill = bills.find((b) => b.id === sel) ?? bills[0];
  const update = (p: Partial<Bill>) => setBills((all) => all.map((b) => (b.id === bill.id ? { ...b, ...p } : b)));
  const setLine = (i: number, p: Partial<BillLine>) => update({ lines: bill.lines.map((l, j) => (j === i ? { ...l, ...p } : l)) });

  const needle = q.trim().toLowerCase();
  const list = bills.filter(
    (b) => (tf === 'all' || b.type === tf) && (sf === 'all' || (b.type !== 'estimate' && b.status === sf)) && (!needle || `${b.customer.name} ${b.number} ${b.customer.gstin}`.toLowerCase().includes(needle))
  );
  const count = (t: TypeFilter) => (t === 'all' ? bills.length : bills.filter((b) => b.type === t).length);
  const invoices = bills.filter((b) => b.type !== 'estimate');
  const billed = invoices.reduce((a, b) => a + billTotal(b), 0);
  const outstanding = invoices.filter((b) => b.status !== 'paid').reduce((a, b) => a + billTotal(b) - (b.status === 'partial' ? b.paid : 0), 0);

  return (
    <div className="s4-bills">
      <div className="s4-bsum">
        <div>
          <small>Billed · last 7 days</small>
          <b className="mono">{inr(billed)}</b>
        </div>
        <div>
          <small>Collected</small>
          <b className="mono is-good">{inr(billed - outstanding)}</b>
        </div>
        <div>
          <small>Outstanding</small>
          <b className="mono is-warn">{inr(outstanding)}</b>
        </div>
        <div>
          <small>Open estimates</small>
          <b className="mono">{inr(bills.filter((b) => b.type === 'estimate').reduce((a, b) => a + billTotal(b), 0))}</b>
        </div>
      </div>

      <div className="s4-btabs-row">
        <div className="s4-btabs" role="tablist" aria-label="Bill type">
          {(
            [
              ['all', 'All bills'],
              ['tax', 'Tax invoices'],
              ['supply', 'Bills of supply'],
              ['estimate', 'Estimates'],
            ] as const
          ).map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={tf === k} className={tf === k ? 'is-on' : ''} onClick={() => setTf(k)}>
              {l} <span>{count(k)}</span>
              {tf === k ? <motion.i layoutId="s4-btab-line" className="s4-btab-line" /> : null}
            </button>
          ))}
        </div>
        <div className="s4-bfilters">
          <label className="s4-insearch">
            <Search size={15} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Party, bill no. or GSTIN" />
            {q ? (
              <button type="button" onClick={() => setQ('')} aria-label="Clear">
                <X size={14} />
              </button>
            ) : null}
          </label>
          <div className="s4-seg" role="group" aria-label="Status">
            {(
              [
                ['all', 'Any'],
                ['unpaid', 'Unpaid'],
                ['partial', 'Part'],
                ['paid', 'Paid'],
              ] as const
            ).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={sf === k} className={sf === k ? 'is-on' : ''} onClick={() => setSf(k)}>
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="s4-panes" role="tablist" aria-label="Bill view">
        {(
          [
            ['list', 'List', List],
            ['edit', 'Edit', Pencil],
            ['preview', 'Preview', Eye],
          ] as const
        ).map(([k, l, Icon]) => (
          <button key={k} type="button" role="tab" aria-selected={pane === k} className={pane === k ? 'is-on' : ''} onClick={() => setPane(k)}>
            <Icon size={15} /> {l}
          </button>
        ))}
      </div>

      <div className="s4-bgrid" data-pane={pane}>
        <section className="s4-blist" aria-label="Bills">
          <div className="s4-blist-h">
            <span>Bill / party</span>
            <span className="r">Amount</span>
          </div>
          <ul>
            <AnimatePresence initial={false}>
              {list.map((b) => {
                const st = statusOf(b);
                const on = b.id === bill.id;
                return (
                  <motion.li key={b.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.18 }}>
                    <button
                      type="button"
                      className={`s4-brow${on ? ' is-on' : ''}`}
                      aria-current={on ? 'true' : undefined}
                      onClick={() => {
                        setSel(b.id);
                        setPane('edit');
                      }}>
                      <span className="s4-grow">
                        <b>{b.customer.name}</b>
                        <small className="mono">
                          {b.number} · {formatDate(b.date).replace(/ 2026$/, '')}
                        </small>
                      </span>
                      <span className="s4-brow-r">
                        <b className="mono">{inr(billTotal(b))}</b>
                        <Status tone={st.tone}>{st.label}</Status>
                      </span>
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          {list.length === 0 ? (
            <div className="s4-empty is-sm">
              <FileText size={22} />
              <b>No bills match</b>
              <small>Clear the search or choose another status.</small>
            </div>
          ) : null}
          <button type="button" className="s4-blist-new">
            <Plus size={16} /> New tax invoice <kbd>N</kbd>
          </button>
        </section>

        <Editor bill={bill} update={update} setLine={setLine} />

        <Preview bill={bill} copies={copies} setCopies={setCopies} />
      </div>
    </div>
  );
}

function Editor({ bill, update, setLine }: { bill: Bill; update: (p: Partial<Bill>) => void; setLine: (i: number, p: Partial<BillLine>) => void }) {
  const t = useMemo(() => billTotals(bill, BUSINESS.state), [bill]);
  const taxed = bill.type !== 'supply';
  const st = statusOf(bill);

  return (
    <section className="s4-editor" aria-label="Bill editor">
      <header className="s4-ed-h">
        <div className="s4-grow">
          <span className="s4-ed-kicker">
            <label className="s4-typesel">
              <select value={bill.type} onChange={(e) => update({ type: e.target.value as BillType })} aria-label="Bill type">
                {(['tax', 'supply', 'estimate'] as BillType[]).map((k) => (
                  <option key={k} value={k}>
                    {TYPE_LABEL[k]}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} />
            </label>
            <Status tone={st.tone}>{st.label}</Status>
          </span>
          <h2 className="mono">{bill.number}</h2>
        </div>
        <div className="s4-ed-meta">
          <label>
            <small>Date</small>
            <input type="date" value={bill.date} onChange={(e) => update({ date: e.target.value })} />
          </label>
          <label>
            <small>Place of supply</small>
            <select value={bill.placeOfSupply} onChange={(e) => update({ placeOfSupply: e.target.value, customer: { ...bill.customer, state: e.target.value } })}>
              {STATE_OPTIONS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} · {s.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <div className="s4-party-blk">
        <label className="s4-fld is-wide">
          <small>Bill to</small>
          <input value={bill.customer.name} onChange={(e) => update({ customer: { ...bill.customer, name: e.target.value } })} />
        </label>
        <label className="s4-fld">
          <small>GSTIN</small>
          <input className="mono" value={bill.customer.gstin} placeholder="Unregistered (B2C)" onChange={(e) => update({ customer: { ...bill.customer, gstin: e.target.value.toUpperCase() } })} />
        </label>
        <label className="s4-fld">
          <small>Phone</small>
          <input value={bill.customer.phone} onChange={(e) => update({ customer: { ...bill.customer, phone: e.target.value } })} />
        </label>
        <label className="s4-fld is-wide">
          <small>Address</small>
          <input value={bill.customer.address} onChange={(e) => update({ customer: { ...bill.customer, address: e.target.value } })} />
        </label>
      </div>

      <div className="s4-sheet" role="table" aria-label="Items">
        <div className="s4-sr-row is-head" role="row">
          <span>#</span>
          <span>Item · HSN</span>
          <span className="r">Qty</span>
          <span className="r">Rate</span>
          <span className="r">GST</span>
          <span className="r">Amount</span>
          <span />
        </div>
        <AnimatePresence initial={false}>
          {bill.lines.map((l, i) => (
            <motion.div key={i} role="row" className="s4-sr-row" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2, ease: EASE }}>
              <span className="s4-sr-n">{i + 1}</span>
              <span className="s4-sr-item">
                <input aria-label="Item" value={l.name} onChange={(e) => setLine(i, { name: e.target.value })} />
                <small>
                  HSN {l.hsn || '—'}
                  {l.discount ? <em>{l.discount}% off</em> : null}
                </small>
              </span>
              <span className="s4-sr-qty">
                <input aria-label="Quantity" className="r mono" inputMode="decimal" value={l.qty} onChange={(e) => setLine(i, { qty: Number(e.target.value) || 0 })} />
                <small>{l.unit}</small>
              </span>
              <span>
                <input aria-label="Rate" className="r mono" inputMode="decimal" value={l.rate} onChange={(e) => setLine(i, { rate: Number(e.target.value) || 0 })} />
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
              <span className="r mono s4-sr-amt">{f2(t.lines[i]?.amount ?? 0)}</span>
              <span>
                <button type="button" className="s4-ibtn is-del" aria-label="Remove item" onClick={() => update({ lines: bill.lines.filter((_, j) => j !== i) })}>
                  <Trash2 size={14} />
                </button>
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
        <button
          type="button"
          className="s4-sr-add"
          onClick={() => update({ lines: [...bill.lines, { name: 'Wall socket 16A', hsn: '8536', qty: 10, unit: 'pcs', rate: 64, discount: 0, gstRate: 18 }] })}>
          <Plus size={15} /> Add item <span>Type to search 86 saved items · Enter adds a row</span>
        </button>
      </div>

      <div className="s4-ledger">
        <div className="s4-hsn">
          <span className="s4-h3">HSN summary</span>
          <table>
            <thead>
              <tr>
                <th>HSN</th>
                <th className="r">Taxable</th>
                {t.interState ? <th className="r">IGST</th> : (
                  <>
                    <th className="r">CGST</th>
                    <th className="r">SGST</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {t.byRate.length ? (
                t.byRate.map((r) => (
                  <tr key={`${r.hsn}-${r.rate}`}>
                    <td className="mono">
                      {r.hsn} <small>@{r.rate}%</small>
                    </td>
                    <td className="r mono">{f2(r.taxable)}</td>
                    {t.interState ? (
                      <td className="r mono">{f2(r.igst)}</td>
                    ) : (
                      <>
                        <td className="r mono">{f2(r.cgst)}</td>
                        <td className="r mono">{f2(r.sgst)}</td>
                      </>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="s4-muted">
                    No GST on a bill of supply
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <p className="s4-words">{amountInWords(t.total)}</p>
        </div>
        <dl className="s4-tot">
          <div>
            <dt>Taxable value</dt>
            <dd className="mono">
              <Num value={t.taxable} format={f2} />
            </dd>
          </div>
          {taxed && !t.interState ? (
            <>
              <div>
                <dt>CGST</dt>
                <dd className="mono">
                  <Num value={t.cgst} format={f2} />
                </dd>
              </div>
              <div>
                <dt>SGST</dt>
                <dd className="mono">
                  <Num value={t.sgst} format={f2} />
                </dd>
              </div>
            </>
          ) : taxed ? (
            <div>
              <dt>
                IGST <em className="s4-igst">inter-state</em>
              </dt>
              <dd className="mono">
                <Num value={t.igst} format={f2} />
              </dd>
            </div>
          ) : null}
          <div>
            <dt>Round off</dt>
            <dd className="mono">{f2(t.roundOff)}</dd>
          </div>
          <div className="s4-tot-grand">
            <dt>Total</dt>
            <dd className="mono">
              <Num value={t.total} format={f0} />
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

type PrintState = 'idle' | 'sending' | 'printing' | 'done';

function Preview({ bill, copies, setCopies }: { bill: Bill; copies: string; setCopies: (c: string) => void }) {
  const set = COPY_SETS.find((c) => c.k === copies) ?? COPY_SETS[0];
  const html = useMemo(() => billHtml(bill, BUSINESS, { withQr: true, copies: set.copies, template: 'modern' }), [bill, set]);
  const pages = bill.type === 'estimate' ? 1 : set.copies.length;
  const [ps, setPs] = useState<PrintState>('idle');
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (ps === 'sending') {
      const t = setTimeout(() => setPs('printing'), 600);
      return () => clearTimeout(t);
    }
    if (ps === 'printing') {
      setPage(1);
      const id = setInterval(() => setPage((p) => Math.min(p + 1, pages)), 1100);
      const t = setTimeout(() => setPs('done'), 1100 * pages);
      return () => {
        clearInterval(id);
        clearTimeout(t);
      };
    }
    if (ps === 'done') {
      const t = setTimeout(() => setPs('idle'), 2400);
      return () => clearTimeout(t);
    }
  }, [ps, pages]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <section className="s4-preview" aria-label="Preview and print">
      <div className="s4-pv-h">
        <b>Preview</b>
        <span className="s4-muted">
          A4 · Modern · {pages} {pages === 1 ? 'page' : 'pages'}
        </span>
      </div>
      <div className="s4-pv-paper">
        <BillPreview html={html} />
        {ps === 'printing' ? (
          <motion.span className="s4-pv-scan" key={page} initial={{ top: '0%' }} animate={{ top: '100%' }} transition={{ duration: 1.05, ease: 'linear' }} />
        ) : null}
      </div>

      <div className="s4-printbox">
        {bill.type !== 'estimate' ? (
          <div className="s4-seg is-full" role="group" aria-label="Copies">
            {COPY_SETS.map((c) => (
              <button key={c.k} type="button" aria-pressed={copies === c.k} className={copies === c.k ? 'is-on' : ''} onClick={() => setCopies(c.k)}>
                {c.label}
              </button>
            ))}
          </div>
        ) : null}
        <motion.button type="button" className={`s4-printbtn is-${ps}`} onClick={() => ps === 'idle' && setPs('sending')} whileTap={ps === 'idle' ? { scale: 0.98 } : undefined}>
          <motion.span className="s4-printbtn-fill" animate={{ width: ps === 'printing' ? `${(page / pages) * 100}%` : ps === 'done' ? '100%' : '0%' }} transition={{ duration: ps === 'printing' ? 1.05 : 0.3, ease: 'linear' }} />
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={ps === 'printing' ? `p${page}` : ps} className="s4-printbtn-t" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.15 }}>
              {ps === 'idle' ? (
                <>
                  <Printer size={18} /> Print on Seznik
                  <kbd>Ctrl P</kbd>
                </>
              ) : ps === 'sending' ? (
                'Connecting to A4 HD…'
              ) : ps === 'printing' ? (
                `Printing page ${page} of ${pages}`
              ) : (
                <>
                  <Check size={18} strokeWidth={3} /> Printed {pages} {pages === 1 ? 'page' : 'pages'}
                </>
              )}
            </motion.span>
          </AnimatePresence>
        </motion.button>
        <div className="s4-printalt">
          <button type="button" className="s4-btn" onClick={() => setToast('Opening the system print dialog')}>
            <Printer size={15} /> Print…
          </button>
          <button type="button" className="s4-btn" onClick={() => setToast(`Saved ${bill.number.replace(/\//g, '-')}.pdf`)}>
            <Download size={15} /> Save PDF
          </button>
          <button type="button" className="s4-btn" onClick={() => setToast('Sent to Rohit’s Pixel 8 · printing there')}>
            <Smartphone size={15} /> Send to phone
          </button>
        </div>
      </div>

      <AnimatePresence>
        {toast ? (
          <motion.div className="s4-toast" role="status" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
            <Check size={16} strokeWidth={3} /> {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
