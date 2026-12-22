import { BarChart3, BatteryMedium, Bluetooth, ChevronDown, CloudCheck, LayoutDashboard, LayoutGrid, MessageSquareText, Plus, Printer, Receipt, Search, Settings, Users } from 'lucide-react';
import { AnimatePresence, MotionConfig, animate, motion, useReducedMotion } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

import type { StudioPage } from '../types';
import { BUSINESS, USER } from './data';

export const EASE = [0.22, 1, 0.36, 1] as const;

export const inr = (v: number, d = 0) => `₹${v.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
/** ₹7.30 L / ₹38.4k: short money for chart labels. */
export const short = (v: number) => (v >= 100000 ? `₹${(v / 100000).toFixed(2)} L` : v >= 1000 ? `₹${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k` : `₹${v}`);

/* ------------------------------------------------------------------ shell */

const NAV: { id: StudioPage | 'customers' | 'reports' | 'assistant'; label: string; icon: typeof Receipt }[] = [
  { id: 'home', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'bills', label: 'Bills', icon: Receipt },
  { id: 'create', label: 'Create', icon: LayoutGrid },
  { id: 'customers', label: 'Parties', icon: Users },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'assistant', label: 'Assistant', icon: MessageSquareText },
];

const isPage = (id: string): id is StudioPage => id === 'home' || id === 'bills' || id === 'create' || id === 'me';

export function Shell({ page, onNavigate, children, title, sub, actions }: { page: StudioPage; onNavigate: (p: StudioPage) => void; children: ReactNode; title: string; sub?: ReactNode; actions?: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <MotionConfig reducedMotion="user">
      <div className="st-s4">
        <aside className="s4-rail" aria-label="Studio">
          <button type="button" className="s4-logo" onClick={() => onNavigate('home')} aria-label="Seznik A4, dashboard">
            <img src="/favicon.svg" alt="" width={30} height={30} />
          </button>
          <nav className="s4-rail-nav">
            {NAV.map((n) => {
              const on = n.id === page;
              return (
                <button
                  key={n.id}
                  type="button"
                  className={`s4-rail-i${on ? ' is-on' : ''}${isPage(n.id) ? '' : ' is-soon'}`}
                  aria-current={on ? 'page' : undefined}
                  onClick={() => isPage(n.id) && onNavigate(n.id)}
                  title={isPage(n.id) ? n.label : `${n.label} · in the full app`}>
                  {on ? <motion.span layoutId="s4-rail-on" className="s4-rail-on" transition={{ type: 'spring', stiffness: 480, damping: 38 }} /> : null}
                  <n.icon size={20} strokeWidth={on ? 2.3 : 1.9} />
                  <span>{n.label}</span>
                </button>
              );
            })}
          </nav>
          <button type="button" className={`s4-rail-i s4-rail-me${page === 'me' ? ' is-on' : ''}`} onClick={() => onNavigate('me')} aria-current={page === 'me' ? 'page' : undefined}>
            {page === 'me' ? <motion.span layoutId="s4-rail-on" className="s4-rail-on" /> : null}
            <Settings size={20} />
            <span>Settings</span>
          </button>
          <button type="button" className="s4-rail-av" onClick={() => onNavigate('me')} aria-label="Your account">
            {USER.initials}
          </button>
        </aside>

        <div className="s4-body">
          <header className="s4-top">
            <button type="button" className="s4-biz" aria-label="Switch business">
              <span className="s4-biz-logo">ST</span>
              <span className="s4-biz-t">
                <b>
                  {BUSINESS.name} <ChevronDown size={14} />
                </b>
                <small>GSTIN {BUSINESS.gstin}</small>
              </span>
            </button>
            <button type="button" className="s4-search" onClick={() => onNavigate('create')}>
              <Search size={16} />
              <span>Search bills, parties, items or tools</span>
              <kbd>Ctrl K</kbd>
            </button>
            <div className="s4-top-r">
              <span className="s4-sync" title="All changes synced 2 min ago">
                <CloudCheck size={16} />
                <span>Synced</span>
              </span>
              <PrinterPill />
              <motion.button type="button" className="s4-newbill" whileTap={{ scale: 0.97 }} onClick={() => onNavigate('bills')}>
                <Plus size={17} strokeWidth={2.6} />
                <span>New bill</span>
              </motion.button>
            </div>
          </header>

          <motion.main className="s4-main" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }}>
            <div className="s4-pagehead">
              <div>
                <h1>{title}</h1>
                {sub ? <p>{sub}</p> : null}
              </div>
              {actions ? <div className="s4-pagehead-r">{actions}</div> : null}
            </div>
            {children}
          </motion.main>
        </div>

        <nav className="s4-tabs" aria-label="Studio tabs">
          {(
            [
              ['home', 'Dashboard', LayoutDashboard],
              ['bills', 'Bills', Receipt],
              ['new', 'New bill', Plus],
              ['create', 'Create', LayoutGrid],
              ['me', 'Settings', Settings],
            ] as const
          ).map(([id, label, Icon]) =>
            id === 'new' ? (
              <button key={id} type="button" className="s4-tab-new" onClick={() => onNavigate('bills')} aria-label="New bill">
                <Plus size={24} strokeWidth={2.6} />
              </button>
            ) : (
              <button key={id} type="button" className={`s4-tab${page === id ? ' is-on' : ''}`} aria-current={page === id ? 'page' : undefined} onClick={() => onNavigate(id)}>
                <Icon size={20} strokeWidth={page === id ? 2.3 : 1.9} />
                <span>{label}</span>
              </button>
            )
          )}
        </nav>
      </div>
    </MotionConfig>
  );
}

function PrinterPill() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  return (
    <div className="s4-pp-wrap" ref={ref}>
      <button type="button" className="s4-pp" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="s4-live" />
        <Printer size={16} />
        <b>A4 HD</b>
        <span className="s4-pp-meter" aria-label="Battery 82%">
          <BatteryMedium size={15} /> 82%
        </span>
        <span className="s4-pp-meter is-paper" aria-label="Paper about 60 sheets">
          <i>
            <i style={{ height: '34%' }} />
          </i>
          60
        </span>
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div className="s4-pop" role="dialog" aria-label="Printer" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}>
            <PrinterPanel compact />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/** Printer status, used in the top-bar popover and on the dashboard. */
export function PrinterPanel({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`s4-printer${compact ? ' is-compact' : ''}`}>
      <div className="s4-printer-h">
        <span className="s4-printer-ic">
          <Printer size={18} />
        </span>
        <div className="s4-grow">
          <b>Seznik A4 HD</b>
          <small>
            <Bluetooth size={12} /> Bluetooth · this browser
          </small>
        </div>
        <Status tone="good">Ready</Status>
      </div>
      <div className="s4-gauges">
        <Gauge label="Battery" value={82} display="82%" note="≈ 140 pages" />
        <Gauge label="Paper roll" value={34} display="≈ 60" note="sheets left" warn />
        <div className="s4-gauge-txt">
          <small>Printed today</small>
          <b>23</b>
          <small>pages · 9 bills</small>
        </div>
      </div>
      <dl className="s4-printer-dl">
        <div>
          <dt>Last print</dt>
          <dd>ST/26-27/148 · 12 min ago</dd>
        </div>
        <div>
          <dt>Print from anywhere</dt>
          <dd>On · jobs go to Rohit’s Pixel 8</dd>
        </div>
      </dl>
    </div>
  );
}

function Gauge({ label, value, display, note, warn }: { label: string; value: number; display: string; note: string; warn?: boolean }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <div className="s4-gauge">
      <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden>
        <circle cx="28" cy="28" r={r} fill="none" stroke="#e9ecf0" strokeWidth="5" />
        <motion.circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke={warn ? '#c77700' : '#0e8a63'}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={{ duration: 1, ease: EASE }}
          transform="rotate(-90 28 28)"
        />
      </svg>
      <div>
        <small>{label}</small>
        <b>{display}</b>
        <small>{note}</small>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- bits */

export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'muted';

export function Status({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`s4-st s4-st-${tone}`}>
      <i />
      {children}
    </span>
  );
}

export function Num({ value, format }: { value: number; format: (v: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef<number | null>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const from = prev.current ?? (reduce ? value : value * 0.6);
    prev.current = value;
    if (reduce || from === value) {
      el.textContent = format(value);
      return;
    }
    const c = animate(from, value, { duration: 0.7, ease: EASE, onUpdate: (v) => (el.textContent = format(v)) });
    return () => c.stop();
  }, [value, format, reduce]);
  return <span ref={ref}>{format(value)}</span>;
}

export function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.getBoundingClientRect().width);
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/** A small trend line with a soft area under it and a dot on the latest value. */
export function Sparkline({ data, w = 120, h = 40, color = '#0e8a63', id }: { data: number[]; w?: number; h?: number; color?: string; id: string }) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const x = (i: number) => 2 + (i / (data.length - 1)) * (w - 6);
  const y = (v: number) => h - 4 - ((v - min) / (max - min || 1)) * (h - 10);
  const line = data.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = `${line} L${x(data.length - 1)},${h} L${x(0)},${h} Z`;
  return (
    <svg className="s4-spark" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <defs>
        <linearGradient id={`s4g-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.18" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#s4g-${id})`} />
      <motion.path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, ease: EASE }} />
      <circle cx={x(data.length - 1)} cy={y(data[data.length - 1])} r="3.5" fill={color} stroke="#fff" strokeWidth="2" />
    </svg>
  );
}
