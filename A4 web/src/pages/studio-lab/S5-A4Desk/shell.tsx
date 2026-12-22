import { BatteryMedium, Bluetooth, Check, CloudCheck, Home as HomeIcon, Inbox, Plus, Receipt, Search, Smartphone, User } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from 'react';

import type { StudioPage } from '../types';
import { QUEUE_SEED, USER, type SheetKind } from './data';
import { MiniSheet } from './MiniSheet';

export const EASE = [0.22, 1, 0.36, 1] as const;

/* ------------------------------------------------------------------ print context */

export type Job = { id: string; title: string; kind: SheetKind; pages: number; state: 'sending' | 'printing' | 'done'; via: string; when: string };

type Flight = { id: string; kind: SheetKind; from: DOMRect; to: DOMRect; rot: number };

type PrintCtx = {
  jobs: Job[];
  busy: Job | undefined;
  print: (doc: { title: string; kind: SheetKind; pages?: number }, from?: HTMLElement | null, rot?: number) => void;
  trayRef: RefObject<HTMLDivElement | null>;
  chipRef: RefObject<HTMLButtonElement | null>;
  trayHot: boolean;
  setTrayHot: (hot: boolean) => void;
};

const Ctx = createContext<PrintCtx | null>(null);
export const usePrint = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('usePrint outside the S5 shell');
  return ctx;
};

const visible = (el: HTMLElement | null) => !!el && el.getClientRects().length > 0 && el.getBoundingClientRect().width > 0;

