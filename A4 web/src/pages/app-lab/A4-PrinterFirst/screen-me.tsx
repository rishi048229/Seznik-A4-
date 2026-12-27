import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

import type { AppPage } from '../types';
import { INBOX } from './data';
import { BatteryIcon, CloudIcon, Glyph, InboxIcon, LockIcon, PrinterIcon, type PrinterState, type SyncState } from './icons';
import { MODELS } from './printer';

type Mode = 'cloud' | 'phone';

export function MeScreen({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [mode, setMode] = useState<Mode>('cloud');
  const [sync, setSync] = useState<SyncState>('syncing');
  const [jobs, setJobs] = useState<Record<string, PrinterState>>({});
  const [notify, setNotify] = useState(false);
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const [darken, setDarken] = useState(true);

  useEffect(() => {
    if (sync !== 'syncing') return;
    const t = window.setTimeout(() => setSync('synced'), 2200);
    return () => window.clearTimeout(t);
  }, [sync]);

  const pickMode = (m: Mode) => {
    setMode(m);
    setSync(m === 'cloud' ? 'syncing' : 'offline');
  };

  const printJob = (id: string) => {
    setJobs((j) => ({ ...j, [id]: 'printing' }));
    window.setTimeout(() => setJobs((j) => ({ ...j, [id]: 'done' })), 2600);
  };
  const waiting = INBOX.filter((i) => jobs[i.id] !== 'done').length;

  return (
    <div className="a4-me">
      <section className="a4-profile">
        <motion.span className="a4-avatar" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}>
          RS
        </motion.span>
        <div>
          <h1>Rohit Sharma</h1>
          <small>+91 98110 45672 · Delhi</small>
        </div>
        <span className="a4-plan">Free</span>
      </section>

      <section className="a4-card a4-sync" data-s={sync}>
        <div className="a4-sync-top">
          <span className="a4-sync-ic">
            <CloudIcon state={sync} size={34} />
          </span>
          <div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.strong key={sync} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                {sync === 'syncing' ? 'Syncing your pages…' : sync === 'synced' ? 'Synced with the website' : 'Saved on this phone only'}
              </motion.strong>
            </AnimatePresence>
            <small>{mode === 'cloud' ? '31 pages · 12.4 MB · open them at seznik.in/studio' : 'Nothing leaves this phone. Turn sync on to see pages on the website.'}</small>
          </div>
        </div>
        <div className="a4-seg is-small" role="radiogroup" aria-label="Where pages are kept">
          {(['cloud', 'phone'] as const).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? 'on' : ''} onClick={() => pickMode(m)}>
              {mode === m ? <motion.i layoutId="a4-mode-bg" className="a4-seg-bg" /> : null}
              <span>{m === 'cloud' ? 'Cloud sync' : 'This phone only'}</span>
            </button>
          ))}
        </div>
        {mode === 'cloud' ? (
          <div className="a4-storage">
            <span>
              <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: 0.25 }} transition={{ duration: 1, delay: 0.3 }} />
            </span>
            <small>12.4 MB of 50 MB · Plus gives 200 MB</small>
            <button type="button" onClick={() => setSync('syncing')} disabled={sync === 'syncing'}>
              Sync now
            </button>
          </div>
        ) : null}
      </section>

      <section className="a4-card">
        <div className="a4-row-head">
          <h2>
            <InboxIcon count={waiting} size={20} /> Print inbox
          </h2>
          <span>{waiting} waiting</span>
        </div>
        <ul className="a4-inbox">
          {INBOX.map((it, i) => {
            const st = jobs[it.id];
            return (
              <motion.li key={it.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.12 * i }} className={st === 'done' ? 'is-done' : ''}>
                <span className={`a4-src is-${it.via}`}>{it.via === 'ai' ? <Glyph name="ai" size={16} /> : <Glyph name="web" size={16} />}</span>
                <div>
                  <strong>{it.title}</strong>
                  <small>
                    {it.from} · {it.when} · {it.pages} {it.pages > 1 ? 'pages' : 'page'}
                  </small>
                </div>
                <motion.button type="button" className="a4-inbox-go" onClick={() => printJob(it.id)} disabled={!!st} whileTap={{ scale: 0.9 }} aria-label={`Print ${it.title}`}>
                  <PrinterIcon state={st ?? 'ready'} size={20} />
                </motion.button>
              </motion.li>
            );
          })}
        </ul>
        <p className="a4-ai-line">
          Send pages from your AI: <b>Claude</b> · <b>ChatGPT</b> · <b>Gemini</b> · <b>Cursor</b> <em>over MCP</em>
        </p>
      </section>

      <section className="a4-card">
        <div className="a4-row-head">
          <h2>My printers</h2>
          <button type="button" className="a4-link" onClick={() => onNavigate('print')}>
            Add
          </button>
        </div>
        {(
          [
            { m: 'a4-hd', name: 'Rohit’s A4 HD', st: 'ready', note: 'Connected · 38 sheets', batt: 82 },
            { m: 'a4-lite', name: 'Office A4 Lite', st: 'off', note: 'Seen 2 days ago', batt: null },
          ] as const
        ).map((p) => (
          <button key={p.m} type="button" className="a4-myprinter" onClick={() => onNavigate('home')}>
            <img src={MODELS[p.m].src} alt="" width={84} height={Math.round(84 / MODELS[p.m].aspect)} />
            <span>
              <strong>{p.name}</strong>
              <small>{p.note}</small>
            </span>
            <BatteryIcon level={p.batt} size={20} />
            <PrinterIcon state={p.st} size={22} />
          </button>
        ))}
      </section>

      <section className="a4-plus">
        <div className="a4-plus-top">
          <span className="a4-plus-lock">
            <LockIcon locked size={30} delay={0.6} />
          </span>
          <div>
            <span className="a4-kicker">Coming soon</span>
            <h2>Seznik Plus</h2>
          </div>
        </div>
        <ul>
          <li>50 premium templates with real previews</li>
          <li>200 MB cloud sync between phone and website</li>
          <li>Visiting cards, certificates and stencils without watermark</li>
        </ul>
        <motion.button type="button" className={`a4-plus-btn${notify ? ' on' : ''}`} onClick={() => setNotify((n) => !n)} whileTap={{ scale: 0.95 }}>
          {notify ? '✓ We’ll tell you first' : 'Tell me when it’s ready'}
        </motion.button>
      </section>

      <section className="a4-card a4-settings">
        <h2>Settings</h2>
        <div className="a4-set">
          <Glyph name="language" size={20} />
          <span>Language</span>
          <div className="a4-seg is-tiny">
            {(['en', 'hi'] as const).map((l) => (
              <button key={l} type="button" className={lang === l ? 'on' : ''} onClick={() => setLang(l)}>
                {lang === l ? <motion.i layoutId="a4-lang-bg" className="a4-seg-bg" /> : null}
                <span>{l === 'en' ? 'English' : 'हिंदी'}</span>
              </button>
            ))}
          </div>
        </div>
        <label className="a4-set">
          <Glyph name="darken" size={20} />
          <span>
            Darken PDFs for thermal
            <small>Faint scans print clearly</small>
          </span>
          <span className="a4-switch is-inline">
            <input type="checkbox" checked={darken} onChange={(e) => setDarken(e.target.checked)} />
            <i aria-hidden />
          </span>
        </label>
        <button type="button" className="a4-set">
          <Glyph name="shop" size={20} />
          <span>
            Shop long-life paper
            <small>For documents that must last years</small>
          </span>
          <em>›</em>
        </button>
        <button type="button" className="a4-set">
          <Glyph name="help" size={20} />
          <span>Help & WhatsApp support</span>
          <em>›</em>
        </button>
        <button type="button" className="a4-set is-danger">
          <span>Sign out</span>
        </button>
      </section>
    </div>
  );
}
