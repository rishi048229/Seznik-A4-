import { ArrowRight, Check, CloudCheck, CornerDownLeft, FileText, House, LayoutGrid, MessageSquarePlus, PanelRightClose, Printer, ReceiptIndianRupee, Search, SendHorizontal, Sparkles, UserRound, Wand, X } from 'lucide-react';
import { AnimatePresence, animate, motion, useReducedMotion, type Variants } from 'motion/react';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { billHtml } from '@/lib/bills/bill-html';
import { billTotals } from '@/lib/bills/gst';
import type { Bill, BillLine, BillType } from '@/lib/bills/types';
import { BillPreview } from '~/mcp-app/BillPreview';

import type { StudioPage } from '../types';
import { BUSINESS, CUSTOMERS, DOCS, OWNER, PRODUCTS, SAVED, TOOLS, lineOf, toBill, type Product } from './data';

export const EASE = [0.22, 1, 0.36, 1] as const;
export const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.045, delayChildren: 0.05 } } };
export const rise: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.38, ease: EASE } } };

export const inr = (n: number, d = 2) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d })}`;

export function useAnimatedNumber(value: number) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduce) {
      setShown(value);
      from.current = value;
      return;
    }
    const c = animate(from.current, value, { duration: 0.5, ease: EASE, onUpdate: setShown });
    from.current = value;
    return () => c.stop();
  }, [value, reduce]);
  return shown;
}

export function Money({ value, d = 2 }: { value: number; d?: number }) {
  const v = useAnimatedNumber(value);
  return <span className="s8-num">{inr(v, d)}</span>;
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="s8-switch" onClick={() => onChange(!on)}>
      <motion.i animate={{ x: on ? 16 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 32 }} />
    </button>
  );
}

export type Provider = 'anthropic' | 'gemini' | 'openai' | 'cursor';
export function Mark({ id, lg }: { id: Provider; lg?: boolean }) {
  return (
    <span className={`s8-mark${lg ? ' lg' : ''}`} data-p={id} aria-hidden>
      {{ anthropic: 'Cl', gemini: 'Ge', openai: 'Ch', cursor: 'Cu' }[id]}
    </span>
  );
}

/** Wraps the matched part of a label in <mark>. */
export function Hl({ text, q }: { text: string; q: string }) {
  const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

/* ------------------------------------------------------------ bill store */

export type BillState = { lines: BillLine[]; customerId: string; type: BillType };
type Msg =
  | { id: number; from: 'user'; text: string }
  | { id: number; from: 'ai'; text: string; tool?: string; card?: boolean; go?: StudioPage };

type Ctx = {
  page: StudioPage;
  go: (p: StudioPage) => void;
  toast: (t: string) => void;
  bills: Record<string, BillState>;
  active: string;
  setActive: (id: string) => void;
  patchBill: (next: Partial<BillState>) => void;
  currentBill: () => Bill;
  flash: number;
  ask: (text: string) => void;
  printTick: number;
  openPanel: () => void;
};
const S8Ctx = createContext<Ctx | null>(null);
export const useS8 = () => useContext(S8Ctx)!;

export function billFor(id: string, s: BillState): Bill {
  const saved = SAVED.find((b) => b.id === id)!;
  const c = CUSTOMERS.find((x) => x.id === s.customerId) ?? CUSTOMERS[0];
  return toBill(saved, s.lines.filter((l) => l.name && l.qty > 0), c, s.type);
}

/* ------------------------------------------------------------- the "AI" */

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, ten: 10, dozen: 12 };

export function parseItems(text: string): { product: Product; qty: number; rate: number }[] {
  const t = text.toLowerCase();
  const out: { product: Product; qty: number; rate: number }[] = [];
  for (const p of PRODUCTS) {
    const key = p.keys.find((k) => new RegExp(`\\b${k}`).test(t));
    if (!key) continue;
    const before = t.slice(0, t.indexOf(key));
    const m = before.match(/(\d+|one|two|three|four|five|six|ten|dozen)\s*(?:x\s*)?(?:boxes|box|pcs|pieces|packs?|nos)?\s*(?:of\s+)?(?:[a-z0-9.]+\s+){0,3}$/);
    const qty = m ? (WORDS[m[1]] ?? Number(m[1])) : 1;
    const after = t.slice(t.indexOf(key));
    const r = after.match(/(?:₹|rs\.?\s*|at\s+)(\d[\d,]*)/);
    out.push({ product: p, qty: qty || 1, rate: r ? Number(r[1].replace(/,/g, '')) : p.rate });
  }
  return out;
}

/* ----------------------------------------------------------------- shell */

const NAV: { id: StudioPage; label: string; icon: typeof House }[] = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'create', label: 'Create', icon: LayoutGrid },
  { id: 'bills', label: 'Bills', icon: ReceiptIndianRupee },
  { id: 'me', label: 'Me', icon: UserRound },
];

function initialBills() {
  const out: Record<string, BillState> = {};
  SAVED.forEach((b) => (out[b.id] = { lines: b.lines, customerId: b.customerId, type: b.type }));
  return out;
}

function firstMessages(page: StudioPage): Msg[] {
  if (page === 'bills')
    return [
      { id: 1, from: 'user', text: 'GST bill for Sharma Traders, 4 reams at ₹300' },
      {
        id: 2,
        from: 'ai',
        text: 'Done. I made **Tax invoice SEH/25-26/319** for **Sharma Traders**, MI Road, Jaipur. They are in Rajasthan like you, so it is **CGST 9% + SGST 9%**.\nAnything else to add before you print?',
        tool: 'Created bill SEH/25-26/319 · 1 item',
        card: true,
      },
    ];
  return [
    {
      id: 1,
      from: 'ai',
      text: `Namaste ${OWNER.first}. Tell me what to print and I will set it up: a GST bill, an estimate, a rent receipt, a worksheet.\nI can also find old bills, like **“Agarwal’s bills this month”**.`,
    },
    { id: 2, from: 'ai', text: 'Yesterday you sent the **Hotel Pink Palace** estimate (₹17,417). Want me to turn it into a tax invoice?', tool: 'Found 1 open estimate', go: 'bills' },
  ];
}

export function Shell({ page, onNavigate, children }: { page: StudioPage; onNavigate: (p: StudioPage) => void; children: ReactNode }) {
  const reduce = useReducedMotion();
  const [panel, setPanel] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bills, setBills] = useState<Record<string, BillState>>(initialBills);
  const [active, setActive] = useState('b0');
  const [flash, setFlash] = useState(-1);
  const [msgs, setMsgs] = useState<Msg[]>(() => firstMessages(page));
  const [typing, setTyping] = useState(false);
  const [printTick, setPrintTick] = useState(0);
  const [toastText, setToast] = useState<string | null>(null);
  const nextId = useRef(10);

  useEffect(() => {
    if (!toastText) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toastText]);

  const patchBill = (next: Partial<BillState>) => setBills((all) => ({ ...all, [active]: { ...all[active], ...next } }));
  const currentBill = () => billFor(active, bills[active]);

  function reply(text: string) {
    const t = text.toLowerCase();
    const cur = bills[active];
    const items = parseItems(text);
    const say = (m: Omit<Extract<Msg, { from: 'ai' }>, 'id' | 'from'>) => setMsgs((all) => [...all, { id: nextId.current++, from: 'ai', ...m }]);

    if (page !== 'bills' && (items.length || /\b(bill|invoice|estimate)\b/.test(t))) {
      const lines = items.length ? items.map((i) => ({ ...lineOf(i.product, i.qty), rate: i.rate })) : cur.lines;
      const cust = CUSTOMERS.find((c) => t.includes(c.name.toLowerCase().split(' ')[0])) ?? CUSTOMERS[0];
      setBills((all) => ({ ...all, b0: { lines, customerId: cust.id, type: /estimate|quot/.test(t) ? 'estimate' : 'tax' } }));
      setActive('b0');
      const total = billTotals(billFor('b0', { lines, customerId: cust.id, type: 'tax' }), BUSINESS.state).total;
      return say({ text: `I drafted a bill for **${cust.name}**: ${lines.length} ${lines.length === 1 ? 'item' : 'items'}, total **${inr(total, 0)}**. Open it to check and print.`, tool: 'Drafted bill SEH/25-26/319', card: true, go: 'bills' });
    }
    if (/\bprint/.test(t)) {
      setPrintTick((n) => n + 1);
      return say({ text: 'Sending it to your **Seznik A4 HD** now. Original and duplicate, 2 pages.', tool: 'Print job sent · 2 pages' });
    }
    if (items.length) {
      const added = items.map((i) => ({ ...lineOf(i.product, i.qty), rate: i.rate }));
      const lines = [...cur.lines, ...added];
      patchBill({ lines });
      setFlash(lines.length - 1);
      const total = billTotals(billFor(active, { ...cur, lines }), BUSINESS.state).total;
      return say({
        text: `Added **${added.map((a) => `${a.qty} × ${a.name}`).join(', ')}** at ${inr(added[0].rate, 0)} each. New total **${inr(total, 0)}**.`,
        tool: `Edited bill · added ${added.length} ${added.length === 1 ? 'line' : 'lines'}`,
        card: true,
      });
    }
    const pct = t.match(/(\d+)\s*%\s*(?:discount|off)/) ?? t.match(/discount\s*(?:of\s*)?(\d+)\s*%/);
    if (pct) {
      const lines = cur.lines.map((l) => ({ ...l, discount: Number(pct[1]) }));
      patchBill({ lines });
      const total = billTotals(billFor(active, { ...cur, lines }), BUSINESS.state).total;
      return say({ text: `Gave **${pct[1]}% off** on every line. New total **${inr(total, 0)}**.`, tool: `Edited bill · ${pct[1]}% discount`, card: true });
    }
    if (/igst|gujarat|mehta|other state/.test(t)) {
      patchBill({ customerId: 'c3' });
      return say({ text: 'Switched the customer to **Mehta Builders**, Ahmedabad. Gujarat is another state, so the tax is now **IGST 18%** instead of CGST + SGST.', tool: 'Edited bill · customer and place of supply', card: true });
    }
    if (/estimate|quotation/.test(t)) {
      patchBill({ type: 'estimate' });
      return say({ text: 'Changed it to an **Estimate** (EST number, no “Original/Duplicate” copies).', tool: 'Edited bill · type', card: true });
    }
    const tool = TOOLS.find((x) => `${x.label} ${x.words ?? ''}`.toLowerCase().split(/\s+/).some((w) => w.length > 3 && t.includes(w)));
    if (tool) return say({ text: `That sounds like **${tool.label}**: ${tool.hint.toLowerCase()}. I can fill it in for you if you tell me the details.`, go: 'create' });
    return say({ text: 'I can make bills, estimates, receipts, labels and worksheets, change the open bill (“add 2 boxes of pens”, “5% discount”) or print it. What would you like?' });
  }

  const ask = (text: string) => {
    if (!text.trim()) return;
    setMsgs((all) => [...all, { id: nextId.current++, from: 'user', text: text.trim() }]);
    setPanel(true);
    setMobileOpen(true);
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      reply(text);
    }, reduce ? 50 : 850);
  };

  const ctx: Ctx = {
    page,
    go: onNavigate,
    toast: setToast,
    bills,
    active,
    setActive,
    patchBill,
    currentBill,
    flash,
    ask,
    printTick,
    openPanel: () => {
      setPanel(true);
      setMobileOpen(true);
    },
  };

  return (
    <S8Ctx.Provider value={ctx}>
      <div className="st-s8">
        <header className="s8-top">
          <button type="button" className="s8-brand" onClick={() => onNavigate('home')}>
            <img src="/favicon.svg" alt="" />
            Seznik A4 <em>Studio</em>
          </button>
          <nav className="s8-nav" aria-label="Main">
            {NAV.map((n) => (
              <button key={n.id} type="button" aria-current={page === n.id ? 'page' : undefined} onClick={() => onNavigate(n.id)}>
                {page === n.id ? <motion.i className="s8-nav-bg" layoutId="s8-nav-bg" transition={{ type: 'spring', stiffness: 420, damping: 34 }} /> : null}
                <span>{n.label}</span>
              </button>
            ))}
          </nav>
          <span className="s8-sp" />
          <button type="button" className="s8-chip s8-sync" onClick={() => setToast('Synced with your phone a minute ago')}>
            <CloudCheck size={16} color="#16a37f" /> Synced <small>1 min ago</small>
          </button>
          <button type="button" className="s8-chip" onClick={() => setToast('Seznik A4 HD · Bluetooth · battery 78%')}>
            <span className="s8-led" /> <Printer size={16} /> A4 HD <small>Ready</small>
          </button>
          <button type="button" className="s8-askbtn" aria-pressed={panel} onClick={() => setPanel((p) => !p)}>
            <Sparkles size={16} /> Assistant
          </button>
          <button type="button" className="s8-avatar" onClick={() => onNavigate('me')} aria-label={`${OWNER.name}, account`}>
            {OWNER.initials}
          </button>
        </header>

        <div className="s8-body" data-panel={panel ? 'on' : 'off'}>
          <motion.main key={page} className="s8-main" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
            <div className="s8-main-in">{children}</div>
          </motion.main>
          {panel ? <Assistant msgs={msgs} typing={typing} open={mobileOpen} onClose={() => { setMobileOpen(false); }} onCollapse={() => setPanel(false)} onNew={() => setMsgs(firstMessages('home').slice(0, 1))} /> : <span />}
        </div>

        <AnimatePresence>{mobileOpen ? <motion.div key="scrim" className="s8-scrim s8-mscrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} /> : null}</AnimatePresence>

        <motion.button type="button" className="s8-fab" onClick={() => { setPanel(true); setMobileOpen(true); }} whileTap={{ scale: 0.95 }}>
          <Sparkles size={20} /> Ask
        </motion.button>

        <nav className="s8-tabbar" aria-label="Main">
          {NAV.map((n) => (
            <button key={n.id} type="button" aria-current={page === n.id ? 'page' : undefined} onClick={() => onNavigate(n.id)}>
              {page === n.id ? <motion.i className="s8-tab-bg" layoutId="s8-tab-bg" /> : null}
              <n.icon size={22} />
              <span>{n.label}</span>
            </button>
          ))}
        </nav>

        <AnimatePresence>
          {toastText ? (
            <motion.div key="t" className="s8-toast" role="status" initial={{ opacity: 0, y: 12, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, x: '-50%' }}>
              <Check size={16} /> {toastText}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </S8Ctx.Provider>
  );
}

/* ------------------------------------------------------------- assistant */

function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').map((para, i) => (
        <p key={i}>
          {para.split(/\*\*([^*]+)\*\*/g).map((part, j) => (j % 2 ? <b key={j}>{part}</b> : part))}
        </p>
      ))}
    </>
  );
}

function BillCard() {
  const { currentBill, go, page } = useS8();
  const bill = currentBill();
  const totals = billTotals(bill, BUSINESS.state);
  const html = billHtml(bill, BUSINESS, { copies: ['original'], withQr: true, template: 'modern' });
  return (
    <div className="s8-billcard">
      <BillPreview html={html} maxWidth={82} />
      <div style={{ minWidth: 0 }}>
        <b>
          {bill.type === 'estimate' ? 'Estimate' : 'Tax invoice'} · {bill.customer.name}
        </b>
        <span>
          {bill.number} · {bill.lines.length} {bill.lines.length === 1 ? 'item' : 'items'} · {totals.interState ? 'IGST' : 'CGST + SGST'}
        </span>
        <strong>
          <Money value={totals.total} d={0} />
        </strong>
        {page !== 'bills' ? (
          <button type="button" className="s8-btn s8-soft s8-sm" onClick={() => go('bills')}>
            Open bill <ArrowRight size={14} />
          </button>
        ) : null}
      </div>
    </div>
  );
}

const PANEL_SUGG: Record<StudioPage, string[]> = {
  bills: ['Add 2 boxes of pens at ₹120', 'Make it IGST for Mehta Builders', '5% discount on everything', 'Print 2 copies'],
  home: ['Bill for Agarwal, 3 boxes copper wire', 'Rent receipt for December', 'Unpaid bills this week'],
  create: ['Price tags for LED bulbs', 'Class 4 fractions worksheet', 'Visiting cards with my UPI'],
  me: ['How much cloud storage is left?', 'Switch the assistant to Gemini'],
};

function Assistant({ msgs, typing, open, onClose, onCollapse, onNew }: { msgs: Msg[]; typing: boolean; open: boolean; onClose: () => void; onCollapse: () => void; onNew: () => void }) {
  const { ask, page, go } = useS8();
  const [text, setText] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  }, [msgs.length, typing, reduce]);

  const submit = (t: string) => {
    ask(t);
    setText('');
  };

  return (
    <aside className="s8-asst" data-open={open} aria-label="Seznik Assistant">
      <div className="s8-asst-h">
        <span className="s8-orb">
          <Sparkles size={18} />
        </span>
        <div>
          <b>Seznik Assistant</b>
          <span>
            <Mark id="anthropic" /> Claude · on your own key
          </span>
        </div>
        <span className="s8-sp" />
        <button type="button" className="s8-icbtn" onClick={onNew} aria-label="New chat" title="New chat">
          <MessageSquarePlus size={17} />
        </button>
        <button type="button" className="s8-icbtn s8-hide-m" onClick={() => { onClose(); onCollapse(); }} aria-label="Hide assistant" title="Hide">
          <PanelRightClose size={17} />
        </button>
        <button type="button" className="s8-icbtn s8-only-m" onClick={onClose} aria-label="Close">
          <X size={17} />
        </button>
      </div>
      {page === 'bills' ? (
        <div className="s8-context">
          <FileText size={15} /> Working on the open bill · SEH/25-26/319
        </div>
      ) : null}
      <div className="s8-msgs" ref={list} aria-live="polite">
        <AnimatePresence initial={false}>
          {msgs.map((m) =>
            m.from === 'user' ? (
              <motion.div key={m.id} className="s8-msg s8-u" initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}>
                {m.text}
              </motion.div>
            ) : (
              <motion.div key={m.id} className="s8-msg s8-a" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }}>
                <Mark id="anthropic" />
                <div style={{ minWidth: 0 }}>
                  <Rich text={m.text} />
                  {m.tool ? (
                    <div className="s8-toolcall">
                      <Wand size={14} /> {m.tool}
                    </div>
                  ) : null}
                  {m.card ? <BillCard /> : null}
                  {m.go && !m.card ? (
                    <button type="button" className="s8-btn s8-soft s8-sm" style={{ marginTop: 8 }} onClick={() => go(m.go!)}>
                      {m.go === 'bills' ? 'Open bills' : 'Open tools'} <ArrowRight size={14} />
                    </button>
                  ) : null}
                </div>
              </motion.div>
            ),
          )}
        </AnimatePresence>
        {typing ? (
          <div className="s8-msg s8-a">
            <Mark id="anthropic" />
            <span className="s8-dots" aria-label="Thinking">
              {[0, 1, 2].map((i) => (
                <motion.i key={i} animate={reduce ? undefined : { y: [0, -4, 0], opacity: [0.5, 1, 0.5] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.12 }} />
              ))}
            </span>
          </div>
        ) : null}
      </div>
      <div className="s8-compose">
        <div className="s8-sugg">
          {PANEL_SUGG[page].map((s) => (
            <button key={s} type="button" onClick={() => submit(s)}>
              {s}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(text);
          }}>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submit(text);
              }
            }}
            placeholder={page === 'bills' ? 'Change this bill…' : 'Ask or tell it what to print…'}
            aria-label="Message the assistant"
            rows={1}
          />
          <button type="submit" className="s8-send" disabled={!text.trim()} aria-label="Send">
            <SendHorizontal size={17} />
          </button>
        </form>
        <small>Runs on your Claude key. It can make, edit and print, never pay or delete.</small>
      </div>
    </aside>
  );
}

/* ----------------------------------------------------------- command box */

export function CommandBox({
  eyebrow,
  title,
  placeholder,
  suggestions,
  mode = 'search',
  query,
  onQuery,
}: {
  eyebrow: string;
  title: string;
  placeholder: string;
  suggestions: string[];
  mode?: 'search' | 'command';
  query?: string;
  onQuery?: (q: string) => void;
}) {
  const { ask, go } = useS8();
  const [own, setOwn] = useState('');
  const q = query ?? own;
  const setQ = onQuery ?? setOwn;
  const ql = q.trim().toLowerCase();
  const reduce = useReducedMotion();

  const tools = ql ? TOOLS.filter((t) => `${t.label} ${t.hint} ${t.words ?? ''}`.toLowerCase().includes(ql) || ql.split(/\s+/).some((w) => w.length > 3 && (t.words ?? '').includes(w))).slice(0, 4) : [];
  const docs = ql ? DOCS.filter((d) => `${d.title} ${d.meta} ${d.words}`.toLowerCase().split(/\s+/).some((w) => w.length > 2 && ql.includes(w))).slice(0, 3) : [];
  const items = parseItems(q);
  const cust = CUSTOMERS.find((c) => ql.includes(c.name.toLowerCase().split(' ')[0]));
  const draftTotal = items.reduce((s, i) => s + i.qty * i.rate * 1.18, 0);

  const submit = () => {
    if (!q.trim()) return;
    if (mode === 'command' || items.length || cust) ask(q);
    else ask(q);
    setQ('');
  };

  return (
    <div className="s8-cmd">
      <div className="s8-cmd-h">
        <div>
          <span className="s8-eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
        </div>
      </div>
      <form
        className="s8-box"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}>
        <span className="s8-box-ic">
          <Sparkles size={18} />
        </span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={title} />
        {q ? (
          <button type="button" className="s8-clear" onClick={() => setQ('')} aria-label="Clear">
            <X size={18} />
          </button>
        ) : (
          <span className="s8-kbd">Ctrl K</span>
        )}
        <motion.button type="submit" className="s8-go" whileTap={{ scale: 0.96 }}>
          <CornerDownLeft size={17} /> <span>{mode === 'command' ? 'Do it' : 'Ask'}</span>
        </motion.button>
      </form>

      <AnimatePresence initial={false} mode="wait">
        {mode === 'search' && ql ? (
          <motion.div
            key="res"
            className="s8-results"
            initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: EASE }}>
            <div className="s8-rcol">
              <h3>Tools</h3>
              {tools.length ? (
                tools.map((t) => {
                  const tone = { 'Bills & shop': 'peach', Office: 'indigo', Personal: 'rose', Kids: 'sun', Study: 'sky', 'Print & scan': 'mint' }[t.cat];
                  return (
                    <button key={t.key} type="button" className="s8-ritem" data-tone={tone} onClick={() => (t.cat === 'Bills & shop' && t.key !== 'tags' ? go('bills') : go('create'))}>
                      <span className="s8-ic">
                        <t.icon size={16} />
                      </span>
                      <span className="grow">
                        <b>
                          <Hl text={t.label} q={q.trim()} />
                        </b>
                        <span>{t.hint}</span>
                      </span>
                    </button>
                  );
                })
              ) : (
                <p className="s8-none">No tool by that name.</p>
              )}
            </div>
            <div className="s8-rcol">
              <h3>Your documents</h3>
              {docs.length ? (
                docs.map((d) => (
                  <button key={d.id} type="button" className="s8-ritem" data-tone={d.tone} onClick={() => go('bills')}>
                    <span className="s8-ic">
                      <d.icon size={16} />
                    </span>
                    <span className="grow">
                      <b>{d.title}</b>
                      <span>
                        {d.meta} · {d.when}
                      </span>
                    </span>
                  </button>
                ))
              ) : (
                <p className="s8-none">Nothing saved matches yet.</p>
              )}
            </div>
            <div className="s8-answer">
              <div className="s8-answer-h">
                <Mark id="anthropic" /> Ask Assistant
                <span className="s8-sp" style={{ flex: 1 }} />
                <span className="s8-badge s8-ai">Claude</span>
              </div>
              {items.length || cust ? (
                <>
                  <p>
                    I'll make a <b>tax invoice</b> for <b>{cust?.name ?? 'Cash customer'}</b>
                    {cust && cust.state !== BUSINESS.state ? ' with IGST' : ' with CGST + SGST'}:
                  </p>
                  <table>
                    <tbody>
                      {items.map((i) => (
                        <tr key={i.product.name}>
                          <td>
                            {i.qty} × {i.product.name.split(',')[0]}
                          </td>
                          <td>{inr(i.qty * i.rate, 0)}</td>
                        </tr>
                      ))}
                      {items.length ? (
                        <tr className="tot">
                          <td>With 18% GST</td>
                          <td>{inr(Math.round(draftTotal), 0)}</td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                  <div className="s8-row-btns">
                    <button type="button" className="s8-btn s8-pri s8-sm" onClick={submit}>
                      <Sparkles size={14} /> Make this bill
                    </button>
                    <button type="button" className="s8-btn s8-out s8-sm" onClick={() => go('bills')}>
                      Fill it in myself
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p>
                    “{q.trim()}”: I can set this up and send it to your printer. You check it before anything prints.
                  </p>
                  <div className="s8-row-btns">
                    <button type="button" className="s8-btn s8-pri s8-sm" onClick={submit}>
                      <Sparkles size={14} /> Ask the Assistant
                    </button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div key="sugg" className="s8-sugg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {suggestions.map((s) => (
              <button key={s} type="button" onClick={() => (mode === 'command' ? ask(s) : setQ(s))}>
                {mode === 'command' ? <Wand size={14} /> : <Search size={14} />} {s}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export { SAVED };
