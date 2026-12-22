import { Bot, Check, ChevronDown, ChevronsUpDown, CloudCheck, Command, FolderKanban, History, LayoutGrid, Printer, Receipt, Search, Settings, Usb } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import type { StudioPage } from '../types';
import { BUSINESS, USER } from './data';

export const EASE = [0.22, 1, 0.36, 1] as const;

/* ------------------------------------------------------------------ print job */

export type Job = { title: string; pages: number; state: 'sending' | 'printing' | 'done'; progress: number };
type Ctx = { job: Job | null; print: (title: string, pages?: number) => void };
const PrintCtx = createContext<Ctx>({ job: null, print: () => {} });
export const usePrint = () => useContext(PrintCtx);

function usePrintJob(): Ctx {
  const reduce = useReducedMotion();
  const [job, setJob] = useState<Job | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearInterval(timer.current), []);
  const print = useCallback(
    (title: string, pages = 1) => {
      window.clearInterval(timer.current);
      setJob({ title, pages, state: 'sending', progress: 0 });
      const start = performance.now();
      const total = reduce ? 600 : 3400;
      timer.current = window.setInterval(() => {
        const t = (performance.now() - start) / total;
        if (t >= 1.6) {
          window.clearInterval(timer.current);
          setJob(null);
        } else if (t >= 1) setJob({ title, pages, state: 'done', progress: 1 });
        else setJob({ title, pages, state: t < 0.15 ? 'sending' : 'printing', progress: t < 0.15 ? 0 : (t - 0.15) / 0.85 });
      }, 60);
    },
    [reduce]
  );
  return { job, print };
}

/* ------------------------------------------------------------------ shell */

const NAV: { id: StudioPage; label: string; icon: typeof Receipt; key: string }[] = [
  { id: 'home', label: 'Files', icon: FolderKanban, key: 'G F' },
  { id: 'create', label: 'Tools', icon: LayoutGrid, key: 'G T' },
  { id: 'bills', label: 'Bills', icon: Receipt, key: 'G B' },
];
const TITLES: Record<StudioPage, string> = { home: 'All files', create: 'New from tool', bills: 'Bills', me: 'Settings' };

