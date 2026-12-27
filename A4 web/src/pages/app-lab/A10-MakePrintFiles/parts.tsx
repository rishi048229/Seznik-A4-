/** A10 shared pieces: status bar, toast, spotlight, A4 page previews and the affidavit page. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

import type { MiniKind } from './data';

export function useSpotlight(n: number, ms = 1900) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce || n < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), ms);
    return () => clearInterval(t);
  }, [n, ms, reduce]);
  return reduce ? -1 : i;
}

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
        <motion.div className="a10-toast" initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} transition={{ duration: 0.22, ease: [0.65, 0, 0.35, 1] }}>
          {msg}
        </motion.div>
      )}
    </AnimatePresence>
  );
  return { show, node };
}

export function StatusBar() {
  return (
    <div className="a10-status">
      <span>9:41</span>
      <span className="a10-status-r">
        <svg width="18" height="11" viewBox="0 0 18 11" aria-hidden><rect x="0" y="7" width="3" height="4" fill="currentColor" /><rect x="5" y="5" width="3" height="6" fill="currentColor" /><rect x="10" y="2.5" width="3" height="8.5" fill="currentColor" /><rect x="15" y="0" width="3" height="11" fill="currentColor" /></svg>
        <svg width="16" height="11" viewBox="0 0 16 11" aria-hidden><path d="M8 10.5l2.2-2.6a3.2 3.2 0 00-4.4 0zM3.4 5.6a6.8 6.8 0 019.2 0l1.4-1.6a9 9 0 00-12 0zM.6 2.4a10.9 10.9 0 0114.8 0" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
        <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden><rect x="0.5" y="0.5" width="22" height="11" rx="2.5" fill="none" stroke="currentColor" opacity="0.4" /><rect x="2" y="2" width="16" height="8" rx="1.4" fill="currentColor" /><path d="M24.2 4v4" stroke="currentColor" strokeWidth="1.6" opacity="0.5" /></svg>
      </span>
    </div>
  );
}

/** A real A4 page drawn at 794 x 1123 and scaled down. */
export function A4({ width, children, className = '' }: { width: number; children: ReactNode; className?: string }) {
  const s = width / 794;
  return (
    <div className={`a10-a4 ${className}`} style={{ width, height: 1123 * s }}>
      <div className="a10-a4-in" style={{ transform: `scale(${s})` }}>{children}</div>
    </div>
  );
}

const L = (n: number, w = [100, 94, 98, 70]) => Array.from({ length: n }, (_, i) => <i key={i} className="mq-line" style={{ width: `${w[i % w.length]}%` }} />);

