import { BatteryMedium, Bluetooth, Check, Cloud, CloudCheck, FileStack, Home, LayoutGrid, Plus, Printer, Receipt, RefreshCw, Search, Smartphone, User } from 'lucide-react';
import { AnimatePresence, MotionConfig, animate, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import type { StudioPage } from '../types';
import { SPACES, USER, spaceOf, type SpaceId, type ThumbKind } from './data';

export const EASE = [0.22, 1, 0.36, 1] as const;

/* ------------------------------------------------------------ space state */

const KEY = 'studioLab.s3.space';

/** The active space survives moving between the lab's screens (each screen mounts afresh). */
export function useSpace(force?: SpaceId): [SpaceId, (s: SpaceId) => void] {
  const [space, set] = useState<SpaceId>(() => {
    if (force) return force;
    try {
      const v = sessionStorage.getItem(KEY) as SpaceId | null;
      return v && SPACES.some((s) => s.id === v) ? v : 'business';
    } catch {
      return 'business';
    }
  });
  const setSpace = (s: SpaceId) => {
    set(s);
    try {
      sessionStorage.setItem(KEY, s);
    } catch {
      /* private mode */
    }
  };
  return [space, setSpace];
}

export function spaceVars(id: SpaceId): CSSProperties {
  const s = spaceOf(id);
  return { '--sp': s.c, '--sp-ink': s.ink, '--sp-soft': s.soft, '--sp-tint': s.tint, '--sp-line': s.line } as CSSProperties;
}

/* ------------------------------------------------------------------ shell */

const PAGES: { id: StudioPage; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'create', label: 'Create', icon: LayoutGrid },
  { id: 'bills', label: 'Bills', icon: Receipt },
  { id: 'me', label: 'Me', icon: User },
];

