import { ArrowUpRight, Menu, Moon, PanelLeftClose, PanelLeftOpen, Pin, Plus, Sun, X } from 'lucide-react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';

import { LiveCreate, LivePrinter, liveIconFor, type LiveIcon } from '~/components/icons/live';
import { EASE } from '~/components/motion';
import { CreateSheet } from '~/components/studio/CreateSheet';
import { PrinterChip, printerIconState } from '~/components/studio/PrinterChip';
import { SyncChip, SyncWatcher } from '~/components/studio/SyncChip';
import { priceCart, useCart } from '~/lib/cart';
import { usePrinter } from '~/lib/printer';
import { toggleTheme, useScheme } from '~/lib/theme';
import { isToolPath, setSideMode, studioCatalog, togglePin, usePins, useSideMode } from '~/studio/catalog';
import { STUDIO_TABS } from '~/studio/data';
import '~/studio/studio.css';
import './shell.css';

/**
 * The Studio frame ("Dock & Canvas"): a floating glass sidebar on the left (sections, pinned tools, printer and
 * sync status) that folds to a slim rail and remembers it, and a floating dock at the bottom for quick
 * switching. On phones the sidebar is a drawer behind the menu button and the dock is the tab bar.
 * The dock never sits over a tool's editor: on desktop it only stays up on browsing pages; on tool pages it
 * hides and peeks up when the pointer reaches the bottom edge (or a key focuses it).
 */
export function StudioShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const [createOpen, setCreateOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const stored = useSideMode();
  // Full-window pages (the assistant) start with the slim rail; opening it there is not remembered.
  const fill = FILL_PATHS.includes(pathname);
  const [fillOpen, setFillOpen] = useState(false);
  const rail = fill ? !fillOpen : stored === 'rail';
  const dock: DockMode = fill ? 'none' : DOCK_PAGES.includes(pathname) ? 'show' : 'peek';

  const closeCreate = useCallback(() => setCreateOpen(false), []);
  const toggleCreate = useCallback(() => setCreateOpen((open) => !open), []);
  const toggleRail = useCallback(() => {
    if (fill) setFillOpen((open) => !open);
    else setSideMode(rail ? 'open' : 'rail');
  }, [fill, rail]);

  useEffect(() => {
    setCreateOpen(false);
    setDrawer(false);
    setFillOpen(false);
  }, [pathname]);

  // The rail's labels: one floating tooltip beside the hovered or focused item (the glass panel clips overflow).
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);
  const showTip = useCallback(
    (event: React.SyntheticEvent) => {
      const el = (event.target as HTMLElement).closest<HTMLElement>('[data-tip]');
      if (!rail || !el?.dataset.tip) return setTip(null);
      const box = el.getBoundingClientRect();
      setTip((prev) => (prev && prev.text === el.dataset.tip && prev.y === box.top + box.height / 2 ? prev : { text: el.dataset.tip!, x: box.right + 14, y: box.top + box.height / 2 }));
    },
    [rail],
  );
  const hideTip = useCallback(() => setTip(null), []);
  useEffect(hideTip, [pathname, rail, hideTip]);

  return (
    <div className={`studio sx${fill ? ' is-fill' : ''}${rail ? ' is-rail' : ''} dock-${dock}`}>
      <aside className={`sx-side${rail ? ' is-rail' : ''}`} aria-label="Studio" onPointerOver={showTip} onPointerLeave={hideTip} onFocus={showTip} onBlur={hideTip}>
        <SideNav pathname={pathname} rail={rail} onToggle={toggleRail} onCreate={toggleCreate} createOpen={createOpen} />
      </aside>
      {tip ? (
        <span className="sx-tip" role="tooltip" style={{ left: tip.x, top: tip.y }}>
          {tip.text}
        </span>
      ) : null}
      <TopBar onMenu={() => setDrawer(true)} />
      <Drawer open={drawer} onClose={() => setDrawer(false)}>
        <SideNav pathname={pathname} rail={false} drawer onToggle={() => setDrawer(false)} onCreate={toggleCreate} createOpen={createOpen} />
      </Drawer>
      <motion.main
        key={pathname}
        className="main studio-main"
        initial={reduce ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}>
        {children}
      </motion.main>
      <Dock pathname={pathname} mode={dock} createOpen={createOpen} onPlus={toggleCreate} />
      <CreateSheet open={createOpen} onClose={closeCreate} />
      <SyncWatcher />
    </div>
  );
}

