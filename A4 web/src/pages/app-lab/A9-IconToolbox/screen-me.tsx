import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';

import type { AppPage } from '../types';
import { INBOX } from './data';
import { CloudStateIcon, InboxStateIcon, INK, LockStateIcon, PrinterStateIcon, type CloudState, type PState } from './icons';

type Mode = 'cloud' | 'phone';

/** Language icon: the A turns into अ and back, so it says "language" without words. */
function LangIcon({ hi, size = 46 }: { hi: boolean; size?: number }) {
  return (
    <svg className="ti" width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden>
      <rect x="8" y="10" width="40" height="34" rx="10" fill="#ece6ff" stroke={INK} strokeWidth="2.8" />
      <path d="M18 44l-4 10 12-10" fill="#ece6ff" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.text key={hi ? 'hi' : 'en'} x="28" y="35" textAnchor="middle" fontSize="20" fontWeight="900" fill="#5b3fb3" fontFamily="Switzer, Inter, sans-serif" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
          {hi ? 'अ' : 'A'}
        </motion.text>
      </AnimatePresence>
      <circle cx="50" cy="44" r="9" fill="#fff1c7" stroke={INK} strokeWidth="2.4" />
      <text x="50" y="48" textAnchor="middle" fontSize="10" fontWeight="900" fill={INK} fontFamily="Switzer, Inter, sans-serif">
        {hi ? 'A' : 'अ'}
      </text>
    </svg>
  );
}

function HelpIcon({ size = 46 }: { size?: number }) {
  return (
    <svg className="ti" width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden>
      <circle cx="32" cy="32" r="22" fill="#fff1c7" stroke={INK} strokeWidth="2.8" />
      <motion.g animate={{ rotate: [0, -12, 12, 0] }} transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 2.4 }} style={{ originX: 0.5, originY: 0.5 }}>
        <path d="M25 26a7 7 0 1 1 9.6 6.5c-1.6.7-2.6 2-2.6 3.8V38" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
        <circle cx="32" cy="45" r="2.4" fill={INK} />
      </motion.g>
    </svg>
  );
}

function StatTile({ icon, title, sub, tone, onClick }: { icon: ReactNode; title: string; sub: string; tone: string; onClick?: () => void }) {
  return (
    <motion.button type="button" className="a9-stat" style={{ ['--soft' as string]: tone }} onClick={onClick} whileTap={{ scale: 0.95 }}>
      <span className="a9-stat-ic">{icon}</span>
      <b>{title}</b>
      <small>{sub}</small>
    </motion.button>
  );
}

