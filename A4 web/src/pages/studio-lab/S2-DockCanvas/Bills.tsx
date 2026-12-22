import { ArrowLeftRight, Download, Minus, PanelLeftClose, PanelLeftOpen, Plus, Printer, Search, Smartphone, ZoomIn, ZoomOut, Cloud } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';

import { billHtml } from '@/lib/bills/bill-html';
import { amountInWords, billTotals, formatDate } from '@/lib/bills/gst';
import type { Bill, BillLine, BillStatus, BillTemplate, BillType } from '@/lib/bills/types';
import { BillPreview } from '~/mcp-app/BillPreview';

import { BILLS, PROFILE, STATES } from './data';
import { Amount, Panel, PrintButton, SOFT, SPRING, inr, useS2, useWindowSize } from './ui';

type TypeFilter = 'all' | BillType;
type StatusFilter = 'all' | BillStatus;
const TYPE_LONG: Record<BillType, string> = { tax: 'Tax invoice', supply: 'Bill of supply', estimate: 'Estimate' };
const DESIGNS: { id: BillTemplate; label: string }[] = [
  { id: 'classic', label: 'Classic' },
  { id: 'modern', label: 'Modern' },
  { id: 'billbook', label: 'Bill book' },
  { id: 'minimal', label: 'Minimal' },
];
const ZOOMS = [0.7, 0.85, 1, 1.2];

function Tabs<T extends string>({ id, value, options, onChange }: { id: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <LayoutGroup id={id}>
      <div className="s2-tabs" role="group">
        {options.map((o) => (
          <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
            {value === o.id ? <motion.span layoutId={`${id}-b`} className="s2-tab-bubble" transition={SPRING} /> : null}
            <span>{o.label}</span>
          </button>
        ))}
      </div>
    </LayoutGroup>
  );
}

const chipFor = (b: Bill) => (b.type === 'estimate' ? 'estimate' : b.status);
const CHIP_TEXT = { paid: 'Paid', unpaid: 'Unpaid', partial: 'Part paid', estimate: 'Estimate' } as const;

