/**
 * Me: account, cloud sync with its own small activity log, where print-inbox pages come from (website and AI
 * apps, each with an auto-print switch), Plus, printers and settings. Every state has a badge.
 */
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

import type { AppPage } from '../types';
import { Header, TabBar } from './chrome';
import { Glyph, StateBadge, Tile, type Badge } from './icons';

type Mode = 'cloud' | 'phone';
type Sync = 'syncing' | 'synced' | 'offline';

const SOURCES: { name: string; kind: string; pages: string; auto: boolean }[] = [
  { name: 'Website', kind: 'seznik.in studio', pages: '18 pages this week', auto: true },
  { name: 'Claude', kind: 'Connected over MCP', pages: '6 pages this week', auto: false },
  { name: 'ChatGPT', kind: 'Connected over MCP', pages: '4 pages this week', auto: false },
  { name: 'Gemini', kind: 'Connected over MCP', pages: '4 pages this week', auto: false },
  { name: 'Cursor', kind: 'Connected over MCP', pages: '1 page this week', auto: false },
];

function Switch({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button className={`a8-switch${on ? ' on' : ''}`} role="switch" aria-checked={on} aria-label={label} onClick={onChange}>
      <motion.i layout transition={{ type: 'spring', stiffness: 600, damping: 32 }} />
    </button>
  );
}

