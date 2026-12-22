import { BatteryMedium, Bluetooth, Check, CircleUserRound, House, LayoutGrid, Printer, Receipt, RefreshCw, Search, Usb } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import type { StudioPage } from '../types';
import { PRINTER, USER } from './data';
import { EASE } from './kit';

const NAV: { id: StudioPage; label: string; icon: typeof House }[] = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'create', label: 'Create', icon: LayoutGrid },
  { id: 'bills', label: 'Bills', icon: Receipt },
  { id: 'me', label: 'Me', icon: CircleUserRound },
];

export function Shell({ page, onNavigate, children }: { page: StudioPage; onNavigate: (p: StudioPage) => void; children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <div className="s9-app">
      <header className="s9-top">
        <a className="s9-brand" href="#home" onClick={(e) => { e.preventDefault(); onNavigate('home'); }} aria-label="Seznik A4 Studio, home">
          <img src="/favicon.svg" alt="" width={32} height={32} />
          <span>
            Seznik <b>A4</b>
          </span>
          <em>Studio</em>
        </a>

        <nav className="s9-nav" aria-label="Studio">
          {NAV.map((n) => {
            const on = n.id === page;
            return (
              <button key={n.id} type="button" className={on ? 'is-on' : ''} aria-current={on ? 'page' : undefined} onClick={() => onNavigate(n.id)}>
                {on ? <motion.span layoutId="s9-nav-bubble" className="s9-nav-bubble" transition={{ type: 'spring', stiffness: 460, damping: 36 }} /> : null}
                <n.icon size={17} strokeWidth={on ? 2.3 : 1.9} />
                <span>{n.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="s9-top-right">
          <button type="button" className="s9-search-btn" onClick={() => onNavigate('create')}>
            <Search size={16} />
            <span>Find a tool</span>
            <kbd>Ctrl K</kbd>
          </button>
          <SyncChip />
          <PrinterChip />
          <button type="button" className="s9-avatar" onClick={() => onNavigate('me')} aria-label={`${USER.name}, your account`}>
            {USER.initials}
          </button>
        </div>
      </header>

      <motion.main
        className="s9-main"
        initial={reduce ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE }}>
        {children}
      </motion.main>

      <nav className="s9-tabbar" aria-label="Studio tabs">
        {NAV.map((n) => {
          const on = n.id === page;
          return (
            <button key={n.id} type="button" className={on ? 'is-on' : ''} aria-current={on ? 'page' : undefined} onClick={() => onNavigate(n.id)}>
              {on ? <motion.span layoutId="s9-tab-bubble" className="s9-tab-bubble" transition={{ type: 'spring', stiffness: 460, damping: 36 }} /> : null}
              <n.icon size={21} strokeWidth={on ? 2.3 : 1.9} />
              <span>{n.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function SyncChip() {
  const [spin, setSpin] = useState(false);
  useEffect(() => {
    if (!spin) return;
    const t = setTimeout(() => setSpin(false), 1400);
    return () => clearTimeout(t);
  }, [spin]);
  return (
    <button type="button" className="s9-chip s9-sync" onClick={() => setSpin(true)} title="Synced with your phone 2 minutes ago">
      <span className={`s9-sync-icon${spin ? ' is-spin' : ''}`}>{spin ? <RefreshCw size={14} /> : <Check size={14} strokeWidth={2.6} />}</span>
      <span className="s9-chip-label">{spin ? 'Syncing…' : 'Synced'}</span>
    </button>
  );
}

function PrinterChip() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', off);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', off);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <div className="s9-pchip-wrap" ref={ref}>
      <button type="button" className="s9-chip s9-pchip" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="s9-pdot" />
        <Printer size={15} />
        <span className="s9-chip-label">{PRINTER.name}</span>
        <span className="s9-chip-batt">
          <BatteryMedium size={15} /> {PRINTER.battery}%
        </span>
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            className="s9-pop"
            role="dialog"
            aria-label="Printer"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.18, ease: EASE }}>
            <b>{PRINTER.name} is ready</b>
            <small>
              Connected over {PRINTER.link} · {PRINTER.serial}
            </small>
            <div className="s9-pop-rows">
              <span>
                <Bluetooth size={15} /> Bluetooth <em>Connected</em>
              </span>
              <span>
                <Usb size={15} /> USB cable (Web Serial) <em className="muted">Available</em>
              </span>
            </div>
            <button type="button" className="s9-btn s9-btn-soft" onClick={() => setOpen(false)}>
              Disconnect
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
