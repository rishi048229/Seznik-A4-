/** A6 screens: make a page in three steps, print with a live line counter, and me as tiles. */
import { AnimatePresence, LayoutGroup, animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { AppPage } from '../types';
import { A4Page, AFFIDAVIT, type AffidavitData } from './content';
import { LBattery, LBluetooth, LCloud, LGlyph, LG, LInbox, LLock, LPrinter, LStamp, type CloudState, type PrinterState } from './icons';
import { Press, toneVars } from './ui';

type Nav = (p: AppPage) => void;

function Seg<T extends string>({ id, value, options, onChange }: { id: string; value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return (
    <div className="a6-seg">
      <LayoutGroup id={id}>
        {options.map((o) => (
          <button key={o} type="button" className={o === value ? 'on' : ''} onClick={() => onChange(o)}>
            {o === value && <motion.span layoutId={`${id}-pill`} className="a6-seg-pill" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
            <span>{o}</span>
          </button>
        ))}
      </LayoutGroup>
    </div>
  );
}

/* ------------------------------------------------------------------- tool */

const START: AffidavitData = { ...AFFIDAVIT, since: '', place: '' };
const STEPS = [
  { id: 1, label: 'You', keys: ['name', 'parent', 'age'] as (keyof AffidavitData)[] },
  { id: 2, label: 'Address', keys: ['address', 'since'] as (keyof AffidavitData)[] },
  { id: 3, label: 'Purpose', keys: ['purpose', 'place', 'date'] as (keyof AffidavitData)[] },
];
const ALL = STEPS.flatMap((s) => s.keys);

function Input({ label, value, onChange, placeholder, multi, shot, numeric }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; multi?: boolean; shot?: string; numeric?: boolean }) {
  return (
    <label className={`a6-in${value ? ' ok' : ''}`}>
      <span>{label}</span>
      {multi ? (
        <textarea rows={2} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} data-shot={shot} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} data-shot={shot} inputMode={numeric ? 'numeric' : undefined} />
      )}
      <AnimatePresence>
        {value && (
          <motion.i className="a6-in-ok" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}>
            <LGlyph d={LG.check} size={12} />
          </motion.i>
        )}
      </AnimatePresence>
    </label>
  );
}

