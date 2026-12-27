/** A1 screens: make a page (address affidavit), print, and me. */
import { AnimatePresence, LayoutGroup, animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { AppPage } from '../types';
import { Chevron, G, Glyph, IcBattery, IcBluetooth, IcCloud, IcInbox, IcLock, IcPrinter, IcStamp, type CloudState, type PrinterState } from './icons';
import { AFFIDAVIT_DEFAULT, AffidavitPage, type AffidavitData } from './paper';
import { Press, deskVars } from './ui';

type Nav = (p: AppPage) => void;

/* ------------------------------------------------------------------- tool */

const START: AffidavitData = { ...AFFIDAVIT_DEFAULT, since: '', place: '' };
const REQUIRED: (keyof AffidavitData)[] = ['name', 'parent', 'age', 'address', 'since', 'purpose', 'place', 'date'];
const PURPOSES = ['Bank KYC', 'Passport', 'School admission', 'Gas connection', 'Ration card'];

function Field({ label, value, onChange, placeholder, multi, inputMode, shot }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; multi?: boolean; inputMode?: 'numeric'; shot?: string }) {
  return (
    <label className={`a1-field${value ? ' ok' : ''}`}>
      <span>
        {label}
        <AnimatePresence>
          {value && (
            <motion.i initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="a1-field-ok">
              <Glyph d={G.check} size={11} w={3.4} />
            </motion.i>
          )}
        </AnimatePresence>
      </span>
      {multi ? (
        <textarea rows={2} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} data-shot={shot} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} inputMode={inputMode} data-shot={shot} />
      )}
    </label>
  );
}

function Chips<T extends string>({ value, options, onChange, id }: { value: T; options: readonly T[]; onChange: (v: T) => void; id: string }) {
  return (
    <div className="a1-chips">
      <LayoutGroup id={id}>
        {options.map((o) => (
          <button key={o} type="button" className={o === value ? 'on' : ''} onClick={() => onChange(o)}>
            {o === value && <motion.span layoutId={`${id}-pill`} className="a1-chip-pill" transition={{ type: 'spring', stiffness: 500, damping: 34 }} />}
            <span>{o}</span>
          </button>
        ))}
      </LayoutGroup>
    </div>
  );
}

