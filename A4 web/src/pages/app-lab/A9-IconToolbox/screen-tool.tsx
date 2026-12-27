import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState, type ReactNode } from 'react';

import type { AppPage } from '../types';
import { CloudStateIcon, INK, ToolIcon, type CloudState } from './icons';
import { BackButton } from './kit';
import { AFF_DEFAULT, AffidavitPage, Paper, type AffData, type Relation } from './paper';

type Step = 0 | 1 | 2;
const STEPS = [
  { kind: 'you', label: 'You' },
  { kind: 'home', label: 'Address' },
  { kind: 'sign', label: 'Sign' },
  { kind: 'print', label: 'Print' },
] as const;
type StepState = 'todo' | 'now' | 'done';

const GREEN = '#00b451';
const PURPOSES = ['Passport', 'Bank KYC', 'Gas connection', 'School admission', 'Aadhaar update'];

/** Step icons: grey outline to do, colour and a bounce for now, a green tick badge when done. */
function StepIcon({ kind, state }: { kind: (typeof STEPS)[number]['kind']; state: StepState }) {
  const fill = state === 'todo' ? '#fff' : state === 'now' ? '#fff1c7' : '#d9f1e3';
  const stroke = state === 'todo' ? '#a7b0ac' : INK;
  const body: Record<typeof kind, ReactNode> = {
    you: (
      <>
        <circle cx="16" cy="12" r="5" fill={fill} stroke={stroke} strokeWidth="2.4" />
        <path d="M7 27c1.4-5 5-7.5 9-7.5s7.6 2.5 9 7.5" fill={fill} stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
      </>
    ),
    home: (
      <>
        <path d="M5 15L16 6l11 9v11a1.5 1.5 0 0 1-1.5 1.5h-19A1.5 1.5 0 0 1 5 26z" fill={fill} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M13 27.5v-7h6v7" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
      </>
    ),
    sign: (
      <>
        <path d="M5 26h22" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M7 22c2-6 4-9 5-7s-3 7-1 7 3-5 5-5 1 4 3 4 3-2 5-2" fill="none" stroke={state === 'todo' ? stroke : '#5b3fb3'} strokeWidth="2.4" strokeLinecap="round" />
      </>
    ),
    print: (
      <>
        <rect x="4" y="11" width="24" height="10" rx="3.5" fill={fill} stroke={stroke} strokeWidth="2.4" />
        <rect x="10" y="19" width="12" height="9" rx="1" fill="#fff" stroke={stroke} strokeWidth="2.2" />
        <circle cx="9" cy="15" r="1.6" fill={state === 'todo' ? stroke : GREEN} />
      </>
    ),
  };
  return (
    <motion.span className={`a9-step-ic is-${state}`} animate={state === 'now' ? { y: [0, -4, 0] } : { y: 0 }} transition={state === 'now' ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' } : undefined}>
      <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden>
        {body[kind]}
      </svg>
      <AnimatePresence>
        {state === 'done' ? (
          <motion.b className="a9-step-tick" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }}>
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M2.5 6.2l2.3 2.3 4.7-5" />
            </svg>
          </motion.b>
        ) : null}
      </AnimatePresence>
    </motion.span>
  );
}

function Field({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <label className="a9-field">
      <span className="a9-field-ic" aria-hidden>
        {icon}
      </span>
      <span className="a9-field-body">
        <span>{label}</span>
        {children}
      </span>
    </label>
  );
}

const I = {
  person: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.2-4 4-6 8-6s6.8 2 8 6" />
    </svg>
  ),
  family: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="8" cy="7" r="3" />
      <circle cx="17" cy="9" r="2.4" />
      <path d="M2.5 20c.8-3.6 3-5.5 5.5-5.5s4.7 1.9 5.5 5.5M14 19.5c.5-2.6 1.6-4 3-4s2.9 1.4 3.5 4" />
    </svg>
  ),
  cake: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <rect x="4" y="11" width="16" height="9" rx="2" />
      <path d="M4 15c2 1.5 4 1.5 5.3 0s4-1.5 5.4 0 4 1.5 5.3 0M12 11V7M12 4.5v.5" />
    </svg>
  ),
  house: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 11l8-7 8 7v9H4z" />
      <path d="M10 20v-5h4v5" />
    </svg>
  ),
  calendar: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  ),
  target: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3.5" />
    </svg>
  ),
  pin: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.4" />
    </svg>
  ),
  stamp: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="6" r="3" />
      <path d="M10.5 9v4h3V9M5 13h14v4H5zM6 20h12" />
    </svg>
  ),
};

