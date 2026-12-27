import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { AppPage } from '../types';
import { BatteryIcon, CloudIcon, G, Glyph, InboxIcon, LockIcon, PrinterIcon, ShopIcon, SparkleIcon, type CloudState } from './icons';

type JobState = 'new' | 'printing' | 'printed';
const JOBS: { id: string; title: string; from: string; ai: boolean; when: string }[] = [
  { id: 'j1', title: 'Rent receipt · Mr. Khan', from: 'Claude', ai: true, when: '2 min ago' },
  { id: 'j2', title: 'Hearing list · 28 Dec', from: 'seznik.in', ai: false, when: '1 hour ago' },
  { id: 'j3', title: 'Times table worksheet', from: 'ChatGPT', ai: true, when: 'Yesterday' },
];

export function Me({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [sync, setSync] = useState<CloudState>('synced');
  const [jobs, setJobs] = useState<Record<string, JobState>>({ j1: 'new', j2: 'new', j3: 'printed' });
  const [notify, setNotify] = useState(false);
  const [lang, setLang] = useState<'English' | 'हिन्दी'>('English');
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const syncNow = () => {
    setSync('syncing');
    later(() => setSync('synced'), 1800);
  };
  const toggleCloud = () => {
    if (sync === 'offline') syncNow();
    else setSync('offline');
  };
  const printJob = (id: string) => {
    setJobs((j) => ({ ...j, [id]: 'printing' }));
    later(() => setJobs((j) => ({ ...j, [id]: 'printed' })), 2600);
  };
  const waiting = Object.values(jobs).filter((s) => s !== 'printed').length;

  return (
    <div className="a2-me">
      <header className="a2-me-h">
        <span className="a2-avatar">AV</span>
        <div>
          <b>Anjali Verma</b>
          <small>Advocate · Jhansi · +91 98390 24410</small>
        </div>
        <motion.button className="a2-round" whileTap={{ scale: 0.88 }} aria-label="Edit profile">
          <Glyph d={G.pencil} size={18} />
        </motion.button>
      </header>

      <section className={`a2-card cloud ${sync}`}>
        <div className="a2-card-h">
          <span className="a2-tile sky big">
            <CloudIcon size={40} state={sync} />
          </span>
          <div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.b key={sync} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }}>
                {sync === 'synced' ? 'Synced with the website' : sync === 'syncing' ? 'Syncing 3 pages…' : 'This phone only'}
              </motion.b>
            </AnimatePresence>
            <small>{sync === 'offline' ? 'Pages stay on this phone. Nothing goes online.' : 'Same pages on your phone and at seznik.in'}</small>
          </div>
          <button className={`a2-switch${sync !== 'offline' ? ' on' : ''}`} onClick={toggleCloud} aria-label="Cloud sync">
            <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 32 }} />
          </button>
        </div>
        <div className="a2-meter">
          <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: sync === 'offline' ? 0 : 0.18 }} transition={{ type: 'spring', stiffness: 80, damping: 18 }} />
        </div>
        <div className="a2-card-f">
          <small>{sync === 'offline' ? '64 pages on this phone' : '36 MB used · Plus gives 200 MB · synced 2 min ago'}</small>
          {sync !== 'offline' ? (
            <button onClick={syncNow} disabled={sync === 'syncing'}>
              Sync now
            </button>
          ) : null}
        </div>
      </section>

      <section className="a2-card">
        <div className="a2-card-h">
          <span className="a2-tile mint big">
            <InboxIcon size={40} count={waiting} play={waiting > 0} />
          </span>
          <div>
            <b>Print inbox</b>
            <small>Pages sent from the website or your own AI</small>
          </div>
        </div>
        <ul className="a2-jobs">
          {JOBS.map((j) => {
            const st = jobs[j.id];
            return (
              <motion.li key={j.id} layout>
                <span className={`a2-from${j.ai ? ' ai' : ''}`}>{j.ai ? <SparkleIcon size={18} play={false} /> : <Glyph d={G.globe} size={16} />}</span>
                <span className="a2-job-t">
                  <b>{j.title}</b>
                  <small>
                    {j.from} · {j.when}
                  </small>
                </span>
                <motion.button className={`a2-job-btn ${st}`} whileTap={{ scale: 0.9 }} onClick={() => st === 'new' && printJob(j.id)} disabled={st !== 'new'}>
                  <PrinterIcon size={22} state={st === 'printing' ? 'printing' : st === 'printed' ? 'done' : 'ready'} />
                  {st === 'new' ? 'Print' : st === 'printing' ? 'Printing' : 'Printed'}
                </motion.button>
              </motion.li>
            );
          })}
        </ul>
        <div className="a2-ai-connect">
          <b>Claude</b>
          <b>ChatGPT</b>
          <span className="off">Gemini</span>
          <span className="off">Cursor</span>
          <button>Add</button>
        </div>
      </section>

      <section className="a2-card plus">
        <div className="a2-card-h">
          <span className="a2-tile sun big">
            <LockIcon size={40} locked={!notify} />
          </span>
          <div>
            <b>Seznik Plus · coming soon</b>
            <small>50 more templates, 200 MB cloud, priority help</small>
          </div>
        </div>
        <motion.button className={`a2-plus-btn${notify ? ' on' : ''}`} whileTap={{ scale: 0.97 }} onClick={() => setNotify((n) => !n)}>
          {notify ? (
            <>
              <Glyph d={G.check} size={16} stroke="#007a36" width={3} /> We will tell you when it opens
            </>
          ) : (
            'Tell me when it opens'
          )}
        </motion.button>
      </section>

      <section className="a2-card">
        <h3 className="a2-h3 in">My printers</h3>
        <button className="a2-row" onClick={() => onNavigate('print')}>
          <PrinterIcon size={28} state="ready" />
          <span>
            <b>A4 Lite</b>
            <small>Connected · paper loaded</small>
          </span>
          <BatteryIcon size={28} level={82} />
          <em>82%</em>
        </button>
        <button className="a2-row" onClick={() => onNavigate('print')}>
          <PrinterIcon size={28} state="off" />
          <span>
            <b>A4 HD</b>
            <small>Seen yesterday · tap to connect</small>
          </span>
          <BatteryIcon size={28} level={14} />
          <em>14%</em>
        </button>
      </section>

      <section className="a2-card">
        <div className="a2-row static">
          <Glyph d={G.globe} size={22} />
          <span>
            <b>Language</b>
          </span>
          <div className="a2-seg a2-seg-sm lang">
            {(['English', 'हिन्दी'] as const).map((l) => (
              <button key={l} className={lang === l ? 'on' : ''} onClick={() => setLang(l)}>
                {lang === l ? <motion.span layoutId="a2-lang" className="a2-seg-bg" /> : null}
                <span>{l}</span>
              </button>
            ))}
          </div>
        </div>
        <button className="a2-row">
          <ShopIcon size={24} play={false} />
          <span>
            <b>Shop long-life paper</b>
          </span>
          <Glyph d={G.right} size={18} />
        </button>
        <button className="a2-row">
          <Glyph d={G.help} size={22} />
          <span>
            <b>Help on WhatsApp</b>
          </span>
          <Glyph d={G.right} size={18} />
        </button>
        <button className="a2-row">
          <Glyph d={G.shield} size={22} />
          <span>
            <b>Privacy</b>
          </span>
          <Glyph d={G.right} size={18} />
        </button>
        <button className="a2-row danger">
          <Glyph d={G.out} size={22} stroke="#c93d26" />
          <span>
            <b>Sign out</b>
          </span>
        </button>
      </section>
      <p className="a2-ver">Seznik A4 · version 3.0 prototype</p>
      <div className="a2-end" />
    </div>
  );
}
