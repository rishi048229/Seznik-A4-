/** A5 shared pieces: phone chrome, tab bar, persona switcher (pill that morphs into a sheet), page previews. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

import type { AppPage } from '../types';
import { Icon, PrinterIcon } from './icons';
import { PERSONAS, type MiniKind, type Persona, type PersonaId } from './data';

/* ---------------------------------------------------------------- hooks */

/** Index that walks through n items, so one icon at a time acts out (none when reduced motion is on). */
export function useSpotlight(n: number, ms = 2300) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce || n < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), ms);
    return () => clearInterval(t);
  }, [n, ms, reduce]);
  return reduce ? -1 : i;
}

/** Small toast for places the prototype doesn't build out. */
export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const show = (m: string) => {
    setMsg(m);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(null), 1900);
  };
  const node = (
    <AnimatePresence>
      {msg && (
        <motion.div className="a5-toast" initial={{ y: 30, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 28 }}>
          {msg}
        </motion.div>
      )}
    </AnimatePresence>
  );
  return { show, node };
}

/* ---------------------------------------------------------------- chrome */

export function StatusBar({ dark = false }: { dark?: boolean }) {
  return (
    <div className={`a5-status${dark ? ' dark' : ''}`}>
      <span>9:41</span>
      <span className="a5-status-r">
        <svg width="18" height="11" viewBox="0 0 18 11" aria-hidden><rect x="0" y="7" width="3" height="4" rx="1" fill="currentColor" /><rect x="5" y="5" width="3" height="6" rx="1" fill="currentColor" /><rect x="10" y="2.5" width="3" height="8.5" rx="1" fill="currentColor" /><rect x="15" y="0" width="3" height="11" rx="1" fill="currentColor" /></svg>
        <svg width="16" height="11" viewBox="0 0 16 11" aria-hidden><path d="M8 10.5l2.2-2.6a3.2 3.2 0 00-4.4 0zM3.4 5.6a6.8 6.8 0 019.2 0l1.4-1.6a9 9 0 00-12 0zM.6 2.4a10.9 10.9 0 0114.8 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden><rect x="0.5" y="0.5" width="22" height="11" rx="3.2" fill="none" stroke="currentColor" opacity="0.4" /><rect x="2" y="2" width="16" height="8" rx="2" fill="currentColor" /><path d="M24.2 4v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.5" /></svg>
      </span>
    </div>
  );
}

const TABS: { id: AppPage; label: string }[] = [
  { id: 'home', label: 'For you' },
  { id: 'create', label: 'Make' },
  { id: 'print', label: 'Print' },
  { id: 'me', label: 'Me' },
];

export function TabBar({ page, onNavigate }: { page: AppPage; onNavigate: (p: AppPage) => void }) {
  return (
    <nav className="a5-tabs" aria-label="Main">
      {TABS.map((t) => {
        const on = t.id === page;
        return (
          <motion.button key={t.id} className={`a5-tab${on ? ' on' : ''}`} onClick={() => onNavigate(t.id)} initial="rest" animate={on ? 'play' : 'rest'} whileTap={{ scale: 0.9 }} aria-current={on ? 'page' : undefined}>
            {on && <motion.span layoutId="a5-tab-pill" className="a5-tab-pill" transition={{ type: 'spring', stiffness: 500, damping: 34 }} />}
            <span className="a5-tab-ico">
              {t.id === 'home' && <Icon name="home" size={24} />}
              {t.id === 'create' && <Icon name="grid" size={24} />}
              {t.id === 'print' && <PrinterIcon state={on ? 'printing' : 'idle'} size={24} />}
              {t.id === 'me' && <Icon name="user" size={24} />}
            </span>
            <span className="a5-tab-label">{t.label}</span>
          </motion.button>
        );
      })}
    </nav>
  );
}

/* ---------------------------------------------------------------- persona switcher */

/**
 * The pill shows who you are. Tap it and it grows (shared layout) into a sheet of professions; pick one
 * and the sheet shrinks back into the pill while the screen behind rearranges.
 */