type DockMode = 'show' | 'peek' | 'none';

/** Pages that fill the whole window (their own panes and tabs): no page padding, no dock. */
const FILL_PATHS = ['/assistant'];

/** Browsing pages, where the dock stays up on wide screens. Everywhere else it hides over tools. */
const DOCK_PAGES = [
  '/studio',
  '/create',
  '/jobs',
  '/profile',
  '/tattoos',
  '/kids',
  '/study',
  '/office',
  '/shop-kit',
  '/shop',
  '/templates',
  '/studio/use-cases',
  '/canvas',
  '/agreements',
  '/store',
  '/account',
  '/printer',
];

type NavItem = { to: string; label: string; icon: LiveIcon; badge?: number };

/** Which sidebar item is the current page: the longest matching route wins, so only one is highlighted. */
function activeOf(pathname: string, routes: string[]) {
  let best = '';
  for (const to of routes) {
    const path = to.split(/[?#]/)[0];
    if (isToolPath(pathname, to) && path.length > best.split(/[?#]/)[0].length) best = to;
  }
  // The tabs' own matchers (e.g. /tattoo/:id under Tattoos)
  for (const tab of STUDIO_TABS) if (!best && tab.match(pathname)) best = tab.to;
  return best;
}

function SideNav({
  pathname,
  rail,
  drawer,
  onToggle,
  onCreate,
  createOpen,
}: {
  pathname: string;
  rail: boolean;
  drawer?: boolean;
  onToggle: () => void;
  onCreate: () => void;
  createOpen: boolean;
}) {
  const cart = useCart();
  const count = priceCart(cart.lines).count;
  const pins = usePins();
  const catalog = useMemo(() => studioCatalog(), []);

  const main: NavItem[] = useMemo(() => {
    const tabs = STUDIO_TABS.map((tab) => ({ to: tab.to, label: tab.label, icon: liveIconFor({ to: tab.to, label: tab.label }) }));
    const assistant = { to: '/assistant', label: 'Assistant', icon: liveIconFor({ key: 'assistant' }) };
    return [...tabs.slice(0, 1), assistant, ...tabs.slice(1)];
  }, []);
  const pinned: NavItem[] = pins
    .map((to) => catalog.find((tool) => tool.to === to))
    .filter((tool) => tool !== undefined)
    .map((tool) => ({ to: tool.to, label: tool.label, icon: liveIconFor(tool) }));
  const spaces: NavItem[] = useMemo(
    () =>
      SPACES.map((space) => ({ ...space, icon: liveIconFor({ to: space.to, label: space.label }) })),
    [],
  );
  const shop: NavItem = { to: '/store', label: 'Shop from us', icon: liveIconFor({ key: 'store' }), badge: count || undefined };
  const active = activeOf(pathname, [...main, ...pinned, ...spaces, shop, { to: '/cart' } as NavItem].map((item) => item.to));
  const shopActive = active === '/store' || active === '/cart';

  const link = (item: NavItem, extra?: ReactNode) => {
    const on = item.to === active || (item === shop && shopActive);
    return (
      <Link key={item.to} to={item.to} className={`sx-link${on ? ' is-active' : ''}`} aria-current={on ? 'page' : undefined} data-tip={rail ? item.label : undefined} aria-label={rail ? item.label : undefined}>
        <span className="sx-link-ico">
          <item.icon size={21} active={on} />
        </span>
        <span className="sx-label">{item.label}</span>
        {item.badge ? <em className="sx-count">{item.badge}</em> : null}
        {extra}
      </Link>
    );
  };

  return (
    <div className="sx-side-in">
      <div className="sx-side-top">
        <Link to="/studio" className="sx-brand" aria-label="Seznik A4 Studio, home">
          <img src="/favicon.svg" alt="" width={32} height={32} />
          <span className="sx-label">
            Seznik <b>A4</b>
          </span>
        </Link>
        <button type="button" className="sx-toggle" onClick={onToggle} aria-label={drawer ? 'Close menu' : rail ? 'Expand the sidebar' : 'Collapse the sidebar'} aria-expanded={drawer ? true : !rail} data-tip={rail ? 'Expand' : undefined}>
          {drawer ? <X size={19} /> : rail ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
        </button>
      </div>

      <button type="button" className={`sx-create${createOpen ? ' is-open' : ''}${pathname === '/create' ? ' is-here' : ''}`} onClick={onCreate} aria-expanded={createOpen} aria-haspopup="dialog" data-tip={rail ? 'Create' : undefined} aria-label={rail ? 'Create' : undefined}>
        <span className="sx-create-disc">
          <Plus size={20} />
        </span>
        <span className="sx-label">Create</span>
      </button>

      <nav className="sx-nav" aria-label="Studio sections">
        <p className="sx-group">Studio</p>
        {main.map((item) => link(item))}

        <p className="sx-group">
          <span>Pinned</span>
          {!rail ? (
            <Link to="/create" className="sx-group-act" title="Pin more tools from Create">
              Edit
            </Link>
          ) : null}
        </p>
        {pinned.length ? (
          pinned.map((item) =>
            link(
              item,
              !rail ? (
                <button
                  type="button"
                  className="sx-unpin"
                  aria-label={`Unpin ${item.label}`}
                  title="Unpin"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    togglePin(item.to);
                  }}>
                  <X size={14} />
                </button>
              ) : null,
            ),
          )
        ) : !rail ? (
          <Link to="/create" className="sx-empty">
            <Pin size={14} /> Pin your favourite tools from Create
          </Link>
        ) : null}

        <p className="sx-group">Spaces</p>
        {spaces.map((item) => link(item))}
        {link(shop)}
      </nav>

      <div className="sx-foot">
        <PrinterChip compact={rail} />
        <SyncChip compact={rail} />
        <div className="sx-foot-row">
          <Link to="/" className="sx-website" data-tip={rail ? 'Seznik website' : undefined} aria-label="Seznik website">
            <span className="sx-label">Seznik website</span> <ArrowUpRight size={15} />
          </Link>
          <ThemeButton tip={rail} />
        </div>
      </div>
    </div>
  );
}

/** Spaces: the big groups of tools, one click from anywhere. */
const SPACES = [
  { to: '/kids', label: 'Kids corner' },
  { to: '/study', label: 'Study' },
  { to: '/office', label: 'Office forms' },
  { to: '/shop-kit', label: 'Shop kit' },
  { to: '/agreements', label: 'Agreements' },
  { to: '/templates', label: 'Templates' },
];

function ThemeButton({ tip }: { tip?: boolean }) {
  const scheme = useScheme();
  const label = scheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <button type="button" className="sx-theme" onClick={toggleTheme} aria-label={label} title={tip ? undefined : label} data-tip={tip ? (scheme === 'dark' ? 'Light mode' : 'Dark mode') : undefined}>
      {scheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  return (
    <header className="sx-top">
      <button type="button" className="sx-menu" onClick={onMenu} aria-label="Open menu" aria-haspopup="dialog">
        <Menu size={21} />
      </button>
      <Link to="/studio" className="sx-brand" aria-label="Seznik A4 Studio, home">
        <img src="/favicon.svg" alt="" width={30} height={30} />
        <span>
          Seznik <b>A4</b>
        </span>
      </Link>
      <div className="sx-top-right">
        <SyncChip compact />
        <PrinterChip compact />
      </div>
    </header>
  );
}

/** Phones: the sidebar slides in from the left over a scrim. Esc, the scrim or any link closes it. */
function Drawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    panel.current?.querySelector<HTMLElement>('.sx-link')?.focus({ preventScroll: true });
    document.documentElement.classList.add('sx-lock');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('sx-lock');
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.button
            key="scrim"
            type="button"
            className="sx-scrim"
            aria-label="Close menu"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          />
          <motion.div
            key="drawer"
            ref={panel}
            className="sx-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Studio menu"
            initial={reduce ? { opacity: 0 } : { x: '-104%' }}
            animate={reduce ? { opacity: 1 } : { x: 0 }}
            exit={reduce ? { opacity: 0 } : { x: '-104%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}>
            {children}
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ dock */

type DockEntry = { id: string; label: string; to?: string; icon: LiveIcon; desk?: boolean; order: number; state?: string };

function Dock({ pathname, mode, createOpen, onPlus }: { pathname: string; mode: DockMode; createOpen: boolean; onPlus: () => void }) {
  const printer = usePrinter();
  const mouseX = useMotionValue(Infinity);
  const wrap = useRef<HTMLDivElement>(null);
  const peek = usePeek(mode === 'peek', wrap);
  const on = printer.status === 'connected' || printer.status === 'printing';
  const printerLabel = on ? `${printer.device?.modelLabel ?? printer.device?.name ?? 'Printer'} · ${printer.status === 'printing' ? 'printing' : 'ready'}` : 'Connect printer';

  const entries: (DockEntry | 'sep')[] = [
    { id: 'home', label: 'Home', to: '/studio', icon: liveIconFor({ to: '/studio' }), order: 1 },
    { id: 'create', label: 'Create', icon: LiveCreate, order: 3 },
    { id: 'canvas', label: 'Canvas', to: '/canvas', icon: liveIconFor({ to: '/canvas' }), order: 2 },
    { id: 'pdf', label: 'PDF & Docs', to: '/print', icon: liveIconFor({ to: '/print' }), desk: true, order: 6 },
    { id: 'assistant', label: 'Assistant', to: '/assistant', icon: liveIconFor({ to: '/assistant' }), order: 4 },
    { id: 'jobs', label: 'Print jobs', to: '/jobs', icon: liveIconFor({ to: '/jobs' }), desk: true, order: 7 },
    'sep',
    { id: 'printer', label: printerLabel, to: '/printer', icon: LivePrinter, desk: true, order: 8, state: printerIconState(printer.status) },
    { id: 'me', label: 'Me', to: '/profile', icon: liveIconFor({ to: '/profile' }), order: 5 },
  ];
  const routes = entries.flatMap((entry) => (entry !== 'sep' && entry.to ? [entry.to] : []));
  const active = activeOf(pathname, routes);

  if (mode === 'none') return null;
  return (
    <>
    <div ref={wrap} className={`sx-dock-wrap is-${mode}${peek ? ' is-up' : ''}`}>
      <nav className="sx-dock" aria-label="Quick switch" onMouseMove={(e) => mouseX.set(e.clientX)} onMouseLeave={() => mouseX.set(Infinity)}>
        {entries.map((entry, index) =>
          entry === 'sep' ? (
            <span key={`sep${index}`} className="sx-dock-sep" aria-hidden />
          ) : (
            <DockItem key={entry.id} entry={entry} mouseX={mouseX} active={entry.id === 'create' ? pathname === '/create' : entry.to === active} onPlus={entry.id === 'create' ? onPlus : undefined} plusOpen={createOpen} />
          ),
        )}
      </nav>
    </div>
    {mode === 'peek' ? <span className="sx-dock-handle" aria-hidden /> : null}
    </>
  );
}

/** Desktop tool pages: the dock rises while the pointer is at the bottom edge near it. */
function usePeek(enabled: boolean, wrap: React.RefObject<HTMLDivElement | null>) {
  const [peek, setPeek] = useState(false);
  const shown = useRef(false);
  useEffect(() => {
    shown.current = false;
    setPeek(false);
    if (!enabled) return;
    const wide = window.matchMedia('(min-width: 1000px) and (hover: hover)');
    const onMove = (event: PointerEvent) => {
      if (!wide.matches || event.pointerType === 'touch') return;
      const box = wrap.current?.querySelector('.sx-dock')?.getBoundingClientRect();
      if (!box) return;
      const zone = shown.current ? box.height + 44 : 18;
      const near = window.innerHeight - event.clientY <= zone && event.clientX >= box.left - 40 && event.clientX <= box.right + 40;
      if (near !== shown.current) {
        shown.current = near;
        setPeek(near);
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [enabled, wrap]);
  return peek;
}

function DockItem({ entry, mouseX, active, onPlus, plusOpen }: { entry: DockEntry; mouseX: MotionValue<number>; active: boolean; onPlus?: () => void; plusOpen: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const dist = useTransform(mouseX, (x) => {
    const box = ref.current?.getBoundingClientRect();
    return box ? x - box.left - box.width / 2 : Infinity;
  });
  const target = useTransform(dist, [-140, 0, 140], [48, reduce ? 48 : 64, 48]);
  const size = useSpring(target, { mass: 0.12, stiffness: 190, damping: 15 });
  const Icon = entry.icon;
  const plus = Boolean(onPlus);
  const body = (
    <>
      <span className="sx-dock-ico">
        {plus ? (
          <motion.span style={{ display: 'grid' }} animate={{ rotate: plusOpen ? 135 : 0 }} transition={reduce ? { duration: 0 } : { duration: 0.28, ease: EASE }}>
            <Icon size={24} active={active} />
          </motion.span>
        ) : (
          <Icon size={24} active={active} state={entry.state} />
        )}
      </span>
      <span className="sx-dock-label">{entry.label.split(' · ')[0]}</span>
    </>
  );
  const className = `sx-dock-btn${active ? ' is-on' : ''}${plus ? ' is-plus' : ''}${plus && plusOpen ? ' is-open' : ''}${entry.desk ? ' is-desk' : ''}`;
  return (
    <div className={`sx-dock-item${entry.desk ? ' is-desk' : ''}${plus ? ' is-plus' : ''}`} style={{ '--o': entry.order } as React.CSSProperties}>
      <span className="sx-dock-tip" aria-hidden>
        {plus ? (plusOpen ? 'Close' : 'Create') : entry.label}
      </span>
      {plus ? (
        <motion.button
          ref={ref as React.RefObject<HTMLButtonElement>}
          type="button"
          className={className}
          style={{ width: size, height: size }}
          whileTap={{ scale: 0.9 }}
          onClick={onPlus}
          aria-expanded={plusOpen}
          aria-haspopup="dialog"
          aria-label={plusOpen ? 'Close the create menu' : 'Create something to print'}>
          {body}
        </motion.button>
      ) : (
        <MotionLink
          ref={ref as React.RefObject<HTMLAnchorElement>}
          to={entry.to!}
          className={className}
          style={{ width: size, height: size }}
          whileTap={{ scale: 0.9 }}
          aria-label={entry.label}
          aria-current={active ? 'page' : undefined}>
          {body}
        </MotionLink>
      )}
      {entry.id === 'printer' && entry.state !== 'off' ? <span className={`sx-dock-dot is-${entry.state}`} aria-hidden /> : null}
      {active && !plus ? <motion.span layoutId="sx-dock-dot" className="sx-dock-active" transition={{ type: 'spring', stiffness: 420, damping: 34 }} /> : null}
    </div>
  );
}

const MotionLink = motion.create(Link);
