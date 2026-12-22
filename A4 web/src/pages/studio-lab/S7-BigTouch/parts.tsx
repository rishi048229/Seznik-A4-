import {
  Bluetooth,
  Check,
  CloudCheck,
  House,
  LayoutGrid,
  Minus,
  Plus,
  Printer,
  ReceiptIndianRupee,
  Smartphone,
  Usb,
  UserRound,
  X,
} from 'lucide-react';
import { AnimatePresence, animate, motion, useReducedMotion, type Variants } from 'motion/react';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import type { StudioPage } from '../types';
import { OWNER } from './data';

export const EASE = [0.22, 1, 0.36, 1] as const;

/* ------------------------------------------------------------ app context */

type Ctx = { openPrinter: (job?: PrintJob) => void; toast: (text: string) => void; lang: 'en' | 'both'; go: (p: StudioPage) => void };
const S7Ctx = createContext<Ctx>({ openPrinter: () => {}, toast: () => {}, lang: 'both', go: () => {} });
export const useS7 = () => useContext(S7Ctx);

export type PrintJob = { title: string; pages: number };

/* ----------------------------------------------------------------- motion */

export const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.04 } } };
export const rise: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.42, ease: EASE } },
};
export const press = { whileHover: { y: -3 }, whileTap: { scale: 0.97 }, transition: { type: 'spring' as const, stiffness: 420, damping: 28 } };

/** A number that glides to its new value (instant with reduced motion). */
export function useAnimatedNumber(value: number) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduce) {
      setShown(value);
      from.current = value;
      return;
    }
    const controls = animate(from.current, value, { duration: 0.55, ease: EASE, onUpdate: (v) => setShown(v) });
    from.current = value;
    return () => controls.stop();
  }, [value, reduce]);
  return shown;
}