export function MeScreen({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [mode, setMode] = useState<Mode>('cloud');
  const [sync, setSync] = useState<CloudState>('syncing');
  const [hi, setHi] = useState(false);
  const [printed, setPrinted] = useState<Record<string, PState>>({});
  const [notify, setNotify] = useState(false);

  useEffect(() => {
    if (sync !== 'syncing') return;
    const t = window.setTimeout(() => setSync('synced'), 2000);
    return () => window.clearTimeout(t);
  }, [sync]);

  const pickMode = (m: Mode) => {
    setMode(m);
    setSync(m === 'cloud' ? 'syncing' : 'offline');
  };
  const printOne = (id: string) => {
    setPrinted((p) => ({ ...p, [id]: 'printing' }));
    window.setTimeout(() => setPrinted((p) => ({ ...p, [id]: 'done' })), 2400);
  };
  const waiting = INBOX.filter((i) => printed[i.id] !== 'done').length;

  return (
    <div className="a9-me">
      <section className="a9-profile">
        <motion.span className="a9-avatar" initial={{ scale: 0.6, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
          PN
        </motion.span>
        <div>
          <h1>Priya Nair</h1>
          <p>Teacher · Kochi · +91 94470 21863</p>
        </div>
      </section>

      <div className="a9-stats">
        <StatTile icon={<CloudStateIcon state={sync} size={46} />} title={sync === 'synced' ? 'Synced' : sync === 'syncing' ? 'Syncing…' : 'Phone only'} sub={mode === 'cloud' ? 'Phone + website' : 'Not on website'} tone="#dff0ff" onClick={() => mode === 'cloud' && setSync('syncing')} />
        <StatTile icon={<InboxStateIcon count={waiting} size={46} />} title={`${waiting} to print`} sub="Print inbox" tone="#ece6ff" />
        <StatTile icon={<LockStateIcon locked size={46} delay={0.7} />} title="Plus" sub="Coming soon" tone="#fff1c7" />
        <StatTile icon={<PrinterStateIcon state="ready" size={46} />} title="A4 Lite" sub="Ready · 64%" tone="#d9f1e3" onClick={() => onNavigate('print')} />
        <StatTile icon={<LangIcon hi={hi} />} title={hi ? 'हिंदी' : 'English'} sub="Tap to switch" tone="#ece6ff" onClick={() => setHi((h) => !h)} />
        <StatTile icon={<HelpIcon />} title="Help" sub="WhatsApp us" tone="#fff1c7" />
      </div>

      <section className="a9-card">
        <h2>Where your pages are kept</h2>
        <div className="a9-mode" role="radiogroup" aria-label="Where pages are kept">
          {(['cloud', 'phone'] as const).map((m) => (
            <motion.button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? 'on' : ''} onClick={() => pickMode(m)} whileTap={{ scale: 0.96 }}>
              <CloudStateIcon state={m === 'cloud' ? (mode === 'cloud' ? sync : 'synced') : 'offline'} size={40} />
              <b>{m === 'cloud' ? 'Cloud sync' : 'This phone only'}</b>
              <small>{m === 'cloud' ? 'See pages on seznik.in too' : 'Nothing leaves the phone'}</small>
            </motion.button>
          ))}
        </div>
        {mode === 'cloud' ? (
          <div className="a9-storage">
            <span>
              <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: 0.25 }} transition={{ duration: 1, delay: 0.3 }} />
            </span>
            <small>12.4 MB used of 50 MB · Plus gives 200 MB</small>
          </div>
        ) : null}
      </section>

      <section className="a9-card">
        <h2>Print inbox</h2>
        <p className="a9-card-sub">Pages sent from the website or your AI (Claude, ChatGPT, Gemini, Cursor) land here.</p>
        <ul className="a9-inbox-list">
          {INBOX.map((it, i) => {
            const st = printed[it.id];
            return (
              <motion.li key={it.id} initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 * i, type: 'spring', stiffness: 260, damping: 20 }}>
                <span className={`a9-from is-${it.from === 'Website' ? 'web' : 'ai'}`}>{it.from === 'Website' ? 'Web' : 'AI'}</span>
                <span className="a9-inbox-t">
                  <b>{it.title}</b>
                  <small>
                    {it.from} · {it.when}
                  </small>
                </span>
                <motion.button type="button" className={`a9-print-btn${st ? ` is-${st}` : ''}`} onClick={() => printOne(it.id)} disabled={!!st} whileTap={{ scale: 0.9 }} aria-label={`Print ${it.title}`}>
                  <PrinterStateIcon state={st ?? 'ready'} size={34} />
                  <span>{st === 'done' ? 'Printed' : st === 'printing' ? 'Printing' : 'Print'}</span>
                </motion.button>
              </motion.li>
            );
          })}
        </ul>
      </section>

      <section className="a9-card a9-legend">
        <h2>What the icons say</h2>
        <ul>
          <li>
            <CloudStateIcon state="synced" size={36} />
            <span>Tick on the cloud: saved on your phone and the website.</span>
          </li>
          <li>
            <CloudStateIcon state="syncing" size={36} />
            <span>Spinning arrows: saving right now.</span>
          </li>
          <li>
            <CloudStateIcon state="offline" size={36} />
            <span>Cross on the cloud: only on this phone.</span>
          </li>
          <li>
            <PrinterStateIcon state="off" size={36} />
            <span>Red line on the printer: it is off or too far away.</span>
          </li>
          <li>
            <PrinterStateIcon state="printing" size={36} />
            <span>Paper coming out: printing.</span>
          </li>
          <li>
            <LockStateIcon locked size={36} delay={1} />
            <span>Yellow lock: a Plus design, coming soon.</span>
          </li>
        </ul>
      </section>

      <section className="a9-plus">
        <LockStateIcon locked size={58} delay={0.9} />
        <div>
          <h2>Seznik Plus is coming</h2>
          <p>50 premium templates, 200 MB cloud sync, no watermark on cards and certificates.</p>
          <motion.button type="button" className={`a9-btn${notify ? ' is-soft' : ''}`} onClick={() => setNotify((n) => !n)} whileTap={{ scale: 0.95 }}>
            {notify ? 'We will tell you first' : 'Tell me when it is ready'}
          </motion.button>
        </div>
      </section>

      <section className="a9-card a9-settings">
        {[
          ['Darken PDFs for thermal', 'On'],
          ['Default paper', 'A4'],
          ['Shop long-life paper', '›'],
          ['Privacy & data', '›'],
        ].map(([k, v]) => (
          <button key={k} type="button">
            <span>{k}</span>
            <em>{v}</em>
          </button>
        ))}
        <button type="button" className="is-danger">
          <span>Sign out</span>
        </button>
      </section>
    </div>
  );
}
