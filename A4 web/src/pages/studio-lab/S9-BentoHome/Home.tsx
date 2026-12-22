import {
  ArrowRight,
  ArrowUp,
  BatteryMedium,
  Bluetooth,
  Briefcase,
  Calculator,
  Check,
  CircleDot,
  CircleHelp,
  Clock,
  Cloud,
  Copy,
  CreditCard,
  FileLock,
  FileText,
  Gift,
  House,
  Laptop,
  Laugh,
  Minus,
  Navigation,
  Palette,
  Pencil,
  Plus,
  Printer,
  QrCode,
  Receipt,
  RotateCcw,
  ScanLine,
  School,
  Search,
  Smartphone,
  Sparkles,
  Star,
  Store,
  Tags,
  Trophy,
  Wallet,
  Atom,
  Layers,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

import type { StudioPage } from '../types';
import { DEVICES, PRINTER, RECENT, STORAGE, USER, WEEK, inr } from './data';
import { EASE, Num, Ring, Thumb, Tile, TileHead, grid } from './kit';

type Nav = (p: StudioPage) => void;

export function Home({ onNavigate }: { onNavigate: Nav }) {
  return (
    <motion.div className="s9-bento s9-home" variants={grid} initial="hidden" animate="show">
      <Hello onNavigate={onNavigate} />
      <PrinterTile />
      <Sales />
      <QuickBill onNavigate={onNavigate} />
      <Sync />
      <Recent />
      <Assistant />
      <Storage onNavigate={onNavigate} />
      <Business onNavigate={onNavigate} />
      <Kids />
      <Study />
    </motion.div>
  );
}

/* ------------------------------------------------------------- hello */

function Hello({ onNavigate }: { onNavigate: Nav }) {
  const actions = [
    { label: 'New GST bill', icon: Receipt, tone: 'peach', go: 'bills' as StudioPage },
    { label: 'Print a PDF', icon: FileText, tone: 'mint' },
    { label: 'Scan & sign', icon: ScanLine, tone: 'sky' },
    { label: 'Price tags', icon: Tags, tone: 'sun' },
    { label: 'All tools', icon: Layers, tone: 'lilac', go: 'create' as StudioPage },
  ];
  return (
    <Tile area="hello" className="s9-hello">
      <div className="s9-hello-text">
        <small>Tuesday, 22 December</small>
        <h1>Good afternoon, {USER.first}</h1>
        <p>
          Printer ready with 36 sheets. <b>3 bills</b> are waiting to be paid.
        </p>
      </div>
      <div className="s9-qa">
        {actions.map((a) => (
          <motion.button key={a.label} type="button" className="s9-qa-btn" onClick={() => a.go && onNavigate(a.go)} whileHover={{ y: -3 }} whileTap={{ scale: 0.96 }}>
            <span className={`s9-qa-icon s9-ic-${a.tone}`}>
              <a.icon size={20} />
            </span>
            {a.label}
          </motion.button>
        ))}
      </div>
    </Tile>
  );
}

/* ------------------------------------------------------------- printer */

function PrinterTile() {
  const reduce = useReducedMotion();
  const [run, setRun] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sheets, setSheets] = useState(36);
  useEffect(() => {
    if (!run) return;
    setBusy(true);
    const t = setTimeout(() => {
      setBusy(false);
      setSheets((s) => s - 1);
    }, reduce ? 200 : 2300);
    return () => clearTimeout(t);
  }, [run, reduce]);

  return (
    <Tile area="printer" tone="mint" className="s9-printer">
      <TileHead
        icon={<Printer size={17} />}
        title="Printer"
        sub={`${PRINTER.name} · ${PRINTER.serial}`}
        right={<span className={`s9-badge ${busy ? 's9-badge-amber' : 's9-badge-green'}`}>{busy ? 'Printing…' : 'Ready'}</span>}
      />
      <div className="s9-pr-stage" aria-hidden>
        <div className="s9-pr-out">
          <motion.div
            key={run}
            className="s9-pr-paper"
            initial={reduce ? { y: '6%' } : { y: '100%' }}
            animate={{ y: '6%' }}
            transition={{ duration: run ? 2.1 : 1.4, ease: run ? 'linear' : EASE, delay: run ? 0.1 : 0.4 }}>
            <span className="s9-pr-h" />
            <span />
            <span />
            <span className="s9-pr-short" />
            <span />
            <span className="s9-pr-short" />
            <span className="s9-pr-box" />
          </motion.div>
        </div>
        <div className="s9-pr-body">
          <span className="s9-pr-slot" />
          <span className={`s9-pr-led${busy ? ' is-busy' : ''}`} />
          <span className="s9-pr-name">SEZNIK A4</span>
        </div>
      </div>
      <dl className="s9-pr-stats">
        <div>
          <dt>
            <BatteryMedium size={15} /> Battery
          </dt>
          <dd>
            {PRINTER.battery}%
            <span className="s9-meter">
              <motion.i initial={{ width: 0 }} animate={{ width: `${PRINTER.battery}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.3 }} />
            </span>
          </dd>
        </div>
        <div>
          <dt>
            <FileText size={15} /> Paper
          </dt>
          <dd>
            <Num value={sheets} format={(n) => `${Math.round(n)} sheets`} />
          </dd>
        </div>
        <div>
          <dt>
            <Bluetooth size={15} /> Link
          </dt>
          <dd>Bluetooth</dd>
        </div>
      </dl>
      <div className="s9-row">
        <motion.button type="button" className="s9-btn s9-btn-dark" whileTap={{ scale: 0.97 }} onClick={() => setRun((r) => r + 1)} disabled={busy}>
          <Printer size={16} /> {busy ? 'Feeding paper…' : 'Test print'}
        </motion.button>
        <button type="button" className="s9-btn s9-btn-ghost">
          Darkness 7
        </button>
      </div>
    </Tile>
  );
}

/* ------------------------------------------------------------- sales */

function Sales() {
  const max = Math.max(...WEEK.map((w) => w.v));
  return (
    <Tile area="sales" className="s9-sales">
      <TileHead icon={<Wallet size={17} />} title="Today’s sales" sub="12 bills · from GST bills" />
      <div className="s9-sales-big">
        <Num value={18450} format={(n) => inr(Math.round(n))} />
        <span className="s9-delta">
          <ArrowUp size={13} /> 9% on last Tuesday
        </span>
      </div>
      <div className="s9-bars" role="img" aria-label="Sales this week: Tuesday ₹14,200, Wednesday ₹9,800, Thursday ₹16,750, Friday ₹21,300, Saturday ₹26,900, Sunday ₹7,400, today ₹18,450">
        {WEEK.map((w, i) => (
          <div key={w.d} className={`s9-bar${i === WEEK.length - 1 ? ' is-today' : ''}`} data-tip={`${w.d} · ${inr(w.v)}`}>
            <motion.i initial={{ height: 0 }} animate={{ height: `${(w.v / max) * 100}%` }} transition={{ duration: 0.7, ease: EASE, delay: 0.2 + i * 0.05 }} />
            <span>{w.d === 'Today' ? 'Tod' : w.d.slice(0, 1)}</span>
          </div>
        ))}
      </div>
      <p className="s9-foot">
        <span className="s9-dot s9-dot-amber" /> {inr(23314)} unpaid on 3 bills
      </p>
    </Tile>
  );
}

/* ------------------------------------------------------------- quick bill */

const RATES = [0, 5, 18, 40];
const FREQ = [
  { name: 'LED bulb 9W, cool day light', rate: 95, gst: 18 },
  { name: 'Extension board, 4 socket', rate: 349, gst: 18 },
  { name: 'Ceiling fan 1200 mm', rate: 1890, gst: 18 },
  { name: 'Insulation tape, 10 m', rate: 25, gst: 18 },
];

function QuickBill({ onNavigate }: { onNavigate: Nav }) {
  const [customer, setCustomer] = useState('Walk-in customer');
  const [item, setItem] = useState('LED bulb 9W, cool day light');
  const [qty, setQty] = useState(6);
  const [rate, setRate] = useState(95);
  const [gst, setGst] = useState(18);
  const [state, setState] = useState<'idle' | 'printing' | 'done'>('idle');
  const taxable = qty * rate;
  const tax = (taxable * gst) / 100;
  const total = taxable + tax;

  useEffect(() => {
    if (state === 'idle') return;
    const t = setTimeout(() => setState(state === 'printing' ? 'done' : 'idle'), state === 'printing' ? 1600 : 1800);
    return () => clearTimeout(t);
  }, [state]);

  return (
    <Tile area="qbill" className="s9-qbill">
      <TileHead icon={<Receipt size={17} />} title="Quick bill" sub="Tax invoice ST/26-27/149 · CGST + SGST" right={<button type="button" className="s9-link" onClick={() => onNavigate('bills')}>Full editor <ArrowRight size={14} /></button>} />
      <div className="s9-form">
        <label className="s9-field s9-span2">
          <span>Customer</span>
          <input value={customer} onChange={(e) => setCustomer(e.target.value)} />
        </label>
        <label className="s9-field s9-span2">
          <span>Item</span>
          <input value={item} onChange={(e) => setItem(e.target.value)} />
        </label>
        <div className="s9-field">
          <span>Qty</span>
          <div className="s9-stepper">
            <button type="button" aria-label="One less" onClick={() => setQty((q) => Math.max(1, q - 1))}>
              <Minus size={15} />
            </button>
            <input inputMode="numeric" value={qty} onChange={(e) => setQty(Math.max(0, Number(e.target.value.replace(/\D/g, '')) || 0))} aria-label="Quantity" />
            <button type="button" aria-label="One more" onClick={() => setQty((q) => q + 1)}>
              <Plus size={15} />
            </button>
          </div>
        </div>
        <label className="s9-field">
          <span>Rate (₹)</span>
          <input inputMode="decimal" value={rate} onChange={(e) => setRate(Number(e.target.value.replace(/[^\d.]/g, '')) || 0)} />
        </label>
        <div className="s9-field s9-span2">
          <span>GST</span>
          <div className="s9-seg" role="group" aria-label="GST rate">
            {RATES.map((r) => (
              <button key={r} type="button" aria-pressed={gst === r} className={gst === r ? 'is-on' : ''} onClick={() => setGst(r)}>
                {gst === r ? <motion.span layoutId="s9-qb-gst" className="s9-seg-bubble" transition={{ type: 'spring', stiffness: 500, damping: 38 }} /> : null}
                <span>{r}%</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="s9-freq">
        <span>Your usual items</span>
        <div>
          {FREQ.map((f) => (
            <button
              key={f.name}
              type="button"
              className={item === f.name ? 'is-on' : ''}
              onClick={() => {
                setItem(f.name);
                setRate(f.rate);
                setGst(f.gst);
              }}>
              {f.name.split(",")[0]} <b>{inr(f.rate)}</b>
            </button>
          ))}
        </div>
      </div>
      <p className="s9-upi-note">
        <QrCode size={15} /> UPI QR for <b>sharmatraders@okaxis</b> prints on the bill
      </p>
      <div className="s9-qb-sum">
        <div>
          <span>Taxable</span>
          <b>
            <Num value={taxable} format={(n) => inr(n, 2)} />
          </b>
        </div>
        <div>
          <span>CGST + SGST</span>
          <b>
            <Num value={tax} format={(n) => inr(n, 2)} />
          </b>
        </div>
        <div className="s9-qb-total">
          <span>Total</span>
          <b>
            <Num value={Math.round(total)} format={(n) => inr(Math.round(n))} />
          </b>
        </div>
      </div>
      <motion.button type="button" className={`s9-btn s9-btn-green s9-btn-wide s9-print-btn is-${state}`} whileTap={{ scale: 0.98 }} onClick={() => state === 'idle' && setState('printing')}>
        {state === 'printing' ? <motion.span className="s9-print-progress" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 1.5, ease: 'linear' }} /> : null}
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={state} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}>
            {state === 'idle' ? (
              <>
                <Printer size={17} /> Print on Seznik
              </>
            ) : state === 'printing' ? (
              'Printing 1 page…'
            ) : (
              <>
                <Check size={17} /> Printed. Saved to bills
              </>
            )}
          </motion.span>
        </AnimatePresence>
      </motion.button>
    </Tile>
  );
}

/* ------------------------------------------------------------- sync */

function Sync() {
  const icon = { phone: Smartphone, laptop: Laptop, desktop: House };
  return (
    <Tile area="sync" className="s9-sync-tile">
      <TileHead icon={<Cloud size={17} />} title="Sync" sub="Phone and web, in step" right={<span className="s9-badge s9-badge-green">On</span>} />
      <ul className="s9-devices">
        {DEVICES.slice(0, 2).map((d) => {
          const I = icon[d.kind as keyof typeof icon];
          return (
            <li key={d.name}>
              <span className="s9-dev-icon">
                <I size={16} />
              </span>
              <span className="s9-grow">
                <b>{d.name}</b>
                <small>{d.when}</small>
              </span>
              <span className={`s9-dot ${d.online ? 's9-dot-green' : ''}`} />
            </li>
          );
        })}
      </ul>
      <p className="s9-foot">Print from anywhere: jobs go to your Pixel 8, next to the printer.</p>
    </Tile>
  );
}

/* ------------------------------------------------------------- recent */

function Recent() {
  return (
    <Tile area="recent" className="s9-recent">
      <TileHead icon={<Clock size={17} />} title="Recent prints" sub="Last 7 days · 23 pages" right={<button type="button" className="s9-link">See all <ArrowRight size={14} /></button>} />
      <ul className="s9-list">
        {RECENT.map((r) => (
          <li key={r.id}>
            <Thumb kind={r.kind} />
            <span className="s9-grow">
              <b>{r.title}</b>
              <small>{r.meta}</small>
            </span>
            <span className={`s9-pill ${r.ok ? '' : 's9-pill-amber'}`}>{r.where}</span>
            <span className="s9-when">{r.when}</span>
            <button type="button" className="s9-icon-btn" aria-label={`Print ${r.title} again`} title="Print again">
              <RotateCcw size={15} />
            </button>
          </li>
        ))}
      </ul>
    </Tile>
  );
}

/* ------------------------------------------------------------- assistant */

function Assistant() {
  const [text, setText] = useState('');
  return (
    <Tile area="assist" tone="ink" className="s9-assist">
      <TileHead icon={<Sparkles size={17} />} title="Seznik Assistant" sub="On your own Claude key" />
      <div className="s9-chat">
        <p className="s9-bubble s9-bubble-me">Bill Gupta Electricals for 12 LED panels at ₹650 and 6 MCBs</p>
        <p className="s9-bubble">
          Done: <b>ST/26-27/148</b>, IGST 18%, total <b>₹19,895</b>. Print it?
        </p>
      </div>
      <form className="s9-ask" onSubmit={(e) => { e.preventDefault(); setText(''); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask for a bill, a sheet, a sign…" aria-label="Ask the assistant" />
        <button type="submit" aria-label="Send">
          <ArrowUp size={17} />
        </button>
      </form>
    </Tile>
  );
}

/* ------------------------------------------------------------- storage */

function Storage({ onNavigate }: { onNavigate: Nav }) {
  const pct = STORAGE.used / STORAGE.total;
  return (
    <Tile area="storage" className="s9-storage">
      <TileHead icon={<Cloud size={17} />} title="Cloud storage" sub={`Plus plan · renews ${USER.renews}`} />
      <div className="s9-storage-body">
        <Ring value={pct}>
          <b>{Math.round(pct * 100)}%</b>
          <small>used</small>
        </Ring>
        <div className="s9-storage-legend">
          <b>
            {STORAGE.used} GB <span>of {STORAGE.total} GB</span>
          </b>
          <small>{STORAGE.bills} bills · {STORAGE.docs} documents</small>
          <button type="button" className="s9-link" onClick={() => onNavigate('me')}>
            Manage <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </Tile>
  );
}

/* ------------------------------------------------------------- sections */

function Chips({ items }: { items: { label: string; icon: typeof Receipt; tag?: string; go?: () => void }[] }) {
  return (
    <div className="s9-chips">
      {items.map((it) => (
        <motion.button key={it.label} type="button" className="s9-tool-chip" whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} onClick={it.go}>
          <it.icon size={16} />
          {it.label}
          {it.tag ? <em>{it.tag}</em> : null}
        </motion.button>
      ))}
    </div>
  );
}

function Business({ onNavigate }: { onNavigate: Nav }) {
  return (
    <Tile area="business" tone="peach" className="s9-section">
      <TileHead icon={<Briefcase size={17} />} title="Business" sub="Bills, shop and office" />
      <Chips
        items={[
          { label: 'GST bills', icon: Receipt, go: () => onNavigate('bills') },
          { label: 'Shop kit', icon: Store },
          { label: 'Visiting cards', icon: CreditCard },
          { label: 'Rent receipt', icon: House },
          { label: 'Salary slip', icon: Wallet },
          { label: 'Agreements', icon: FileLock, tag: 'New' },
        ]}
      />
    </Tile>
  );
}

function Kids() {
  return (
    <Tile area="kids" tone="sun" className="s9-section s9-kids">
      <div className="s9-art s9-art-kids" aria-hidden>
        <span className="s9-trace">A</span>
        <span className="s9-star" />
      </div>
      <TileHead icon={<Laugh size={17} />} title="Kids corner" sub="Play and learn, on paper" />
      <Chips
        items={[
          { label: 'Tracing', icon: Pencil, tag: 'New' },
          { label: 'Mazes', icon: Navigation },
          { label: 'Word search', icon: Search },
          { label: 'Colouring', icon: Palette },
          { label: 'Stickers', icon: Star },
          { label: 'Reward chart', icon: Trophy },
          { label: 'Party kit', icon: Gift },
        ]}
      />
    </Tile>
  );
}

function Study() {
  return (
    <Tile area="study" tone="sky" className="s9-section s9-study">
      <div className="s9-art s9-art-study" aria-hidden>
        <span>7 × 8 =</span>
        <span>12 + 29 =</span>
        <span>45 − 18 =</span>
      </div>
      <TileHead icon={<School size={17} />} title="Study" sub="School, exams, notes" />
      <Chips
        items={[
          { label: 'Maths sheets', icon: Calculator, tag: 'New' },
          { label: 'Question paper', icon: CircleHelp },
          { label: 'OMR sheet', icon: CircleDot },
          { label: 'Timetable', icon: Clock },
          { label: 'Flashcards', icon: Copy },
          { label: 'Periodic table', icon: Atom },
        ]}
      />
    </Tile>
  );
}
