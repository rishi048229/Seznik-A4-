/** A5 me: who you are, My details, saved people, cloud sync, print inbox, Plus and settings. */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

import type { AppPage } from '../types';
import { CloudIcon, Icon, LockIcon, PrinterIcon, type CloudState, type PrinterState } from './icons';
import { INBOX, type Persona, type PersonaId } from './data';
import { PersonaSwitch, useToast } from './parts';

export function Me({ persona, onChoose, onNavigate }: { persona: Persona; onChoose: (id: PersonaId) => void; onNavigate: (p: AppPage) => void }) {
  const [mode, setMode] = useState<'cloud' | 'phone'>('cloud');
  const [cloud, setCloud] = useState<CloudState>('synced');
  const [jobs, setJobs] = useState<Record<number, PrinterState>>({});
  const [notify, setNotify] = useState(false);
  const [peek, setPeek] = useState(false);
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const toast = useToast();
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  const me = persona.people[0];
  const switchMode = (m: 'cloud' | 'phone') => {
    setMode(m);
    if (m === 'phone') setCloud('offline');
    else {
      setCloud('syncing');
      later(1600, () => setCloud('synced'));
    }
  };
  const syncNow = () => {
    if (mode === 'phone') return toast.show('Turn on cloud sync first');
    setCloud('syncing');
    later(1500, () => setCloud('synced'));
  };
  const printJob = (i: number) => {
    setJobs((j) => ({ ...j, [i]: 'printing' }));
    later(2200, () => setJobs((j) => ({ ...j, [i]: 'done' })));
  };

  return (
    <div className="a5-page a5-me">
      <motion.header className="a5-me-head" animate={{ backgroundColor: persona.tint }}>
        <div className="a5-me-id">
          <motion.div className="a5-avatar big" initial="rest" animate="play" key={persona.id}>
            <span className="a5-initials">{me.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
            <span className="a5-avatar-badge"><Icon name={persona.glyph} size={20} /></span>
          </motion.div>
          <div>
            <h1>{me.name}</h1>
            <p>{persona.role}</p>
          </div>
        </div>
        <PersonaSwitch persona={persona} onChoose={onChoose} />
      </motion.header>

      <div className="a5-stack">
        <motion.section className="a5-card a5-details" initial="rest" whileHover="play">
          <div className="a5-h2">
            <h2><span className="a5-inline-ico"><Icon name="idcard" size={24} /></span>My details</h2>
            <button onClick={() => toast.show('Edit My details')}>Edit</button>
          </div>
          <dl>
            <div><dt>Name</dt><dd>{me.name}</dd></div>
            <div><dt>{me.rel === 'W/o' ? 'Husband' : 'Father'}</dt><dd>{me.father}</dd></div>
            <div><dt>Address</dt><dd>{me.address}</dd></div>
            <div><dt>Phone</dt><dd>+91 98110 4•••2</dd></div>
          </dl>
          <div className="a5-people">
            <span>Also saved:</span>
            {persona.people.slice(1).map((p) => <span key={p.name} className="a5-chip">{p.tag}: {p.name}</span>)}
            <button className="a5-chip ghost" onClick={() => toast.show('Add a person')}>+ Add</button>
          </div>
        </motion.section>

        <section className="a5-card a5-sync">
          <div className="a5-sync-top">
            <span className="a5-doc-ico big"><CloudIcon state={cloud} size={38} /></span>
            <div>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.h2 key={cloud} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }}>
                  {cloud === 'synced' ? 'All synced' : cloud === 'syncing' ? 'Syncing 3 files…' : 'Only on this phone'}
                </motion.h2>
              </AnimatePresence>
              <p>{mode === 'cloud' ? 'Your pages open on the website too · 14.2 MB' : 'Nothing leaves this phone. Pages are not on the website.'}</p>
            </div>
          </div>
          <div className="a5-seg">
            {(['cloud', 'phone'] as const).map((m) => (
              <button key={m} className={mode === m ? 'on' : ''} onClick={() => switchMode(m)}>
                {mode === m && <motion.span layoutId="a5-mode" className="a5-seg-bg" />}
                <span>{m === 'cloud' ? 'Cloud sync' : 'This phone only'}</span>
              </button>
            ))}
          </div>
          <button className="a5-link" onClick={syncNow}>Sync now</button>
        </section>

        <section className="a5-card a5-inbox">
          <div className="a5-h2">
            <h2><span className="a5-inline-ico"><Icon name="inbox" size={24} /></span>Print inbox</h2>
            <span className="a5-count">{INBOX.length - Object.values(jobs).filter((j) => j === 'done').length} waiting</span>
          </div>
          <p className="a5-sub">Pages sent from the website or from your own AI arrive here.</p>
          {INBOX.map((j, i) => {
            const st = jobs[i] ?? 'idle';
            return (
              <div key={j.t} className="a5-job-row">
                <span className="a5-from">{j.from}</span>
                <span className="a5-job-txt"><b>{j.t}</b><small>{j.pages} {j.pages > 1 ? 'pages' : 'page'} · {j.when}</small></span>
                <motion.button className={`a5-job-btn is-${st}`} whileTap={{ scale: 0.9 }} onClick={() => st === 'idle' && printJob(i)} aria-label={st === 'done' ? 'Printed' : 'Print'}>
                  <PrinterIcon state={st} size={26} />
                </motion.button>
              </div>
            );
          })}
          <div className="a5-ais">Connected: <b>Claude</b> · <b>ChatGPT</b> · <button onClick={() => toast.show('Connect Gemini or Cursor over MCP')}>+ Gemini, Cursor</button></div>
        </section>

        <motion.section className="a5-card a5-plus-card" initial="rest" whileHover="play">
          <div className="a5-plus-top">
            <motion.button className="a5-lockbox" whileTap={{ scale: 0.9 }} aria-label="Plus is locked for now" onClick={() => {
              setPeek(true);
              later(900, () => setPeek(false));
            }}>
              <LockIcon locked={!peek} size={34} />
            </motion.button>
            <div>
              <h2>Seznik Plus <span className="a5-soon">Coming soon</span></h2>
              <p>50 Plus templates, 200 MB cloud, batch printing.</p>
            </div>
          </div>
          <motion.button className={`a5-btn ${notify ? 'ghost' : 'main'} wide`} whileTap={{ scale: 0.97 }} onClick={() => setNotify((n) => !n)} initial="rest" animate={notify ? 'play' : 'rest'}>
            <Icon name="bell" size={22} /> {notify ? 'We’ll tell you when it’s ready' : 'Tell me when it’s ready'}
          </motion.button>
        </motion.section>

        <section className="a5-card a5-settings">
          <div className="a5-set">
            <span>Language</span>
            <div className="a5-seg small">
              {(['en', 'hi'] as const).map((l) => (
                <button key={l} className={lang === l ? 'on' : ''} onClick={() => setLang(l)}>
                  {lang === l && <motion.span layoutId="a5-lang" className="a5-seg-bg" />}
                  <span>{l === 'en' ? 'English' : 'हिन्दी'}</span>
                </button>
              ))}
            </div>
          </div>
          <button className="a5-set" onClick={() => onNavigate('print')}><span>Printers</span><small>A4 Lite, A4 HD ›</small></button>
          <button className="a5-set" onClick={() => toast.show('Opens the Seznik shop')}><span>Shop long-life paper</span><small>Prints that last ›</small></button>
          <button className="a5-set" onClick={() => toast.show('Help and support')}><span>Help & support</span><small>Call, WhatsApp ›</small></button>
          <button className="a5-set danger" onClick={() => toast.show('Signed out (demo)')}><span>Sign out</span></button>
        </section>
      </div>
      {toast.node}
    </div>
  );
}
