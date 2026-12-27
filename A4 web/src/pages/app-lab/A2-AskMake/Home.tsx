import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import type { AppPage } from '../types';
import { MiniDoc, type DocKind } from './docs';
import {
  BatteryIcon, CloudIcon, ConvertIcon, DayIcon, G, Glyph, InboxIcon, MergeIcon, OfficeIcon, PrinterIcon, SparkleIcon,
  StampIcon, TeachIcon, KidsIcon, type DayPart,
} from './icons';

type IntentId = 'affidavit' | 'rent' | 'worksheet' | 'merge';
const SUGGESTIONS: { q: string; id: IntentId }[] = [
  { q: 'address proof affidavit for Aadhaar', id: 'affidavit' },
  { q: 'rent agreement for Rohit', id: 'rent' },
  { q: 'times table worksheet class 3', id: 'worksheet' },
  { q: 'merge 3 PDFs', id: 'merge' },
];

function intentFor(q: string): IntentId | null {
  const s = q.toLowerCase();
  if (s.length < 3) return null;
  if (/affidav|address|aadha|proof/.test(s)) return 'affidavit';
  if (/rent|tenant|rohit|lease/.test(s)) return 'rent';
  if (/work|table|class|math|sheet/.test(s)) return 'worksheet';
  if (/merg|pdf|combin|join/.test(s)) return 'merge';
  return null;
}

interface Card { title: string; chips: string[]; doc?: DocKind; docName?: string; icon?: ReactNode; tone?: string }
const INTENTS: Record<IntentId, Card[]> = {
  affidavit: [
    { title: 'Address proof affidavit', chips: ['Rahul Yadav', 'Tenant since Mar 2019', 'Jhansi', 'For Aadhaar'], doc: 'affidavit' },
    { title: 'NOC from landlord', chips: ['Owner signs', 'For Aadhaar address'], doc: 'legal', docName: 'NOC' },
    { title: 'Name change affidavit', chips: ['If your name differs'], doc: 'legal', docName: 'Name change' },
  ],
  rent: [
    { title: 'Rent agreement', chips: ['Tenant: Rohit Kumar', '₹12,000 a month', '11 months', 'Lucknow'], doc: 'rent' },
    { title: 'Rent receipts for Rohit', chips: ['Nov + Dec', 'Two on one page'], doc: 'receipt' },
    { title: 'NOC from landlord', chips: ['For electricity, gas'], doc: 'legal', docName: 'NOC' },
  ],
  worksheet: [
    { title: 'Times table worksheet', chips: ['Class 3', 'Tables 2 to 10', '24 sums'], doc: 'worksheet' },
    { title: 'Maths revision sheet', chips: ['Formulas', 'Mistakes to fix'], doc: 'revision' },
    { title: 'Tracing letters', chips: ['A to D', 'For Class 1'], doc: 'tracing' },
  ],
  merge: [
    { title: 'Merge PDFs', chips: ['Pick 3 files', 'Keeps page order', 'Fits A4'], icon: <MergeIcon size={40} />, tone: 'lilac' },
    { title: 'Compress PDF', chips: ['Smaller for WhatsApp'], icon: <ConvertIcon size={40} />, tone: 'peach' },
    { title: '2 pages on one sheet', chips: ['Saves paper'], doc: 'twoup' },
  ],
};

const RECENTS: { kind: DocKind; title: string; sub: string; state: 'draft' | 'printed' | 'ai' }[] = [
  { kind: 'affidavit', title: 'Address proof affidavit', sub: 'Draft · 1 thing left', state: 'draft' },
  { kind: 'receipt', title: 'Rent receipts', sub: 'Printed yesterday', state: 'printed' },
  { kind: 'worksheet', title: 'Times tables', sub: 'Sent by ChatGPT', state: 'ai' },
  { kind: 'salary', title: 'Salary slip · Nov', sub: 'Printed Monday', state: 'printed' },
];

const DAY: Record<DayPart, { label: string; items: { title: string; why: string; icon: ReactNode; tone: string }[] }> = {
  morning: {
    label: 'This morning',
    items: [
      { title: 'Attendance register', why: 'You print it most weekdays around 9', icon: <OfficeIcon size={30} />, tone: 'mint' },
      { title: 'Hearing list for court', why: 'Sent from seznik.in last night', icon: <StampIcon size={30} />, tone: 'peach' },
      { title: 'Class timetable', why: 'New week starts Monday', icon: <TeachIcon size={30} />, tone: 'sun' },
    ],
  },
  afternoon: {
    label: 'This afternoon',
    items: [
      { title: 'Rent receipts for January', why: 'Rent is due on the 5th', icon: <OfficeIcon size={30} />, tone: 'mint' },
      { title: 'Salary slips', why: 'Month ends in 5 days', icon: <OfficeIcon size={30} />, tone: 'sky' },
      { title: 'Compress a PDF', why: 'For a WhatsApp-size file', icon: <ConvertIcon size={30} />, tone: 'peach' },
    ],
  },
  evening: {
    label: 'This evening',
    items: [
      { title: 'Homework worksheet', why: 'Aarav has maths tomorrow', icon: <TeachIcon size={30} />, tone: 'sun' },
      { title: 'Colouring page', why: 'Quiet time before bed', icon: <KidsIcon size={30} />, tone: 'peach' },
      { title: 'Exam planner', why: 'Boards start in 9 weeks', icon: <TeachIcon size={30} />, tone: 'lilac' },
    ],
  },
};
const NEXT_PART: Record<DayPart, DayPart> = { morning: 'afternoon', afternoon: 'evening', evening: 'morning' };

