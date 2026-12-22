import { ArrowLeftRight, Check, Copy, Download, Ellipsis, FileText, Package, Plus, Printer, Search, Smartphone, Trash2, User, Cloud } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';

import { BILL_TEMPLATES, billHtml, type CopyLabel } from '@/lib/bills/bill-html';
import { amountInWords, billTotals, formatDate } from '@/lib/bills/gst';
import type { Bill, BillLine, BillStatus, BillTemplate, BillType } from '@/lib/bills/types';
import { BillPreview } from '~/mcp-app/BillPreview';

import { BILLS, PROFILE, STATES } from './data';
import { Amount, EASE, Kbd, PrintButton, StatusPill, inr, useMounted, useS1 } from './ui';

type TypeFilter = 'all' | BillType;
type StatusFilter = 'all' | BillStatus;

const TYPE_TABS: { id: TypeFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'tax', label: 'Invoice' },
  { id: 'supply', label: 'Supply' },
  { id: 'estimate', label: 'Estimate' },
];
const TYPE_LONG: Record<BillType, string> = { tax: 'Tax invoice', supply: 'Bill of supply', estimate: 'Estimate' };
const RATES = [0, 5, 18, 40];
const COPIES: Record<string, CopyLabel[]> = { '1': ['original'], '2': ['original', 'duplicate'], '3': ['original', 'duplicate', 'triplicate'] };

function Seg<T extends string>({ id, value, options, onChange }: { id: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <LayoutGroup id={id}>
      <div className="s1-seg" role="group">
        {options.map((o) => (
          <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
            {value === o.id ? <motion.span layoutId={`${id}-b`} className="s1-seg-bubble" transition={{ type: 'spring', stiffness: 500, damping: 38 }} /> : null}
            <span>{o.label}</span>
          </button>
        ))}
      </div>
    </LayoutGroup>
  );
}

