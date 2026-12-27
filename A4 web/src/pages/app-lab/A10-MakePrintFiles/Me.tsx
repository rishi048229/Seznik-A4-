/** A10 account: profile, cloud sync, print inbox and connected AIs, Plus, printers, settings. */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

import type { AppPage } from '../types';
import { BatteryIcon, CloudIcon, Icon, LockIcon, PrinterIcon, type CloudState } from './icons';
import { INBOX, ME, PRINTERS } from './data';
import { useToast } from './parts';

const ease = [0.65, 0, 0.35, 1] as const;
const AIS = [
  { n: 'Claude', on: true },
  { n: 'ChatGPT', on: true },
  { n: 'Gemini', on: false },
  { n: 'Cursor', on: false },
];

export function Me({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [mode, setMode] = useState<'cloud' | 'phone'>('cloud');
  const [cloud, setCloud] = useState<CloudState>('synced');
  const [ais, setAis] = useState(AIS);
  const [notify, setNotify] = useState(false);
  const [locked, setLocked] = useState(false);
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const toast = useToast();
  const timers = useRef<number[]>([]);
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
  // The Plus lock closes once, just after the screen opens, to say "this is locked for now".
  useEffect(() => {
    const t = window.setTimeout(() => setLocked(true), 700);
    const list = timers.current;
    return () => {
      window.clearTimeout(t);
      list.forEach((x) => window.clearTimeout(x));
    };
  }, []);

  const switchMode = (m: 'cloud' | 'phone') => {
    setMode(m);
    if (m === 'phone') return setCloud('offline');
    setCloud('syncing');
    later(1500, () => setCloud('synced'));
  };
  const connectAi = (n: string) => {
    setAis((list) => list.map((a) => (a.n === n ? { ...a, on: !a.on } : a)));
    toast.show(ais.find((a) => a.n === n)?.on ? `${n} disconnected` : `${n} connected over MCP: it can send pages to print`);
  };

  return (
    <div className="a10-me">
      <header className="a10-tbar">
        <button className="a10-back" onClick={() => onNavigate('home')} aria-label="Back">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden><path d="M11 3L5 9l6 6" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
        </button>
        <div className="a10-crumb"><small>ACCOUNT</small><b>Me</b></div>
      </header>

      <div className="a10-me-scroll">
        <div className="a10-card a10-profile">
          <span className="a10-avatar big">{ME.initials}</span>
          <span><b>{ME.name}</b><small>{ME.phone} · signed in with phone</small></span>
          <button className="a10-ghost" onClick={() => toast.show('Edit My details: used to autofill forms')}>My details</button>
        </div>

        <div className="a10-label">Cloud sync</div>
        <div className="a10-card a10-cloud">
          <div className="a10-cloud-top">
            <span className="a10-cloud-ico"><CloudIcon state={cloud} size={34} /></span>
            <span>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.b key={cloud} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: 0.25, ease }}>
                  {cloud === 'synced' ? 'Synced 2 min ago' : cloud === 'syncing' ? 'Syncing 38 files…' : 'This phone only'}
                </motion.b>
              </AnimatePresence>
              <small>{mode === 'cloud' ? 'Same files on the phone and seznik website' : 'Files stay here. Sign in on the web shows nothing new.'}</small>
            </span>
          </div>
          <div className="a10-kvs">
            <div><small>Used</small><b>12.4 MB</b></div>
            <div><small>Files</small><b>38</b></div>
            <div><small>With Plus</small><b>200 MB</b></div>
          </div>
          <div className="a10-mseg">
            {(['cloud', 'phone'] as const).map((m) => (
              <button key={m} className={mode === m ? 'on' : ''} onClick={() => switchMode(m)}>
                {mode === m && <motion.span className="a10-mseg-bg" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22, ease }} />}
                <span>{m === 'cloud' ? 'Cloud sync' : 'This phone only'}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="a10-label">Print inbox <button onClick={() => onNavigate('print')}>{INBOX.length} waiting →</button></div>
        <div className="a10-card a10-ais">
          <p>Pages from the website and from your own AI arrive in the inbox and print on your Seznik.</p>
          <div className="a10-ai-grid">
            {ais.map((a) => (
              <button key={a.n} className={`a10-ai${a.on ? ' on' : ''}`} onClick={() => connectAi(a.n)}>
                <b>{a.n}</b>
                <small>{a.on ? 'Connected' : 'Connect'}</small>
                <motion.i animate={{ scale: a.on ? 1 : 0.6, opacity: a.on ? 1 : 0.35 }} transition={{ duration: 0.25, ease }} />
              </button>
            ))}
          </div>
        </div>

        <div className="a10-label">Plus</div>
        <motion.div className="a10-card a10-plus-card" initial="rest" whileHover="play">
          <div className="a10-plus-top">
            <motion.button className="a10-lockbox" onClick={() => setLocked((l) => !l)} whileTap={{ scale: 0.92 }} aria-label="Plus lock">
              <LockIcon locked={locked} size={30} />
            </motion.button>
            <span><b>Seznik Plus <em>Coming soon</em></b><small>50 Plus templates · 200 MB cloud · batch print</small></span>
          </div>
          <button className={notify ? 'a10-ghost wide' : 'a10-main'} onClick={() => setNotify((n) => !n)}>
            {notify ? '✓ We will tell you' : 'Notify me'}
          </button>
        </motion.div>

        <div className="a10-label">Printers</div>
        <div className="a10-table">
          {PRINTERS.map((p) => (
            <button key={p.id} className="a10-tr a10-set" onClick={() => onNavigate('print')}>
              <PrinterIcon state={p.id === 'lite' ? 'idle' : 'off'} size={20} />
              <b>{p.full}</b>
              <span className="a10-kv"><BatteryIcon level={p.level} size={16} /> {Math.round(p.level * 100)}%</span>
            </button>
          ))}
        </div>

        <div className="a10-label">Settings</div>
        <div className="a10-table">
          <div className="a10-tr a10-set">
            <Icon name="book" size={20} />
            <b>Language</b>
            <div className="a10-mseg small">
              {(['en', 'hi'] as const).map((l) => (
                <button key={l} className={lang === l ? 'on' : ''} onClick={() => setLang(l)}>
                  {lang === l && <motion.span className="a10-mseg-bg" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22, ease }} />}
                  <span>{l === 'en' ? 'English' : 'हिन्दी'}</span>
                </button>
              ))}
            </div>
          </div>
          {([['brief', 'Shop long-life paper', 'For pages that must last'], ['template', 'Default darkness', 'Normal'], ['inbox', 'Help & support', 'Call or WhatsApp']] as const).map(([ic, t, v]) => (
            <motion.button key={t} className="a10-tr a10-set" initial="rest" whileHover="play" onClick={() => toast.show(t)}>
              <Icon name={ic} size={20} />
              <b>{t}</b>
              <small>{v}</small>
            </motion.button>
          ))}
          <button className="a10-tr a10-set danger" onClick={() => toast.show('Signed out (demo)')}><b>Sign out</b></button>
        </div>
      </div>
      {toast.node}
    </div>
  );
}