const AIS = ['Claude', 'ChatGPT', 'Gemini', 'Cursor'];

export function Home({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [query, setQuery] = useState('');
  const [typing, setTyping] = useState(false);
  const [hint, setHint] = useState({ i: 0, n: 0 });
  const [part, setPart] = useState<DayPart>('morning');
  const [aiOpen, setAiOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const typeTimer = useRef<number | undefined>(undefined);
  const toastTimer = useRef<number | undefined>(undefined);

  // Placeholder types itself through the suggestions while the box is empty.
  useEffect(() => {
    const t = window.setInterval(() => {
      setHint((h) => {
        const len = SUGGESTIONS[h.i].q.length;
        if (h.n > len + 22) return { i: (h.i + 1) % SUGGESTIONS.length, n: 0 };
        return { ...h, n: h.n + 1 };
      });
    }, 65);
    return () => window.clearInterval(t);
  }, []);
  useEffect(
    () => () => {
      window.clearInterval(typeTimer.current);
      window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const typeOut = (text: string) => {
    window.clearInterval(typeTimer.current);
    setTyping(true);
    setQuery('');
    let i = 0;
    typeTimer.current = window.setInterval(() => {
      i += 1;
      setQuery(text.slice(0, i));
      if (i >= text.length) {
        window.clearInterval(typeTimer.current);
        setTyping(false);
      }
    }, 38);
  };

  const open = (card: Card) => {
    if (card.doc === 'affidavit') {
      onNavigate('tool');
      return;
    }
    window.clearTimeout(toastTimer.current);
    setToast(`${card.title} opens here, already filled. This prototype builds one tool end to end: the address affidavit.`);
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  };

  const intent = intentFor(query);
  const cards = intent ? INTENTS[intent] : [];
  const sug = SUGGESTIONS[hint.i].q;
  const placeholder = sug.slice(0, Math.min(hint.n, sug.length));
  const day = DAY[part];

  return (
    <div className="a2-home">
      <header className="a2-top">
        <div className="a2-brand">
          <span className="a2-logo">S</span>
          <div>
            <small>Good morning,</small>
            <b>Anjali</b>
          </div>
        </div>
        <div className="a2-top-r">
          <motion.button className="a2-pill" whileTap={{ scale: 0.92 }} onClick={() => onNavigate('print')} aria-label="Printer A4 Lite, ready, battery 82%">
            <PrinterIcon size={24} state="ready" />
            <span>A4 Lite</span>
            <BatteryIcon size={22} level={82} />
          </motion.button>
          <motion.button className="a2-round" whileTap={{ scale: 0.88 }} onClick={() => onNavigate('me')} aria-label="Cloud: synced">
            <CloudIcon size={26} state="synced" />
          </motion.button>
        </div>
      </header>

      <motion.section className="a2-ask" layout transition={{ type: 'spring', stiffness: 380, damping: 34 }}>
        <motion.h1 layout="position">What do you want to print?</motion.h1>
        <motion.label layout="position" className={`a2-input${query ? ' has' : ''}`}>
          <SparkleIcon size={24} play={!query} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={placeholder} aria-label="What do you want to print?" />
          {typing ? <span className="a2-caret" /> : null}
          {query ? (
            <button className="a2-clear" onClick={() => setQuery('')} aria-label="Clear">
              <Glyph d={G.close} size={16} />
            </button>
          ) : (
            <span className="a2-mic" aria-hidden="true">
              <Glyph d={G.mic} size={18} stroke="#007a36" />
            </span>
          )}
        </motion.label>

        <AnimatePresence mode="popLayout" initial={false}>
          {cards.length ? (
            <motion.div key={intent} className="a2-intents" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
              {cards.map((c, i) => (
                <motion.button
                  key={c.title}
                  className={`a2-intent${i === 0 ? ' best' : ''}`}
                  initial={{ opacity: 0, y: 18, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28, delay: 0.06 + i * 0.08 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => open(c)}
                >
                  <span className={`a2-intent-doc${c.icon ? ` a2-idoc-tile ${c.tone}` : ''}`}>{c.icon ?? (c.doc ? <MiniDoc kind={c.doc} name={c.docName} width={i === 0 ? 62 : 44} /> : null)}</span>
                  <span className="a2-intent-txt">
                    {i === 0 ? <em>Best match · filled for you</em> : null}
                    <b>{c.title}</b>
                    <span className="a2-chips">
                      {c.chips.map((ch, j) => (
                        <motion.span key={ch} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.25 + i * 0.08 + j * 0.06 }}>
                          {ch}
                        </motion.span>
                      ))}
                    </span>
                  </span>
                  <span className="a2-intent-go">
                    <Glyph d={G.right} size={18} stroke={i === 0 ? '#fff' : '#141b18'} />
                  </span>
                </motion.button>
              ))}
            </motion.div>
          ) : (
            <motion.div key="sugs" className="a2-sugs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
              {SUGGESTIONS.map((s, i) => (
                <motion.button key={s.q} whileTap={{ scale: 0.94 }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} onClick={() => typeOut(s.q)}>
                  {s.q}
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div layout="position" className="a2-ai-row">
          <motion.button className={`a2-ai-chip${aiOpen ? ' on' : ''}`} whileTap={{ scale: 0.94 }} onClick={() => setAiOpen((o) => !o)} aria-expanded={aiOpen}>
            <SparkleIcon size={20} />
            Ask your own AI
          </motion.button>
          <span className="a2-ai-names">{AIS.join(' · ')}</span>
        </motion.div>
        <AnimatePresence initial={false}>
          {aiOpen ? (
            <motion.div className="a2-ai-panel" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <div className="a2-ai-in">
                <InboxIcon size={38} count={2} />
                <p>
                  Tell Claude or ChatGPT: <i>“Make a rent receipt for Mr. Khan and send it to my Seznik.”</i> The page lands in your print inbox, ready to print.
                </p>
              </div>
              <div className="a2-ai-tags">
                {AIS.map((a, i) => (
                  <span key={a} className={i < 2 ? 'on' : ''}>
                    {i < 2 ? <Glyph d={G.check} size={12} stroke="#007a36" width={3} /> : null}
                    {a}
                  </span>
                ))}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.section>

      <motion.button className="a2-inbox-banner" whileTap={{ scale: 0.98 }} onClick={() => onNavigate('me')}>
        <InboxIcon size={34} count={2} />
        <span>
          <b>2 pages waiting to print</b>
          <small>From Claude and seznik.in</small>
        </span>
        <Glyph d={G.right} size={18} />
      </motion.button>

      <div className="a2-sec-h">
        <h2>Pick up where you left off</h2>
      </div>
      <div className="a2-recents">
        {RECENTS.map((r, i) => (
          <motion.button
            key={r.title}
            className="a2-recent"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + i * 0.06 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => (r.kind === 'affidavit' ? onNavigate('tool') : onNavigate('print'))}
          >
            <span className="a2-recent-page">
              <MiniDoc kind={r.kind} width={96} />
              <span className={`a2-recent-badge ${r.state}`}>
                {r.state === 'printed' ? <Glyph d={G.check} size={12} stroke="#fff" width={3} /> : r.state === 'draft' ? <Glyph d={G.pencil} size={12} stroke="#141b18" width={2.4} /> : <SparkleIcon size={14} play={false} />}
              </span>
            </span>
            <b>{r.title}</b>
            <small>{r.sub}</small>
          </motion.button>
        ))}
      </div>

      <div className="a2-sec-h">
        <h2>{day.label}</h2>
        <motion.button className="a2-day" whileTap={{ scale: 0.9 }} onClick={() => setPart((p) => NEXT_PART[p])} aria-label="Change time of day">
          <DayIcon size={26} part={part} />
          <span>{part === 'morning' ? '9:41 am' : part === 'afternoon' ? '2:15 pm' : '8:30 pm'}</span>
        </motion.button>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={part} className="a2-smart" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }}>
          {day.items.map((it) => (
            <motion.button key={it.title} className="a2-smart-row" whileTap={{ scale: 0.98 }} onClick={() => open({ title: it.title, chips: [] })}>
              <span className={`a2-tile ${it.tone}`}>{it.icon}</span>
              <span>
                <b>{it.title}</b>
                <small>{it.why}</small>
              </span>
              <Glyph d={G.plus} size={18} stroke="#007a36" width={2.4} />
            </motion.button>
          ))}
        </motion.div>
      </AnimatePresence>
      <div className="a2-end" />

      <AnimatePresence>
        {toast ? (
          <motion.div className="a2-toast" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} role="status">
            <span>{toast}</span>
            <button onClick={() => onNavigate('tool')}>Open affidavit</button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