export function Shell({ page, onNavigate, crumb, children }: { page: StudioPage; onNavigate: (p: StudioPage) => void; crumb?: string; children: ReactNode }) {
  const ctx = usePrintJob();
  const reduce = useReducedMotion();
  const { job } = ctx;
  return (
    <PrintCtx.Provider value={ctx}>
      <div className="st-s6">
        <nav className="s6-rail" aria-label="Studio">
          <button type="button" className="s6-logo" onClick={() => onNavigate('home')} aria-label="Seznik A4 home">
            <img src="/favicon.svg" alt="" width={26} height={26} />
          </button>
          {NAV.map((n) => (
            <RailBtn key={n.id} active={page === n.id} label={n.label} hint={n.key} onClick={() => onNavigate(n.id)}>
              <n.icon size={19} strokeWidth={1.9} />
            </RailBtn>
          ))}
          <RailBtn label="Assistant" hint="G A">
            <Bot size={19} strokeWidth={1.9} />
          </RailBtn>
          <RailBtn label="Print history" hint="G H">
            <History size={19} strokeWidth={1.9} />
          </RailBtn>
          <span className="s6-rail-gap" />
          <RailBtn active={page === 'me'} label="Settings" hint="G S" onClick={() => onNavigate('me')}>
            <Settings size={19} strokeWidth={1.9} />
          </RailBtn>
          <button type="button" className="s6-rail-me" onClick={() => onNavigate('me')} aria-label={`${USER.name}, account`}>
            {USER.initials}
          </button>
        </nav>

        <header className="s6-top">
          <div className="s6-crumbs">
            <button type="button" className="s6-ws">
              <span className="s6-ws-mark">KS</span>
              <span className="s6-ws-name">{BUSINESS.name}</span>
              <ChevronsUpDown size={13} />
            </button>
            <span className="s6-slash">/</span>
            <span className="s6-crumb">{TITLES[page]}</span>
            {crumb ? (
              <>
                <span className="s6-slash">/</span>
                <span className="s6-crumb mono">{crumb}</span>
              </>
            ) : null}
          </div>
          <button type="button" className="s6-cmd">
            <Search size={14} />
            <span>Search files, tools and commands</span>
            <kbd>
              <Command size={11} />K
            </kbd>
          </button>
          <div className="s6-top-r">
            <span className="s6-sync" title="Synced with your phone and account">
              <CloudCheck size={14} /> <span>Synced</span>
            </span>
            <button type="button" className={`s6-pchip${job && job.state !== 'done' ? ' busy' : ''}`} aria-label="Printer: A4 HD over USB">
              <Printer size={14} />
              <span className="s6-pchip-n">A4 HD</span>
              <span className="s6-pchip-s">
                {job && job.state !== 'done' ? (
                  `${Math.round(job.progress * 100)}%`
                ) : (
                  <>
                    <Usb size={12} /> Ready
                  </>
                )}
              </span>
              <ChevronDown size={13} />
            </button>
          </div>
        </header>

        <AnimatePresence mode="wait">
          <motion.main
            key={page}
            className={`s6-main s6-p-${page}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: EASE }}>
            {children}
          </motion.main>
        </AnimatePresence>

        <footer className="s6-status" aria-label="Status">
          <span className="s6-st ok">
            <i /> Synced 2 min ago
          </span>
          <span className="s6-st">214 files · 1.3 of 5 GB</span>
          <span className="s6-st">Print from anywhere: on (Galaxy S24)</span>
          <span className="s6-st-gap" />
          {job ? (
            <span className="s6-st job">
              {job.state === 'done' ? <Check size={12} /> : <i className="spin" />}
              {job.state === 'sending' ? `Sending ${job.title}…` : job.state === 'printing' ? `Printing ${job.title} · page 1 of ${job.pages}` : `Printed ${job.title}`}
              <span className="s6-st-bar">
                <b style={{ width: `${Math.round(job.progress * 100)}%` }} />
              </span>
            </span>
          ) : null}
          <span className="s6-st">A4 HD · USB · density 7 · A4 thermal</span>
        </footer>

        <nav className="s6-tabbar" aria-label="Studio">
          {[...NAV, { id: 'me' as StudioPage, label: 'Settings', icon: Settings, key: '' }].map((n) => (
            <button key={n.id} type="button" className={page === n.id ? 'on' : ''} aria-current={page === n.id ? 'page' : undefined} onClick={() => onNavigate(n.id)}>
              <n.icon size={19} />
              <span>{n.label}</span>
            </button>
          ))}
        </nav>

        <AnimatePresence>
          {job?.state === 'done' ? (
            <motion.div className="s6-toast" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.25, ease: EASE }}>
              <span>
                <Check size={13} strokeWidth={3} />
              </span>
              Printed {job.title} on A4 HD
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </PrintCtx.Provider>
  );
}

function RailBtn({ children, label, hint, active, onClick }: { children: ReactNode; label: string; hint: string; active?: boolean; onClick?: () => void }) {
  return (
    <button type="button" className={`s6-rail-btn${active ? ' on' : ''}`} onClick={onClick} aria-label={label} aria-current={active ? 'page' : undefined}>
      {active ? <motion.span layoutId="s6-rail-on" className="s6-rail-on" transition={{ type: 'spring', stiffness: 500, damping: 38 }} /> : null}
      {children}
      <span className="s6-tip" role="tooltip">
        {label} <kbd>{hint}</kbd>
      </span>
    </button>
  );
}

/** A collapsible inspector section. */
export function Section({ title, meta, children, open: initial = true }: { title: string; meta?: ReactNode; children: ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <section className={`s6-sec${open ? ' open' : ''}`}>
      <button type="button" className="s6-sec-h" aria-expanded={open} onClick={() => setOpen(!open)}>
        <ChevronDown size={13} className="s6-sec-chev" />
        <span>{title}</span>
        {meta ? <em>{meta}</em> : null}
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div className="s6-sec-b" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: EASE }}>
            <div className="s6-sec-in">{children}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