export function MiniPage({ kind, title, width = 100 }: { kind: MiniKind; title: string; width?: number }) {
  return (
    <A4 width={width}>
      <div className={`mq mq-${kind}`}>
        {kind === 'affidavit' && (<><div className="mq-box">INDIA NON JUDICIAL · e-STAMP ₹10</div><h1>AFFIDAVIT</h1><h2>(Proof of residence)</h2>{L(6)}<div className="mq-gap" />{L(4)}<div className="mq-sign">DEPONENT</div></>)}
        {kind === 'rti' && (<><h1 className="mq-l">RTI APPLICATION</h1><h2 className="mq-l">Under Section 6(1), RTI Act 2005</h2><div className="mq-rows">{['To, the PIO', 'Name of applicant', 'Address', 'Information sought', 'Fee paid ₹10'].map((r) => <div key={r}><b>{r}</b><i /></div>)}</div>{L(3)}</>)}
        {kind === 'certificate' && (<div className="mq-cert"><h1>CERTIFICATE</h1><h2>OF MERIT</h2><p>is proudly presented to</p><div className="mq-name">Ritika Meena</div>{L(2, [80, 60])}<div className="mq-seal" /></div>)}
        {kind === 'register' && (<><h1 className="mq-l">{title.toUpperCase()}</h1><div className="mq-table">{Array.from({ length: 14 }, (_, r) => <div key={r} className={r === 0 ? 'th' : ''}>{Array.from({ length: 5 }, (_, c) => <span key={c} />)}</div>)}</div></>)}
        {kind === 'receipt' && (<><h1>RENT RECEIPT</h1><div className="mq-rows">{['Received from', 'Flat no.', 'For the month of', 'Amount in words'].map((r) => <div key={r}><b>{r}</b><i /></div>)}</div><div className="mq-amt">₹ 15,000</div><div className="mq-rev">Revenue stamp</div></>)}
        {kind === 'worksheet' && (<><h1 className="mq-l">FRACTIONS · CLASS 7</h1><div className="mq-sums">{['¾ + ⅛ =', '⅖ × 5 =', '1½ − ¾ =', '⅔ of 18 =', '⅝ + ¼ =', '3 ÷ ½ ='].map((s, i) => <div key={i}>{i + 1}.&nbsp; {s} ______</div>)}</div></>)}
        {kind === 'tracing' && (<div className="mq-trace">{['A a', 'B b', 'C c', 'D d', 'E e'].map((l) => <div key={l}>{l} {l} {l}</div>)}</div>)}
        {kind === 'poster' && (<div className="mq-poster"><h1>MISSING</h1><div className="mq-photo" />{L(3, [90, 70, 80])}<div className="mq-bar">Call 100</div></div>)}
      </div>
    </A4>
  );
}

export interface AffForm { name: string; rel: 'S/o' | 'D/o' | 'W/o'; father: string; age: string; address: string; since: string; purpose: string; place: string }

function Val({ v, w = 220, k, focus }: { v: string; w?: number; k: keyof AffForm; focus: keyof AffForm | null }) {
  const on = focus === k;
  if (!v.trim()) return <span className={`af-blank${on ? ' on' : ''}`} style={{ width: w }} />;
  return (
    <motion.b key={v} className={`af-val${on ? ' on' : ''}`} initial={{ backgroundColor: 'rgba(0, 180, 81, 0.5)' }} animate={{ backgroundColor: 'rgba(0, 180, 81, 0)' }} transition={{ duration: 1 }}>
      {v}
    </motion.b>
  );
}

export function AffidavitPage({ f, focus = null }: { f: AffForm; focus?: keyof AffForm | null }) {
  const p = { focus };
  return (
    <div className="af">
      <div className="af-estamp">
        <b>INDIA NON JUDICIAL</b>
        <span>Government of Rajasthan · e-Stamp</span>
        <span>Certificate No. IN-RJ71820394416628W · ₹ 50</span>
      </div>
      <h1>AFFIDAVIT</h1>
      <h2>(Proof of residence)</h2>
      <p>
        I, <Val v={f.name} k="name" {...p} />, {f.rel} <Val v={f.father} k="father" {...p} />, aged about <Val v={f.age} w={60} k="age" {...p} /> years, resident of <Val v={f.address} w={420} k="address" {...p} />, do hereby solemnly affirm and declare as under:
      </p>
      <ol>
        <li>That I am a citizen of India and the deponent herein, and I am fully aware of the facts stated in this affidavit.</li>
        <li>That I am residing at the above address since <Val v={f.since} w={160} k="since" {...p} />, and this is my permanent address.</li>
        <li>That this affidavit is required for the purpose of <Val v={f.purpose} w={200} k="purpose" {...p} />.</li>
        <li>That the contents of this affidavit are true and correct to the best of my knowledge and belief, and nothing material has been concealed.</li>
      </ol>
      <div className="af-dep">DEPONENT</div>
      <h3>VERIFICATION</h3>
      <p>
        Verified at <Val v={f.place} w={160} k="place" {...p} /> on this 26th day of December 2026 that the contents of the above affidavit are true and correct to my knowledge and belief, and nothing has been concealed therein.
      </p>
      <div className="af-dep">DEPONENT</div>
    </div>
  );
}