export const inr = (n: number, d = 0) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d })}`;

export function Money({ value, decimals = 2 }: { value: number; decimals?: number }) {
  const v = useAnimatedNumber(value);
  return <span className="num">{inr(v, decimals)}</span>;
}

/* ------------------------------------------------------------------ bits */

export function Hi({ children, opt = true }: { children: ReactNode; opt?: boolean }) {
  return <span className={`hi${opt ? ' opt' : ''}`}>{children}</span>;
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="s7-switch" onClick={() => onChange(!on)}>
      <motion.i animate={{ x: on ? 24 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 32 }} />
    </button>
  );
}

export function Mark({ id, lg }: { id: 'anthropic' | 'gemini' | 'openai' | 'cursor'; lg?: boolean }) {
  const text = { anthropic: 'Cl', gemini: 'Ge', openai: 'Ch', cursor: 'Cu' }[id];
  return (
    <span className={`s7-mark${lg ? ' lg' : ''}`} data-p={id} aria-hidden>
      {text}
    </span>
  );
}

/* ------------------------------------------------------------ bottom sheet */

export function Sheet({ open, onClose, title, hi, children }: { open: boolean; onClose: () => void; title: string; hi?: string; children: ReactNode }) {
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.div key="scrim" className="s7-scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
          <motion.div
            key="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="s7-sheet"
            initial={reduce ? { opacity: 0 } : { y: '100%' }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}>
            <div className="s7-grab" />
            <div className="s7-sheet-h">
              <div>
                <h2>{title}</h2>
                {hi ? <Hi>{hi}</Hi> : null}
              </div>
              <span className="sp" />
              <button type="button" className="s7-close" onClick={onClose} aria-label="Close">
                <X size={24} />
              </button>
            </div>
            {children}
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------- printer sheet */

const PRINTERS = [
  { id: 'hd', name: 'Seznik A4 HD', detail: 'Bluetooth · battery 78%', img: '/printers/a4-hd.webp', icon: Bluetooth },
  { id: 'lite', name: 'Seznik A4 Lite', detail: 'USB cable · not plugged in', img: '/printers/a4-lite.webp', icon: Usb },
  { id: 'phone', name: 'Send to my phone', detail: 'Redmi Note 13 Pro prints it for you', img: '', icon: Smartphone },
] as const;

function PrinterSheet({ job, open, onClose }: { job: PrintJob | null; open: boolean; onClose: () => void }) {
  const [printer, setPrinter] = useState<string>('hd');
  const [copies, setCopies] = useState(2);
  const [stage, setStage] = useState<'choose' | 'printing' | 'done'>('choose');
  const [progress, setProgress] = useState(0);
  const reduce = useReducedMotion();
  const total = (job?.pages ?? 1) * copies;

  useEffect(() => {
    if (open) {
      setStage(job ? 'choose' : 'choose');
      setProgress(0);
    }
  }, [open, job]);

  useEffect(() => {
    if (stage !== 'printing') return;
    const controls = animate(0, 1, { duration: reduce ? 0.2 : 2.4, ease: 'linear', onUpdate: setProgress, onComplete: () => setStage('done') });
    return () => controls.stop();
  }, [stage, reduce]);

  const page = Math.min(total, Math.floor(progress * total) + 1);

  return (
    <Sheet open={open} onClose={onClose} title={job ? `Print ${job.title}` : 'Choose your printer'} hi={job ? 'प्रिंट करें' : 'प्रिंटर चुनें'}>
      {stage === 'choose' ? (
        <>
          <div className="s7-opts">
            {PRINTERS.map((p) => (
              <motion.button key={p.id} type="button" className="s7-opt" aria-pressed={printer === p.id} onClick={() => setPrinter(p.id)} whileTap={{ scale: 0.98 }}>
                {p.img ? (
                  <img src={p.img} alt="" />
                ) : (
                  <span className="s7-ico" data-tone="sky">
                    <p.icon size={26} />
                  </span>
                )}
                <span className="grow">
                  <b>{p.name}</b>
                  <span>{p.detail}</span>
                </span>
                <span className="s7-radio" />
              </motion.button>
            ))}
          </div>
          {job ? (
            <>
              <div className="s7-copies">
                <div>
                  <b>Copies</b>
                  <span>{copies === 1 ? 'Original only' : copies === 2 ? 'Original + duplicate' : 'Original, duplicate, triplicate'}</span>
                </div>
                <div className="s7-stepper lg" role="group" aria-label="Copies">
                  <button type="button" aria-label="One less copy" onClick={() => setCopies((c) => Math.max(1, c - 1))}>
                    <Minus size={26} />
                  </button>
                  <output aria-live="polite">{copies}</output>
                  <button type="button" aria-label="One more copy" onClick={() => setCopies((c) => Math.min(3, c + 1))}>
                    <Plus size={26} />
                  </button>
                </div>
              </div>
              <motion.button type="button" className="s7-btn primary big block" style={{ marginTop: 18 }} onClick={() => setStage('printing')} whileTap={{ scale: 0.98 }}>
                <Printer size={24} /> {printer === 'phone' ? `Send ${total} pages to phone` : `Print ${total} ${total === 1 ? 'page' : 'pages'}`}
              </motion.button>
            </>
          ) : (
            <motion.button type="button" className="s7-btn primary big block" style={{ marginTop: 18 }} onClick={onClose} whileTap={{ scale: 0.98 }}>
              <Check size={24} /> Use this printer
            </motion.button>
          )}
        </>
      ) : (
        <div className="s7-printing" aria-live="polite">
          {stage === 'printing' ? (
            <>
              <div className="s7-pmachine" aria-hidden>
                <motion.div className="s7-ppaper" initial={{ y: 90 }} animate={{ y: [90, 0, 0] }} transition={{ duration: reduce ? 0 : 1.2, repeat: reduce ? 0 : Infinity, ease: EASE, times: [0, 0.8, 1] }}>
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </motion.div>
                <div className="s7-pbody">
                  <i />
                  <em />
                </div>
              </div>
              <b>
                Printing page {page} of {total}…
              </b>
              <p>Keep the printer on. You can carry on working.</p>
              <div className="s7-progress">
                <i style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>
            </>
          ) : (
            <>
              <motion.div className="s7-done" initial={reduce ? false : { scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 20 }}>
                <Check size={52} strokeWidth={3} />
              </motion.div>
              <b>Printed {total} pages</b>
              <p>Saved to your bills and synced to your phone.</p>
              <button type="button" className="s7-btn primary big block" onClick={onClose}>
                Done
              </button>
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}

/* ------------------------------------------------------------------ shell */

const TABS: { id: StudioPage; label: string; hi: string; icon: typeof House }[] = [
  { id: 'home', label: 'Home', hi: 'होम', icon: House },
  { id: 'create', label: 'Make', hi: 'बनाएँ', icon: LayoutGrid },
  { id: 'bills', label: 'Bills', hi: 'बिल', icon: ReceiptIndianRupee },
  { id: 'me', label: 'Me', hi: 'मैं', icon: UserRound },
];

export function Shell({ page, onNavigate, children }: { page: StudioPage; onNavigate: (p: StudioPage) => void; children: ReactNode }) {
  const [lang, setLang] = useState<'en' | 'both'>('both');
  const [sheet, setSheet] = useState<{ open: boolean; job: PrintJob | null }>({ open: false, job: null });
  const [toastText, setToastText] = useState<string | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!toastText) return;
    const t = setTimeout(() => setToastText(null), 2400);
    return () => clearTimeout(t);
  }, [toastText]);

  const ctx: Ctx = {
    openPrinter: (job) => setSheet({ open: true, job: job ?? null }),
    toast: setToastText,
    lang,
    go: onNavigate,
  };

  return (
    <S7Ctx.Provider value={ctx}>
      <div className="st-s7" data-lang={lang}>
        <header className="s7-top">
          <div className="s7-top-in">
            <button type="button" className="s7-brand" onClick={() => onNavigate('home')} aria-label="Seznik A4, home">
              <img src="/favicon.svg" alt="" />
              <span>
                Seznik A4
                <small>Studio</small>
              </span>
            </button>
            <span className="s7-top-sp" />
            <div className="s7-lang" role="group" aria-label="Language">
              <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>
                EN
              </button>
              <button type="button" aria-pressed={lang === 'both'} onClick={() => setLang('both')} className="hi" style={{ lineHeight: 1 }}>
                EN + हिं
              </button>
            </div>
            <button type="button" className="s7-chip" onClick={() => setToastText('Everything is saved and synced')} aria-label="Sync: everything saved">
              <span className="s7-chip-ico sync">
                <CloudCheck size={20} />
              </span>
              <span className="s7-chip-text">
                All saved
                <small>Synced 1 min ago</small>
              </span>
            </button>
            <button type="button" className="s7-chip" onClick={() => setSheet({ open: true, job: null })} aria-label="Printer: A4 HD ready. Change printer">
              <span className="s7-chip-ico">
                <Printer size={20} />
                <span className="s7-dot pulse" />
              </span>
              <span className="s7-chip-text">
                A4 HD ready
                <small>Bluetooth · 78%</small>
              </span>
            </button>
            <button type="button" className="s7-avatar" onClick={() => onNavigate('me')} aria-label={`${OWNER.name}, your account`}>
              {OWNER.initials}
            </button>
          </div>
        </header>

        <motion.main
          key={page}
          className="s7-main"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE }}>
          {children}
        </motion.main>

        <nav className="s7-tabs" aria-label="Main">
          {TABS.slice(0, 2).map((t) => (
            <Tab key={t.id} tab={t} active={page === t.id} onClick={() => onNavigate(t.id)} />
          ))}
          <motion.button type="button" className="s7-fab" onClick={() => onNavigate('bills')} whileTap={{ scale: 0.94 }} whileHover={{ y: -2 }} aria-label="New bill">
            <Plus size={28} strokeWidth={2.6} />
            New bill
          </motion.button>
          {TABS.slice(2).map((t) => (
            <Tab key={t.id} tab={t} active={page === t.id} onClick={() => onNavigate(t.id)} />
          ))}
        </nav>

        <PrinterSheet open={sheet.open} job={sheet.job} onClose={() => setSheet((s) => ({ ...s, open: false }))} />

        <AnimatePresence>
          {toastText ? (
            <motion.div key="toast" className="s7-toast" role="status" initial={{ opacity: 0, y: 16, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 10, x: '-50%' }}>
              <Check size={20} /> {toastText}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </S7Ctx.Provider>
  );
}

function Tab({ tab, active, onClick }: { tab: (typeof TABS)[number]; active: boolean; onClick: () => void }) {
  return (
    <motion.button type="button" className="s7-tab" aria-current={active ? 'page' : undefined} onClick={onClick} whileTap={{ scale: 0.94 }}>
      {active ? <motion.span layoutId="s7-tab-bg" className="s7-tab-bg" transition={{ type: 'spring', stiffness: 420, damping: 34 }} /> : null}
      <tab.icon size={28} strokeWidth={active ? 2.4 : 2} />
      <span>{tab.label}</span>
      <Hi>{tab.hi}</Hi>
    </motion.button>
  );
}
