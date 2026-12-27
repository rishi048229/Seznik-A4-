import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import type { AppPage } from '../types';
import { AFF_SAMPLE, AffidavitPage, Sheet, type Aff, type AffKey, type LiveAs, type Rel } from './docs';
import { G, Glyph, PrinterIcon, SparkleIcon, StampIcon } from './icons';

const STEPS: { title: string; keys: AffKey[] }[] = [
  { title: 'About you', keys: ['name', 'rel', 'parent', 'age'] },
  { title: 'Address', keys: ['address', 'since', 'as', 'previous'] },
  { title: 'Purpose', keys: ['purpose', 'place', 'date'] },
];
const REQUIRED: AffKey[] = ['name', 'parent', 'age', 'address', 'since', 'purpose', 'place', 'date'];
const LABEL: Record<AffKey, string> = {
  name: 'Your full name', rel: 'Relation', parent: "Father's or husband's name", age: 'Age', address: 'Address where you live now', since: 'Living here since',
  as: 'You live here as', previous: 'Previous address (optional)', purpose: 'Needed for', place: 'Place', date: 'Date',
};
const PURPOSES = ['updating my address in my Aadhaar card', 'a new gas connection', 'school admission of my child', 'opening a bank account'];
const PURPOSE_SHORT = ['Aadhaar update', 'Gas connection', 'School admission', 'Bank account'];

const stepOf = (k: AffKey) => STEPS.findIndex((s) => s.keys.includes(k));

