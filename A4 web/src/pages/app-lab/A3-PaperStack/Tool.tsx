/**
 * Make a page: the address affidavit. The A4 sheet sits on the desk above a paper form slip. Focus a field and the
 * view glides to that line of the page; type and the page changes as you type. When every blank is filled, the
 * stamp lands and the page is ready to print.
 */
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

import type { AppPage } from '../types';
import { TopBar } from './chrome';
import { PrinterIcon, StackIcon, StampIcon } from './icons';
import { FIELD_Y, PAGE_H, PAGE_W, PageBody, SAMPLE_AFFIDAVIT, type AffidavitData } from './pages';

const VIEW_W = 358;
const VIEW_H = 292;
const PURPOSES = ['bank KYC', 'school admission', 'gas connection', 'passport'];
const REQUIRED: (keyof AffidavitData)[] = ['name', 'father', 'age', 'address', 'since', 'purpose', 'place'];

function camera(field: keyof AffidavitData | null) {
  if (!field) {
    const s = (VIEW_H - 18) / PAGE_H;
    return { scale: s, x: (VIEW_W - PAGE_W * s) / 2, y: 9 };
  }
  const s = 0.47;
  const y = Math.min(0, Math.max(VIEW_H - PAGE_H * s, VIEW_H / 2 - FIELD_Y[field] * s - 20));
  return { scale: s, x: (VIEW_W - PAGE_W * s) / 2, y };
}

export function Tool({ nav }: { nav: (p: AppPage) => void }) {
  const [d, setD] = useState<AffidavitData>({ ...SAMPLE_AFFIDAVIT, since: '', place: '' });
  const [focus, setFocus] = useState<keyof AffidavitData | null>(null);
  const [demo, setDemo] = useState(true);

  // A short typing demo so the page is seen changing: "since" fills in, then "place".
  useEffect(() => {
    if (!demo) return;
    const script: [keyof AffidavitData, string][] = [
      ['since', 'March 2016'],
      ['place', 'Delhi'],
    ];
    let step = 0;
    let ch = 0;
    const t = window.setInterval(() => {
      if (ch < 0) {
        ch += 1;
        return;
      }
      const [k, text] = script[step];
      if (ch === 0) setFocus(k);
      ch += 1;
      const typed = text.slice(0, ch);
      setD((v) => ({ ...v, [k]: typed }));
      if (ch >= text.length) {
        step += 1;
        ch = -6; // pause between fields
        if (step >= script.length) {
          window.clearInterval(t);
          window.setTimeout(() => setFocus(null), 900);
          setDemo(false);
        }
      }
    }, 150);
    return () => window.clearInterval(t);
  }, [demo]);

  const set = (k: keyof AffidavitData, v: string) => {
    setDemo(false);
    setD((x) => ({ ...x, [k]: v }));
  };
  const done = REQUIRED.filter((k) => d[k].trim()).length;
  const ready = done === REQUIRED.length;
  const cam = camera(focus);

  const field = (k: keyof AffidavitData, label: string, opts: { area?: boolean; short?: boolean; mode?: 'numeric' } = {}) => (
    <label className={`a3-field${opts.short ? ' short' : ''}${focus === k ? ' on' : ''}${d[k].trim() ? ' ok' : ''}`}>
      <span>
        {label}
        {d[k].trim() && (
          <motion.svg initial={{ scale: 0 }} animate={{ scale: 1 }} width="14" height="14" viewBox="0 0 14 14" aria-hidden>
            <path d="M2.5 7.5l3 3 6-7" fill="none" stroke="#007a36" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </motion.svg>
        )}
      </span>
      {opts.area ? (
        <textarea rows={2} value={d[k]} onFocus={() => (setDemo(false), setFocus(k))} onBlur={() => setFocus(null)} onChange={(e) => set(k, e.target.value)} />
      ) : (
        <input value={d[k]} inputMode={opts.mode} onFocus={() => (setDemo(false), setFocus(k))} onBlur={() => setFocus(null)} onChange={(e) => set(k, e.target.value)} />
      )}
    </label>
  );

  return (
    <div className="a3-screen">
      <TopBar
        title="Address affidavit"
        sub="Legal · 1 page · saved"
        onBack={() => nav('home')}
        right={
          <span className={`a3-ready${ready ? ' on' : ''}`}>
            <StampIcon size={40} active={ready} />
            <small>{ready ? 'Ready' : `${done}/${REQUIRED.length}`}</small>
          </span>
        }
      />

      <div className="a3-desk-view" style={{ width: VIEW_W, height: VIEW_H }}>
        <motion.div className="a3-cam" style={{ originX: 0, originY: 0 }} initial={false} animate={cam} transition={{ type: 'spring', stiffness: 120, damping: 22 }}>
          <PageBody kind="affidavit" data={d} hi={focus} />
        </motion.div>
        <AnimatePresence>
          {focus && (
            <motion.span className="a3-zoomtag" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              Zoomed to your line
            </motion.span>
          )}
        </AnimatePresence>
        <div className="a3-progress" aria-label={`${done} of ${REQUIRED.length} filled`}>
          {REQUIRED.map((k) => (
            <motion.i key={k} animate={{ scaleY: d[k].trim() ? 1 : 0.35, backgroundColor: d[k].trim() ? '#00b451' : '#d8cfbd' }} />
          ))}
        </div>
      </div>

      <div className="a3-scroll a3-form">
        <div className="a3-formslip">
          {field('name', 'Your full name')}
          <div className="a3-chips" role="group" aria-label="Relation">
            {(['S/o', 'D/o', 'W/o'] as const).map((r) => (
              <motion.button key={r} whileTap={{ scale: 0.92 }} className={d.relation === r ? 'on' : ''} onClick={() => setD((x) => ({ ...x, relation: r }))}>
                {r === 'S/o' ? 'Son of' : r === 'D/o' ? 'Daughter of' : 'Wife of'}
              </motion.button>
            ))}
          </div>
          {field('father', d.relation === 'W/o' ? "Husband's name" : "Father's name")}
          <div className="a3-row2">
            {field('age', 'Age', { short: true, mode: 'numeric' })}
            {field('since', 'Living here since')}
          </div>
          {field('address', 'Full address', { area: true })}
          <div className="a3-field-l">Why you need it</div>
          <div className="a3-chips" role="group" aria-label="Purpose">
            {PURPOSES.map((p) => (
              <motion.button key={p} whileTap={{ scale: 0.92 }} className={d.purpose === p ? 'on' : ''} onClick={() => set('purpose', p)} onFocus={() => setFocus('purpose')} onBlur={() => setFocus(null)}>
                {p}
              </motion.button>
            ))}
          </div>
          <div className="a3-row2">
            {field('place', 'Signed at (city)')}
            <label className="a3-field ok">
              <span>Date</span>
              <input value={d.date} readOnly />
            </label>
          </div>
        </div>
      </div>

      <div className="a3-actions">
        <motion.button className="a3-btn ghost" whileTap={{ scale: 0.95 }} onClick={() => nav('home')}>
          <StackIcon size={26} /> Put on stack
        </motion.button>
        <motion.button className="a3-btn primary" whileTap={{ scale: 0.95 }} onClick={() => nav('print')} disabled={!ready} animate={ready ? { scale: [1, 1.04, 1] } : { scale: 1 }} transition={{ duration: 0.5 }}>
          <PrinterIcon size={28} state="idle" /> {ready ? 'Print this page' : 'Fill the blanks'}
        </motion.button>
      </div>
    </div>
  );
}