export function PersonaSwitch({ persona, onChoose, compact = false }: { persona: Persona; onChoose: (id: PersonaId) => void; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <motion.button layoutId="a5-switch" className={`a5-switch${compact ? ' compact' : ''}`} onClick={() => setOpen(true)} style={{ borderRadius: 999 }} initial="rest" whileHover="play" whileTap="play" aria-haspopup="dialog">
        <motion.span layout="position" className="a5-switch-in">
          <span className="a5-switch-ico"><Icon name={persona.glyph} size={20} /></span>
          <span>I’m {/^[AEIOU]/.test(persona.label) ? 'an' : 'a'} <b>{persona.label.toLowerCase()}</b></span>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M3.5 5.5L7 9l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </motion.span>
      </motion.button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="a5-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.div layoutId="a5-switch" className="a5-sheet" style={{ borderRadius: 30 }} role="dialog" aria-label="Who are you?" transition={{ type: 'spring', stiffness: 380, damping: 34 }}>
              <motion.div layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.12 } }} exit={{ opacity: 0, transition: { duration: 0.08 } }}>
                <div className="a5-sheet-head">
                  <h3>What work do you do?</h3>
                  <p>The app puts your documents first. You can change this any time.</p>
                </div>
                <div className="a5-sheet-grid">
                  {PERSONAS.map((p, i) => (
                    <motion.button
                      key={p.id}
                      className={`a5-persona${p.id === persona.id ? ' on' : ''}`}
                      style={{ background: p.tint, ['--a5-fill' as string]: p.fill, ['--a5-acc' as string]: p.ink }}
                      onClick={() => {
                        onChoose(p.id);
                        setOpen(false);
                      }}
                      initial={{ opacity: 0, y: 14, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: 0.1 + i * 0.035, type: 'spring', stiffness: 420, damping: 26 } }}
                      whileHover="play"
                      whileTap="play"
                    >
                      <Icon name={p.glyph} size={34} />
                      <span>{p.label}</span>
                      {p.id === persona.id && <span className="a5-persona-tick">✓</span>}
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

/* ---------------------------------------------------------------- page previews */

/** A real A4 page drawn at 794 x 1123 and scaled down. */
export function A4({ width, children, className = '' }: { width: number; children: ReactNode; className?: string }) {
  const s = width / 794;
  return (
    <div className={`a5-a4 ${className}`} style={{ width, height: 1123 * s }}>
      <div className="a5-a4-in" style={{ transform: `scale(${s})` }}>{children}</div>
    </div>
  );
}

const LINES = (n: number, w = [100, 96, 98, 72]) => Array.from({ length: n }, (_, i) => <i key={i} className="mp-line" style={{ width: `${w[i % w.length]}%` }} />);

export function MiniPage({ kind, title, width = 96 }: { kind: MiniKind; title: string; width?: number }) {
  return (
    <A4 width={width} className="a5-mini">
      <div className={`mp mp-${kind}`}>
        {kind === 'affidavit' && (
          <>
            <div className="mp-stamp">INDIA NON JUDICIAL · e-STAMP ₹10</div>
            <h1>AFFIDAVIT</h1>
            <h2>{title}</h2>
            {LINES(5)}
            <div className="mp-gap" />
            {LINES(4)}
            <div className="mp-sign">DEPONENT</div>
          </>
        )}
        {kind === 'certificate' && (
          <div className="mp-cert">
            <h1>CERTIFICATE</h1>
            <h2>OF MERIT</h2>
            <p>This is presented to</p>
            <div className="mp-name">Ritika Meena</div>
            {LINES(2, [80, 60])}
            <div className="mp-seal" />
          </div>
        )}
        {kind === 'register' && (
          <>
            <h1 className="mp-left">{title}</h1>
            <div className="mp-table">
              {Array.from({ length: 13 }, (_, r) => (
                <div key={r} className={r === 0 ? 'th' : ''}>
                  {Array.from({ length: 5 }, (_, c) => <span key={c} />)}
                </div>
              ))}
            </div>
          </>
        )}
        {kind === 'tracing' && (
          <div className="mp-trace">
            {['A a', 'B b', 'C c', 'D d', 'E e'].map((l) => <div key={l}>{l} {l} {l}</div>)}
          </div>
        )}
        {kind === 'receipt' && (
          <>
            <h1>RENT RECEIPT</h1>
            <div className="mp-rows">{['Received from', 'Shop no.', 'For the month of', 'Amount'].map((r) => <div key={r}><b>{r}</b><i /></div>)}</div>
            <div className="mp-amt">₹ 12,000</div>
            <div className="mp-revenue">Revenue stamp</div>
          </>
        )}
        {kind === 'worksheet' && (
          <>
            <h1 className="mp-left">{title}</h1>
            <div className="mp-sums">{['12 + 7 =', '25 − 9 =', '6 × 4 =', '¾ + ⅛ =', '18 ÷ 3 =', '9 × 7 ='].map((s, i) => <div key={i}>{i + 1}. {s} ____</div>)}</div>
          </>
        )}
        {kind === 'poster' && (
          <div className="mp-poster">
            <h1>{title.split(' ')[0].toUpperCase()}</h1>
            <div className="mp-photo" />
            {LINES(3, [90, 70, 80])}
            <div className="mp-bar">Call 100 · 0731 2434 100</div>
          </div>
        )}
        {kind === 'notice' && (
          <>
            <div className="mp-head">{title.toUpperCase()}</div>
            {LINES(6)}
            <div className="mp-gap" />
            {LINES(3)}
          </>
        )}
      </div>
    </A4>
  );
}

/* ---------------------------------------------------------------- the affidavit page */

export interface AffForm { name: string; rel: 'S/o' | 'D/o' | 'W/o'; father: string; age: string; address: string; since: string; purpose: string; place: string }

/** A value on the page: blank line until filled, and a green flash each time it changes. */
function Val({ v, w = 220 }: { v: string; w?: number }) {
  if (!v.trim()) return <span className="aff-blank" style={{ width: w }} />;
  return (
    <motion.b key={v} className="aff-val" initial={{ backgroundColor: 'rgba(0, 180, 81, 0.45)' }} animate={{ backgroundColor: 'rgba(0, 180, 81, 0)' }} transition={{ duration: 1.2 }}>
      {v}
    </motion.b>
  );
}

export function AffidavitPage({ f }: { f: AffForm }) {
  return (
    <div className="aff">
      <div className="aff-estamp">
        <b>INDIA NON JUDICIAL</b>
        <span>Non-judicial stamp paper · e-Stamp</span>
        <span>Certificate No. IN-DL94827316520147Y · ₹ 10</span>
      </div>
      <h1>AFFIDAVIT</h1>
      <h2>(Proof of residence)</h2>
      <p>
        I, <Val v={f.name} />, {f.rel} <Val v={f.father} />, aged about <Val v={f.age} w={60} /> years, resident of <Val v={f.address} w={420} />, do hereby solemnly affirm and declare as under:
      </p>
      <ol>
        <li>That I am a citizen of India and the deponent herein, and I am fully aware of the facts stated in this affidavit.</li>
        <li>That I am residing at the above address since <Val v={f.since} w={160} />, and this is my permanent address.</li>
        <li>That this affidavit is required for the purpose of <Val v={f.purpose} w={200} />.</li>
        <li>That the contents of this affidavit are true and correct to the best of my knowledge and belief, and nothing material has been concealed.</li>
      </ol>
      <div className="aff-dep">DEPONENT</div>
      <h3>VERIFICATION</h3>
      <p>
        Verified at <Val v={f.place} w={160} /> on this 26th day of December 2026 that the contents of the above affidavit are true and correct to my knowledge and belief, and nothing has been concealed therein.
      </p>
      <div className="aff-dep">DEPONENT</div>
    </div>
  );
}
