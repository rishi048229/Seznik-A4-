import { ArrowUpRight, Laugh, MessageSquareText, Moon, Plus, School, ShoppingBag, Sun, Tag } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';

import { EASE } from '~/components/motion';
import { CreateSheet } from '~/components/studio/CreateSheet';
import { PrinterChip } from '~/components/studio/PrinterChip';
import { SyncChip, SyncWatcher } from '~/components/studio/SyncChip';
import { priceCart, useCart } from '~/lib/cart';
import { toggleTheme, useScheme } from '~/lib/theme';
import { STUDIO_TABS } from '~/studio/data';
import '~/studio/studio.css';

/**
 * The Studio frame, modelled on the phone app's tabs: Home, Tattoos, Jobs, Me and a "+" that opens
 * the create menu. Phones get the app's floating glass dock; wide screens get a sidebar with the
 * same items, the printer status and a way back to the website.
 */
export function StudioShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [createOpen, setCreateOpen] = useState(false);
  const close = useCallback(() => setCreateOpen(false), []);
  const reduce = useReducedMotion();

  useEffect(() => setCreateOpen(false), [pathname]);
  // Full-screen app pages (the assistant): no page padding, no floating dock over the composer.
  const fill = FILL_PATHS.includes(pathname);

  return (
    <div className={`studio${fill ? ' is-fill' : ''}`}>
      <Sidebar pathname={pathname} onCreate={() => setCreateOpen((open) => !open)} createOpen={createOpen} />
      <TopBar />
      <motion.main
        key={pathname}
        className="main studio-main"
        initial={reduce ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}>
        {children}
      </motion.main>
      <Dock pathname={pathname} open={createOpen} onPlus={() => setCreateOpen((open) => !open)} />
      <CreateSheet open={createOpen} onClose={close} />
      <SyncWatcher />
    </div>
  );
}

function ThemeButton() {
  const scheme = useScheme();
  return (
    <button
      type="button"
      className="icon-btn studio-theme"
      onClick={toggleTheme}
      aria-label={scheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={scheme === 'dark' ? 'Light mode' : 'Dark mode'}>
      {scheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

function Brand({ to = '/studio', label = 'Seznik A4 Studio' }: { to?: string; label?: string }) {
  return (
    <Link to={to} className="studio-brand" aria-label={label}>
      <img src="/favicon.svg" alt="" width={30} height={30} />
      <span>
        Seznik <b>A4</b>
      </span>
    </Link>
  );
}

/** Pages that fill the whole window (their own panes and tabs). */
const FILL_PATHS = ['/assistant'];

/** Sections the phone reaches from Home; the wide sidebar has room to list them. */
const SIDE_TOOLS = [
  { to: '/assistant', label: 'Assistant', icon: MessageSquareText },
  { to: '/kids', label: 'Kids', icon: Laugh },
  { to: '/study', label: 'Study', icon: School },
  { to: '/labels', label: 'Labels', icon: Tag },
];

function Sidebar({ pathname, onCreate, createOpen }: { pathname: string; onCreate: () => void; createOpen: boolean }) {
  const cart = useCart();
  const count = priceCart(cart.lines).count;
  return (
    <aside className="studio-side" aria-label="Studio">
      <Brand />
      <button type="button" className="side-create" onClick={onCreate} aria-expanded={createOpen} aria-haspopup="dialog">
        <span className={`side-create-disc${createOpen ? ' is-open' : ''}`}>
          <Plus size={20} />
        </span>
        Create
      </button>
      <nav className="side-nav">
        {STUDIO_TABS.map((tab) => {
          const active = tab.match(pathname);
          return (
            <Link key={tab.to} to={tab.to} className={`side-link${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
              {active ? <motion.span layoutId="side-bubble" className="side-bubble" transition={{ type: 'spring', stiffness: 420, damping: 34 }} /> : null}
              <tab.icon size={20} strokeWidth={active ? 2.3 : 1.9} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
        {SIDE_TOOLS.map((tool) => {
          const active = pathname === tool.to || pathname.startsWith(`${tool.to}/`);
          return (
            <Link key={tool.to} to={tool.to} className={`side-link${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
              {active ? <motion.span layoutId="side-bubble" className="side-bubble" transition={{ type: 'spring', stiffness: 420, damping: 34 }} /> : null}
              <tool.icon size={20} strokeWidth={active ? 2.3 : 1.9} />
              <span>{tool.label}</span>
            </Link>
          );
        })}
        <Link to="/store" className={`side-link${pathname.startsWith('/store') || pathname === '/cart' ? ' is-active' : ''}`}>
          {pathname.startsWith('/store') || pathname === '/cart' ? (
            <motion.span layoutId="side-bubble" className="side-bubble" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
          ) : null}
          <ShoppingBag size={20} strokeWidth={1.9} />
          <span>Shop from us</span>
          {count ? <em className="side-count">{count}</em> : null}
        </Link>
      </nav>
      <div className="side-foot">
        <PrinterChip />
        <SyncChip />
        <div className="side-foot-row">
          <Link to="/" className="side-website">
            Seznik website <ArrowUpRight size={15} />
          </Link>
          <ThemeButton />
        </div>
      </div>
    </aside>
  );
}

function TopBar() {
  return (
    <header className="studio-top">
      <Brand to="/" label="Seznik website" />
      <div className="studio-top-right">
        <ThemeButton />
        <SyncChip compact />
        <PrinterChip compact />
      </div>
    </header>
  );
}

function Dock({ pathname, open, onPlus }: { pathname: string; open: boolean; onPlus: () => void }) {
  const reduce = useReducedMotion();
  return (
    <div className="studio-dock">
      <nav className="dock-pill" aria-label="Studio tabs">
        {STUDIO_TABS.map((tab) => {
          const active = tab.match(pathname);
          return (
            <Link key={tab.to} to={tab.to} className={`dock-tab${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
              {active ? <motion.span layoutId="dock-bubble" className="dock-bubble" transition={{ type: 'spring', stiffness: 420, damping: 34 }} /> : null}
              <tab.icon size={22} strokeWidth={active ? 2.3 : 1.9} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
      <button
        type="button"
        className={`dock-plus${open ? ' is-open' : ''}`}
        onClick={onPlus}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={open ? 'Close the create menu' : 'Create something to print'}>
        <motion.span animate={{ rotate: open ? 135 : 0 }} transition={reduce ? { duration: 0 } : { duration: 0.28, ease: EASE }} style={{ display: 'grid' }}>
          <Plus size={30} />
        </motion.span>
      </button>
    </div>
  );
}