export function Me({ nav }: { nav: (p: AppPage) => void }) {
  const [mode, setMode] = useState<Mode>('cloud');
  const [sync, setSync] = useState<Sync>('syncing');
  const [synced, setSynced] = useState(3);
  const [auto, setAuto] = useState<Record<string, boolean>>(() => Object.fromEntries(SOURCES.map((s) => [s.name, s.auto])));
  const [notify, setNotify] = useState(false);
  const [lang, setLang] = useState<'en' | 'hi'>('en');

  useEffect(() => {
    if (sync !== 'syncing') return;
    let n = 0;
    const t = window.setInterval(() => {
      n += 1;
      setSynced(Math.min(5, 3 + n));
      if (n >= 2) {
        window.clearInterval(t);
        setSync('synced');
      }
    }, 900);
    return () => window.clearInterval(t);
  }, [sync]);

  const choose = (m: Mode) => {
    setMode(m);
    if (m === 'phone') setSync('offline');
    else {
      setSynced(3);
      setSync('syncing');
    }
  };
  const cloudBadge: Badge = sync === 'syncing' ? 'busy' : sync === 'synced' ? 'ok' : 'off';

  return (
    <div className="a8-screen">
      <Header kicker="Account" title="Me" right={<Tile name="cloud" tint={sync === 'offline' ? 'grey' : 'sky'} badge={cloudBadge} size={36} label={`Cloud ${sync}`} />} />
      <div className="a8-scroll a8-me">
        <div className="a8-profile">
          <span className="a8-avatar">
            RS
            <StateBadge state={cloudBadge} size={15} />
          </span>
          <span className="a8-profile-t">
            <b>Ramesh Kumar Sharma</b>
            <small>Advocate · Tis Hazari Courts, Delhi</small>
            <small>+91 98110 42217</small>
          </span>
          <em className="a8-plan">Free</em>
        </div>

        <div className="a8-stats">
          {[
            { n: '148', l: 'pages printed in December' },
            { n: '2', l: 'waiting in your inbox' },
            { n: '38 MB', l: 'of cloud space used' },
          ].map((s, i) => (
            <motion.div key={s.l} className="a8-stat" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 * i }}>
              <b>{s.n}</b>
              <small>{s.l}</small>
            </motion.div>
          ))}
        </div>

        <section className="a8-card">
          <div className="a8-card-h">
            <Tile name="cloud" tint={sync === 'offline' ? 'grey' : 'sky'} badge={cloudBadge} size={40} />
            <span>
              <b>{sync === 'syncing' ? `Syncing ${synced} of 5 pages…` : sync === 'synced' ? 'Phone and website match' : 'This phone only'}</b>
              <small>{sync === 'offline' ? 'Nothing leaves this phone, so the website will not show these pages.' : sync === 'synced' ? 'Last sync just now · seznik.in' : 'Sending your latest pages'}</small>
            </span>
          </div>
          <div className="a8-seg wide">
            {(
              [
                ['cloud', 'Cloud sync'],
                ['phone', 'This phone only'],
              ] as const
            ).map(([k, l]) => (
              <button key={k} className={mode === k ? 'on' : ''} onClick={() => choose(k)}>
                {mode === k && <motion.i layoutId="a8-mode" />}
                <span>{l}</span>
              </button>
            ))}
          </div>
          <AnimatePresence initial={false}>
            {mode === 'cloud' && (
              <motion.div key="cl" className="a8-cloud-more" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <div className="a8-meter">
                  <div className="a8-bar">
                    <motion.i initial={{ width: 0 }} animate={{ width: '19%' }} transition={{ duration: 0.8, delay: 0.2 }} />
                  </div>
                  <span>
                    38 MB used · <b>200 MB with Plus</b>
                  </span>
                </div>
                <ul className="a8-log">
                  <li>
                    <time>10:44</time>
                    <StateBadge state={sync === 'synced' ? 'ok' : 'busy'} size={12} /> Address affidavit {sync === 'synced' ? 'synced' : 'syncing'}
                  </li>
                  <li>
                    <time>10:30</time>
                    <StateBadge state="ok" size={12} /> 4 pages synced
                  </li>
                  <li>
                    <time>Yest.</time>
                    <StateBadge state="err" size={12} /> Offline 2 h 10 min, caught up later
                  </li>
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <section className="a8-card">
          <div className="a8-card-h">
            <Tile name="inbox" tint="green" badge={2} size={40} active />
            <span>
              <b>Print inbox</b>
              <small>Pages from these places arrive in your feed and print on your printer</small>
            </span>
          </div>
          <div className="a8-sources">
            {SOURCES.map((s) => (
              <div key={s.name} className="a8-source">
                <span className="a8-source-n">
                  {s.name.slice(0, 1)}
                  <StateBadge state="ok" size={11} />
                </span>
                <span className="a8-source-t">
                  <b>{s.name}</b>
                  <small>
                    {s.kind} · {s.pages}
                  </small>
                </span>
                <span className="a8-source-auto">
                  <small>Auto-print</small>
                  <Switch on={auto[s.name]} onChange={() => setAuto((a) => ({ ...a, [s.name]: !a[s.name] }))} label={`Auto-print from ${s.name}`} />
                </span>
              </div>
            ))}
          </div>
          <button className="a8-btn sm ghost">Connect another AI app</button>
        </section>

        <section className="a8-card plus">
          <div className="a8-card-h">
            <Tile name="lock" tint="lilac" badge={notify ? 'ok' : 'lock'} size={40} />
            <span>
              <b>Seznik Plus · coming soon</b>
              <small>50 Plus templates · 200 MB cloud · priority help</small>
            </span>
          </div>
          <motion.button className={`a8-btn ${notify ? 'ghost' : 'primary'} wide`} whileTap={{ scale: 0.97 }} onClick={() => setNotify((n) => !n)}>
            {notify ? 'We will tell you when it opens' : 'Tell me when Plus opens'}
          </motion.button>
        </section>

        <section className="a8-card">
          <h3 className="a8-card-title">Printers</h3>
          <button className="a8-prow on" onClick={() => nav('print')}>
            <Tile name="printer" tint="green" badge="ok" size={38} />
            <span>
              <b>Seznik A4 HD</b>
              <small>Connected · last print 10:42</small>
            </span>
            <span className="a8-prow-bat">
              <Glyph name="battery" size={20} level={82} /> 82%
            </span>
          </button>
          <button className="a8-prow" onClick={() => nav('print')}>
            <Tile name="printer" tint="grey" badge="off" size={38} />
            <span>
              <b>Seznik A4 Lite</b>
              <small>Not connected · low battery</small>
            </span>
            <span className="a8-prow-bat low">
              <Glyph name="battery" size={20} level={18} /> 18%
            </span>
          </button>
        </section>

        <section className="a8-card">
          <h3 className="a8-card-title">Settings</h3>
          <div className="a8-set">
            <span>Language</span>
            <div className="a8-seg">
              {(
                [
                  ['en', 'English'],
                  ['hi', 'हिंदी'],
                ] as const
              ).map(([k, l]) => (
                <button key={k} className={lang === k ? 'on' : ''} onClick={() => setLang(k)}>
                  {lang === k && <motion.i layoutId="a8-lang" />}
                  <span>{l}</span>
                </button>
              ))}
            </div>
          </div>
          {[
            ['Default darkness', 'Normal'],
            ['Paper', 'A4 thermal'],
            ['Shop long-life paper', '→'],
            ['Help on WhatsApp', '→'],
            ['Sign out', ''],
          ].map(([a, b]) => (
            <button key={a} className="a8-set">
              <span>{a}</span>
              <em>{b}</em>
            </button>
          ))}
        </section>
        <p className="a8-end">Seznik A4 · 3.0 lab build</p>
      </div>
      <TabBar page="me" nav={nav} badges={{ home: 2, me: cloudBadge }} />
    </div>
  );
}