export function BillsPage() {
  const { toast, touch } = useS2();
  const win = useWindowSize();
  const mobile = win.w <= 760;
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [listOpen, setListOpen] = useState(true);
  const [type, setType] = useState<TypeFilter>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<Bill>(() => structuredClone(BILLS[0]));
  const [design, setDesign] = useState<BillTemplate>('classic');
  const [zoom, setZoom] = useState(2);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BILLS.filter((b) => (type === 'all' || b.type === type) && (status === 'all' || b.status === status) && (!q || `${b.customer.name} ${b.number}`.toLowerCase().includes(q)));
  }, [type, status, query]);
  const totals = billTotals(draft, PROFILE.state);
  const html = useMemo(() => billHtml(draft, PROFILE, { copies: ['original'], withQr: true, template: design }), [draft, design]);
  const taxed = draft.type !== 'supply';

  const patchLine = (i: number, next: Partial<BillLine>) => setDraft((d) => ({ ...d, lines: d.lines.map((l, j) => (j === i ? { ...l, ...next } : l)) }));
  const open = (b: Bill) => setDraft(structuredClone(b));

  // The page fills the free height between the floating bars; zoom scales it from there.
  const fitH = Math.max(420, win.h - 104 - 118 - 16);
  const pageH = Math.round(fitH * ZOOMS[zoom]);
  const pageW = mobile ? win.w - 32 : Math.round((pageH * 794) / 1123);

  return (
    <>
      <div className="s2-canvas-grid" />

      <motion.div className="s2-float s2-glass s2-topbar" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.05 }}>
        <Tabs id="s2-design" value={design} onChange={setDesign} options={DESIGNS} />
        <span className="s2-zoom">
          <button type="button" className="s2-icon" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0, z - 1))}>
            <ZoomOut size={16} />
          </button>
          <button type="button" className="s2-zoom-val" onClick={() => setZoom(2)} title="Fit to screen">
            {zoom === 2 ? 'Fit' : `${Math.round(ZOOMS[zoom] * 100)}%`}
          </button>
          <button type="button" className="s2-icon" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(ZOOMS.length - 1, z + 1))}>
            <ZoomIn size={16} />
          </button>
        </span>
      </motion.div>

      <div className="s2-mobile-bills" role="group" aria-label="Recent bills">
        {BILLS.slice(0, 6).map((b) => (
          <button key={b.id} type="button" aria-pressed={draft.id === b.id} onClick={() => open(b)}>
            <b>{b.customer.name}</b>
            <small>
              {inr(billTotals(b, PROFILE.state).total)} · {CHIP_TEXT[chipFor(b)]}
            </small>
          </button>
        ))}
      </div>

      <div className={`s2-canvas${listOpen ? '' : ' is-list-closed'}`}>
        <motion.div className="s2-sheet-wrap" key={draft.id} initial={{ opacity: 0, y: 30, rotate: -1.2, scale: 0.97 }} animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }} transition={{ ...SPRING, delay: 0.08 }} style={{ width: pageW }}>
          <div className="s2-sheet-label">
            <span>
              {TYPE_LONG[draft.type]} · {draft.number}
            </span>
            <span>A4 · 210 × 297 mm</span>
          </div>
          {mounted ? <BillPreview html={html} maxWidth={pageW} /> : <div style={{ height: (pageW * 1123) / 794 }} />}
        </motion.div>
      </div>

      <AnimatePresence initial={false}>
        {listOpen ? (
          <Panel key="list" className="s2-float s2-list" delay={0.08} exit={{ opacity: 0, x: -24, scale: 0.98 }}>
            <div className="s2-list-h">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h2 style={{ fontSize: 18, fontWeight: 650, letterSpacing: '-0.02em' }}>Bills</h2>
                <span className="s2-muted" style={{ fontSize: 13 }}>
                  FY 25-26
                </span>
                <span style={{ marginLeft: 'auto', display: 'flex', gap: 2 }}>
                  <button type="button" className="s2-icon" aria-label="New bill" onClick={() => open({ ...BILLS[0], id: 'new', number: 'GHS/25-26/144', lines: [], customer: { name: 'New customer', phone: '', gstin: '', address: '', state: '08' } })}>
                    <Plus size={18} />
                  </button>
                  <button type="button" className="s2-icon" aria-label="Hide the list" onClick={() => setListOpen(false)}>
                    <PanelLeftClose size={17} />
                  </button>
                </span>
              </div>
              <Tabs
                id="s2-type"
                value={type}
                onChange={setType}
                options={[
                  { id: 'all', label: 'All' },
                  { id: 'tax', label: 'Invoice' },
                  { id: 'supply', label: 'Supply' },
                  { id: 'estimate', label: 'Estimate' },
                ]}
              />
              <label className="s2-search">
                <Search size={15} />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search customer or number" aria-label="Search bills" />
              </label>
              <div className="s2-status-row" role="group" aria-label="Status">
                {(['all', 'unpaid', 'partial', 'paid'] as StatusFilter[]).map((s) => (
                  <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)}>
                    {s === 'all' ? 'All' : s === 'partial' ? 'Part paid' : s[0].toUpperCase() + s.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div className="s2-list-scroll">
              <AnimatePresence initial={false} mode="popLayout">
                {list.map((b, i) => (
                  <motion.button
                    key={b.id}
                    layout
                    type="button"
                    className={`s2-bill${draft.id === b.id ? ' is-on' : ''}`}
                    onClick={() => open(b)}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ ...SPRING, delay: 0.1 + i * 0.025 }}>
                    <b>{b.customer.name}</b>
                    <strong>{inr(billTotals(b, PROFILE.state).total)}</strong>
                    <small>
                      {b.number.replace('/25-26/', ' · ')} · {formatDate(b.date).replace(/ \d{4}$/, '')}
                    </small>
                    <span className={`s2-chip is-${chipFor(b)}`}>{CHIP_TEXT[chipFor(b)]}</span>
                  </motion.button>
                ))}
              </AnimatePresence>
              {list.length === 0 ? (
                <p className="s2-muted" style={{ textAlign: 'center', padding: '40px 10px' }}>
                  No bills match these filters.
                </p>
              ) : null}
            </div>
            <div className="s2-list-foot">
              <span>{list.length} bills</span>
              <span>
                <b>{inr(list.reduce((s, b) => s + billTotals(b, PROFILE.state).total, 0))}</b>
              </span>
            </div>
          </Panel>
        ) : (
          <motion.button key="tab" type="button" className="s2-float s2-glass s2-list-tab" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={SPRING} onClick={() => setListOpen(true)}>
            <PanelLeftOpen size={17} /> Bills · {BILLS.length}
          </motion.button>
        )}
      </AnimatePresence>

      <Panel className="s2-float s2-editor" delay={0.12}>
        <div className="s2-ed-h">
          <div className="s2-ed-h-top">
            <h2>{draft.number}</h2>
            <span className={`s2-chip is-${chipFor(draft)}`}>
              <i /> {CHIP_TEXT[chipFor(draft)]}
            </span>
          </div>
          <small>
            <Cloud size={13} /> Saved and synced · {formatDate(draft.date)}
          </small>
        </div>

        <div className="s2-ed-scroll">
          <div className="s2-ed-sec">
            <div className="s2-two">
              <label className="s2-field">
                <span>Type</span>
                <select className="s2-input" value={draft.type} onChange={(e) => setDraft((d) => ({ ...d, type: e.target.value as BillType }))}>
                  {(['tax', 'supply', 'estimate'] as BillType[]).map((t) => (
                    <option key={t} value={t}>
                      {TYPE_LONG[t]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="s2-field">
                <span>Date</span>
                <input className="s2-input" type="date" value={draft.date} onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))} />
              </label>
            </div>
          </div>

          <div className="s2-ed-sec">
            <h3>Customer</h3>
            <div className="s2-cust">
              <span className="s2-cust-av">{draft.customer.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
              <span style={{ minWidth: 0 }}>
                <b>{draft.customer.name}</b>
                <small>{draft.customer.gstin || 'No GSTIN · unregistered'}</small>
              </span>
            </div>
            <label className="s2-field">
              <span>Place of supply</span>
              <select className="s2-input" value={draft.customer.state} onChange={(e) => setDraft((d) => ({ ...d, customer: { ...d.customer, state: e.target.value }, placeOfSupply: e.target.value }))}>
                {Object.entries(STATES).map(([code, name]) => (
                  <option key={code} value={code}>
                    {name} ({code})
                  </option>
                ))}
              </select>
            </label>
            {taxed ? (
              <div className={`s2-taxnote${totals.interState ? ' is-inter' : ''}`}>
                <ArrowLeftRight size={14} /> {totals.interState ? `Inter-state supply · IGST applies` : 'Within Rajasthan · CGST + SGST'}
              </div>
            ) : (
              <div className="s2-taxnote">Bill of supply · no GST charged</div>
            )}
          </div>

          <div className="s2-ed-sec">
            <h3>
              Items <span className="s2-right s2-muted">{draft.lines.length}</span>
            </h3>
            <AnimatePresence initial={false}>
              {draft.lines.map((line, i) => (
                <motion.div key={`${draft.id}-${i}`} className="s2-item" layout initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={SPRING}>
                  <span className="s2-item-name">
                    <b>{line.name}</b>
                    <small>
                      HSN {line.hsn} · {line.unit}
                    </small>
                  </span>
                  <span className="s2-item-amt">{inr(totals.lines[i]?.amount ?? 0, 2)}</span>
                  <div className="s2-item-ctrl">
                    <span className="s2-step">
                      <button type="button" aria-label="One less" onClick={() => (line.qty <= 1 ? setDraft((d) => ({ ...d, lines: d.lines.filter((_, j) => j !== i) })) : patchLine(i, { qty: line.qty - 1 }))}>
                        <Minus size={14} />
                      </button>
                      <motion.span key={line.qty} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={SOFT}>
                        {line.qty}
                      </motion.span>
                      <button type="button" aria-label="One more" onClick={() => patchLine(i, { qty: line.qty + 1 })}>
                        <Plus size={14} />
                      </button>
                    </span>
                    <span className="s2-x">× {inr(line.rate)}</span>
                    <select className="s2-input" value={line.gstRate} disabled={!taxed} aria-label="GST rate" onChange={(e) => patchLine(i, { gstRate: Number(e.target.value) })}>
                      {[0, 5, 18, 40].map((r) => (
                        <option key={r} value={r}>
                          GST {r}%
                        </option>
                      ))}
                    </select>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            <button type="button" className="s2-add" onClick={() => setDraft((d) => ({ ...d, lines: [...d.lines, { name: 'Gate valve ¾"', hsn: '8481', qty: 2, unit: 'pcs', rate: 320, discount: 0, gstRate: 18 }] }))}>
              <Plus size={16} /> Add an item
            </button>
          </div>

          <div className="s2-ed-sec">
            <div className="s2-sum">
              <div className="s2-sum-row">
                <span>Taxable value</span>
                <Amount value={totals.taxable} />
              </div>
              {taxed && !totals.interState ? (
                <>
                  <div className="s2-sum-row">
                    <span>CGST</span>
                    <Amount value={totals.cgst} />
                  </div>
                  <div className="s2-sum-row">
                    <span>SGST</span>
                    <Amount value={totals.sgst} />
                  </div>
                </>
              ) : null}
              {taxed && totals.interState ? (
                <div className="s2-sum-row">
                  <span>IGST</span>
                  <Amount value={totals.igst} />
                </div>
              ) : null}
              <div className="s2-total">
                <span>Total</span>
                <strong>
                  <Amount value={totals.total} decimals={0} />
                </strong>
              </div>
              <div className="s2-words">{amountInWords(totals.total)}</div>
            </div>
            <Tabs
              id="s2-paid"
              value={draft.status}
              onChange={(s) => {
                setDraft((d) => ({ ...d, status: s }));
                touch();
              }}
              options={[
                { id: 'unpaid', label: 'Unpaid' },
                { id: 'partial', label: 'Part paid' },
                { id: 'paid', label: 'Paid' },
              ]}
            />
          </div>
        </div>

        <div className="s2-ed-foot">
          <div className="s2-foot-total">
            <span>
              <small>{taxed ? (totals.interState ? 'Total incl. IGST' : 'Total incl. CGST + SGST') : 'Total, no GST'}</small>
              <span className="s2-muted">
                {draft.lines.length} items · {totals.qty} units
              </span>
            </span>
            <strong>
              <Amount value={totals.total} decimals={0} />
            </strong>
          </div>
          <PrintButton onDone={() => toast(`${draft.number} printed on A4 Lite`)} />
          <div className="s2-foot-row">
            <button type="button" className="s2-btn" onClick={() => toast('Opening the print dialog…')}>
              <Printer size={15} /> Print…
            </button>
            <button type="button" className="s2-btn" onClick={() => toast(`Saved ${draft.number}.pdf`)}>
              <Download size={15} /> PDF
            </button>
            <button type="button" className="s2-btn" onClick={() => toast('Sent to Pixel 8 · prints on A4 Lite')}>
              <Smartphone size={15} /> Phone
            </button>
          </div>
        </div>
      </Panel>

    </>
  );
}