export function BillsPage() {
  const { toast, touch } = useS1();
  const mounted = useMounted();
  const [type, setType] = useState<TypeFilter>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('b143');
  const [draft, setDraft] = useState<Bill>(() => structuredClone(BILLS[0]));
  const [template, setTemplate] = useState<BillTemplate>('classic');
  const [copies, setCopies] = useState('1');
  const [mTab, setMTab] = useState<'list' | 'edit' | 'preview'>('edit');

  const open = (bill: Bill) => {
    setSelected(bill.id);
    setDraft(structuredClone(bill));
    setMTab('edit');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
      }
      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        addLine();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BILLS.filter((b) => (type === 'all' || b.type === type) && (status === 'all' || b.status === status) && (!q || `${b.customer.name} ${b.number}`.toLowerCase().includes(q)));
  }, [type, status, query]);

  const totals = billTotals(draft, PROFILE.state);
  const html = useMemo(() => billHtml(draft, PROFILE, { copies: COPIES[copies], withQr: true, template }), [draft, copies, template]);
  const listTotal = list.reduce((sum, b) => sum + billTotals(b, PROFILE.state).total, 0);

  const patchLine = (i: number, next: Partial<BillLine>) => setDraft((d) => ({ ...d, lines: d.lines.map((l, j) => (j === i ? { ...l, ...next } : l)) }));
  const addLine = () => setDraft((d) => ({ ...d, lines: [...d.lines, { name: 'Gate valve ¾"', hsn: '8481', qty: 1, unit: 'pcs', rate: 320, discount: 0, gstRate: 18 }] }));
  const removeLine = (i: number) => setDraft((d) => ({ ...d, lines: d.lines.filter((_, j) => j !== i) }));
  const setState = (code: string) => setDraft((d) => ({ ...d, customer: { ...d.customer, state: code }, placeOfSupply: code }));
  function save() {
    touch();
    toast(`${draft.number} saved · syncing to your devices`);
  }

  const taxed = draft.type !== 'supply';
  const intra = !totals.interState;

  return (
    <>
      <div className="s1-mobile-tabs">
        <Seg
          id="s1-mtabs"
          value={mTab}
          onChange={setMTab}
          options={[
            { id: 'list', label: `Bills · ${BILLS.length}` },
            { id: 'edit', label: 'Edit' },
            { id: 'preview', label: 'Preview' },
          ]}
        />
      </div>
      <div className="s1-bills">
        {/* ---------------------------------------------------------- list */}
        <section className={`s1-pane s1-list-pane${mTab === 'list' ? ' is-m-on' : ''}`} aria-label="Bills">
          <div className="s1-pane-h">
            <div className="s1-pane-title">
              <h1>Bills</h1>
              <span className="s1-muted">FY 2025-26</span>
              <div className="s1-right">
                <button type="button" className="s1-btn is-sm is-primary" onClick={() => open({ ...BILLS[0], id: 'new', number: 'GHS/25-26/144', lines: [], customer: { name: '', phone: '', gstin: '', address: '', state: '08' }, status: 'unpaid' })}>
                  <Plus size={14} /> New
                </button>
              </div>
            </div>
            <Seg id="s1-btype" value={type} onChange={setType} options={TYPE_TABS} />
            <label className="s1-find">
              <Search size={14} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Customer or bill number" aria-label="Search bills" />
            </label>
            <div className="s1-chips" role="group" aria-label="Status">
              {(['all', 'unpaid', 'partial', 'paid'] as StatusFilter[]).map((s) => (
                <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)}>
                  {s === 'all' ? 'All' : s === 'partial' ? 'Part paid' : s[0].toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="s1-pane-scroll">
            <AnimatePresence initial={false} mode="popLayout">
              {list.map((b, i) => {
                const t = billTotals(b, PROFILE.state);
                return (
                  <motion.button
                    layout="position"
                    key={b.id}
                    type="button"
                    className={`s1-bitem${selected === b.id ? ' is-on' : ''}`}
                    onClick={() => open(b)}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.22, delay: i * 0.02, ease: EASE }}>
                    <b>{b.customer.name}</b>
                    <strong>{inr(t.total)}</strong>
                    <small>
                      {b.number} · {formatDate(b.date).replace(/ \d{4}$/, '')}
                    </small>
                    <StatusPill status={b.type === 'estimate' ? 'estimate' : b.status} />
                  </motion.button>
                );
              })}
            </AnimatePresence>
            {list.length === 0 ? (
              <div className="s1-empty" style={{ margin: 14, padding: '36px 16px' }}>
                <span className="s1-empty-ic">
                  <FileText size={18} />
                </span>
                <b>No bills match</b>
                <span>Change the filters or search for another name.</span>
              </div>
            ) : null}
          </div>
          <div className="s1-list-foot">
            <span>{list.length} bills</span>
            <span>
              Total <b>{inr(listTotal)}</b>
            </span>
          </div>
        </section>

        {/* -------------------------------------------------------- editor */}
        <section className={`s1-pane s1-editor${mTab === 'edit' ? ' is-m-on' : ''}`} aria-label="Bill editor">
          <div className="s1-ed-h">
            <h2>{draft.number}</h2>
            <StatusPill status={draft.type === 'estimate' ? 'estimate' : draft.status} />
            <span className="s1-saved">
              <Cloud size={13} /> Synced
            </span>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
              <button type="button" className="s1-icon-btn" aria-label="Duplicate" title="Duplicate">
                <Copy size={15} />
              </button>
              <button type="button" className="s1-icon-btn" aria-label="More" title="More">
                <Ellipsis size={15} />
              </button>
              <button type="button" className="s1-btn is-sm" onClick={save}>
                <Check size={14} /> Save <span className="s1-hide-m"><Kbd>Ctrl S</Kbd></span>
              </button>
            </div>
          </div>
          <div className="s1-pane-scroll">
            <div className="s1-ed-body">
              <div className="s1-block">
                <div className="s1-block-b" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
                  <div className="s1-grid3">
                    <label className="s1-field">
                      <span>Type</span>
                      <select className="s1-input" value={draft.type} onChange={(e) => setDraft((d) => ({ ...d, type: e.target.value as BillType }))}>
                        {(['tax', 'supply', 'estimate'] as BillType[]).map((t) => (
                          <option key={t} value={t}>
                            {TYPE_LONG[t]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="s1-field">
                      <span>Bill number</span>
                      <input className="s1-input is-mono" value={draft.number} onChange={(e) => setDraft((d) => ({ ...d, number: e.target.value }))} />
                    </label>
                    <label className="s1-field">
                      <span>Date</span>
                      <input className="s1-input is-mono" type="date" value={draft.date} onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))} />
                    </label>
                  </div>
                </div>
              </div>

              <div className="s1-block">
                <div className="s1-block-h">
                  <User size={14} /> Customer
                  <span className="s1-right">
                    {taxed ? (
                      <span className={`s1-tax-kind${intra ? ' is-intra' : ''}`}>
                        <ArrowLeftRight size={11} /> {intra ? 'Within Rajasthan · CGST + SGST' : `Inter-state · IGST`}
                      </span>
                    ) : (
                      <span className="s1-tax-kind is-intra">No GST · bill of supply</span>
                    )}
                  </span>
                </div>
                <div className="s1-block-b">
                  <div className="s1-grid2">
                    <label className="s1-field">
                      <span>Name</span>
                      <input className="s1-input" value={draft.customer.name} placeholder="Customer or business" onChange={(e) => setDraft((d) => ({ ...d, customer: { ...d.customer, name: e.target.value } }))} />
                    </label>
                    <label className="s1-field">
                      <span>GSTIN</span>
                      <input className="s1-input is-mono" value={draft.customer.gstin} placeholder="Optional" onChange={(e) => setDraft((d) => ({ ...d, customer: { ...d.customer, gstin: e.target.value.toUpperCase() } }))} />
                    </label>
                    <label className="s1-field">
                      <span>Phone</span>
                      <input className="s1-input is-mono" value={draft.customer.phone} onChange={(e) => setDraft((d) => ({ ...d, customer: { ...d.customer, phone: e.target.value } }))} />
                    </label>
                    <label className="s1-field">
                      <span>Place of supply</span>
                      <select className="s1-input" value={draft.customer.state} onChange={(e) => setState(e.target.value)}>
                        {Object.entries(STATES).map(([code, name]) => (
                          <option key={code} value={code}>
                            {code} · {name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              </div>

              <div className="s1-block">
                <div className="s1-block-h" style={{ paddingBottom: 8 }}>
                  <Package size={14} /> Items
                  <span className="s1-right s1-muted" style={{ fontWeight: 500 }}>
                    {draft.lines.length} items · {totals.qty} units
                  </span>
                </div>
                <div className="s1-lines">
                  <div className="s1-lines-head">
                    <span>#</span>
                    <span>Item · HSN</span>
                    <span>Qty</span>
                    <span>Rate ₹</span>
                    <span>GST</span>
                    <span>Amount</span>
                    <span />
                  </div>
                  <AnimatePresence initial={false}>
                    {draft.lines.map((line, i) => (
                      <motion.div key={`${draft.id}-${i}`} className="s1-line" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2, ease: EASE }}>
                        <span className="s1-line-n">{i + 1}</span>
                        <span className="s1-line-name">
                          <b title={line.name}>{line.name}</b>
                          <small>
                            HSN {line.hsn} · {line.unit}
                          </small>
                        </span>
                        <label className="s1-cell"><i>Qty</i><input className="s1-input" type="number" min={0} value={line.qty} aria-label={`Quantity of ${line.name}`} onChange={(e) => patchLine(i, { qty: Number(e.target.value) || 0 })} /></label>
                        <label className="s1-cell"><i>Rate ₹</i><input className="s1-input" type="number" min={0} value={line.rate} aria-label={`Rate of ${line.name}`} onChange={(e) => patchLine(i, { rate: Number(e.target.value) || 0 })} /></label>
                        <label className="s1-cell"><i>GST</i><select className="s1-input" value={line.gstRate} aria-label={`GST rate of ${line.name}`} disabled={!taxed} onChange={(e) => patchLine(i, { gstRate: Number(e.target.value) })}>
                          {RATES.map((r) => (
                            <option key={r} value={r}>
                              {r}%
                            </option>
                          ))}
                        </select></label>
                        <span className="s1-line-amt">{inr(totals.lines[i]?.amount ?? 0, 2)}</span>
                        <button type="button" className="s1-line-x" aria-label={`Remove ${line.name}`} onClick={() => removeLine(i)}>
                          <Trash2 size={13} />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
                <button type="button" className="s1-add-line" onClick={addLine}>
                  <Plus size={14} /> Add item from your products
                  <span className="s1-hide-m" style={{ marginLeft: 'auto' }}>
                    <Kbd>Alt N</Kbd>
                  </span>
                </button>
              </div>

              <div className="s1-block">
                <div className="s1-totals">
                  <div className="s1-trow">
                    <span>Taxable value</span>
                    <Amount value={totals.taxable} />
                  </div>
                  {taxed && intra ? (
                    <>
                      <div className="s1-trow">
                        <span>CGST</span>
                        <Amount value={totals.cgst} />
                      </div>
                      <div className="s1-trow">
                        <span>SGST</span>
                        <Amount value={totals.sgst} />
                      </div>
                    </>
                  ) : null}
                  {taxed && !intra ? (
                    <div className="s1-trow">
                      <span>IGST</span>
                      <Amount value={totals.igst} />
                    </div>
                  ) : null}
                  <div className="s1-trow">
                    <span>Round off</span>
                    <Amount value={totals.roundOff} />
                  </div>
                  <div className="s1-trow is-total">
                    <span>
                      Total <small>{draft.type === 'estimate' ? 'estimate' : 'payable'}</small>
                    </span>
                    <Amount value={totals.total} decimals={0} />
                  </div>
                  <div className="s1-words">{amountInWords(totals.total)}</div>
                </div>
              </div>

              <div className="s1-block">
                <div className="s1-block-b">
                  <div className="s1-grid2 s1-pay" style={{ alignItems: 'end' }}>
                    <div className="s1-field">
                      <span>Payment</span>
                      <Seg
                        id="s1-paid"
                        value={draft.status}
                        onChange={(s) => setDraft((d) => ({ ...d, status: s }))}
                        options={[
                          { id: 'unpaid', label: 'Unpaid' },
                          { id: 'partial', label: 'Part paid' },
                          { id: 'paid', label: 'Paid' },
                        ]}
                      />
                    </div>
                    <div className="s1-hint">
                      <Check size={14} /> UPI QR for <b>{inr(totals.total)}</b> prints on the bill
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="s1-ed-mbar">
            <span>
              <small>Total</small>
              <b>
                <Amount value={totals.total} decimals={0} />
              </b>
            </span>
            <button type="button" className="s1-btn is-sm" onClick={() => setMTab('preview')}>
              Preview
            </button>
            <PrintButton compact pages={1} onDone={() => toast(`${draft.number} printed on A4 HD`)} />
          </div>
        </section>

        {/* ------------------------------------------------------- preview */}
        <section className={`s1-pane s1-preview${mTab === 'preview' ? ' is-m-on' : ''}`} aria-label="A4 preview">
          <div className="s1-pv-h">
            <b>Preview</b>
            <span className="s1-muted">A4 · {copies === '1' ? '1 page' : `${copies} pages`}</span>
            <div className="s1-right">
              <select className="s1-input" value={template} onChange={(e) => setTemplate(e.target.value as BillTemplate)} aria-label="Design">
                {BILL_TEMPLATES.map((t) => (
                  <option key={t} value={t}>
                    {t[0].toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </select>
              <select className="s1-input" value={copies} onChange={(e) => setCopies(e.target.value)} aria-label="Copies" disabled={draft.type === 'estimate'}>
                <option value="1">Original</option>
                <option value="2">+ Duplicate</option>
                <option value="3">+ Triplicate</option>
              </select>
            </div>
          </div>
          <div className="s1-pv-stage">
            <div className="s1-pv-page">{mounted ? <BillPreview html={html} maxWidth={500} /> : null}</div>
          </div>
          <div className="s1-pv-actions">
            <PrintButton pages={draft.type === 'estimate' ? 1 : Number(copies)} onDone={() => toast(`${draft.number} printed on A4 HD`)} />
            <div className="s1-pv-row">
              <button type="button" className="s1-btn is-sm" onClick={() => toast('Opening the print dialog…')}>
                <Printer size={14} /> Print…
              </button>
              <button type="button" className="s1-btn is-sm" onClick={() => toast(`Saved ${draft.number}.pdf`)}>
                <Download size={14} /> PDF
              </button>
              <button type="button" className="s1-btn is-sm" onClick={() => toast('Sent to Pixel 8 · it will print on A4 Lite')}>
                <Smartphone size={14} /> To phone
              </button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
