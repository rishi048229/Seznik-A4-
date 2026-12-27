import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';

import type { AppPage } from '../types';
import { CloudIcon, PrinterIcon, type SyncState } from './icons';
import { AFF_DEFAULT, AffidavitPage, Paper, type AffData, type Relation } from './paper';
import { LivePrinter } from './printer';

const PURPOSES = ['passport application', 'bank KYC', 'gas connection', 'school admission', 'Aadhaar update'];
const RELS: Relation[] = ['S/o', 'D/o', 'W/o'];

export function ToolScreen({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [d, setD] = useState<AffData>(AFF_DEFAULT);
  const [sync, setSync] = useState<SyncState>('synced');
  const [zoom, setZoom] = useState(false);
  const [blink, setBlink] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  const set = <K extends keyof AffData>(k: K, v: AffData[K]) => {
    setD((cur) => ({ ...cur, [k]: v }));
    setSync('syncing');
    setBlink((b) => b + 1);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSync('synced'), 1100);
  };

  const filled = [d.name, d.parent, d.age, d.address, d.since, d.purpose, d.place, d.date].filter((x) => x.trim()).length;

  return (
    <div className="a4-tool-screen">
      <header className="a4-bar">
        <button type="button" className="a4-round" onClick={() => onNavigate('create')} aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <div className="a4-bar-t">
          <strong>Address affidavit</strong>
          <small>
            Legal · {filled} of 8 filled
          </small>
        </div>
        <span className="a4-round is-flat" title={sync === 'syncing' ? 'Saving to cloud' : 'Saved on phone and website'}>
          <CloudIcon state={sync} size={22} />
        </span>
      </header>

      <div className="a4-tool-stage">
        <motion.div key={blink} className="a4-tool-flash" initial={{ opacity: blink ? 0.9 : 0 }} animate={{ opacity: 0 }} transition={{ duration: 0.8 }} aria-hidden />
        <LivePrinter model="a4-hd" state="done" width={250} progress={1} page={<AffidavitPage d={d} flash />} feedIn label="Seznik A4 HD with your affidavit" />
        <button type="button" className="a4-zoom-btn" onClick={() => setZoom(true)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <circle cx="11" cy="11" r="6.5" />
            <path d="M20 20l-4.2-4.2M11 8v6M8 11h6" />
          </svg>
          Read the page
        </button>
      </div>

      <div className="a4-form">
        <span className="a4-form-grip" aria-hidden />
        <label className="a4-field">
          <span>Your full name</span>
          <input value={d.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" />
        </label>
        <div className="a4-field">
          <span>Relation</span>
          <div className="a4-seg is-small" role="radiogroup" aria-label="Relation">
            {RELS.map((r) => (
              <button key={r} type="button" role="radio" aria-checked={d.rel === r} className={d.rel === r ? 'on' : ''} onClick={() => set('rel', r)}>
                {d.rel === r ? <motion.i layoutId="a4-rel-bg" className="a4-seg-bg" /> : null}
                <span>{r === 'S/o' ? 'Son of' : r === 'D/o' ? 'Daughter of' : 'Wife of'}</span>
              </button>
            ))}
          </div>
        </div>
        <label className="a4-field">
          <span>{d.rel === 'W/o' ? 'Husband’s name' : 'Father’s name'}</span>
          <input value={d.parent} onChange={(e) => set('parent', e.target.value)} />
        </label>
        <div className="a4-field-row">
          <label className="a4-field">
            <span>Age</span>
            <input value={d.age} inputMode="numeric" onChange={(e) => set('age', e.target.value.replace(/\D/g, '').slice(0, 3))} />
          </label>
          <label className="a4-field">
            <span>Living here since</span>
            <input value={d.since} inputMode="numeric" onChange={(e) => set('since', e.target.value.replace(/\D/g, '').slice(0, 4))} />
          </label>
        </div>
        <label className="a4-field">
          <span>Full address with PIN</span>
          <textarea rows={2} value={d.address} onChange={(e) => set('address', e.target.value)} />
        </label>
        <div className="a4-field">
          <span>Needed for</span>
          <div className="a4-chips">
            {PURPOSES.map((p) => (
              <motion.button key={p} type="button" className={d.purpose === p ? 'on' : ''} onClick={() => set('purpose', p)} whileTap={{ scale: 0.92 }}>
                {p[0].toUpperCase() + p.slice(1)}
              </motion.button>
            ))}
          </div>
        </div>
        <div className="a4-field-row">
          <label className="a4-field">
            <span>Place</span>
            <input value={d.place} onChange={(e) => set('place', e.target.value)} />
          </label>
          <label className="a4-field">
            <span>Date</span>
            <input value={d.date} onChange={(e) => set('date', e.target.value)} />
          </label>
        </div>
        <label className="a4-switch">
          <input type="checkbox" checked={d.stampSpace} onChange={(e) => set('stampSpace', e.target.checked)} />
          <i aria-hidden />
          <span>
            <strong>Leave space for e-stamp paper</strong>
            <small>Keeps the top third empty for the stamp or notary seal</small>
          </span>
        </label>
      </div>

      <footer className="a4-action">
        <div>
          <strong>1 page · A4</strong>
          <small>Black, about 18 s to print</small>
        </div>
        <motion.button type="button" className="a4-go" onClick={() => onNavigate('print')} whileTap={{ scale: 0.94 }}>
          <PrinterIcon state="ready" size={22} />
          Print
        </motion.button>
      </footer>

      <AnimatePresence>
        {zoom ? (
          <motion.div className="a4-zoom" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setZoom(false)}>
            <motion.div initial={{ y: 40, scale: 0.9 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40, scale: 0.9 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}>
              <Paper width={358} label="Your affidavit, full page">
                <AffidavitPage d={d} />
              </Paper>
            </motion.div>
            <button type="button" className="a4-zoom-close" onClick={() => setZoom(false)}>
              Close
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
