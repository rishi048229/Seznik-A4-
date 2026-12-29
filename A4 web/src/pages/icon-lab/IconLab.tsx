/**
 * Icon design lab (dev server only): six icon families drawn for the same 16 subjects, to pick one by its number.
 *   /dev/icon-lab             everything      ?f=3  one family      ?theme=dark  start in dark
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';

import { f1 } from './f1';
import { f2 } from './f2';
import { f3 } from './f3';
import { f4 } from './f4';
import { f5 } from './f5';
import { f6 } from './f6';
import { STATES, SUBJECTS, type Family, type StateKey, type Subject } from './kit';
import './icon-lab.css';

const FAMILIES: Family[] = [f1, f2, f3, f4, f5, f6];
const LABEL = Object.fromEntries(SUBJECTS) as Record<Subject, string>;
const HOME: Subject[] = ['print', 'pdf', 'convert', 'scan', 'canvas', 'templates', 'idphotos', 'extract', 'bills', 'resume', 'kids', 'study'];
const STATE_NAMES: Record<StateKey, string> = { printer: 'Printer', save: 'Save to phone', bluetooth: 'Bluetooth', cloud: 'Cloud', lock: 'PDF lock' };

function Icon({ f, size, children }: { f: Family; size: number; children: ReactNode }) {
  const Wrap = f.Wrap;
  return (
    <svg className={`il-svg il-${f.id}`} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      {Wrap ? <Wrap>{children}</Wrap> : children}
    </svg>
  );
}

function useStill() {
  const [still, setStill] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setStill(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return still;
}

function Live({ f, name, still }: { f: Family; name: StateKey; still: boolean }) {
  const labels = STATES[name];
  const [state, setState] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto || still) return;
    const timer = setTimeout(() => setState((s) => (s + 1) % labels.length), state === 1 && labels.length > 2 ? 2800 : 1700);
    return () => clearTimeout(timer);
  }, [auto, still, state, labels.length]);
  return (
    <button type="button" className={`il-live ${labels[state] === 'Problem' ? 'il-bad' : ''}`} aria-label={`${STATE_NAMES[name]}: ${labels[state]}. Show next state`} onClick={() => { setAuto(false); setState((s) => (s + 1) % labels.length); }}>
      <Icon f={f} size={64}>{f.live[name](state)}</Icon>
      <b>{STATE_NAMES[name]}</b>
      <span className="il-state">{labels[state]}</span>
      <i aria-hidden="true">{labels.map((l, i) => <em key={l} className={i === state ? 'on' : ''} />)}</i>
    </button>
  );
}

function Sizes({ f, theme }: { f: Family; theme: 'light' | 'dark' }) {
  return (
    <div className={`il-sizes ${theme === 'dark' ? 'il-dark' : 'il-light'}`}>
      {[24, 32, 48].map((size) => (
        <div key={size} className="il-sizerow" style={{ '--s': `${size}px` } as CSSProperties}>
          <small>{size} px, {theme}</small>
          <div>{SUBJECTS.map(([key]) => <Icon key={key} f={f} size={size}>{f.icons[key]}</Icon>)}</div>
        </div>
      ))}
    </div>
  );
}

function Phone({ f, theme }: { f: Family; theme: 'light' | 'dark' }) {
  return (
    <div className={`il-phone ${theme === 'dark' ? 'il-dark' : 'il-light'}`}>
      <div className="il-hello"><b>Good morning</b><span>What will you print today?</span></div>
      <div className="il-find"><Icon f={f} size={26}>{f.icons.search}</Icon>Search tools and templates</div>
      <div className="il-tools">
        {HOME.map((key) => (
          <div key={key} className="il-tool">
            <div className={`il-tile il-tile-${f.id}`}><Icon f={f} size={f.inTile}>{f.icons[key]}</Icon></div>
            <span>{LABEL[key].replace(' sheets', '').replace(' text', '')}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Section({ f, still }: { f: Family; still: boolean }) {
  return (
    <section className="il-family" id={`family-${f.n}`} aria-labelledby={`t${f.n}`}>
      <header><span className="il-num">{f.n}</span><div><h2 id={`t${f.n}`}>{f.name}</h2><p>{f.why}</p></div></header>
      <div className="il-cols">
        <div className="il-main">
          <div className="il-grid">
            {SUBJECTS.map(([key, label]) => <div key={key} className="il-cell"><Icon f={f} size={64}>{f.icons[key]}</Icon><span>{label}</span></div>)}
          </div>
          <h3>Icons that change by themselves <small>tap one to step through</small></h3>
          <div className="il-lives">{(Object.keys(STATES) as StateKey[]).map((name) => <Live key={name} f={f} name={name} still={still} />)}</div>
          <h3>Small sizes, light and dark</h3>
          <Sizes f={f} theme="light" /><Sizes f={f} theme="dark" />
        </div>
        <div className="il-phones"><Phone f={f} theme="light" /><Phone f={f} theme="dark" /></div>
      </div>
    </section>
  );
}

export function IconLab() {
  const [params] = useSearchParams();
  const [dark, setDark] = useState(params.get('theme') === 'dark');
  const still = useStill();
  const only = Number(params.get('f'));
  const shown = FAMILIES.filter((f) => !only || f.n === only);
  return (
    <main className={`il ${dark ? 'il-dark' : 'il-light'}`}>
      <svg width="0" height="0" className="il-defs" aria-hidden="true">
        <linearGradient id="il-shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".3" /><stop offset=".6" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </svg>
      <div className="il-top">
        <div><h1>Pick an icon style</h1><p>Six styles, the same 16 icons. Answer with a number, 1 to 6.</p></div>
        <button type="button" onClick={() => setDark((d) => !d)}>{dark ? 'Light' : 'Dark'}</button>
      </div>
      {!only && (
        <nav className="il-overview" aria-label="All six styles">
          {FAMILIES.map((f) => (
            <a key={f.id} href={`#family-${f.n}`}>
              <span className="il-num">{f.n}</span><b>{f.name}</b>
              <div>{SUBJECTS.map(([key, label]) => <span key={key} title={label}><Icon f={f} size={48}>{f.icons[key]}</Icon></span>)}</div>
            </a>
          ))}
        </nav>
      )}
      {shown.map((f) => <Section key={f.id} f={f} still={still} />)}
    </main>
  );
}
