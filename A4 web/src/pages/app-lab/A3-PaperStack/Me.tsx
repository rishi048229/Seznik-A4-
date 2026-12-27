/**
 * Me: your desk drawer. A visiting card for the account, then paper slips for cloud sync, the print inbox
 * (pages sent from the website or your AI), Plus, printers and settings.
 */
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

import type { AppPage } from '../types';
import { DeskBar, TopBar } from './chrome';
import { BatteryIcon, CloudIcon, InboxIcon, LockIcon, PrinterIcon, ShopIcon, type CloudState } from './icons';
import { A4Page, type PageKind } from './pages';

const INBOX: { kind: PageKind; title: string; from: string; when: string; pages: number }[] = [
  { kind: 'agreement', title: 'Rent agreement', from: 'Claude', when: '10:58', pages: 3 },
  { kind: 'worksheet', title: 'Fractions worksheet', from: 'ChatGPT', when: '10:12', pages: 2 },
  { kind: 'salary', title: 'Salary slips, November', from: 'the website', when: 'Yesterday', pages: 12 },
];

const slipIn = (i: number) => ({
  initial: { y: 30, opacity: 0, rotate: 0 },
  animate: { y: 0, opacity: 1, rotate: [-0.8, 0.6, -0.4, 0.7, -0.6, 0.5][i % 6] },
  transition: { delay: 0.06 * i, type: 'spring' as const, stiffness: 260, damping: 24 },
});