export function ToolScreen({ nav }: { nav: Nav }) {
  const [d, setD] = useState<AffidavitData>(START);
  const [zoom, setZoom] = useState(false);
  const set = <K extends keyof AffidavitData>(k: K) => (v: AffidavitData[K]) => setD((x) => ({ ...x, [k]: v }));
  const done = REQUIRED.filter((k) => d[k].trim()).length;
  const ready = done === REQUIRED.length;
  const R = 22;
  const C = 2 * Math.PI * R;

  return (
    <div className="a1-tool" style={deskVars('legal')}>
      <header className="a1-tool-h">
        <Press className="a1-round" onClick={() => nav('home')} label="Back to Legal desk">
          <Chevron dir="left" />
        </Press>
        <div>
          <small>Legal desk · 1 page · A4</small>
          <h1>Address affidavit</h1>
        </div>
        <Press className="a1-round" onClick={() => setZoom((z) => !z)} label={zoom ? 'Smaller preview' : 'Bigger preview'} shot="zoom">
          <Glyph d={zoom ? G.minus : G.eye} />
        </Press>
      </header>

      <motion.section layout className={`a1-preview${zoom ? ' zoom' : ''}`} transition={{ type: 'spring', stiffness: 300, damping: 32 }}>
        <motion.button layout type="button" className="a1-preview-page" onClick={() => setZoom((z) => !z)} aria-label="Zoom the page">
          <AffidavitPage d={d} width={zoom ? 300 : 168} />
          <AnimatePresence>
            {ready && (
              <motion.span key="ready" className="a1-ready-stamp" initial={{ scale: 2.4, opacity: 0, rotate: -28 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}>
                READY
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
        {!zoom && (
          <motion.div className="a1-preview-side" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="a1-ring">
              <svg viewBox="0 0 52 52" width="64" height="64">
                <circle cx="26" cy="26" r={R} className="bg" />
                <motion.circle cx="26" cy="26" r={R} className="fg" strokeDasharray={C} animate={{ strokeDashoffset: C * (1 - done / REQUIRED.length) }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
              </svg>
              <b>
                {done}/{REQUIRED.length}
              </b>
            </div>
            <p className="a1-side-t">{ready ? 'All filled. Ready to print.' : `${REQUIRED.length - done} left to fill`}</p>
            <div className="a1-side-stamp">
              <IcStamp size={44} play={ready} />
              <span>{ready ? 'Page is complete' : 'Fills in as you type'}</span>
            </div>
            <p className="a1-side-hint">Tap the page to zoom</p>
          </motion.div>
        )}
      </motion.section>

      <div className="a1-form">
        <Field label="Your full name" value={d.name} onChange={set('name')} placeholder="As on Aadhaar" />
        <div className="a1-field">
          <span>Relation</span>
          <Chips id="a1-rel" value={d.relation} options={['S/o', 'D/o', 'W/o'] as const} onChange={set('relation')} />
        </div>
        <Field label={d.relation === 'W/o' ? "Husband's name" : "Father's name"} value={d.parent} onChange={set('parent')} />
        <div className="a1-row2">
          <Field label="Age" value={d.age} onChange={set('age')} inputMode="numeric" />
          <Field label="Living here since" value={d.since} onChange={set('since')} placeholder="Year, e.g. 2019" inputMode="numeric" shot="since" />
        </div>
        <Field label="Full address" value={d.address} onChange={set('address')} multi />
        <div className="a1-field">
          <span>Needed for</span>
          <Chips id="a1-purpose" value={d.purpose} options={PURPOSES} onChange={set('purpose')} />
        </div>
        <div className="a1-row2">
          <Field label="Place" value={d.place} onChange={set('place')} placeholder="City" shot="place" />
          <Field label="Date" value={d.date} onChange={set('date')} />
        </div>
        <div className="a1-tip">
          <b>Print on stamp paper or long-life paper</b>
          <span>Thermal prints fade with time. For documents that must last, use Seznik long-life paper.</span>
        </div>
      </div>

      <div className="a1-actionbar">
        <Press className="a1-btn ghost">
          <IcCloud state="synced" size={26} /> Saved
        </Press>
        <Press className="a1-btn a1-main" onClick={() => nav('print')} shot="go-print">
          <IcPrinter size={30} /> Print on A4
        </Press>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ print */

type Stage = 'search' | 'pick' | 'connecting' | 'ready' | 'printing' | 'done';
const PRINTERS = [
  { id: 'lite' as const, name: 'Seznik A4 Lite', meta: 'Black · 2 m away', battery: 0.82 },
  { id: 'hd' as const, name: 'Seznik A4 HD', meta: 'White · 5 m away', battery: 0.64 },
];

export function PrintScreen({ nav }: { nav: Nav }) {
  const [stage, setStage] = useState<Stage>('search');
  const [printer, setPrinter] = useState<'lite' | 'hd' | null>(null);
  const [copies, setCopies] = useState(1);
  const [dark, setDark] = useState<'Light' | 'Normal' | 'Dark'>('Normal');
  const [paper, setPaper] = useState<'Thermal' | 'Long-life'>('Thermal');
  const progress = useMotionValue(0);
  const pct = useTransform(progress, (v) => `${Math.round(v)}%`);
  const reveal = useTransform(progress, (v) => `inset(0 0 ${100 - v}% 0)`);
  const headY = useTransform(progress, [0, 100], [0, 243]);
  const paperY = useTransform(progress, [0, 100], [-10, 0]);
  const barX = useTransform(progress, [0, 100], [0, 1]);
  const ctrl = useRef<AnimationPlaybackControls | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setStage((s) => (s === 'search' ? 'pick' : s)), 1500);
    return () => {
      clearTimeout(t);
      ctrl.current?.stop();
    };
  }, []);

  const connect = (id: 'lite' | 'hd') => {
    setPrinter(id);
    setStage('connecting');
    setTimeout(() => setStage((s) => (s === 'connecting' ? 'ready' : s)), 1200);
  };
  const print = () => {
    setStage('printing');
    progress.set(0);
    ctrl.current = animate(progress, 100, { duration: 4.5 + copies * 1.5, ease: 'linear', onComplete: () => setStage('done') });
  };
  const cancel = () => {
    ctrl.current?.stop();
    progress.set(0);
    setStage('ready');
  };
  const p = PRINTERS.find((x) => x.id === printer);
  const iconState: PrinterState = stage === 'printing' ? 'printing' : stage === 'done' ? 'done' : stage === 'ready' ? 'idle' : 'off';

  return (
    <div className="a1-print">
      <header className="a1-tool-h">
        <Press className="a1-round" onClick={() => nav('tool')} label="Back">
          <Chevron dir="left" />
        </Press>
        <div>
          <small>Address affidavit · 1 page</small>
          <h1>Print</h1>
        </div>
        <span className={`a1-conn ${stage === 'ready' || stage === 'printing' || stage === 'done' ? 'on' : ''}`}>
          <IcPrinter size={30} state={iconState} />
        </span>
      </header>

      <div className="a1-stage">
        <div className={`a1-machine ${printer ?? 'none'}${stage === 'search' || stage === 'pick' ? ' ghost' : ''}`}>
          {(stage === 'search' || stage === 'connecting') && (
            <div className="a1-machine-bt">
              <IcBluetooth size={56} searching />
            </div>
          )}
          <div className="a1-machine-body">
            <span className="a1-machine-slot" />
            <motion.span className="a1-machine-led" animate={stage === 'printing' ? { opacity: [1, 0.2, 1] } : { opacity: 1 }} transition={stage === 'printing' ? { duration: 0.6, repeat: Infinity } : {}} />
            <span className="a1-machine-name">SEZNIK {printer === 'hd' ? 'A4 HD' : 'A4 Lite'}</span>
            {stage === 'printing' && <motion.span className="a1-machine-head" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.4, repeat: Infinity }} />}
          </div>
          <div className="a1-machine-out">
            {(stage === 'search' || stage === 'pick' || stage === 'connecting' || stage === 'ready') && (
              <motion.div className="a1-machine-ghost" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <IcPrinter size={34} state={stage === 'ready' ? 'idle' : 'off'} />
                <span>{stage === 'ready' ? 'Ready. Your page prints here.' : 'Connect a printer to print'}</span>
              </motion.div>
            )}
            <motion.div className="a1-machine-paper" style={{ y: paperY, clipPath: reveal }} animate={stage === 'done' ? { rotate: [0, -2, 0] } : { rotate: 0 }} transition={{ duration: 0.6 }}>
              <AffidavitPage d={{ ...AFFIDAVIT_DEFAULT }} width={172} />
            </motion.div>
            {stage === 'printing' && <motion.span className="a1-machine-line" style={{ y: headY }} />}
          </div>
        </div>
      </div>

      <div className="a1-panel">
        <AnimatePresence mode="wait" initial={false}>
          {(stage === 'search' || stage === 'pick' || stage === 'connecting') && (
            <motion.div key="pick" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <h2 className="a1-panel-h">{stage === 'search' ? 'Looking for printers…' : 'Pick your printer'}</h2>
              <p className="a1-panel-p">{stage === 'search' ? 'Turn the printer on. Keep Bluetooth on.' : 'Found 2 Seznik printers nearby'}</p>
              <div className="a1-printers">
                {stage === 'search'
                  ? [0, 1].map((i) => <div key={i} className="a1-printer skel" />)
                  : PRINTERS.map((x, i) => (
                      <motion.div key={x.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: stage === 'connecting' && printer !== x.id ? 0.45 : 1, y: 0 }} transition={{ delay: i * 0.08 }}>
                        <Press className={`a1-printer ${x.id}`} onClick={() => connect(x.id)} shot={`printer-${x.id}`}>
                          <span className={`a1-printer-sw ${x.id}`} />
                          <span className="a1-printer-t">
                            <b>{x.name}</b>
                            <small>{x.meta}</small>
                          </span>
                          {stage === 'connecting' && printer === x.id ? (
                            <span className="a1-spin" />
                          ) : (
                            <span className="a1-printer-bat">
                              <IcBattery level={x.battery} size={30} />
                              {Math.round(x.battery * 100)}%
                            </span>
                          )}
                        </Press>
                      </motion.div>
                    ))}
              </div>
            </motion.div>
          )}

          {stage === 'ready' && p && (
            <motion.div key="ready" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div className="a1-live">
                <span>
                  <IcBattery level={p.battery} size={32} />
                  <b>{Math.round(p.battery * 100)}%</b>
                  <small>Battery</small>
                </span>
                <span>
                  <IcPrinter size={32} state="idle" />
                  <b>Paper in</b>
                  <small>A4 · 216 mm</small>
                </span>
                <span>
                  <IcBluetooth size={32} />
                  <b>Connected</b>
                  <small>{p.name.replace('Seznik ', '')}</small>
                </span>
              </div>
              <div className="a1-set">
                <span>Copies</span>
                <div className="a1-step">
                  <button type="button" onClick={() => setCopies((c) => Math.max(1, c - 1))} aria-label="Fewer">
                    <Glyph d={G.minus} size={16} />
                  </button>
                  <motion.b key={copies} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                    {copies}
                  </motion.b>
                  <button type="button" onClick={() => setCopies((c) => Math.min(9, c + 1))} aria-label="More">
                    <Glyph d={G.plus} size={16} />
                  </button>
                </div>
              </div>
              <div className="a1-set">
                <span>Darkness</span>
                <Chips id="a1-dark" value={dark} options={['Light', 'Normal', 'Dark'] as const} onChange={setDark} />
              </div>
              <div className="a1-set">
                <span>Paper</span>
                <Chips id="a1-paper" value={paper} options={['Thermal', 'Long-life'] as const} onChange={setPaper} />
              </div>
              <Press className="a1-btn a1-main wide" onClick={print} shot="start-print">
                <IcPrinter size={30} /> Print {copies} {copies > 1 ? 'copies' : 'page'}
              </Press>
            </motion.div>
          )}

          {stage === 'printing' && (
            <motion.div key="printing" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="a1-prog">
              <div className="a1-prog-top">
                <h2 className="a1-panel-h">Printing…</h2>
                <motion.b>{pct}</motion.b>
              </div>
              <div className="a1-bar">
                <motion.i style={{ scaleX: barX }} />
              </div>
              <p className="a1-panel-p">
                Page 1 of {copies} · {dark} darkness · keep the paper straight as it comes out
              </p>
              <Press className="a1-btn ghost wide" onClick={cancel}>
                Cancel
              </Press>
            </motion.div>
          )}

          {stage === 'done' && (
            <motion.div key="done" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="a1-done">
              <div className="a1-done-row">
                <motion.span className="a1-done-ok" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 14 }}>
                  <Glyph d={G.check} size={30} w={3.2} />
                </motion.span>
                <div>
                  <h2 className="a1-panel-h">Printed</h2>
                  <p className="a1-panel-p">
                    {copies} {copies > 1 ? 'copies' : 'page'} on {p?.name ?? 'A4 Lite'} · 8 s
                  </p>
                </div>
              </div>
              <div className="a1-saved">
                <IcCloud state="synced" size={30} /> Saved to your pages and seznik.in
              </div>
              <div className="a1-done-btns">
                <Press className="a1-btn ghost" onClick={print}>
                  Print again
                </Press>
                <Press className="a1-btn a1-main" onClick={() => nav('home')}>
                  Done
                </Press>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- me */

function Toggle({ on, onChange, label, shot }: { on: boolean; onChange: (v: boolean) => void; label: string; shot?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`a1-toggle${on ? ' on' : ''}`} onClick={() => onChange(!on)} data-shot={shot}>
      <motion.i layout transition={{ type: 'spring', stiffness: 600, damping: 34 }} />
    </button>
  );
}

const INBOX = [
  { title: 'Notice to tenant, Flat 3B', from: 'Claude', pages: 1, when: '8 min ago' },
  { title: 'Class 5 worksheet · Fractions', from: 'ChatGPT', pages: 1, when: '25 min ago' },
];
const AIS = [
  { name: 'Claude', on: true },
  { name: 'ChatGPT', on: true },
  { name: 'Gemini', on: false },
  { name: 'Cursor', on: false },
];

export function MeScreen({ nav }: { nav: Nav }) {
  const [cloud, setCloud] = useState<CloudState>('synced');
  const [offline, setOffline] = useState(false);
  const [synced, setSynced] = useState('2 min ago');
  const [notify, setNotify] = useState(false);
  const [lang, setLang] = useState<'English' | 'हिन्दी'>('English');
  const [printed, setPrinted] = useState<string[]>([]);

  const syncNow = () => {
    if (offline || cloud === 'syncing') return;
    setCloud('syncing');
    setTimeout(() => {
      setCloud('synced');
      setSynced('just now');
    }, 1800);
  };
  const setMode = (v: boolean) => {
    setOffline(v);
    setCloud(v ? 'offline' : 'synced');
  };
  const left = INBOX.filter((x) => !printed.includes(x.title));

  return (
    <div className="a1-scroll me">
      <header className="a1-me-h">
        <div className="a1-me-av">RK</div>
        <div>
          <h1>Ravi Kumar</h1>
          <p>+91 98110 42xxx · A4 Lite paired</p>
        </div>
        <Press className="a1-round" label="Settings">
          <motion.span variants={{ rest: { rotate: 0 }, hot: { rotate: 90 }, press: { rotate: 90 } }} style={{ display: 'grid' }}>
            <Glyph d={G.sun} />
          </motion.span>
        </Press>
      </header>

      <section className={`a1-card cloud ${cloud}`}>
        <div className="a1-card-top">
          <IcCloud state={cloud} size={52} />
          <div>
            <b>{offline ? 'This phone only' : cloud === 'syncing' ? 'Syncing…' : 'Cloud sync is on'}</b>
            <small>{offline ? 'Pages stay on this phone. Nothing is uploaded.' : `38 pages · 12.4 MB · last synced ${synced}`}</small>
          </div>
        </div>
        {!offline && (
          <div className="a1-meter">
            <i style={{ width: '6%' }} />
            <span>12.4 MB used · Plus gives you 200 MB</span>
          </div>
        )}
        <div className="a1-card-row">
          <span>Keep pages on this phone only</span>
          <Toggle on={offline} onChange={setMode} label="This phone only" shot="offline" />
        </div>
        <Press className="a1-btn ghost wide" onClick={syncNow} shot="sync">
          {offline ? 'Turn off “This phone only” to sync' : cloud === 'syncing' ? 'Syncing with seznik.in…' : 'Sync now'}
        </Press>
      </section>

      <section className="a1-card inbox">
        <div className="a1-card-top">
          <IcInbox count={left.length} size={52} />
          <div>
            <b>Print inbox</b>
            <small>{left.length ? `${left.length} pages waiting · sent from your AI and the website` : 'All printed. New pages land here.'}</small>
          </div>
        </div>
        <AnimatePresence initial={false}>
          {left.map((x) => (
            <motion.div key={x.title} className="a1-inbox-row" exit={{ opacity: 0, x: 60, height: 0, marginTop: 0 }} transition={{ duration: 0.3 }}>
              <span className="a1-from">{x.from}</span>
              <span className="a1-inbox-rt">
                <b>{x.title}</b>
                <small>
                  {x.pages} {x.pages > 1 ? 'pages' : 'page'} · {x.when}
                </small>
              </span>
              <Press className="a1-mini-btn" onClick={() => setPrinted((pr) => [...pr, x.title])}>
                Print
              </Press>
            </motion.div>
          ))}
        </AnimatePresence>
        <div className="a1-ais">
          <span>Your AI apps</span>
          {AIS.map((a) => (
            <em key={a.name} className={a.on ? 'on' : ''}>
              <i />
              {a.name}
            </em>
          ))}
        </div>
      </section>

      <section className="a1-card plus">
        <div className="a1-card-top">
          <Press className="a1-lockbtn" label="Plus is locked">
            <IcLock size={52} locked />
          </Press>
          <div>
            <b>
              Seznik Plus <span className="a1-soon">Coming soon</span>
            </b>
            <small>50 premium templates · 200 MB cloud · bulk printing</small>
          </div>
        </div>
        <div className="a1-card-row">
          <span>Tell me when Plus is ready</span>
          <Toggle on={notify} onChange={setNotify} label="Notify me" />
        </div>
      </section>

      <section className="a1-card shop">
        <div>
          <b>Long-life paper</b>
          <small>Thermal prints fade with time. Use long-life paper for affidavits, certificates and records.</small>
        </div>
        <Press className="a1-mini-btn dark">
          Shop
        </Press>
      </section>

      <section className="a1-settings">
        <div className="a1-set">
          <span>Language</span>
          <Chips id="a1-lang" value={lang} options={['English', 'हिन्दी'] as const} onChange={setLang} />
        </div>
        {[
          ['Printers', '2 saved'],
          ['Print darkness', 'Normal'],
          ['Help & support', 'WhatsApp, call'],
          ['About', 'Version 3.2'],
        ].map(([a, b]) => (
          <button key={a} type="button" className="a1-set link" onClick={a === 'Printers' ? () => nav('print') : undefined}>
            <span>{a}</span>
            <em>
              {b} <Chevron size={14} />
            </em>
          </button>
        ))}
      </section>
    </div>
  );
}