export function Tool({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [v, setV] = useState<Aff>({ ...AFF_SAMPLE, age: '' });
  const [focus, setFocus] = useState<AffKey | null>('age');
  const [step, setStep] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [ribbon, setRibbon] = useState(true);

  const set = <K extends AffKey>(k: K, val: Aff[K]) => setV((o) => ({ ...o, [k]: val }));
  const missing = REQUIRED.filter((k) => !String(v[k]).trim());
  const done = missing.length === 0;
  const stepDone = (i: number) => STEPS[i].keys.every((k) => !REQUIRED.includes(k) || String(v[k]).trim());

  const pickFromPage = (k: AffKey) => {
    setFocus(k);
    setStep(stepOf(k));
    setZoom(false);
  };

  const text = (k: AffKey, opts: { multiline?: boolean; numeric?: boolean; placeholder?: string } = {}) => {
    const props = {
      value: String(v[k]),
      onFocus: () => setFocus(k),
      placeholder: opts.placeholder,
      'aria-label': LABEL[k],
    };
    const empty = REQUIRED.includes(k) && !String(v[k]).trim();
    return (
      <label className={`a2-field${focus === k ? ' on' : ''}${empty ? ' need' : ''}`} key={k}>
        <span>
          {LABEL[k]}
          {empty ? <em>Fill this</em> : null}
        </span>
        {opts.multiline ? (
          <textarea rows={2} {...props} onChange={(e) => set(k, e.target.value as never)} />
        ) : (
          <input {...props} inputMode={opts.numeric ? 'numeric' : undefined} onChange={(e) => set(k, (opts.numeric ? e.target.value.replace(/\D/g, '').slice(0, 3) : e.target.value) as never)} />
        )}
      </label>
    );
  };

  const choice = <K extends 'rel' | 'as'>(k: K, options: Aff[K][]) => (
    <div className={`a2-field${focus === k ? ' on' : ''}`} key={k}>
      <span>{LABEL[k]}</span>
      <div className="a2-seg">
        {options.map((o) => (
          <motion.button key={o} className={v[k] === o ? 'on' : ''} whileTap={{ scale: 0.92 }} onClick={() => { set(k, o); setFocus(k); }}>
            {v[k] === o ? <motion.span layoutId={`a2-seg-${k}`} className="a2-seg-bg" /> : null}
            <span>{o}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="a2-tool">
      <header className="a2-bar">
        <motion.button className="a2-round" whileTap={{ scale: 0.88 }} onClick={() => onNavigate('home')} aria-label="Back">
          <Glyph d={G.back} size={20} />
        </motion.button>
        <div className="a2-bar-t">
          <b>Address proof affidavit</b>
          <small>Prove something · on stamp paper</small>
        </div>
        <motion.span className="a2-stamp-state" animate={done ? { scale: [1, 1.15, 1] } : { scale: 1 }} title={done ? 'Ready to print' : `${missing.length} left`}>
          <StampIcon size={30} state={done ? 'stamped' : 'idle'} />
        </motion.span>
      </header>

      <AnimatePresence initial={false}>
        {ribbon ? (
          <motion.div className="a2-ribbon" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <SparkleIcon size={18} play={false} />
            <span>
              Filled from <b>“address proof affidavit for Aadhaar”</b>
            </span>
            <button onClick={() => setRibbon(false)} aria-label="Dismiss">
              <Glyph d={G.close} size={13} />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <motion.div className={`a2-preview${zoom ? ' zoom' : ''}`} layout transition={{ type: 'spring', stiffness: 320, damping: 34 }}>
        <motion.div layout className="a2-page-wrap" transition={{ type: 'spring', stiffness: 320, damping: 34 }}>
          <Sheet width={zoom ? 316 : 220} className="a2-page">
            <AffidavitPage v={v} focus={focus} live onPick={pickFromPage} />
          </Sheet>
          <AnimatePresence>
            {done ? (
              <motion.div className="a2-seal" initial={{ scale: 2.4, opacity: 0, rotate: -30 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ type: 'spring', stiffness: 380, damping: 16 }}>
                <span>READY</span>
                <small>to print</small>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </motion.div>
        <motion.button className="a2-zoom" whileTap={{ scale: 0.88 }} onClick={() => setZoom((z) => !z)} aria-label={zoom ? 'Smaller page' : 'Bigger page'}>
          <Glyph d={zoom ? 'M5 5l5 5M5 10V5h5M19 19l-5-5M19 14v5h-5' : G.zoom} size={18} />
        </motion.button>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={missing.length} className={`a2-left${done ? ' ok' : ''}`} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }}>
            {done ? (
              <>
                <Glyph d={G.check} size={14} stroke="#fff" width={3} /> All filled
              </>
            ) : (
              `${missing.length} left: ${missing.map((k) => LABEL[k].replace(/^Your /, '').toLowerCase()).join(', ')}`
            )}
          </motion.span>
        </AnimatePresence>
      </motion.div>

      <div className="a2-steps" role="tablist">
        {STEPS.map((s, i) => (
          <motion.button key={s.title} role="tab" aria-selected={step === i} className={step === i ? 'on' : ''} whileTap={{ scale: 0.94 }} onClick={() => setStep(i)}>
            <span className={`a2-step-dot${stepDone(i) ? ' ok' : ''}`}>
              <AnimatePresence mode="wait" initial={false}>
                {stepDone(i) ? (
                  <motion.span key="ok" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}>
                    <Glyph d={G.check} size={11} stroke="#fff" width={3.4} />
                  </motion.span>
                ) : (
                  <motion.span key="n" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                    {i + 1}
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
            {s.title}
          </motion.button>
        ))}
      </div>

      <div className="a2-form">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }} className="a2-form-in">
            {step === 0 ? (
              <>
                {text('name')}
                {choice('rel', ['S/o', 'D/o', 'W/o'] as Rel[])}
                {text('parent')}
                {text('age', { numeric: true, placeholder: 'For example 32' })}
              </>
            ) : step === 1 ? (
              <>
                {text('address', { multiline: true })}
                {text('since', { placeholder: 'March 2019' })}
                {choice('as', ['Owner', 'Tenant', 'With family'] as LiveAs[])}
                {text('previous', { multiline: true, placeholder: 'Village, post, tehsil, district' })}
              </>
            ) : (
              <>
                <div className={`a2-field${focus === 'purpose' ? ' on' : ''}`}>
                  <span>{LABEL.purpose}</span>
                  <div className="a2-purp">
                    {PURPOSES.map((p, i) => (
                      <motion.button key={p} whileTap={{ scale: 0.92 }} className={v.purpose === p ? 'on' : ''} onClick={() => { set('purpose', p); setFocus('purpose'); }}>
                        {PURPOSE_SHORT[i]}
                      </motion.button>
                    ))}
                  </div>
                </div>
                {text('place')}
                {text('date')}
              </>
            )}
            <button className="a2-next" onClick={() => (step < 2 ? setStep(step + 1) : onNavigate('print'))}>
              {step < 2 ? `Next: ${STEPS[step + 1].title}` : 'Looks good, print it'}
              <Glyph d={G.right} size={16} stroke="#007a36" width={2.4} />
            </button>
          </motion.div>
        </AnimatePresence>
      </div>

      <footer className="a2-action">
        <motion.button className="a2-ghost" whileTap={{ scale: 0.95 }}>
          Save
        </motion.button>
        <motion.button className={`a2-primary${done ? ' ready' : ''}`} whileTap={{ scale: 0.96 }} onClick={() => onNavigate('print')}>
          <PrinterIcon size={26} state="ready" />
          Print 1 page
        </motion.button>
      </footer>
    </div>
  );
}