export function Me({ nav }: { nav: (p: AppPage) => void }) {
  const [mode, setMode] = useState<'cloud' | 'phone'>('cloud');
  const [cloud, setCloud] = useState<CloudState>('syncing');
  const [locked, setLocked] = useState(false);
  const [notify, setNotify] = useState(false);
  const [printed, setPrinted] = useState<string[]>([]);
  const [lang, setLang] = useState<'en' | 'hi'>('en');

  useEffect(() => {
    const t = window.setTimeout(() => setLocked(true), 700);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (cloud !== 'syncing') return;
    const t = window.setTimeout(() => setCloud('synced'), 2400);
    return () => window.clearTimeout(t);
  }, [cloud]);

  const choose = (m: 'cloud' | 'phone') => {
    setMode(m);
    setCloud(m === 'cloud' ? 'syncing' : 'offline');
  };
  const waiting = INBOX.filter((x) => !printed.includes(x.title)).length;

  return (
    <div className="a3-screen">
      <TopBar title="My desk" sub="Account, sync and settings" />
      <div className="a3-scroll a3-me">
        <motion.div className="a3-vcard" initial={{ rotate: -8, y: -30, opacity: 0 }} animate={{ rotate: -1.8, y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }}>
          <div className="a3-vcard-l">
            <span className="a3-avatar">RS</span>
          </div>
          <div className="a3-vcard-r">
            <b>Ramesh Kumar Sharma</b>
            <span>Advocate · Tis Hazari Courts, Delhi</span>
            <small>+91 98110 42217 · signed in with phone</small>
          </div>
          <span className="a3-vcard-corner">Free plan</span>
        </motion.div>

        <motion.section className="a3-mslip" {...slipIn(1)}>
          <div className="a3-mslip-h">
            <CloudIcon size={46} state={cloud} />
            <div>
              <b>{cloud === 'syncing' ? 'Syncing 4 pages…' : cloud === 'synced' ? 'All pages synced' : 'This phone only'}</b>
              <small>{cloud === 'offline' ? 'Pages stay on this phone. Nothing goes online.' : cloud === 'synced' ? 'Same pages on seznik.in · 2 min ago' : 'Sending to your website account'}</small>
            </div>
          </div>
          <div className="a3-seg wide">
            {(
              [
                ['cloud', 'Cloud sync'],
                ['phone', 'This phone only'],
              ] as const
            ).map(([k, l]) => (
              <button key={k} className={mode === k ? 'on' : ''} onClick={() => choose(k)}>
                {mode === k && <motion.i layoutId="a3-mode" />}
                <span>{l}</span>
              </button>
            ))}
          </div>
          {mode === 'cloud' && (
            <div className="a3-store">
              <div className="a3-meter">
                <motion.i initial={{ width: 0 }} animate={{ width: '19%' }} transition={{ delay: 0.3, duration: 0.8 }} />
              </div>
              <span>
                38 MB used · <b>Plus gives you 200 MB</b>
              </span>
              <button className="a3-link" onClick={() => setCloud('syncing')} disabled={cloud === 'syncing'}>
                Sync now
              </button>
            </div>
          )}
        </motion.section>

        <motion.section className="a3-mslip" {...slipIn(2)}>
          <div className="a3-mslip-h">
            <InboxIcon size={46} active={waiting > 0} count={waiting} />
            <div>
              <b>Print inbox</b>
              <small>Pages sent from the website or your AI land here and print</small>
            </div>
          </div>
          <div className="a3-envs">
            <AnimatePresence initial={false}>
              {INBOX.filter((x) => !printed.includes(x.title)).map((x, i) => (
                <motion.div key={x.title} className="a3-env" layout initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0, rotate: i % 2 ? 0.6 : -0.6 }} exit={{ opacity: 0, y: -40, scale: 0.6 }}>
                  <A4Page kind={x.kind} width={34} />
                  <span className="a3-env-t">
                    <b>{x.title}</b>
                    <small>
                      From {x.from} · {x.pages} {x.pages > 1 ? 'pages' : 'page'} · {x.when}
                    </small>
                  </span>
                  <motion.button className="a3-mini" whileTap={{ scale: 0.9 }} onClick={() => setPrinted((p) => [...p, x.title])}>
                    Print
                  </motion.button>
                </motion.div>
              ))}
            </AnimatePresence>
            {waiting === 0 && <p className="a3-empty">All printed. New pages will drop in here.</p>}
          </div>
          <div className="a3-ais">
            <small>Connected:</small>
            {['Website', 'Claude', 'ChatGPT', 'Gemini', 'Cursor'].map((a) => (
              <span key={a}>
                <i />
                {a}
              </span>
            ))}
          </div>
        </motion.section>

        <motion.section className="a3-mslip plus" {...slipIn(3)}>
          <div className="a3-mslip-h">
            <LockIcon size={46} locked={locked && !notify} />
            <div>
              <b>Seznik Plus · coming soon</b>
              <small>50 Plus templates, 200 MB cloud, priority help</small>
            </div>
          </div>
          <motion.button className={`a3-btn ${notify ? 'ghost' : 'primary'} block`} whileTap={{ scale: 0.96 }} onClick={() => setNotify((n) => !n)}>
            {notify ? 'We will tell you when Plus opens ✓' : 'Tell me when it opens'}
          </motion.button>
        </motion.section>

        <motion.section className="a3-mslip" {...slipIn(4)}>
          <b className="a3-mslip-title">Printers</b>
          <button className="a3-prow" onClick={() => nav('print')}>
            <PrinterIcon size={40} state="idle" />
            <span>
              <b>A4 HD</b>
              <small>Connected · paper in · last print 10:43</small>
            </span>
            <span className="a3-prow-bat">
              <BatteryIcon size={30} level={82} />
              82%
            </span>
          </button>
          <button className="a3-prow" onClick={() => nav('print')}>
            <PrinterIcon size={40} state="off" />
            <span>
              <b>A4 Lite</b>
              <small>Not connected · tap to connect</small>
            </span>
            <span className="a3-prow-bat">
              <BatteryIcon size={30} level={18} />
              18%
            </span>
          </button>
        </motion.section>

        <motion.section className="a3-mslip" {...slipIn(5)}>
          <b className="a3-mslip-title">Settings</b>
          <div className="a3-set">
            <span>Language</span>
            <div className="a3-seg">
              {(
                [
                  ['en', 'English'],
                  ['hi', 'हिंदी'],
                ] as const
              ).map(([k, l]) => (
                <button key={k} className={lang === k ? 'on' : ''} onClick={() => setLang(k)}>
                  {lang === k && <motion.i layoutId="a3-lang" />}
                  <span>{l}</span>
                </button>
              ))}
            </div>
          </div>
          <button className="a3-set link">
            <span>Shop long-life paper</span>
            <ShopIcon size={30} />
          </button>
          <button className="a3-set link">
            <span>Help on WhatsApp</span>
            <em>→</em>
          </button>
          <button className="a3-set link">
            <span>Sign out</span>
            <em>→</em>
          </button>
        </motion.section>
        <p className="a3-version">Seznik A4 · version 3.0 (lab)</p>
      </div>
      <DeskBar page="me" nav={nav} />
    </div>
  );
}
