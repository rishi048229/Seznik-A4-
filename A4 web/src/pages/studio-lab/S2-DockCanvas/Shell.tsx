import { Check, Clock, Cloud, House, LayoutGrid, MessageSquareText, Printer, Receipt, RefreshCw, type LucideIcon } from 'lucide-react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'motion/react';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';

import type { StudioPage } from '../types';
import { USER } from './data';
import { EASE, S2Context, SPRING, type S2Api } from './ui';

const CRUMB: Record<StudioPage, string> = { home: 'Home', create: 'Create', bills: 'Bills', me: 'You' };

type DockEntry = { id: string; label: string; icon?: LucideIcon; page?: StudioPage; badge?: string; green?: boolean; hideM?: boolean; avatar?: boolean };

const DOCK: (DockEntry | 'sep')[] = [
  { id: 'home', label: 'Home', icon: House, page: 'home' },
  { id: 'create', label: 'Create', icon: LayoutGrid, page: 'create' },
  { id: 'bills', label: 'Bills', icon: Receipt, page: 'bills', badge: '4' },
  { id: 'assistant', label: 'Assistant', icon: MessageSquareText },
  { id: 'jobs', label: 'Print jobs', icon: Clock, badge: '1', green: true, hideM: true },
  'sep',
  { id: 'printer', label: 'A4 Lite · connected', icon: Printer, hideM: true },
  { id: 'me', label: 'You', page: 'me', avatar: true },
];

function DockIcon({ entry, mouseX, active, onClick }: { entry: DockEntry; mouseX: MotionValue<number>; active: boolean; onClick: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();
  const [hover, setHover] = useState(false);
  const dist = useTransform(mouseX, (x) => {
    const b = ref.current?.getBoundingClientRect();
    return b ? x - b.left - b.width / 2 : Infinity;
  });
  const target = useTransform(dist, [-150, 0, 150], [50, reduce ? 50 : 70, 50]);
  const size = useSpring(target, { mass: 0.12, stiffness: 190, damping: 14 });
  const Icon = entry.icon;
  return (
    <div className={`s2-dock-item${entry.hideM ? ' s2-dock-hide-m' : ''}`}>
      <AnimatePresence>
        {hover ? (
          <motion.span className="s2-dock-tip" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 2 }} transition={{ duration: 0.14 }}>
            {entry.label}
          </motion.span>
        ) : null}
      </AnimatePresence>
      <motion.button
        ref={ref}
        type="button"
        className={`s2-dock-btn${active ? ' is-on' : ''}${entry.avatar ? ' is-avatar' : ''}`}
        style={{ width: size, height: size }}
        whileTap={{ scale: 0.9 }}
        onClick={onClick}
        onHoverStart={() => setHover(true)}
        onHoverEnd={() => setHover(false)}
        aria-label={entry.label}
        aria-current={active ? 'page' : undefined}>
        {entry.avatar ? USER.initials : Icon ? <Icon size={22} strokeWidth={active ? 2.2 : 1.9} /> : null}
      </motion.button>
      {entry.badge ? <span className={`s2-dock-badge${entry.green ? ' is-green' : ''}`}>{entry.badge}</span> : null}
      {active ? <motion.span layoutId="s2-dock-dot" className="s2-dock-dot" transition={SPRING} /> : null}
    </div>
  );
}

export function Shell({ page, onNavigate, children, canvas }: { page: StudioPage; onNavigate: (p: StudioPage) => void; children: ReactNode; canvas?: boolean }) {
  const mouseX = useMotionValue(Infinity);
  const [target, setTarget] = useState<StudioPage>(page);
  const [leaving, setLeaving] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ id: number; text: string } | null>(null);
  const [syncing, setSyncing] = useState(false);
  const timer = useRef(0);

  const go = useCallback(
    (p: StudioPage) => {
      if (p === page) return;
      setTarget(p);
      setLeaving(true);
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.setTimeout(() => onNavigate(p), reduce ? 0 : 200);
    },
    [page, onNavigate],
  );
  const toast = useCallback((text: string) => {
    window.clearTimeout(timer.current);
    setToastMsg({ id: Date.now(), text });
    timer.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);
  const touch = useCallback(() => {
    setSyncing(true);
    window.setTimeout(() => setSyncing(false), 1500);
  }, []);
  const api: S2Api = useMemo(() => ({ go, toast, touch }), [go, toast, touch]);
  const current = leaving ? target : page;

  return (
    <S2Context.Provider value={api}>
      <div className="s2-float-tl">
        <button type="button" className="s2-glass s2-brand" onClick={() => go('home')} style={{ borderRadius: 22 }}>
          <img src="/favicon.svg" alt="" />
          <span>Seznik A4</span>
          <span className="s2-crumb">/ {CRUMB[page]}</span>
        </button>
      </div>
      <div className="s2-float-tr">
        <span className={`s2-glass s2-pill${syncing ? '' : ' is-ok'}`} style={{ borderRadius: 20 }} title="Synced with Pixel 8 and iPad, 2 min ago">
          {syncing ? <RefreshCw size={15} className="s2-spin" /> : <Cloud size={16} />}
          <span className="s2-pill-text">{syncing ? 'Syncing…' : 'Synced'}</span>
        </span>
        <button type="button" className="s2-glass s2-pill" style={{ borderRadius: 20 }} onClick={() => toast('A4 Lite · Bluetooth · battery 64% · paper loaded')}>
          <span className="s2-live" />
          <img className="s2-pill-img" src="/printers/a4-lite.webp" alt="" />
          <span className="s2-pill-text">
            <b>A4 Lite</b> · 64%
          </span>
        </button>
        <button type="button" className="s2-avatar" onClick={() => go('me')} aria-label="Your account">
          {USER.initials}
        </button>
      </div>

      <motion.main
        className={`s2-page${canvas ? ' is-canvas' : ''}`}
        initial={{ opacity: 0, y: 14, scale: 0.995 }}
        animate={leaving ? { opacity: 0, y: -10, scale: 0.995 } : { opacity: 1, y: 0, scale: 1 }}
        transition={leaving ? { duration: 0.18, ease: EASE } : SPRING}>
        {children}
      </motion.main>

      <div className="s2-dock-wrap">
        <nav className="s2-glass s2-dock" aria-label="Studio" onMouseMove={(e) => mouseX.set(e.clientX)} onMouseLeave={() => mouseX.set(Infinity)}>
          {DOCK.map((entry, i) =>
            entry === 'sep' ? (
              <span key={`sep${i}`} className="s2-dock-sep" />
            ) : (
              <DockIcon
                key={entry.id}
                entry={entry}
                mouseX={mouseX}
                active={entry.page === current}
                onClick={() => (entry.page ? go(entry.page) : toast(entry.id === 'assistant' ? 'Assistant opens as a panel here' : entry.id === 'jobs' ? '1 job printing on A4 Lite' : 'A4 Lite is connected and ready'))}
              />
            ),
          )}
        </nav>
      </div>

      <AnimatePresence>
        {toastMsg ? (
          <motion.div key={toastMsg.id} className="s2-toast" role="status" initial={{ opacity: 0, y: 14, x: '-50%', scale: 0.96 }} animate={{ opacity: 1, y: 0, x: '-50%', scale: 1 }} exit={{ opacity: 0, y: 8, x: '-50%' }} transition={SPRING}>
            <Check size={16} /> {toastMsg.text}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </S2Context.Provider>
  );
}