export function Shell({
  page,
  onNavigate,
  space,
  onSpace,
  children,
  onNew,
}: {
  page: StudioPage;
  onNavigate: (p: StudioPage) => void;
  space: SpaceId;
  onSpace: (s: SpaceId) => void;
  children: ReactNode;
  onNew?: () => void;
}) {
  const sp = spaceOf(space);
  const reduce = useReducedMotion();
  return (
    <MotionConfig reducedMotion="user">
      <div className="st-s3" style={spaceVars(space)} data-space={space}>
        <header className="s3-top">
          <div className="s3-top-row">
            <button type="button" className="s3-brand" onClick={() => onNavigate('home')} aria-label="Seznik A4 Studio, home">
              <img src="/favicon.svg" alt="" width={28} height={28} />
              <span>
                Seznik <b>A4</b>
              </span>
            </button>

            <nav className="s3-spaces" aria-label="Spaces">
              {SPACES.map((s) => {
                const on = s.id === space && page !== 'me';
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`s3-space${on ? ' is-on' : ''}`}
                    style={spaceVars(s.id)}
                    aria-pressed={on}
                    onClick={() => onSpace(s.id)}>
                    {on ? <motion.span layoutId="s3-space-pill" className="s3-space-pill" transition={{ type: 'spring', stiffness: 460, damping: 36 }} /> : null}
                    <i className="s3-dot" />
                    <span>{s.name}</span>
                  </button>
                );
              })}
            </nav>

            <div className="s3-top-right">
              <button type="button" className="s3-search" onClick={() => onNavigate('create')}>
                <Search size={16} />
                <span>Search tools</span>
                <kbd>Ctrl K</kbd>
              </button>
              <SyncChip />
              <PrinterChip />
              <button type="button" className={`s3-avatar${page === 'me' ? ' is-on' : ''}`} onClick={() => onNavigate('me')} aria-label="Your account">
                {USER.initials}
              </button>
            </div>
          </div>

          <div className="s3-sub">
            <nav className="s3-pages" aria-label="Studio">
              {PAGES.map((p) => {
                const on = p.id === page;
                return (
                  <button key={p.id} type="button" className={`s3-page${on ? ' is-on' : ''}`} aria-current={on ? 'page' : undefined} onClick={() => onNavigate(p.id)}>
                    <p.icon size={16} strokeWidth={on ? 2.4 : 2} />
                    {p.label}
                    {on ? <motion.span layoutId="s3-page-line" className="s3-page-line" initial={reduce ? false : { scaleX: 0.3, opacity: 0 }} animate={{ scaleX: 1, opacity: 1 }} transition={{ duration: 0.35, ease: EASE }} /> : null}
                  </button>
                );
              })}
            </nav>
            <div className="s3-sub-right">
              {page !== 'me' ? (
                <span className="s3-where">
                  <i className="s3-dot" />
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span key={space} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
                      {sp.blurb}
                    </motion.span>
                  </AnimatePresence>
                </span>
              ) : null}
              <motion.button type="button" className="s3-new" whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }} onClick={onNew ?? (() => onNavigate(space === 'business' ? 'bills' : 'create'))}>
                <Plus size={17} strokeWidth={2.6} />
                {page === 'me' ? 'New bill' : sp.newLabel}
              </motion.button>
            </div>
          </div>
        </header>

        <motion.main
          className="s3-main"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, ease: EASE }}>
          {children}
        </motion.main>

        <nav className="s3-bottom" aria-label="Studio tabs">
          {PAGES.map((p) => {
            const on = p.id === page;
            return (
              <button key={p.id} type="button" className={`s3-bt${on ? ' is-on' : ''}`} aria-current={on ? 'page' : undefined} onClick={() => onNavigate(p.id)}>
                {on ? <motion.span layoutId="s3-bt-pill" className="s3-bt-pill" /> : null}
                <p.icon size={21} strokeWidth={on ? 2.4 : 1.9} />
                <span>{p.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </MotionConfig>
  );
}

/* ---------------------------------------------------------------- popovers */

function usePop() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  return { open, setOpen, ref };
}

function Pop({ open, children, label }: { open: boolean; children: ReactNode; label: string }) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          role="dialog"
          aria-label={label}
          className="s3-pop"
          initial={{ opacity: 0, y: -6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.98 }}
          transition={{ duration: 0.18, ease: EASE }}>
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function PrinterChip() {
  const { open, setOpen, ref } = usePop();
  return (
    <div className="s3-chipwrap" ref={ref}>
      <button type="button" className="s3-chip is-ok" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="s3-pulse" />
        <Printer size={16} />
        <span className="s3-chip-t">A4 HD</span>
        <span className="s3-chip-sub">82%</span>
      </button>
      <Pop open={open} label="Printer">
        <div className="s3-pop-head">
          <span className="s3-pop-ic">
            <Printer size={18} />
          </span>
          <div>
            <b>Seznik A4 HD</b>
            <small>
              <Bluetooth size={12} /> Connected over Bluetooth
            </small>
          </div>
        </div>
        <dl className="s3-pop-dl">
          <div>
            <dt>Battery</dt>
            <dd>
              <BatteryMedium size={15} /> 82% · about 140 pages
            </dd>
          </div>
          <div>
            <dt>Paper</dt>
            <dd>A4 thermal · roll loaded</dd>
          </div>
          <div>
            <dt>Darkness</dt>
            <dd>7 of 15 · standard</dd>
          </div>
        </dl>
        <div className="s3-pop-actions">
          <button type="button" className="s3-btn s3-btn-soft">
            Test page
          </button>
          <button type="button" className="s3-btn s3-btn-ghost">
            Disconnect
          </button>
        </div>
      </Pop>
    </div>
  );
}

export function SyncChip() {
  const { open, setOpen, ref } = usePop();
  return (
    <div className="s3-chipwrap" ref={ref}>
      <button type="button" className="s3-chip" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Cloud sync: up to date">
        <CloudCheck size={16} />
        <span className="s3-chip-t">Synced</span>
      </button>
      <Pop open={open} label="Cloud sync">
        <div className="s3-pop-head">
          <span className="s3-pop-ic">
            <Cloud size={18} />
          </span>
          <div>
            <b>Everything is synced</b>
            <small>Last change 2 min ago · 3 devices</small>
          </div>
        </div>
        <ul className="s3-pop-list">
          <li>
            <Smartphone size={15} /> Rohit’s Pixel 8 <em>online</em>
          </li>
          <li>
            <FileStack size={15} /> 214 documents, 9 bills today
          </li>
        </ul>
        <div className="s3-pop-actions">
          <button type="button" className="s3-btn s3-btn-soft">
            <RefreshCw size={14} /> Sync now
          </button>
        </div>
      </Pop>
    </div>
  );
}

/* ---------------------------------------------------------------- bits */

export function Tone({ tone, children }: { tone: 'ok' | 'warn' | 'info' | 'muted'; children: ReactNode }) {
  return <span className={`s3-tone s3-tone-${tone}`}>{children}</span>;
}

/** A tiny A4 page drawn in CSS: thermal prints are black on white, so thumbs are too. */
export function Thumb({ kind, size = 'm' }: { kind: ThumbKind; size?: 's' | 'm' }) {
  return (
    <span className={`s3-thumb s3-thumb-${size} s3-th-${kind}`} aria-hidden>
      {kind === 'bill' ? (
        <>
          <i className="th-bar" />
          <i className="th-l w60" />
          <i className="th-l w40" />
          <i className="th-table" />
          <i className="th-l w30 r" />
          <i className="th-qr" />
        </>
      ) : kind === 'cards' ? (
        <i className="th-cards">{Array.from({ length: 10 }, (_, i) => <b key={i} />)}</i>
      ) : kind === 'tags' ? (
        <i className="th-tags">{Array.from({ length: 12 }, (_, i) => <b key={i} />)}</i>
      ) : kind === 'grid' ? (
        <i className="th-grid" />
      ) : kind === 'photo' ? (
        <i className="th-photos">{Array.from({ length: 8 }, (_, i) => <b key={i} />)}</i>
      ) : kind === 'trace' ? (
        <i className="th-trace">{['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ'].map((c) => <b key={c}>{c}</b>)}</i>
      ) : kind === 'maze' ? (
        <i className="th-maze" />
      ) : kind === 'cert' ? (
        <>
          <i className="th-frame" />
          <i className="th-big" />
          <i className="th-l w50 c" />
          <i className="th-l w30 c" />
        </>
      ) : (
        <>
          <i className="th-l w50 b" />
          <i className="th-l w30" />
          {Array.from({ length: kind === 'lines' ? 9 : 7 }, (_, i) => (
            <i key={i} className={`th-l ${i % 3 === 2 ? 'w60' : 'w90'}`} />
          ))}
        </>
      )}
    </span>
  );
}

/** A number that rolls to its new value (instant when reduced motion is on). */
export function Num({ value, format }: { value: number; format: (v: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce || prev.current === value) {
      el.textContent = format(value);
      prev.current = value;
      return;
    }
    const from = prev.current;
    prev.current = value;
    const c = animate(from, value, { duration: 0.55, ease: EASE, onUpdate: (v) => (el.textContent = format(v)) });
    return () => c.stop();
  }, [value, format, reduce]);
  return <span ref={ref}>{format(value)}</span>;
}

export const inr = (v: number, d = 2) => `₹${v.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d })}`;

export function Done() {
  return (
    <motion.span className="s3-done" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 22 }}>
      <Check size={14} strokeWidth={3} />
    </motion.span>
  );
}
