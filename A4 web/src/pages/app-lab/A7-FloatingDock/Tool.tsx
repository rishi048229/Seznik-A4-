import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import type { AppPage } from '../types';
import { AFF_SAMPLE, AffidavitPage, Sheet, type Aff, type AffKey, type LiveAs, type Rel } from './docs';
import { L, Line, PrinterG, StampG } from './glyphs';

const ORDER: AffKey[] = ['name', 'rel', 'parent', 'age', 'address', 'since', 'as', 'previous', 'purpose', 'place', 'date'];
const REQUIRED: AffKey[] = ['name', 'parent', 'age', 'address', 'since', 'purpose', 'place', 'date'];
const LABEL: Record<AffKey, string> = {
  name: 'Your full name', rel: 'Relation', parent: "Father's or husband's name", age: 'Age in years', address: 'Address where you live now', since: 'Living here since',
  as: 'You live here as', previous: 'Previous address · optional', purpose: 'Needed for', place: 'Place', date: 'Date',
};
const HINT: Partial<Record<AffKey, string>> = { age: 'For example 32', since: 'Month and year, like March 2019', previous: 'Leave empty if this is your first address' };
const CHOICES: Partial<Record<AffKey, string[]>> = {
  rel: ['S/o', 'D/o', 'W/o'],
  as: ['Owner', 'Tenant', 'With family'],
  purpose: ['updating my address in my Aadhaar card', 'a new gas connection', 'school admission of my child', 'opening a bank account'],
};
const SHORT: Record<string, string> = {
  'updating my address in my Aadhaar card': 'Aadhaar update', 'a new gas connection': 'Gas connection', 'school admission of my child': 'School admission', 'opening a bank account': 'Bank account',
};

export function Tool({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [v, setV] = useState<Aff>({ ...AFF_SAMPLE, age: '', since: '', purpose: '' });
  const [at, setAt] = useState(3);
  const [dir, setDir] = useState(1);
  const k = ORDER[at];
  const missing = REQUIRED.filter((x) => !String(v[x]).trim());
  const done = missing.length === 0;
  const set = (key: AffKey, val: string) => setV((o) => ({ ...o, [key]: val }) as Aff);
  const move = (n: number) => {
    setDir(n > at ? 1 : -1);
    setAt(Math.max(0, Math.min(ORDER.length - 1, n)));
  };
  const choices = CHOICES[k];

  return (
    <div className="a7-tool">
      <div className="a7-float-top">
        <motion.button className="a7-iconbtn" whileTap={{ scale: 0.88 }} onClick={() => onNavigate('home')} aria-label="Back">
          <Line d={L.back} size={20} />
        </motion.button>
        <span className="a7-tool-t">Address proof affidavit</span>
        <motion.span className={`a7-chip a7-chip-sm${done ? ' ok' : ''}`} animate={done ? { scale: [1, 1.12, 1] } : { scale: 1 }}>
          <StampG size={20} state={done ? 'stamped' : 'idle'} />
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={missing.length} initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -6, opacity: 0 }}>
              {done ? 'Ready' : `${missing.length} left`}
            </motion.span>
          </AnimatePresence>
        </motion.span>
      </div>

      <div className="a7-tool-page">
        <Sheet width={330} className="a7-hero-page">
          <AffidavitPage v={v} focus={k} live onPick={(key) => move(ORDER.indexOf(key))} />
        </Sheet>
        <AnimatePresence>
          {done ? (
            <motion.div className="a7-seal" initial={{ scale: 2.2, opacity: 0, rotate: -40 }} animate={{ scale: 1, opacity: 1, rotate: -14 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 360, damping: 15 }}>
              <span>Ready</span>
              <small>to print</small>
            </motion.div>
          ) : null}
        </AnimatePresence>
        <span className="a7-tap-hint">Tap any line on the page to change it</span>
      </div>

      <motion.div className="a7-editor" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.1 }}>
        <div className="a7-segs" aria-hidden="true">
          {ORDER.map((key, i) => (
            <button key={key} className={`${String(v[key]).trim() ? 'f' : ''}${i === at ? ' at' : ''}`} onClick={() => move(i)} tabIndex={-1} />
          ))}
        </div>
        <div className="a7-ed-row">
          <motion.button className="a7-iconbtn" whileTap={{ scale: 0.85 }} onClick={() => move(at - 1)} disabled={at === 0} aria-label="Previous">
            <Line d={L.back} size={18} />
          </motion.button>
          <div className="a7-ed-field">
            <AnimatePresence mode="popLayout" initial={false} custom={dir}>
              <motion.div key={k} initial={{ x: 40 * dir, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40 * dir, opacity: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 34 }}>
                <label className="a7-ed-l" htmlFor="a7-input">
                  <span>{String(at + 1).padStart(2, '0')}/{ORDER.length}</span>
                  {LABEL[k]}
                </label>
                {choices ? (
                  <div className="a7-ed-chips">
                    {choices.map((c) => (
                      <motion.button key={c} className={v[k] === c ? 'on' : ''} whileTap={{ scale: 0.9 }} onClick={() => set(k, c as Rel & LiveAs)}>
                        {SHORT[c] ?? c}
                      </motion.button>
                    ))}
                  </div>
                ) : (
                  <input
                    id="a7-input"
                    value={String(v[k])}
                    placeholder={HINT[k] ?? ''}
                    inputMode={k === 'age' ? 'numeric' : undefined}
                    onChange={(e) => set(k, k === 'age' ? e.target.value.replace(/\D/g, '').slice(0, 3) : e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') move(at + 1);
                    }}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          {at < ORDER.length - 1 ? (
            <motion.button className="a7-iconbtn next" whileTap={{ scale: 0.85 }} onClick={() => move(at + 1)} aria-label="Next">
              <Line d={L.right} size={18} />
            </motion.button>
          ) : (
            <motion.button className="a7-iconbtn next" whileTap={{ scale: 0.85 }} onClick={() => onNavigate('print')} aria-label="Print">
              <PrinterG size={20} state="ready" />
            </motion.button>
          )}
        </div>
        <motion.button className={`a7-printbtn wide${done ? '' : ' dim'}`} whileTap={{ scale: 0.97 }} onClick={() => onNavigate('print')}>
          <PrinterG size={22} state="ready" glow={done} />
          {done ? 'Print 1 page' : `Print anyway · ${missing.length} blank`}
        </motion.button>
      </motion.div>
    </div>
  );
}
