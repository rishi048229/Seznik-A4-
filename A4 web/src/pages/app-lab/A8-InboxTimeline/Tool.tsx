/**
 * Make a page: the address affidavit. A live A4 preview and a checklist sit on top; the checklist badges turn to
 * ticks as each part is filled, and the line you type in lights up on the page. Tap the page to see it big.
 */
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

import type { AppPage } from '../types';
import { Header } from './chrome';
import { Glyph, StateBadge, Tile } from './icons';
import { A4Page, SAMPLE_AFFIDAVIT, type AffidavitData } from './pages';

type K = keyof AffidavitData;
const PARTS: { id: string; label: string; keys: K[] }[] = [
  { id: 'who', label: 'Who is signing', keys: ['name', 'father', 'age'] },
  { id: 'addr', label: 'Address', keys: ['address'] },
  { id: 'since', label: 'Living there since', keys: ['since'] },
  { id: 'why', label: 'Why it is needed', keys: ['purpose'] },
  { id: 'where', label: 'Place and date', keys: ['place', 'date'] },
];
const PURPOSES = ['bank KYC', 'school admission', 'gas connection', 'passport'];

export function Tool({ nav }: { nav: (p: AppPage) => void }) {
  const [d, setD] = useState<AffidavitData>({ ...SAMPLE_AFFIDAVIT, since: '', place: '' });
  const [focus, setFocus] = useState<K | null>(null);
  const [demo, setDemo] = useState(true);
  const [big, setBig] = useState(false);
  const [saved, setSaved] = useState('10:44');

  useEffect(() => {
    if (!demo) return;
    const script: [K, string][] = [
      ['since', 'March 2016'],
      ['place', 'Delhi'],
    ];
    let step = 0;
    let ch = -4;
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
        ch = -5;
        if (step >= script.length) {
          window.clearInterval(t);
          setSaved('10:45');
          setDemo(false);
          window.setTimeout(() => setFocus((f) => (f === 'place' ? null : f)), 1200);
        }
      }
    }, 140);
    return () => window.clearInterval(t);
  }, [demo]);

  const set = (k: K, v: string) => {
    setDemo(false);
    setD((x) => ({ ...x, [k]: v }));
    setSaved('10:45');
  };
  const doneParts = PARTS.filter((p) => p.keys.every((k) => d[k].trim())).length;
  const ready = doneParts === PARTS.length;

  const input = (k: K, label: string, opts: { area?: boolean; mode?: 'numeric'; hint?: string } = {}) => (
    <label className={`a8-field${focus === k ? ' on' : ''}`}>
      <span className="a8-field-l">
        {label}
        <StateBadge state={d[k].trim() ? 'ok' : 'wait'} size={12} />
      </span>
      {opts.area ? (
        <textarea rows={2} value={d[k]} onFocus={() => (setDemo(false), setFocus(k))} onBlur={() => setFocus(null)} onChange={(e) => set(k, e.target.value)} />
      ) : (
        <input value={d[k]} inputMode={opts.mode} onFocus={() => (setDemo(false), setFocus(k))} onBlur={() => setFocus(null)} onChange={(e) => set(k, e.target.value)} />
      )}
      {opts.hint && <small>{opts.hint}</small>}
    </label>
  );

  return (
    <div className="a8-screen">
      <Header
        onBack={() => nav('home')}
        kicker={
          <span className="a8-saved">
            <StateBadge state={demo ? 'busy' : 'ok'} size={11} /> Draft · saved {saved} · synced
          </span>
        }
        title="Address affidavit"
        right={
          <motion.button className="a8-iconbtn" whileTap={{ scale: 0.9 }} onClick={() => setBig(true)} aria-label="See the page big">
            <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden>
              <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </motion.button>
        }
      />

      <div className="a8-overview">
        <motion.button className="a8-ov-page" onClick={() => setBig(true)} whileTap={{ scale: 0.97 }} aria-label="Live page preview, tap to enlarge">
          <A4Page kind="affidavit" width={124} data={d} hi={focus} />
          <span className="a8-live">
            <i /> Live
          </span>
        </motion.button>
        <div className="a8-ov-r">
          <div className="a8-ov-head">
            <Tile name="stamp" tint={ready ? 'green' : 'peach'} badge={ready ? 'ok' : doneParts} size={34} active={ready} />
            <span>
              <b>{ready ? 'Ready to print' : `${doneParts} of ${PARTS.length} parts done`}</b>
              <small>1 page · A4 · black</small>
            </span>
          </div>
          <ul className="a8-check">
            {PARTS.map((p) => {
              const ok = p.keys.every((k) => d[k].trim());
              const on = focus !== null && p.keys.includes(focus);
              return (
                <motion.li key={p.id} className={`${ok ? 'ok' : ''}${on ? ' on' : ''}`} layout>
                  <StateBadge state={ok ? 'ok' : on ? 'busy' : 'wait'} size={13} />
                  <span>{p.label}</span>
                </motion.li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="a8-scroll a8-form">
        <div className="a8-group">
          <h3>Who is signing</h3>
          {input('name', 'Full name')}
          <div className="a8-seg" role="group" aria-label="Relation">
            {(['S/o', 'D/o', 'W/o'] as const).map((r) => (
              <button key={r} className={d.relation === r ? 'on' : ''} onClick={() => setD((x) => ({ ...x, relation: r }))}>
                {d.relation === r && <motion.i layoutId="a8-rel" />}
                <span>{r === 'S/o' ? 'Son of' : r === 'D/o' ? 'Daughter of' : 'Wife of'}</span>
              </button>
            ))}
          </div>
          <div className="a8-two">
            {input('father', d.relation === 'W/o' ? "Husband's name" : "Father's name")}
            {input('age', 'Age', { mode: 'numeric' })}
          </div>
        </div>
        <div className="a8-group">
          <h3>Address</h3>
          {input('address', 'Full address with PIN', { area: true })}
          {input('since', 'Living there since', { hint: 'Month and year, for example March 2016' })}
        </div>
        <div className="a8-group">
          <h3>Why it is needed</h3>
          <div className="a8-pchips">
            {PURPOSES.map((p) => (
              <motion.button key={p} whileTap={{ scale: 0.94 }} className={d.purpose === p ? 'on' : ''} onClick={() => set('purpose', p)}>
                {d.purpose === p && (
                  <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden>
                    <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                {p}
              </motion.button>
            ))}
          </div>
        </div>
        <div className="a8-group">
          <h3>Place and date</h3>
          <div className="a8-two">
            {input('place', 'Signed at')}
            {input('date', 'Date')}
          </div>
        </div>
      </div>

      <div className="a8-bottom">
        <motion.button className="a8-btn ghost lg" whileTap={{ scale: 0.96 }} onClick={() => nav('home')}>
          Save draft
        </motion.button>
        <motion.button className="a8-btn primary lg" whileTap={{ scale: 0.96 }} onClick={() => nav('print')} disabled={!ready}>
          <Glyph name="queue" size={18} active={ready} /> {ready ? 'Add to queue' : 'Fill all parts'}
        </motion.button>
      </div>

      <AnimatePresence>
        {big && (
          <motion.div className="a8-modal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setBig(false)}>
            <motion.div className="a8-modal-in" initial={{ y: 40, scale: 0.94 }} animate={{ y: 0, scale: 1 }} exit={{ y: 30, scale: 0.96 }} onClick={(e) => e.stopPropagation()}>
              <div className="a8-modal-h">
                <span>
                  <b>Exactly as it prints</b>
                  <small>A4 · black only · 203 dpi</small>
                </span>
                <button className="a8-iconbtn" onClick={() => setBig(false)} aria-label="Close">
                  ×
                </button>
              </div>
              <A4Page kind="affidavit" width={342} data={d} hi={focus} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
