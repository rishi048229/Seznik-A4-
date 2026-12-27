/** Status bar, the desk bar (bottom navigation), the printer slot and small shared bits. */
import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactNode } from 'react';

import type { AppPage } from '../types';
import { BatteryIcon, CabinetIcon, InboxIcon, MeIcon, PlusIcon, PrinterIcon, StackIcon, type PrinterState } from './icons';

export function StatusBar() {
  return (
    <div className="a3-status" aria-hidden>
      <span className="a3-status-time">10:42</span>
      <span className="a3-status-r">
        <svg width="18" height="12" viewBox="0 0 18 12">
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={i * 4.6} y={9 - i * 3} width="3.2" height={3 + i * 3} rx="1" fill="#1c2420" />
          ))}
        </svg>
        <svg width="16" height="12" viewBox="0 0 16 12">
          <path d="M8 11.5l2.6-3.2a4 4 0 0 0-5.2 0zM2.3 5.6a8.4 8.4 0 0 1 11.4 0l-1.5 1.8a6 6 0 0 0-8.4 0zM0 2.9a12 12 0 0 1 16 0l-1.4 1.7a9.6 9.6 0 0 0-13.2 0z" fill="#1c2420" />
        </svg>
        <span className="a3-status-bat">
          <i style={{ width: '78%' }} />
        </span>
      </span>
    </div>
  );
}

export function HomeIndicator() {
  return <div className="a3-homeind" aria-hidden />;
}

const DRAWER_FLAG = 'a3.openDrawer';
export const wantsDrawer = () => sessionStorage.getItem(DRAWER_FLAG) === '1';
export const clearDrawerFlag = () => sessionStorage.removeItem(DRAWER_FLAG);

/** Bottom navigation: Stack, Cabinet, (+ paper drawer), Printer, Me. */
export function DeskBar({ page, nav, onPlus, plusOpen }: { page: AppPage; nav: (p: AppPage) => void; onPlus?: () => void; plusOpen?: boolean }) {
  const [hot, setHot] = useState<string | null>(null);
  const items: { id: AppPage; label: string; icon: (a: boolean) => ReactNode }[] = [
    { id: 'home', label: 'Stack', icon: (a) => <StackIcon size={30} active={a} /> },
    { id: 'create', label: 'Cabinet', icon: (a) => <CabinetIcon size={30} active={a} /> },
    { id: 'print', label: 'Printer', icon: (a) => <PrinterIcon size={30} state={a ? 'printing' : 'idle'} /> },
    { id: 'me', label: 'Me', icon: () => <MeIcon size={30} /> },
  ];
  const btn = (it: (typeof items)[number]) => {
    const on = page === it.id || page === 'tool' && it.id === 'home';
    return (
      <motion.button
        key={it.id}
        className={`a3-desk-btn${on ? ' on' : ''}`}
        onClick={() => nav(it.id)}
        whileTap={{ scale: 0.88 }}
        onHoverStart={() => setHot(it.id)}
        onHoverEnd={() => setHot(null)}
        aria-current={on ? 'page' : undefined}
      >
        {on && <motion.span layoutId="a3-desk-tab" className="a3-desk-tab" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
        <span className="a3-desk-ic">{it.icon(hot === it.id)}</span>
        <span className="a3-desk-l">{it.label}</span>
      </motion.button>
    );
  };
  return (
    <nav className="a3-desk" aria-label="Main">
      {btn(items[0])}
      {btn(items[1])}
      <motion.button
        className="a3-desk-plus"
        aria-label="New page from the paper drawer"
        whileTap={{ scale: 0.9, y: 2 }}
        onClick={() => {
          if (onPlus) onPlus();
          else {
            sessionStorage.setItem(DRAWER_FLAG, '1');
            nav('home');
          }
        }}
      >
        <PlusIcon size={34} active={plusOpen} />
      </motion.button>
      {btn(items[2])}
      {btn(items[3])}
    </nav>
  );
}

export type SlotMode =
  | { mode: 'ready' }
  | { mode: 'printing'; title: string }
  | { mode: 'done'; title: string }
  | { mode: 'arrived'; title: string; from: string };

/** The printer's paper slot at the top of the screen. Pages are flicked up into it. */
export function PrinterSlot({ slot, pct, glow, onOpen }: { slot: SlotMode; pct: number; glow: number; onOpen: () => void }) {
  const pstate: PrinterState = slot.mode === 'printing' ? 'printing' : slot.mode === 'done' ? 'done' : 'idle';
  let text: ReactNode;
  if (slot.mode === 'printing') text = <><b>Printing</b> {slot.title} · {Math.round(pct)}%</>;
  else if (slot.mode === 'done') text = <><b>Printed</b> on A4 HD at 10:43</>;
  else if (slot.mode === 'arrived') text = <><b>From {slot.from}:</b> {slot.title}</>;
  else text = glow > 0.15 ? <b>Let go to print</b> : <><b>A4 HD</b> · ready · paper in</>;
  return (
    <motion.button className={`a3-slot m-${slot.mode}`} onClick={onOpen} whileTap={{ scale: 0.98 }} aria-label="Printer: open print screen">
      <span className="a3-slot-ic">{slot.mode === 'arrived' ? <InboxIcon size={34} active count={1} /> : <PrinterIcon size={34} state={pstate} />}</span>
      <span className="a3-slot-txt">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={slot.mode + (glow > 0.15 ? 'g' : '')} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }}>
            {text}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="a3-slot-bat">
        <BatteryIcon size={30} level={slot.mode === 'done' ? 81 : 82} />
        <small>82%</small>
      </span>
      <span className="a3-slot-mouth">
        <motion.i className="a3-slot-glow" animate={{ opacity: Math.min(1, glow * 1.4) }} />
        {slot.mode === 'printing' && <motion.i className="a3-slot-bar" style={{ width: `${pct}%` }} />}
      </span>
    </motion.button>
  );
}

export function TopBar({ title, sub, onBack, right }: { title: string; sub?: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="a3-top">
      {onBack && (
        <motion.button className="a3-back" onClick={onBack} whileTap={{ scale: 0.88 }} aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 24 24">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="#1c2420" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </motion.button>
      )}
      <div className="a3-top-t">
        {sub && <small>{sub}</small>}
        <h1>{title}</h1>
      </div>
      {right}
    </header>
  );
}
