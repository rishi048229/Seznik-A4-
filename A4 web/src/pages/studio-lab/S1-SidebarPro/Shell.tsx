import {
  Bot,
  Check,
  ChevronRight,
  ChevronsUpDown,
  Clock,
  Cloud,
  CornerDownLeft,
  House,
  LayoutGrid,
  Menu,
  MessageSquareText,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  User,
  type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { billTotals } from '@/lib/bills/gst';

import type { StudioPage } from '../types';
import { BILLS, GROUPS, PINNED, PROFILE, TOOLS, USER, toolByKey } from './data';
import { EASE, Kbd, S1Context, inr, type S1Api } from './ui';

const PAGE_LABEL: Record<StudioPage, string> = { home: 'Home', create: 'Create', bills: 'Bills', me: 'Settings' };

type NavItem = { id: string; label: string; icon: LucideIcon; page?: StudioPage; keys?: string; badge?: string; live?: boolean };

const MAIN_NAV: NavItem[] = [
  { id: 'home', label: 'Home', icon: House, page: 'home', keys: 'G H' },
  { id: 'create', label: 'Create', icon: LayoutGrid, page: 'create', keys: 'G C' },
  { id: 'bills', label: 'Bills', icon: Receipt, page: 'bills', keys: 'G B', badge: '4' },
  { id: 'jobs', label: 'Print jobs', icon: Clock, badge: '1', live: true },
  { id: 'assistant', label: 'Assistant', icon: MessageSquareText },
];

/* ---------------------------------------------------------------- palette */

type Cmd = { id: string; group: string; label: string; hint?: string; icon: LucideIcon; keys?: string[]; amount?: number; run: () => void };

function Palette({ open, onClose, commands }: { open: boolean; onClose: () => void; commands: Cmd[] }) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setIndex(0);
    }
  }, [open]);

  const q = query.trim().toLowerCase();
  const shown = useMemo(() => {
    if (!q) {
      const take: Record<string, number> = { Actions: 5, 'Go to': 4, 'Recent bills': 4 };
      const count: Record<string, number> = {};
      return commands.filter((c) => {
        count[c.group] = (count[c.group] ?? 0) + 1;
        return count[c.group] <= (take[c.group] ?? 0);
      });
    }
    const words = q.split(/\s+/);
    return commands.filter((c) => words.every((w) => `${c.label} ${c.hint ?? ''} ${c.group}`.toLowerCase().includes(w))).slice(0, 40);
  }, [q, commands]);

  useEffect(() => setIndex(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-i="${index}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [index]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndex((i) => Math.min(shown.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const c = shown[index];
      if (c) {
        onClose();
        c.run();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  let lastGroup = '';
  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.div key="scrim" className="s1-pal-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }} onClick={onClose} />
          <motion.div
            key="pal"
            className="s1-pal"
            role="dialog"
            aria-modal="true"
            aria-label="Command menu"
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -4 }}
            transition={{ duration: 0.18, ease: EASE }}>
            <div className="s1-pal-in">
              <Search size={17} />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onKey}
                placeholder="Search tools, bills, customers and actions…"
                aria-label="Search commands"
                role="combobox"
                aria-expanded="true"
                aria-controls="s1-pal-list"
                aria-activedescendant={shown[index] ? `s1-cmd-${shown[index].id}` : undefined}
              />
              <Kbd>Esc</Kbd>
            </div>
            <div className="s1-pal-list" id="s1-pal-list" role="listbox" ref={listRef}>
              {shown.length === 0 ? (
                <div className="s1-pal-none">
                  <b>Nothing found for “{query}”</b>
                  Press Enter on “Ask Assistant” in Actions, or try a customer’s name.
                </div>
              ) : null}
              {shown.map((c, i) => {
                const head = c.group !== lastGroup ? (lastGroup = c.group) : null;
                return (
                  <div key={c.id}>
                    {head ? <div className="s1-pal-group">{head}</div> : null}
                    <button
                      type="button"
                      id={`s1-cmd-${c.id}`}
                      role="option"
                      aria-selected={i === index}
                      data-i={i}
                      className={`s1-pal-item${i === index ? ' is-on' : ''}`}
                      onMouseMove={() => setIndex(i)}
                      onClick={() => {
                        onClose();
                        c.run();
                      }}>
                      <span className="s1-pal-ic">
                        <c.icon size={13} />
                      </span>
                      <b>{c.label}</b>
                      {c.hint ? <small>{c.hint}</small> : <small />}
                      {c.amount != null ? <span className="s1-amt">{inr(c.amount)}</span> : null}
                      {c.keys ? (
                        <span className="s1-pal-keys">
                          {c.keys.map((k) => (
                            <Kbd key={k}>{k}</Kbd>
                          ))}
                        </span>
                      ) : null}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="s1-pal-foot">
              <span>
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd> to move
              </span>
              <span>
                <Kbd>
                  <CornerDownLeft size={10} />
                </Kbd>{' '}
                to open
              </span>
              <span className="s1-right">
                <Kbd>G</Kbd> then <Kbd>H</Kbd> <Kbd>C</Kbd> <Kbd>B</Kbd> <Kbd>M</Kbd> to jump
              </span>
            </div>
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ shell */

export function Shell({
  page,
  onNavigate,
  children,
  flush,
  theme,
  onTheme,
}: {
  page: StudioPage;
  onNavigate: (p: StudioPage) => void;
  children: ReactNode;
  flush?: boolean;
  theme: 'light' | 'dark';
  onTheme: () => void;
}) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('s1.collapsed') === '1');
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const [printerOpen, setPrinterOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ id: number; text: string } | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [target, setTarget] = useState<StudioPage>(page);
  const [leaving, setLeaving] = useState(false);
  const toastTimer = useRef<number>(0);

  useEffect(() => localStorage.setItem('s1.collapsed', collapsed ? '1' : '0'), [collapsed]);

  const go = useCallback(
    (p: StudioPage) => {
      setDrawer(false);
      if (p === page) return;
      setTarget(p);
      setLeaving(true);
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.setTimeout(() => onNavigate(p), reduce ? 0 : 120);
    },
    [page, onNavigate],
  );
  const toast = useCallback((text: string) => {
    window.clearTimeout(toastTimer.current);
    setToastMsg({ id: Date.now(), text });
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);
  const touch = useCallback(() => {
    setSyncing(true);
    window.setTimeout(() => setSyncing(false), 1400);
  }, []);

  const api: S1Api = useMemo(() => ({ go, openPalette: () => setPalette(true), toast, syncing, touch }), [go, toast, syncing, touch]);

  const commands = useMemo<Cmd[]>(() => {
    const list: Cmd[] = [
      { id: 'a-inv', group: 'Actions', label: 'New tax invoice', hint: 'GHS/25-26/144', icon: Receipt, keys: ['N'], run: () => go('bills') },
      { id: 'a-ask', group: 'Actions', label: 'Ask Assistant', hint: 'Make a bill by chatting', icon: MessageSquareText, keys: ['A'], run: () => toast('Assistant opened') },
      { id: 'a-pdf', group: 'Actions', label: 'Print a PDF or photo', hint: 'From this computer', icon: Printer, keys: ['P'], run: () => go('create') },
      { id: 'a-est', group: 'Actions', label: 'New estimate', hint: 'EST/25-26/032', icon: Receipt, run: () => go('bills') },
      { id: 'a-side', group: 'Actions', label: collapsed ? 'Expand sidebar' : 'Collapse sidebar', icon: collapsed ? PanelLeftOpen : PanelLeftClose, keys: ['['], run: () => setCollapsed((c) => !c) },
      { id: 'a-theme', group: 'Actions', label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', icon: Moon, run: onTheme },
      { id: 'a-prn', group: 'Actions', label: 'Print a test page', hint: 'Seznik A4 HD', icon: Printer, run: () => toast('Test page sent to A4 HD') },
      { id: 'g-home', group: 'Go to', label: 'Home', icon: House, keys: ['G', 'H'], run: () => go('home') },
      { id: 'g-create', group: 'Go to', label: 'Create', hint: `${TOOLS.length} tools`, icon: LayoutGrid, keys: ['G', 'C'], run: () => go('create') },
      { id: 'g-bills', group: 'Go to', label: 'Bills', hint: '4 unpaid', icon: Receipt, keys: ['G', 'B'], run: () => go('bills') },
      { id: 'g-me', group: 'Go to', label: 'Settings', hint: 'Profile, plan, devices, printer', icon: User, keys: ['G', 'M'], run: () => go('me') },
      ...BILLS.map((b) => ({
        id: `b-${b.id}`,
        group: 'Recent bills',
        label: b.customer.name,
        hint: b.number,
        icon: Receipt,
        amount: billTotals(b, PROFILE.state).total,
        run: () => go('bills'),
      })),
      ...TOOLS.map((t) => ({ id: `t-${t.key}`, group: 'Tools', label: t.label, hint: t.hint, icon: t.icon, run: () => (t.target ? go(t.target) : go('create')) })),
    ];
    return list;
  }, [go, toast, collapsed, theme, onTheme]);

  // Global keys: Ctrl/⌘ K, [, N, and G-then-letter jumps.
  useEffect(() => {
    let gAt = 0;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((o) => !o);
        return;
      }
      const el = e.target as HTMLElement;
      if (el?.closest?.('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey || palette) return;
      const k = e.key.toLowerCase();
      if (Date.now() - gAt < 900) {
        const to = ({ h: 'home', c: 'create', b: 'bills', m: 'me' } as Record<string, StudioPage>)[k];
        gAt = 0;
        if (to) {
          e.preventDefault();
          go(to);
        }
        return;
      }
      if (k === 'g') gAt = Date.now();
      else if (k === '[') setCollapsed((c) => !c);
      else if (k === 'n') go('bills');
      else if (k === 'p') go('create');
      else if (k === '/' && page !== 'create') {
        e.preventDefault();
        setPalette(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, page, palette]);

  const navActive = leaving ? target : page;

  const navButton = (item: NavItem) => {
    const active = item.page === navActive;
    return (
      <button
        key={item.id}
        type="button"
        className={`s1-nav-item${active ? ' is-active' : ''}`}
        aria-current={active ? 'page' : undefined}
        data-tip={item.label}
        onClick={() => (item.page ? go(item.page) : toast(`${item.label} opens here in the real studio`))}>
        {active ? <motion.span layoutId="s1-nav-bubble" className="s1-nav-bubble" transition={{ type: 'spring', stiffness: 520, damping: 40 }} /> : null}
        <item.icon size={16} strokeWidth={active ? 2.2 : 1.9} />
        <span className="s1-nav-label">{item.label}</span>
        {item.keys ? <Kbd>{item.keys}</Kbd> : null}
        {item.badge ? <em className={item.live ? 'is-live' : undefined}>{item.badge}</em> : null}
      </button>
    );
  };

  return (
    <S1Context.Provider value={api}>
      <div className="s1-app">
        <AnimatePresence>{drawer ? <motion.div className="s1-drawer-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} /> : null}</AnimatePresence>

        <aside className={`s1-side${collapsed ? ' is-collapsed' : ''}${drawer ? ' is-open' : ''}`} aria-label="Studio navigation">
          <button type="button" className="s1-ws" data-tip={PROFILE.name}>
            <img src="/favicon.svg" alt="" />
            <span className="s1-ws-text">
              <b>Gupta Hardware</b>
              <small>Seznik A4 Studio · Plus</small>
            </span>
            <ChevronsUpDown size={14} />
          </button>
          <button type="button" className="s1-side-new" onClick={() => setPalette(true)} data-tip="Search or run a command">
            <Search size={15} />
            <span>Jump to…</span>
            <Kbd>Ctrl K</Kbd>
          </button>

          <div className="s1-side-scroll">
            <nav className="s1-nav">
              {MAIN_NAV.map(navButton)}
            </nav>

            <div className="s1-sec">
              <div className="s1-sec-title">
                <span>Pinned</span>
                <button type="button" className="s1-icon-btn" style={{ width: 20, height: 20 }} aria-label="Pin a tool" onClick={() => go('create')}>
                  <Plus size={13} />
                </button>
              </div>
              <div className="s1-nav">
                {PINNED.map((key) => {
                  const t = toolByKey(key);
                  const hue = GROUPS.find((g) => g.id === t.group)!.hue;
                  return (
                    <button key={key} type="button" className="s1-nav-item" data-tip={t.label} onClick={() => go(t.target ?? 'create')}>
                      <t.icon size={16} strokeWidth={1.9} style={{ color: hue }} />
                      <span className="s1-nav-label">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="s1-sec">
              <div className="s1-sec-title">
                <span>Spaces</span>
              </div>
              <div className="s1-nav">
                {GROUPS.slice(0, 5).map((g) => (
                  <button key={g.id} type="button" className="s1-nav-item" data-tip={g.label} onClick={() => go('create')}>
                    <span className="s1-dot" style={{ background: g.hue }} />
                    <span className="s1-nav-label">{g.label}</span>
                    <em>{TOOLS.filter((t) => t.group === g.id).length}</em>
                  </button>
                ))}
              </div>
            </div>

            <div className="s1-sec">
              <div className="s1-sec-title">
                <span>Connected</span>
              </div>
              <div className="s1-nav">
                <button type="button" className="s1-nav-item" data-tip="Connected AIs" onClick={() => go('me')}>
                  <Bot size={16} strokeWidth={1.9} />
                  <span className="s1-nav-label">Connected AIs</span>
                  <em>2</em>
                </button>
              </div>
            </div>
          </div>

          <div className="s1-side-foot">
            <button type="button" className="s1-mini-printer" onClick={() => setPrinterOpen((o) => !o)} data-tip="A4 HD · connected">
              <span className="s1-live" />
              <b>Seznik A4 HD</b>
              <span className="s1-bat">82%</span>
              <small>Bluetooth · ready · 1 job printing</small>
            </button>
            <div className="s1-mini-store">
              <div>
                <span>
                  <b>1.42 GB</b> of 10 GB
                </span>
                <span>Plus</span>
              </div>
              <div className="s1-meter">
                <span className="s1-meter-part p0" style={{ width: '14.2%' }} />
              </div>
            </div>
            <div className="s1-side-me">
              <button type="button" className={`s1-nav-item${navActive === 'me' ? ' is-active' : ''}`} data-tip="Settings" onClick={() => go('me')}>
                {navActive === 'me' ? <motion.span layoutId="s1-nav-bubble" className="s1-nav-bubble" /> : null}
                <span className="s1-avatar" style={{ position: 'relative', zIndex: 1 }}>
                  {USER.initials}
                </span>
                <span className="s1-nav-label">{USER.name}</span>
              </button>
              <button type="button" className="s1-collapse" onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title="Toggle sidebar  [">
                {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
              </button>
            </div>
          </div>
        </aside>

        <div className="s1-main">
          <header className="s1-top">
            <button type="button" className="s1-icon-btn s1-burger" aria-label="Open menu" onClick={() => setDrawer(true)}>
              <Menu size={18} />
            </button>
            <span className="s1-top-brand">
              <img src="/favicon.svg" alt="" /> {PAGE_LABEL[page]}
            </span>
            <nav className="s1-crumbs" aria-label="Breadcrumb">
              <span>Studio</span>
              <ChevronRight size={13} />
              <b>{PAGE_LABEL[page]}</b>
              {page === 'bills' ? (
                <>
                  <ChevronRight size={13} />
                  <span>GHS/25-26/143</span>
                </>
              ) : null}
            </nav>
            <button type="button" className="s1-search" onClick={() => setPalette(true)}>
              <Search size={15} />
              <span>Search tools, bills, customers…</span>
              <Kbd>Ctrl K</Kbd>
            </button>
            <div className="s1-top-right">
              <button type="button" className="s1-icon-btn s1-search-icon" aria-label="Search" onClick={() => setPalette(true)}>
                <Search size={17} />
              </button>
              <span className={`s1-chip${syncing ? '' : ' is-ok'}`} title="Last synced 2 min ago · Pixel 8, iPad">
                {syncing ? <RefreshCw size={13} className="s1-spin" /> : <Cloud size={14} />}
                <span className="s1-chip-text">{syncing ? 'Syncing…' : 'Synced'}</span>
              </span>
              <div style={{ position: 'relative' }}>
                <button type="button" className="s1-chip" onClick={() => setPrinterOpen((o) => !o)} aria-expanded={printerOpen} aria-haspopup="dialog">
                  <span className="s1-live" />
                  <span className="s1-chip-text">
                    <b>A4 HD</b>
                  </span>
                  <span className="s1-sep" />
                  <span className="s1-chip-text s1-num">82%</span>
                </button>
                <AnimatePresence>
                  {printerOpen ? (
                    <motion.div className="s1-pop" role="dialog" aria-label="Printer" initial={{ opacity: 0, y: -4, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}>
                      <div className="s1-pop-head">
                        <img src="/printers/a4-hd.webp" alt="" />
                        <div>
                          <b>Seznik A4 HD</b>
                          <span className="s1-muted">Bluetooth · firmware 2.4.1</span>
                        </div>
                      </div>
                      <div className="s1-pop-grid">
                        <div>
                          <small>Battery</small>
                          <b>82%</b>
                        </div>
                        <div>
                          <small>Paper</small>
                          <b>Loaded</b>
                        </div>
                        <div>
                          <small>Queue</small>
                          <b>1 job</b>
                        </div>
                      </div>
                      <div className="s1-pop-actions">
                        <button type="button" className="s1-btn is-sm" style={{ flex: 1 }} onClick={() => toast('Test page sent')}>
                          Test page
                        </button>
                        <button type="button" className="s1-btn is-sm" style={{ flex: 1 }} onClick={() => go('me')}>
                          Printer settings
                        </button>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
              <button type="button" className="s1-btn is-primary is-sm s1-hide-m" onClick={() => go('bills')}>
                <Plus size={14} /> New bill
              </button>
            </div>
          </header>

          <motion.main
            className={`s1-content${flush ? ' is-flush' : ''}`}
            initial={{ opacity: 0, y: 6 }}
            animate={leaving ? { opacity: 0, y: -4 } : { opacity: 1, y: 0 }}
            transition={{ duration: leaving ? 0.12 : 0.28, ease: EASE }}
            onClick={() => printerOpen && setPrinterOpen(false)}>
            {children}
          </motion.main>
        </div>

        <nav className="s1-tabbar" aria-label="Studio">
          {(
            [
              { id: 'home', label: 'Home', icon: House },
              { id: 'create', label: 'Create', icon: LayoutGrid },
              { id: 'new', label: 'New', icon: Plus },
              { id: 'bills', label: 'Bills', icon: Receipt },
              { id: 'me', label: 'Me', icon: User },
            ] as const
          ).map((t) =>
            t.id === 'new' ? (
              <button key={t.id} type="button" className="s1-tab-new" onClick={() => setPalette(true)} aria-label="New or search">
                <span>
                  <Plus size={18} />
                </span>
              </button>
            ) : (
              <button key={t.id} type="button" aria-current={navActive === t.id ? 'page' : undefined} onClick={() => go(t.id)}>
                <t.icon size={19} strokeWidth={navActive === t.id ? 2.2 : 1.8} />
                {t.label}
              </button>
            ),
          )}
        </nav>

        <Palette open={palette} onClose={() => setPalette(false)} commands={commands} />

        <AnimatePresence>
          {toastMsg ? (
            <motion.div key={toastMsg.id} className="s1-toast" role="status" initial={{ opacity: 0, y: 10, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 6, x: '-50%' }} transition={{ duration: 0.2, ease: EASE }}>
              <Check size={15} /> {toastMsg.text}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </S1Context.Provider>
  );
}
