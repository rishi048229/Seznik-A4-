/** A5 tool: address affidavit. "Fill from" types your saved details in, the A4 page updates live. */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

import type { AppPage } from '../types';
import { CloudIcon, Icon, PrinterIcon, type CloudState } from './icons';
import type { Persona, Person } from './data';
import { A4, AffidavitPage, type AffForm } from './parts';

const EMPTY: AffForm = { name: '', rel: 'S/o', father: '', age: '', address: '', since: '', purpose: '', place: '' };
const PURPOSES = ['Passport', 'Bank KYC', 'Gas connection', 'School admission'];
const ORDER: (keyof AffForm)[] = ['name', 'rel', 'father', 'age', 'address', 'since', 'place'];

export function Tool({ persona, onNavigate }: { persona: Persona; onNavigate: (p: AppPage) => void }) {
  const [f, setF] = useState<AffForm>(EMPTY);
  const [from, setFrom] = useState<string | null>(null);
  const [filling, setFilling] = useState<keyof AffForm | null>(null);
  const [cloud, setCloud] = useState<CloudState>('synced');
  const [big, setBig] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
  const touched = () => {
    setCloud('syncing');
    later(1100, () => setCloud('synced'));
  };
  const set = <K extends keyof AffForm>(k: K, val: AffForm[K]) => {
    setF((o) => ({ ...o, [k]: val }));
    touched();
  };
  const fillFrom = (p: Person) => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setFrom(p.tag);
    setCloud('syncing');
    ORDER.forEach((k, i) =>
      later(120 + i * 260, () => {
        setFilling(k);
        setF((o) => ({ ...o, [k]: p[k as keyof Person] as never }));
      }),
    );
    later(120 + ORDER.length * 260, () => {
      setFilling(null);
      setF((o) => ({ ...o, purpose: o.purpose || 'Passport' }));
      setCloud('synced');
    });
  };
  const filled = Object.entries(f).filter(([k, val]) => k !== 'rel' && String(val).trim()).length;

  return (
    <div className="a5-tool">
      <header className="a5-bar-top">
        <button className="a5-round" onClick={() => onNavigate('home')} aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden><path d="M12.5 4L6.5 10l6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <div className="a5-bar-title">
          <b>Address affidavit</b>
          <small>{persona.label} desk · 1 page · A4</small>
        </div>
        <span className="a5-saved" aria-live="polite">
          <CloudIcon state={cloud} size={24} />
          <small>{cloud === 'syncing' ? 'Saving' : 'Saved'}</small>
        </span>
      </header>

      <motion.div className={`a5-stage${big ? ' big' : ''}`} layout transition={{ type: 'spring', stiffness: 300, damping: 32 }} onClick={() => setBig((b) => !b)}>
        <motion.div layout className="a5-stage-page">
          <A4 width={big ? 330 : 214}>
            <AffidavitPage f={f} />
          </A4>
        </motion.div>
        <div className="a5-stage-side">
          <span className="a5-live"><i /> Live page</span>
          <div className="a5-meter">
            <svg viewBox="0 0 44 44" width="64" height="64" aria-hidden>
              <circle cx="22" cy="22" r="18" fill="none" stroke="rgba(20,27,24,.1)" strokeWidth="5" />
              <motion.circle cx="22" cy="22" r="18" fill="none" stroke="var(--a5-acc)" strokeWidth="5" strokeLinecap="round" style={{ rotate: -90 }} initial={false} animate={{ pathLength: filled / 7 }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
            </svg>
            <b>{filled}/7</b>
          </div>
          <small>{filled === 7 ? 'Ready to print' : 'blanks filled'}</small>
          <span className="a5-zoom">{big ? 'Tap to shrink' : 'Tap to zoom'}</span>
        </div>
      </motion.div>

      <AnimatePresence initial={false}>
        {!big && (
          <motion.div className="a5-form" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ type: 'spring', stiffness: 360, damping: 34 }}>
            <div className="a5-fillfrom">
              <span className="a5-ff-label">Fill from</span>
              {persona.people.map((p) => (
                <motion.button key={p.tag} className={`a5-person${from === p.tag ? ' on' : ''}`} onClick={() => fillFrom(p)} initial="rest" animate={filling && from === p.tag ? 'play' : 'rest'} whileTap="play">
                  <Icon name="idcard" size={22} />
                  <span><b>{p.tag === 'Me' ? 'My details' : p.tag}</b><small>{p.name}</small></span>
                </motion.button>
              ))}
            </div>

            <Field label="Full name" k="name" filling={filling} value={f.name} onChange={(v) => set('name', v)} placeholder="As on Aadhaar" />
            <div className="a5-field">
              <span className="a5-label">Relation</span>
              <div className="a5-seg">
                {(['S/o', 'D/o', 'W/o'] as const).map((r) => (
                  <button key={r} className={f.rel === r ? 'on' : ''} onClick={() => set('rel', r)}>
                    {f.rel === r && <motion.span layoutId="a5-rel" className="a5-seg-bg" />}
                    <span>{r === 'S/o' ? 'Son of' : r === 'D/o' ? 'Daughter of' : 'Wife of'}</span>
                  </button>
                ))}
              </div>
            </div>
            <Field label={f.rel === 'W/o' ? 'Husband’s name' : 'Father’s name'} k="father" filling={filling} value={f.father} onChange={(v) => set('father', v)} />
            <div className="a5-two">
              <Field label="Age" k="age" filling={filling} value={f.age} onChange={(v) => set('age', v)} placeholder="Years" />
              <Field label="Living here since" k="since" filling={filling} value={f.since} onChange={(v) => set('since', v)} placeholder="Month, year" />
            </div>
            <Field label="Full address" k="address" filling={filling} value={f.address} onChange={(v) => set('address', v)} area />
            <div className="a5-field">
              <span className="a5-label">Needed for</span>
              <div className="a5-chips">
                {PURPOSES.map((p) => (
                  <motion.button key={p} className={`a5-chip pick${f.purpose === p ? ' on' : ''}`} onClick={() => set('purpose', p)} whileTap={{ scale: 0.92 }}>
                    {p}
                  </motion.button>
                ))}
              </div>
            </div>
            <Field label="Place" k="place" filling={filling} value={f.place} onChange={(v) => set('place', v)} placeholder="City" />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="a5-actionbar">
        <button className="a5-btn ghost">Save PDF</button>
        <motion.button className="a5-btn main" whileTap={{ scale: 0.96 }} onClick={() => onNavigate('print')} initial="rest" whileHover="play">
          <PrinterIcon state="idle" size={24} />
          Print on A4 Lite
        </motion.button>
      </div>
    </div>
  );
}

function Field({ label, k, value, onChange, filling, placeholder, area }: { label: string; k: keyof AffForm; value: string; onChange: (v: string) => void; filling: keyof AffForm | null; placeholder?: string; area?: boolean }) {
  const live = filling === k;
  return (
    <label className={`a5-field${live ? ' live' : ''}`}>
      <span className="a5-label">{label}{live && <motion.i className="a5-typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>filling…</motion.i>}</span>
      {area ? (
        <textarea rows={2} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}
