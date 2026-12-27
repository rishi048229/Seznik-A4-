import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { AppPage } from '../types';
import { BatteryG, CloudG, InboxG, L, Line, LockG, PrinterG, RollG, SparkG, type CloudState } from './glyphs';

type Job = 'new' | 'printing' | 'printed';
const JOBS = [
  { id: 'a', from: 'Claude', ai: true, title: 'Rent receipt · Mr. Khan', when: '2 min' },
  { id: 'b', from: 'Website', ai: false, title: 'Hearing list · 28 Dec', when: '1 h' },
  { id: 'c', from: 'Cursor', ai: true, title: 'Notice to tenant', when: '3 h' },
  { id: 'd', from: 'ChatGPT', ai: true, title: 'Times table worksheet', when: 'Yesterday' },
];

export function Me({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [sync, setSync] = useState<CloudState>('synced');
  const [jobs, setJobs] = useState<Record<string, Job>>({ a: 'new', b: 'new', c: 'printed', d: 'printed' });
  const [plus, setPlus] = useState(false);
  const [lang, setLang] = useState<'EN' | 'हि'>('EN');
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  const mode = (cloud: boolean) => {
    if (!cloud) {
      setSync('offline');
      return;
    }
    setSync('syncing');
    later(() => setSync('synced'), 1700);
  };
  const print = (id: string) => {
    setJobs((j) => ({ ...j, [id]: 'printing' }));
    later(() => setJobs((j) => ({ ...j, [id]: 'printed' })), 2400);
  };
  const waiting = Object.values(jobs).filter((s) => s !== 'printed').length;

  return (
    <div className="a7-me">
      <header className="a7-me-h">
        <motion.span className="a7-ava" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          AV
        </motion.span>
        <div>
          <h1>Anjali Verma</h1>
          <p>Advocate · Jhansi</p>
        </div>
        <motion.button className="a7-iconbtn" whileTap={{ scale: 0.88 }} aria-label="Edit profile">
          <Line d={L.edit} size={18} />
        </motion.button>
      </header>

      <section className={`a7-box sync ${sync}`}>
        <div className="a7-box-h">
          <CloudG size={30} state={sync} />
          <div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.b key={sync} initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -6, opacity: 0 }}>
                {sync === 'synced' ? 'Synced with seznik.in' : sync === 'syncing' ? 'Syncing 3 pages…' : 'This phone only'}
              </motion.b>
            </AnimatePresence>
            <small>{sync === 'offline' ? 'Nothing leaves this phone' : '36 MB used · Plus gives 200 MB'}</small>
          </div>
        </div>
        <div className="a7-mode" role="tablist">
          {[true, false].map((c) => {
            const on = (sync !== 'offline') === c;
            return (
              <button key={String(c)} role="tab" aria-selected={on} className={on ? 'on' : ''} onClick={() => mode(c)}>
                {on ? <motion.span layoutId="a7-mode" className="a7-mode-on" /> : null}
                <span>{c ? 'Cloud sync' : 'This phone only'}</span>
              </button>
            );
          })}
        </div>
        <div className="a7-ticks" aria-hidden="true">
          {Array.from({ length: 20 }, (_, i) => (
            <motion.i key={i} initial={{ opacity: 0.12 }} animate={{ opacity: sync !== 'offline' && i < 4 ? 1 : 0.12 }} transition={{ delay: i * 0.03 }} />
          ))}
        </div>
      </section>

      <section className="a7-box">
        <div className="a7-box-h">
          <InboxG size={30} count={waiting} />
          <div>
            <b>Print inbox</b>
            <small>{waiting ? `${waiting} waiting · from the website and your AI` : 'All printed'}</small>
          </div>
        </div>
        <ul className="a7-jobs">
          {JOBS.map((j) => {
            const st = jobs[j.id];
            return (
              <li key={j.id} className={st}>
                <span className={`a7-src${j.ai ? ' ai' : ''}`}>
                  {j.ai ? <SparkG size={12} play={false} /> : null}
                  {j.from}
                </span>
                <span className="a7-job-t">
                  <b>{j.title}</b>
                  <small>{j.when}</small>
                </span>
                <motion.button whileTap={{ scale: 0.88 }} disabled={st !== 'new'} onClick={() => print(j.id)} aria-label={st === 'new' ? 'Print' : st}>
                  <PrinterG size={20} state={st === 'printing' ? 'printing' : st === 'printed' ? 'done' : 'ready'} glow={st !== 'printed'} />
                </motion.button>
              </li>
            );
          })}
        </ul>
        <p className="a7-mcp">Connect Claude, ChatGPT, Gemini or Cursor over MCP. Pages they make land here.</p>
      </section>

      <section className="a7-box plus">
        <div className="a7-box-h">
          <LockG size={30} locked={!plus} glow={plus} />
          <div>
            <b>Seznik Plus</b>
            <small>Coming soon · 50 Plus templates · 200 MB cloud</small>
          </div>
          <motion.button className={`a7-notify${plus ? ' on' : ''}`} whileTap={{ scale: 0.92 }} onClick={() => setPlus((p) => !p)}>
            {plus ? 'Notified' : 'Notify me'}
          </motion.button>
        </div>
      </section>

      <section className="a7-box">
        <button className="a7-li" onClick={() => onNavigate('print')}>
          <PrinterG size={22} state="ready" glow />
          <span>A4 Lite<small>Connected · paper in</small></span>
          <BatteryG size={22} level={82} />
          <em>82%</em>
        </button>
        <button className="a7-li" onClick={() => onNavigate('print')}>
          <PrinterG size={22} state="off" />
          <span>A4 HD<small>Seen yesterday</small></span>
          <BatteryG size={22} level={14} />
          <em className="low">14%</em>
        </button>
      </section>

      <section className="a7-box">
        <div className="a7-li static">
          <Line d={L.globe} size={20} />
          <span>Language</span>
          <div className="a7-lang">
            {(['EN', 'हि'] as const).map((l) => (
              <button key={l} className={lang === l ? 'on' : ''} onClick={() => setLang(l)}>
                {lang === l ? <motion.span layoutId="a7-lang" className="a7-mode-on" /> : null}
                <span>{l}</span>
              </button>
            ))}
          </div>
        </div>
        <button className="a7-li">
          <RollG size={20} />
          <span>Shop long-life paper</span>
          <Line d={L.right} size={14} />
        </button>
        <button className="a7-li">
          <Line d={L.help} size={20} />
          <span>Help on WhatsApp</span>
          <Line d={L.right} size={14} />
        </button>
        <button className="a7-li danger">
          <Line d={L.out} size={20} />
          <span>Sign out</span>
        </button>
      </section>
      <div className="a7-end" />
    </div>
  );
}