export function ToolScreen({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [d, setD] = useState<AffData>({ ...AFF_DEFAULT, purpose: 'passport application' });
  const [step, setStep] = useState<Step>(0);
  const [sync, setSync] = useState<CloudState>('synced');
  const [zoom, setZoom] = useState(false);
  const [stampRun, setStampRun] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  const set = <K extends keyof AffData>(k: K, v: AffData[K]) => {
    setD((cur) => ({ ...cur, [k]: v }));
    setSync('syncing');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSync('synced'), 1000);
  };

  const next = () => {
    setStampRun((r) => r + 1);
    if (step < 2) setStep((s) => (s + 1) as Step);
    else onNavigate('print');
  };
  const stateOf = (i: number): StepState => (i < step ? 'done' : i === step ? 'now' : 'todo');

  return (
    <div className="a9-tool">
      <header className="a9-bar">
        <BackButton onClick={() => (step > 0 ? setStep((s) => (s - 1) as Step) : onNavigate('home'))} />
        <div className="a9-bar-t">
          <strong>Address affidavit</strong>
          <small>Legal · 1 page</small>
        </div>
        <span className="a9-bar-cloud" title={sync === 'synced' ? 'Saved on phone and website' : 'Saving'}>
          <CloudStateIcon state={sync} size={38} />
        </span>
      </header>

      <ol className="a9-steps" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s.kind} className={`is-${stateOf(i)}`}>
            <button type="button" onClick={() => i < 3 && setStep(i as Step)} disabled={i === 3} aria-current={i === step ? 'step' : undefined}>
              <StepIcon kind={s.kind} state={stateOf(i)} />
              <span>{s.label}</span>
            </button>
            {i < 3 ? (
              <span className="a9-step-line" aria-hidden>
                <motion.i initial={false} animate={{ scaleX: i < step ? 1 : 0 }} transition={{ duration: 0.4 }} />
              </span>
            ) : null}
          </li>
        ))}
      </ol>

      <section className="a9-preview">
        <Paper width={150} onClick={() => setZoom(true)} label="Your affidavit. Tap to read the full page" className="a9-preview-page">
          <AffidavitPage d={d} flash />
        </Paper>
        <div className="a9-preview-side">
          <span className="a9-preview-stamp">
            <ToolIcon name="affidavit" run={stampRun} size={72} c="#007a36" soft="#d9f1e3" />
          </span>
          <b>Live page</b>
          <small>Every word you type lands on the page, highlighted in green.</small>
          <button type="button" className="a9-btn is-soft is-sm" onClick={() => setZoom(true)}>
            Read full page
          </button>
        </div>
      </section>

      <div className="a9-form">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} className="a9-form-step" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.22 }}>
            {step === 0 ? (
              <>
                <Field icon={I.person} label="Your full name">
                  <input value={d.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" />
                </Field>
                <div className="a9-rel" role="radiogroup" aria-label="Relation">
                  {(['S/o', 'D/o', 'W/o'] as Relation[]).map((r) => (
                    <motion.button key={r} type="button" role="radio" aria-checked={d.rel === r} className={d.rel === r ? 'on' : ''} onClick={() => set('rel', r)} whileTap={{ scale: 0.94 }}>
                      {r === 'S/o' ? 'Son of' : r === 'D/o' ? 'Daughter of' : 'Wife of'}
                    </motion.button>
                  ))}
                </div>
                <Field icon={I.family} label={d.rel === 'W/o' ? 'Husband’s name' : 'Father’s name'}>
                  <input value={d.parent} onChange={(e) => set('parent', e.target.value)} />
                </Field>
                <Field icon={I.cake} label="Age in years">
                  <input value={d.age} inputMode="numeric" onChange={(e) => set('age', e.target.value.replace(/\D/g, '').slice(0, 3))} />
                </Field>
              </>
            ) : null}
            {step === 1 ? (
              <>
                <Field icon={I.house} label="Full address with PIN code">
                  <textarea rows={2} value={d.address} onChange={(e) => set('address', e.target.value)} />
                </Field>
                <Field icon={I.calendar} label="Living here since (year)">
                  <input value={d.since} inputMode="numeric" onChange={(e) => set('since', e.target.value.replace(/\D/g, '').slice(0, 4))} />
                </Field>
                <div className="a9-purpose">
                  <span className="a9-field-ic" aria-hidden>
                    {I.target}
                  </span>
                  <div>
                    <span>Needed for</span>
                    <div className="a9-pchips">
                      {PURPOSES.map((p) => {
                        const v = p === 'Passport' ? 'passport application' : p === 'Aadhaar update' ? 'Aadhaar update' : p.toLowerCase();
                        return (
                          <motion.button key={p} type="button" className={d.purpose === v ? 'on' : ''} onClick={() => set('purpose', v)} whileTap={{ scale: 0.92 }}>
                            {p}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            ) : null}
            {step === 2 ? (
              <>
                <Field icon={I.pin} label="Place of signing">
                  <input value={d.place} onChange={(e) => set('place', e.target.value)} />
                </Field>
                <Field icon={I.calendar} label="Date">
                  <input value={d.date} onChange={(e) => set('date', e.target.value)} />
                </Field>
                <label className="a9-toggle">
                  <span className="a9-field-ic" aria-hidden>
                    {I.stamp}
                  </span>
                  <span>
                    <b>Space for e-stamp paper</b>
                    <small>Keeps the top of the page empty for the stamp</small>
                  </span>
                  <input type="checkbox" checked={d.stampSpace} onChange={(e) => set('stampSpace', e.target.checked)} />
                  <i aria-hidden />
                </label>
              </>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>

      <footer className="a9-foot">
        <button type="button" className="a9-btn is-soft" onClick={() => (step > 0 ? setStep((s) => (s - 1) as Step) : onNavigate('home'))}>
          {step > 0 ? 'Back' : 'Close'}
        </button>
        <motion.button type="button" className="a9-btn is-big" onClick={next} whileTap={{ scale: 0.95 }}>
          {step < 2 ? `Next: ${STEPS[step + 1].label}` : 'Print this page'}
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M9 5l7 7-7 7" />
          </svg>
        </motion.button>
      </footer>

      <AnimatePresence>
        {zoom ? (
          <motion.div className="a9-zoom" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setZoom(false)}>
            <motion.div initial={{ scale: 0.4, y: 120 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.4, y: 120 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }}>
              <Paper width={356} label="Your affidavit, full page">
                <AffidavitPage d={d} />
              </Paper>
            </motion.div>
            <button type="button" className="a9-btn" onClick={() => setZoom(false)}>
              Close
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