function nowTime() {
  return new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

function usePrintState(): PrintCtx & { flights: Flight[]; land: (id: string) => void; toast: string | null } {
  const reduce = useReducedMotion();
  const [jobs, setJobs] = useState<Job[]>(() => QUEUE_SEED.map((j) => ({ ...j, kind: 'receipt' as SheetKind })));
  const [flights, setFlights] = useState<Flight[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [trayHot, setTrayHot] = useState(false);
  const trayRef = useRef<HTMLDivElement>(null);
  const chipRef = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const setState = (id: string, state: Job['state']) => setJobs((list) => list.map((j) => (j.id === id ? { ...j, state } : j)));

  const print: PrintCtx['print'] = useCallback(
    (doc, from, rot = 0) => {
      const id = `j${Date.now()}`;
      setJobs((list) => [{ id, title: doc.title, kind: doc.kind, pages: doc.pages ?? 1, state: 'sending' as const, via: 'This computer · Bluetooth', when: nowTime() }, ...list].slice(0, 6));
      const target = visible(trayRef.current) ? trayRef.current : chipRef.current;
      const flightMs = reduce ? 0 : 720;
      if (!reduce && from && target) {
        setFlights((f) => [...f, { id, kind: doc.kind, from: from.getBoundingClientRect(), to: target.getBoundingClientRect(), rot }]);
      }
      later(() => setState(id, 'printing'), flightMs);
      later(() => {
        setState(id, 'done');
        setToast(`Printed “${doc.title}” on A4 Lite`);
      }, flightMs + 2600);
      later(() => setToast(null), flightMs + 5600);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce]
  );

  const land = useCallback((id: string) => setFlights((f) => f.filter((x) => x.id !== id)), []);
  const busy = jobs.find((j) => j.state !== 'done');
  return { jobs, busy, print, trayRef, chipRef, trayHot, setTrayHot, flights, land, toast };
}

/* ------------------------------------------------------------------ shell */

const NAV: { id: StudioPage; label: string; icon: typeof HomeIcon }[] = [
  { id: 'home', label: 'Desk', icon: HomeIcon },
  { id: 'create', label: 'Create', icon: Plus },
  { id: 'bills', label: 'Bills', icon: Receipt },
  { id: 'me', label: 'Me', icon: User },
];

export function Shell({ page, onNavigate, children, wide }: { page: StudioPage; onNavigate: (p: StudioPage) => void; children: ReactNode; wide?: boolean }) {
  const state = usePrintState();
  const { flights, land, toast, ...ctx } = state;
  const reduce = useReducedMotion();
  const value = useMemo(() => ctx, [ctx.jobs, ctx.busy, ctx.print, ctx.trayHot]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Ctx.Provider value={value}>
      <div className={`st-s5${wide ? ' is-wide' : ''}`}>
        <header className="s5-top">
          <a className="s5-brand" href="#" onClick={(e) => (e.preventDefault(), onNavigate('home'))} aria-label="Seznik A4, your desk">
            <img src="/favicon.svg" alt="" width={30} height={30} />
            <span>
              Seznik <b>A4</b>
            </span>
          </a>
          <nav className="s5-tabs" aria-label="Studio">
            {NAV.map((n) => (
              <button key={n.id} type="button" className={`s5-tab${page === n.id ? ' on' : ''}`} aria-current={page === n.id ? 'page' : undefined} onClick={() => onNavigate(n.id)}>
                {page === n.id ? <motion.span layoutId="s5-tab-paper" className="s5-tab-paper" transition={{ type: 'spring', stiffness: 460, damping: 36 }} /> : null}
                <n.icon size={16} strokeWidth={2.1} />
                <span>{n.label}</span>
              </button>
            ))}
          </nav>
          <div className="s5-top-right">
            <button type="button" className="s5-search" aria-label="Search your desk">
              <Search size={16} />
              <span>Search sheets, bills, tools</span>
              <kbd>Ctrl K</kbd>
            </button>
            <span className="s5-sync" title="Synced with your account">
              <CloudCheck size={16} />
              <span>
                Synced <small>2 min ago</small>
              </span>
            </span>
            <PrinterChip />
            <button type="button" className="s5-avatar" onClick={() => onNavigate('me')} aria-label={`${USER.name}, your profile`}>
              {USER.initials}
            </button>
          </div>
        </header>

        <AnimatePresence mode="wait">
          <motion.main
            key={page}
            className={`s5-main s5-page-${page}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.36, ease: EASE }}>
            {children}
          </motion.main>
        </AnimatePresence>

        <nav className="s5-bottom" aria-label="Studio">
          {NAV.map((n) => (
            <button key={n.id} type="button" className={page === n.id ? 'on' : ''} aria-current={page === n.id ? 'page' : undefined} onClick={() => onNavigate(n.id)}>
              <n.icon size={20} strokeWidth={page === n.id ? 2.4 : 1.9} />
              <span>{n.label}</span>
            </button>
          ))}
        </nav>

        {flights.map((f) => (
          <FlyingSheet key={f.id} flight={f} onDone={() => land(f.id)} />
        ))}

        <AnimatePresence>
          {toast ? (
            <motion.div
              className="s5-toast"
              role="status"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.3, ease: EASE }}>
              <span className="s5-toast-tick">
                <Check size={14} strokeWidth={3} />
              </span>
              {toast}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}

function FlyingSheet({ flight, onDone }: { flight: Flight; onDone: () => void }) {
  const { from, to, kind, rot } = flight;
  const w = Math.min(from.width, 220);
  const h = (w * 297) / 210;
  const x0 = from.left + from.width / 2 - w / 2;
  const y0 = from.top + Math.min(from.height, h) / 2 - h / 2;
  const x1 = to.left + to.width / 2 - w / 2;
  const y1 = to.top + Math.min(to.height, 40) / 2 - h / 2;
  return (
    <motion.div
      className="s5-flight"
      style={{ width: w, height: h, left: 0, top: 0 }}
      initial={{ x: x0, y: y0, rotate: rot, scale: 1, opacity: 1 }}
      animate={{ x: [x0, (x0 + x1) / 2, x1], y: [y0, Math.min(y0, y1) - 60, y1], rotate: [rot, rot / 2, 0], scale: [1, 0.7, 0.16], opacity: [1, 1, 0] }}
      transition={{ duration: 0.72, ease: EASE, times: [0, 0.55, 1] }}
      onAnimationComplete={onDone}>
      <MiniSheet kind={kind} size={w} />
    </motion.div>
  );
}

function PrinterChip() {
  const { busy, chipRef } = usePrint();
  return (
    <button ref={chipRef} type="button" className={`s5-pchip${busy ? ' busy' : ''}`} aria-label={busy ? `Printing ${busy.title}` : 'A4 Lite printer, connected over Bluetooth, battery 82%'}>
      <span className="s5-pchip-dev" aria-hidden="true">
        <i />
      </span>
      <span className="s5-pchip-t">
        <b>A4 Lite</b>
        <small>
          {busy ? (
            'Printing…'
          ) : (
            <>
              <Bluetooth size={11} /> Ready · <BatteryMedium size={12} /> 82%
            </>
          )}
        </small>
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ printer tray (dock) */

export function PrinterTray({ compact }: { compact?: boolean }) {
  const { jobs, busy, trayRef, trayHot } = usePrint();
  const reduce = useReducedMotion();
  return (
    <section className={`s5-tray${trayHot ? ' hot' : ''}${compact ? ' compact' : ''}`} aria-label="Printer tray">
      <header className="s5-tray-h">
        <div>
          <p className="s5-eyebrow">Printer tray</p>
          <b>A4 Lite</b>
        </div>
        <span className={`s5-led${busy ? ' busy' : ''}`}>{busy ? 'Printing' : 'Ready'}</span>
      </header>

      <div className="s5-printer" ref={trayRef}>
        <div className="s5-feed" aria-hidden="true">
          <AnimatePresence>
            {busy?.state === 'printing' && !reduce ? (
              <motion.div key={busy.id} className="s5-feed-sheet" initial={{ y: -20 }} animate={{ y: 140 }} exit={{ opacity: 0 }} transition={{ duration: 2.4, ease: 'linear' }}>
                <MiniSheet kind={busy.kind} size={92} />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
        <div className="s5-body" aria-hidden="true">
          <span className="s5-slot" />
          <span className="s5-word">SEZNIK</span>
          <span className={`s5-dot${busy ? ' busy' : ''}`} />
        </div>
        <div className="s5-out" aria-hidden="true">
          <AnimatePresence>
            {busy?.state === 'printing' && !reduce ? (
              <motion.div key={busy.id} className="s5-out-sheet" initial={{ y: -130 }} animate={{ y: -40 }} exit={{ opacity: 0, y: 0 }} transition={{ duration: 2.4, ease: 'linear' }}>
                <MiniSheet kind={busy.kind} size={92} />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
        <p className="s5-drop">{trayHot ? 'Let go to print' : busy ? `Printing “${busy.title}”` : 'Drag a sheet here to print'}</p>
      </div>

      {!compact ? (
        <>
          <dl className="s5-tray-facts">
            <div>
              <dt>Connection</dt>
              <dd>
                <Bluetooth size={13} /> Bluetooth
              </dd>
            </div>
            <div>
              <dt>Battery</dt>
              <dd>
                <BatteryMedium size={14} /> 82%
              </dd>
            </div>
            <div>
              <dt>Density</dt>
              <dd>Level 7</dd>
            </div>
          </dl>
          <div className="s5-queue">
            <p className="s5-eyebrow">
              <Inbox size={13} /> Today’s prints
            </p>
            <ul>
              <AnimatePresence initial={false}>
                {jobs.map((j) => (
                  <motion.li key={j.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} transition={{ duration: 0.3, ease: EASE }}>
                    <span className={`s5-q-ico ${j.state}`}>{j.state === 'done' ? <Check size={12} strokeWidth={3} /> : <i />}</span>
                    <span className="s5-q-t">
                      <b>{j.title}</b>
                      <small>
                        {j.state === 'sending' ? 'Sending…' : j.state === 'printing' ? 'Printing page 1 of ' + j.pages : `${j.pages} page${j.pages > 1 ? 's' : ''} · ${j.when}`}
                      </small>
                    </span>
                    {j.via.startsWith('Phone') ? <Smartphone size={14} aria-label="Printed through the phone" /> : null}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>
        </>
      ) : null}
    </section>
  );
}

/** A tactile button with a soft press. */
export function Press({ className = '', children, onClick, label, type = 'button' }: { className?: string; children: ReactNode; onClick?: (e: MouseEvent<HTMLButtonElement>) => void; label?: string; type?: 'button' | 'submit' }) {
  return (
    <motion.button type={type} className={className} onClick={onClick} aria-label={label} whileHover={{ y: -1 }} whileTap={{ scale: 0.97, y: 1 }} transition={{ duration: 0.15 }}>
      {children}
    </motion.button>
  );
}
