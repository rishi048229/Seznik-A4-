/** A10 tool: address affidavit as a structured form. The field you are on is outlined on the live A4 page. */
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

import type { AppPage } from '../types';
import { CloudIcon, Icon, PrinterIcon, type CloudState } from './icons';
import { ME } from './data';
import { A4, AffidavitPage, type AffForm } from './parts';

const ease = [0.65, 0, 0.35, 1] as const;
const START: AffForm = { name: ME.name, rel: 'S/o', father: '', age: '', address: '', since: '', purpose: '', place: '' };
const ORDER: (keyof AffForm)[] = ['father', 'age', 'address', 'since', 'place'];
const PURPOSES = ['Passport', 'Bank KYC', 'Gas connection', 'School admission'];
const STEPS = ['Details', 'Check page', 'Print'];

export function Tool({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [f, setF] = useState<AffForm>(START);
  const [focus, setFocus] = useState<keyof AffForm | null>(null);
  const [step, setStep] = useState(0);
  const [cloud, setCloud] = useState<CloudState>('synced');
  const [auto, setAuto] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  const saved = () => {
    setCloud('syncing');
    later(900, () => setCloud('synced'));
  };
  const set = <K extends keyof AffForm>(k: K, v: AffForm[K]) => {
    setF((o) => ({ ...o, [k]: v }));
    saved();
  };
  const autofill = () => {
    setAuto(true);
    setCloud('syncing');
    ORDER.forEach((k, i) =>
      later(150 + i * 300, () => {
        setFocus(k);
        setF((o) => ({ ...o, [k]: ME[k as keyof typeof ME] }));
      }),
    );
    later(150 + ORDER.length * 300, () => {
      setFocus(null);
      setAuto(false);
      setF((o) => ({ ...o, purpose: o.purpose || 'Passport' }));
      setCloud('synced');
    });
  };
  const filled = (['name', 'father', 'age', 'address', 'since', 'purpose', 'place'] as const).filter((k) => f[k].trim()).length;
  const goStep = (i: number) => (i === 2 ? onNavigate('print') : setStep(i));
  const big = step === 1;

  const row = (k: keyof AffForm, label: string, ph = '', area = false) => (
    <label className={`a10-frow${focus === k ? ' on' : ''}`}>
      <span>{label}</span>
      {area ? (
        <textarea rows={2} value={f[k]} placeholder={ph} onFocus={() => setFocus(k)} onBlur={() => setFocus(null)} onChange={(e) => set(k, e.target.value as never)} />
      ) : (
        <input value={f[k]} placeholder={ph} onFocus={() => setFocus(k)} onBlur={() => setFocus(null)} onChange={(e) => set(k, e.target.value as never)} />
      )}
    </label>
  );

  return (
    <div className="a10-tool">
      <header className="a10-tbar">
        <button className="a10-back" onClick={() => onNavigate('home')} aria-label="Back to Make">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden><path d="M11 3L5 9l6 6" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
        </button>
        <div className="a10-crumb">
          <small>MAKE / LEGAL</small>
          <b>Address affidavit</b>
        </div>
        <span className={`a10-save is-${cloud}`}><CloudIcon state={cloud} size={20} /><small>{cloud === 'syncing' ? 'Saving' : 'Saved'}</small></span>
      </header>

      <div className="a10-steps" role="tablist">
        {STEPS.map((s, i) => (
          <button key={s} role="tab" aria-selected={step === i} className={step === i ? 'on' : step > i ? 'past' : ''} onClick={() => goStep(i)}>
            <i>{step > i ? '✓' : i + 1}</i>
            {s}
          </button>
        ))}
        <motion.span className="a10-steps-line" animate={{ scaleX: (step + 1) / 3 }} transition={{ duration: 0.4, ease }} />
      </div>

      <motion.div className={`a10-frame${big ? ' big' : ''}`} layout transition={{ duration: 0.45, ease }}>
        <div className="a10-ruler top" aria-hidden />
        <div className="a10-ruler left" aria-hidden />
        <motion.div layout className="a10-frame-page" transition={{ duration: 0.45, ease }}>
          <A4 width={big ? 300 : 168}>
            <AffidavitPage f={f} focus={focus} />
          </A4>
        </motion.div>
        <div className="a10-frame-meta">
          <span className="a10-tagline">A4 · 210 × 297 mm</span>
          <span className="a10-filled"><b>{filled}</b>/7 filled</span>
          <span className="a10-meter"><motion.i animate={{ scaleX: filled / 7 }} transition={{ duration: 0.4, ease }} /></span>
          {!big && <span className="a10-hint">The field you edit is outlined on the page.</span>}
        </div>
      </motion.div>

      {!big && (
        <div className="a10-form">
          <motion.button className={`a10-auto${auto ? ' on' : ''}`} onClick={autofill} initial="rest" animate={auto ? 'play' : 'rest'} whileTap={{ scale: 0.98 }}>
            <Icon name="user" size={20} />
            <span><b>Autofill from My details</b><small>{ME.name} · Jaipur</small></span>
            <em>{auto ? 'Filling…' : 'Fill'}</em>
          </motion.button>
          <div className="a10-fgroup">
            {row('name', 'Full name', 'As on Aadhaar')}
            <div className="a10-frow">
              <span>Relation</span>
              <div className="a10-mseg">
                {(['S/o', 'D/o', 'W/o'] as const).map((r) => (
                  <button key={r} className={f.rel === r ? 'on' : ''} onClick={() => set('rel', r)}>
                    {f.rel === r && <motion.span className="a10-mseg-bg" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22, ease }} />}
                    <span>{r}</span>
                  </button>
                ))}
              </div>
            </div>
            {row('father', f.rel === 'W/o' ? 'Husband' : 'Father', 'Full name')}
            {row('age', 'Age', 'Years')}
            {row('address', 'Address', 'House, street, city, PIN', true)}
            {row('since', 'Living since', 'Month, year')}
            <div className={`a10-frow${focus === 'purpose' ? ' on' : ''}`}>
              <span>Needed for</span>
              <div className="a10-pchips">
                {PURPOSES.map((p) => (
                  <button key={p} className={f.purpose === p ? 'on' : ''} onClick={() => { set('purpose', p); setFocus('purpose'); }}>{p}</button>
                ))}
              </div>
            </div>
            {row('place', 'Place', 'City')}
          </div>
        </div>
      )}

      <footer className="a10-tfoot">
        <button className="a10-ghost" onClick={() => setStep(big ? 0 : 1)}>{big ? 'Edit' : 'Check page'}</button>
        <motion.button className="a10-main" onClick={() => onNavigate('print')} whileTap={{ scale: 0.98 }} initial="rest" whileHover="play">
          <PrinterIcon state="idle" size={20} /> Print
        </motion.button>
      </footer>
    </div>
  );
}