export function ToolScreen({ nav }: { nav: Nav }) {
  const [d, setD] = useState<AffidavitData>(START);
  const [step, setStep] = useState(1);
  const set = <K extends keyof AffidavitData>(k: K) => (v: AffidavitData[K]) => setD((x) => ({ ...x, [k]: v }));
  const filled = ALL.filter((k) => d[k].trim()).length;
  const ready = filled === ALL.length;
  const stepDone = (s: (typeof STEPS)[number]) => s.keys.every((k) => d[k].trim());

  return (
    <div className="a6-tool">
      <header className="a6-bar">
        <Press className="a6-icbtn" onClick={() => nav('create')} label="Back">
          <LGlyph d={LG.back} />
        </Press>
        <div>
          <small>Legal & government</small>
          <h1>Address affidavit</h1>
        </div>
        <span className={`a6-fill${ready ? ' ok' : ''}`}>
          {ready ? <LStamp size={22} play /> : null}
          {filled}/{ALL.length}
        </span>
      </header>

      <div className="a6-stage-doc">
        <motion.div className="a6-doc-float" animate={{ y: [0, -4, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
          <A4Page d={d} width={212} />
          <AnimatePresence>
            {ready && (
              <motion.span className="a6-ready" initial={{ opacity: 0, scale: 1.8, rotate: -24 }} animate={{ opacity: 1, scale: 1, rotate: -10 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}>
                Ready to print
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
        <div className="a6-doc-meta">
          <span>A4 · 1 page</span>
          <span>Live preview</span>
        </div>
      </div>

      <section className="a6-form">
        <div className="a6-steps">
          <LayoutGroup id="a6-steps">
            {STEPS.map((s) => (
              <button key={s.id} type="button" className={step === s.id ? 'on' : ''} onClick={() => setStep(s.id)} data-shot={`step-${s.id}`}>
                {step === s.id && <motion.span layoutId="a6-step-pill" className="a6-step-pill" transition={{ type: 'spring', stiffness: 460, damping: 34 }} />}
                <span className={`a6-step-n${stepDone(s) ? ' ok' : ''}`}>{stepDone(s) ? <LGlyph d={LG.check} size={12} /> : s.id}</span>
                <span className="a6-step-l">{s.label}</span>
              </button>
            ))}
          </LayoutGroup>
        </div>
        <div className="a6-form-body">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={step} className="a6-fields" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.2 }}>
              {step === 1 && (
                <>
                  <Input label="Full name" value={d.name} onChange={set('name')} placeholder="As on Aadhaar" />
                  <div className="a6-in-row">
                    <span className="a6-in-k">Relation</span>
                    <Seg id="a6-rel" value={d.relation} options={['S/o', 'D/o', 'W/o'] as const} onChange={set('relation')} />
                  </div>
                  <div className="a6-two">
                    <Input label={d.relation === 'W/o' ? "Husband's name" : "Father's name"} value={d.parent} onChange={set('parent')} />
                    <Input label="Age" value={d.age} onChange={set('age')} numeric />
                  </div>
                </>
              )}
              {step === 2 && (
                <>
                  <Input label="Full address" value={d.address} onChange={set('address')} multi />
                  <Input label="Living here since" value={d.since} onChange={set('since')} placeholder="Year, e.g. 2021" shot="since" numeric />
                </>
              )}
              {step === 3 && (
                <>
                  <div className="a6-in-row col">
                    <span className="a6-in-k">Needed for</span>
                    <Seg id="a6-pur" value={d.purpose} options={['Passport', 'Bank KYC', 'School', 'Gas'] as const} onChange={set('purpose')} />
                  </div>
                  <div className="a6-two">
                    <Input label="Place" value={d.place} onChange={set('place')} placeholder="City" shot="place" />
                    <Input label="Date" value={d.date} onChange={set('date')} />
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="a6-form-act">
          {step < 3 ? (
            <Press className="a6-btn ghost" onClick={() => setStep(step + 1)} shot="next">
              Next <LGlyph d={LG.chev} size={16} />
            </Press>
          ) : (
            <Press className="a6-btn ghost" onClick={() => setStep(1)}>
              Check again
            </Press>
          )}
          <Press className={`a6-btn go${ready ? ' ready' : ''}`} onClick={() => nav('print')} shot="go-print">
            <LPrinter size={22} state={ready ? 'idle' : 'off'} /> {ready ? 'Print' : `Print · ${ALL.length - filled} left`}
          </Press>
        </div>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ print */

type Stage = 'search' | 'pick' | 'connecting' | 'ready' | 'printing' | 'done';
const DEVICES = [
  { id: 'lite' as const, name: 'A4 Lite', battery: 0.82, tone: 'dark' },
  { id: 'hd' as const, name: 'A4 HD', battery: 0.76, tone: 'light' },
];
const LINES = 2339; // A4 at 203 dpi: 297 mm of dot lines

function DeviceArt({ light }: { light: boolean }) {
  return (
    <svg viewBox="0 0 120 56" className={`a6-dev-art${light ? ' light' : ''}`} aria-hidden>
      <rect x="6" y="10" width="108" height="34" rx="10" className="body" />
      <rect x="22" y="34" width="76" height="3.5" rx="1.75" className="slot" />
      <circle cx="100" cy="21" r="2.6" className="led" />
      <rect x="16" y="17" width="34" height="3" rx="1.5" className="name" />
    </svg>
  );
}

export function PrintScreen({ nav }: { nav: Nav }) {
  const [stage, setStage] = useState<Stage>('search');
  const [dev, setDev] = useState<'lite' | 'hd' | null>(null);
  const [dark, setDark] = useState<'Light' | 'Normal' | 'Dark'>('Normal');
  const progress = useMotionValue(0);
  const pct = useTransform(progress, (v) => `${Math.round(v)}`);
  const lines = useTransform(progress, (v) => `${Math.round((v / 100) * LINES).toLocaleString('en-IN')} of ${LINES.toLocaleString('en-IN')} lines`);
  const paperY = useTransform(progress, [0, 100], ['100%', '0%']);
  const ringOn = useTransform(progress, (v) => (v > 0.6 ? 1 : 0));
  const ring = useTransform(progress, [0, 100], [0, 1]);
  const ctrl = useRef<AnimationPlaybackControls | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setStage((s) => (s === 'search' ? 'pick' : s)), 1500);
    return () => {
      clearTimeout(t);
      ctrl.current?.stop();
    };
  }, []);

  const connect = (id: 'lite' | 'hd') => {
    if (stage === 'printing') return;
    setDev(id);
    setStage('connecting');
    setTimeout(() => setStage((s) => (s === 'connecting' ? 'ready' : s)), 1200);
  };
  const print = () => {
    setStage('printing');
    progress.set(0);
    ctrl.current = animate(progress, 100, { duration: 6, ease: 'linear', onComplete: () => setStage('done') });
  };
  const cancel = () => {
    ctrl.current?.stop();
    progress.set(0);
    setStage('ready');
  };
  const connected = stage === 'ready' || stage === 'printing' || stage === 'done';
  const pstate: PrinterState = stage === 'printing' ? 'printing' : stage === 'done' ? 'done' : connected ? 'idle' : 'off';
  const d = DEVICES.find((x) => x.id === dev);

  return (
    <div className="a6-print">
      <header className="a6-bar">
        <Press className="a6-icbtn" onClick={() => nav('tool')} label="Back">
          <LGlyph d={LG.back} />
        </Press>
        <div>
          <small>Address affidavit · 1 page</small>
          <h1>Print</h1>
        </div>
        <span className={`a6-pstate ${pstate}`}>
          <LPrinter size={26} state={pstate} />
        </span>
      </header>

      <div className="a6-devs">
        {DEVICES.map((x) => {
          const on = dev === x.id;
          return (
            <Press key={x.id} className={`a6-dev${on ? ' on' : ''}${stage === 'search' ? ' wait' : ''}`} onClick={() => connect(x.id)} disabled={stage === 'search'} shot={`printer-${x.id}`}>
              {on && stage === 'connecting' && <motion.span className="a6-dev-spin" animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />}
              <DeviceArt light={x.tone === 'light'} />
              <b>Seznik {x.name}</b>
              <small>
                {stage === 'search' ? (
                  'Looking…'
                ) : on && stage === 'connecting' ? (
                  'Connecting…'
                ) : on && connected ? (
                  <>
                    <i className="ok" /> Connected
                  </>
                ) : (
                  <>
                    <LBattery level={x.battery} size={16} /> {Math.round(x.battery * 100)}% · tap
                  </>
                )}
              </small>
            </Press>
          );
        })}
        {stage === 'search' && (
          <div className="a6-radar">
            <LBluetooth size={44} searching />
            <span>Looking for Seznik printers</span>
          </div>
        )}
      </div>

      <div className="a6-metrics">
        {connected && d ? (
          <>
            <span>
              <LBattery level={d.battery} size={22} />
              <b>{Math.round(d.battery * 100)}%</b>
            </span>
            <span>
              <i className="a6-sheet-ic" />
              <b>Paper in</b>
            </span>
            <Seg id="a6-dark" value={dark} options={['Light', 'Normal', 'Dark'] as const} onChange={setDark} />
          </>
        ) : (
          <p>{stage === 'search' ? 'Turn the printer on and keep Bluetooth on.' : 'Tap a printer to connect.'}</p>
        )}
      </div>

      <div className="a6-pstage">
        <div className="a6-ring">
          <svg viewBox="0 0 64 64" width="96" height="96">
            <circle cx="32" cy="32" r="28" className="bg" />
            <motion.circle cx="32" cy="32" r="28" className="fg" style={{ pathLength: ring, opacity: ringOn }} />
          </svg>
          <span>
            {stage === 'done' ? (
              <motion.span className="a6-ring-ok" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 14 }}>
                <LGlyph d={LG.check} size={34} />
              </motion.span>
            ) : (
              <>
                <motion.b>{pct}</motion.b>
                <small>%</small>
              </>
            )}
          </span>
          <motion.small className="a6-lines">{stage === 'done' ? 'Printed · 7 s' : lines}</motion.small>
        </div>
        <div className="a6-feed">
          <div className="a6-feed-out">
            {stage !== 'printing' && stage !== 'done' && (
              <motion.div className="a6-feed-ghost" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <LPrinter size={30} state={stage === 'ready' ? 'idle' : 'off'} />
                <span>{stage === 'ready' ? 'Ready. Your page comes out here.' : 'Connect a printer first'}</span>
              </motion.div>
            )}
            <motion.div style={{ y: paperY }} className="a6-feed-paper">
              <A4Page d={AFFIDAVIT} width={160} />
            </motion.div>
          </div>
          <div className={`a6-feed-head${dev === 'hd' ? ' light' : ''}`}>
            <span className="slot" />
            {stage === 'printing' && <motion.span className="glow" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 0.35, repeat: Infinity }} />}
            <span className="led" />
          </div>
        </div>
      </div>

      <div className="a6-print-act">
        <AnimatePresence mode="wait" initial={false}>
          {stage === 'printing' ? (
            <motion.div key="c" className="a6-act-row" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <Press className="a6-btn ghost wide" onClick={cancel}>
                Cancel printing
              </Press>
            </motion.div>
          ) : stage === 'done' ? (
            <motion.div key="d" className="a6-act-row" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <span className="a6-saved">
                <LCloud state="synced" size={20} /> Saved
              </span>
              <Press className="a6-btn ghost" onClick={print}>
                Again
              </Press>
              <Press className="a6-btn go ready" onClick={() => nav('home')}>
                Done
              </Press>
            </motion.div>
          ) : (
            <motion.div key="p" className="a6-act-row" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <Press className={`a6-btn go wide${stage === 'ready' ? ' ready' : ''}`} onClick={stage === 'ready' ? print : undefined} disabled={stage !== 'ready'} shot="start-print">
                <LPrinter size={22} state={stage === 'ready' ? 'idle' : 'off'} /> {stage === 'ready' ? `Print 1 page · ${dark}` : 'Connect a printer first'}
              </Press>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- me */

const INBOX = [
  { title: 'Notice to tenant, Flat 3B', from: 'Claude', when: '8 min ago' },
  { title: 'Class 5 worksheet · Fractions', from: 'ChatGPT', when: '25 min ago' },
];
const AIS = [
  { name: 'Claude', on: true },
  { name: 'ChatGPT', on: true },
  { name: 'Gemini', on: false },
  { name: 'Cursor', on: false },
];

export function MeScreen({ nav }: { nav: Nav }) {
  const [cloud, setCloud] = useState<CloudState>('synced');
  const [ago, setAgo] = useState('2 min ago');
  const [offline, setOffline] = useState(false);
  const [lang, setLang] = useState<'English' | 'हिन्दी'>('English');
  const [ais, setAis] = useState(AIS);
  const [gone, setGone] = useState<string[]>([]);
  const left = INBOX.filter((x) => !gone.includes(x.title));
  const shown: CloudState = offline ? 'offline' : cloud;

  const sync = () => {
    if (offline || cloud === 'syncing') return;
    setCloud('syncing');
    setTimeout(() => {
      setCloud('synced');
      setAgo('just now');
    }, 1800);
  };

  return (
    <div className="a6-scroll">
      <header className="a6-head">
        <div>
          <small>Advocate · Saket Courts, Delhi</small>
          <h1>Meera Sharma</h1>
        </div>
        <Press className="a6-icbtn" label="Settings">
          <motion.span style={{ display: 'grid' }} variants={{ rest: { rotate: 0 }, hot: { rotate: 120 }, press: { rotate: 120 } }}>
            <LGlyph d={LG.gear} />
          </motion.span>
        </Press>
      </header>

      <div className="a6-bento me">
        <section className="a6-tile wide me-cloud" style={{ ...toneVars(offline ? 'dark' : 'sky'), borderRadius: 26 }}>
          <span className="a6-tile-top">
            <b>
              <LCloud state={shown} size={30} /> {offline ? 'This phone only' : shown === 'syncing' ? 'Syncing…' : 'Cloud sync on'}
            </b>
            <span className="a6-count">{offline ? 'offline' : ago}</span>
          </span>
          <span className="a6-store">
            <svg viewBox="0 0 40 40" width="64" height="64">
              <circle cx="20" cy="20" r="16" className="bg" />
              <motion.circle cx="20" cy="20" r="16" className="fg" initial={{ pathLength: 0 }} animate={{ pathLength: offline ? 0 : 0.062 }} transition={{ duration: 1 }} />
            </svg>
            <span>
              <b>{offline ? 'Nothing uploaded' : '12.4 MB · 38 pages'}</b>
              <small>{offline ? 'Your pages stay on this phone.' : 'Phone and seznik.in match. Plus: 200 MB.'}</small>
            </span>
          </span>
          <span className="a6-me-row">
            <span>This phone only</span>
            <button type="button" role="switch" aria-checked={offline} className={`a6-switch${offline ? ' on' : ''}`} onClick={() => setOffline((o) => !o)} data-shot="offline">
              <motion.i layout />
            </button>
          </span>
          <Press className="a6-btn dark" onClick={sync} disabled={offline} shot="sync">
            {offline ? 'Sync is off' : shown === 'syncing' ? 'Syncing…' : 'Sync now'}
          </Press>
        </section>

        <section className="a6-tile wide me-inbox" style={{ ...toneVars('sun'), borderRadius: 26 }}>
          <span className="a6-tile-top">
            <b>
              <LInbox count={left.length} size={28} /> Print inbox
            </b>
            <span className="a6-count">{left.length} waiting</span>
          </span>
          <AnimatePresence initial={false}>
            {left.map((x) => (
              <motion.span key={x.title} className="a6-sh-in" exit={{ opacity: 0, x: 80, height: 0, paddingTop: 0, paddingBottom: 0 }} transition={{ duration: 0.3 }}>
                <span className="a6-from">{x.from}</span>
                <span>
                  <b>{x.title}</b>
                  <small>1 page · {x.when}</small>
                </span>
                <Press className="a6-mini-btn" onClick={() => setGone((g) => [...g, x.title])}>
                  Print
                </Press>
              </motion.span>
            ))}
          </AnimatePresence>
          {!left.length && <small className="a6-empty">All printed. New pages from your AI land here.</small>}
        </section>

        <section className="a6-tile me-ai" style={{ ...toneVars('dark'), borderRadius: 26 }}>
          <b className="a6-me-k">Your AI apps</b>
          {ais.map((a) => (
            <button key={a.name} type="button" className={`a6-ai${a.on ? ' on' : ''}`} onClick={() => setAis((xs) => xs.map((y) => (y.name === a.name ? { ...y, on: !y.on } : y)))}>
              <i />
              {a.name}
              <em>{a.on ? 'on' : 'add'}</em>
            </button>
          ))}
        </section>

        <section className="a6-tile me-plus" style={{ ...toneVars('green'), borderRadius: 26 }}>
          <Press className="a6-lock" label="Plus is locked">
            <LLock size={40} locked />
          </Press>
          <b>Seznik Plus</b>
          <small>50 premium templates, 200 MB cloud</small>
          <span className="a6-soon">Coming soon</span>
        </section>

        <Press className="a6-tile shop wide" onClick={() => undefined} style={{ ...toneVars('peach'), borderRadius: 22 }}>
          <span>
            <b>Seznik long-life paper</b>
            <small>Thermal prints fade. Use long-life paper for records that must last.</small>
          </span>
          <em>Shop</em>
        </Press>
      </div>

      <section className="a6-list">
        <div className="a6-list-row">
          <span>Language</span>
          <Seg id="a6-lang" value={lang} options={['English', 'हिन्दी'] as const} onChange={setLang} />
        </div>
        {[
          ['Printers', 'A4 HD, A4 Lite'],
          ['Print darkness', 'Normal'],
          ['Help', 'WhatsApp, call'],
          ['About', 'Version 3.2'],
        ].map(([a, b]) => (
          <button key={a} type="button" className="a6-list-row" onClick={a === 'Printers' ? () => nav('print') : undefined}>
            <span>{a}</span>
            <em>
              {b} <LGlyph d={LG.chev} size={14} />
            </em>
          </button>
        ))}
      </section>
    </div>
  );
}
