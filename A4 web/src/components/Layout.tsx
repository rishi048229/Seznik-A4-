import Lenis from 'lenis';
import { Menu, Moon, Printer, ShoppingCart, Sun, X } from 'lucide-react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';

import { DialogHost } from '~/components/dialog/DialogHost';
import { EASE, Magnetic, ScrollProgress } from '~/components/motion';
import { StudioShell } from '~/components/studio/StudioShell';
import { priceCart, useCart } from '~/lib/cart';
import { usePrinter } from '~/lib/printer';
import { toggleTheme, useScheme } from '~/lib/theme';
import { FOOTER_COLUMNS, MARKETING_PATHS, SITE_NAV } from '~/site';

function useSmoothScroll(enabled: boolean) {
  const lenis = useRef<Lenis | null>(null);
  useEffect(() => {
    if (!enabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const instance = new Lenis({ duration: 1.1, smoothWheel: true });
    lenis.current = instance;
    let frame = 0;
    const raf = (time: number) => {
      instance.raf(time);
      frame = requestAnimationFrame(raf);
    };
    frame = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(frame);
      instance.destroy();
      lenis.current = null;
    };
  }, [enabled]);
  return lenis;
}

export function Layout() {
  const scheme = useScheme();
  const printer = usePrinter();
  const cart = useCart();
  const count = priceCart(cart.lines).count;
  const { pathname, hash } = useLocation();
  const marketing = MARKETING_PATHS.includes(pathname);
  const reduce = useReducedMotion();
  // The menu belongs to the page it was opened on, so it closes by itself on navigation (no effect needed).
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null);
  const here = pathname + hash;
  const menuOpen = menuOpenOn === here;
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 24));
  const lenis = useSmoothScroll(marketing);

  useEffect(() => {
    if (lenis.current) lenis.current.scrollTo(0, { immediate: true });
    else window.scrollTo({ top: 0 });
    if (!hash) return;
    // A link like /how-it-works#cloud: the page is lazy and animates in, so wait for the section to exist.
    let frame = 0;
    const started = performance.now();
    const seek = () => {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (target) {
        // Lenis measured the page before the lazy page grew; re-measure, then scroll.
        if (lenis.current) {
          lenis.current.resize();
          lenis.current.scrollTo(target, { offset: -80, force: true });
        }
        else target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (performance.now() - started < 2500) {
        frame = requestAnimationFrame(seek);
      }
    };
    frame = requestAnimationFrame(seek);
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash, lenis]);

  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', menuOpen);
  }, [menuOpen]);

  const page = (
    <Suspense fallback={<PageLoading />}>
      <Outlet />
    </Suspense>
  );

  // Studio routes get the app-like frame (tabs, + menu, printer status); the website keeps its header and footer.
  if (!marketing) {
    return (
      <>
        <StudioShell>{page}</StudioShell>
        <DialogHost />
      </>
    );
  }

  return (
    <>
      <DialogHost />
      <ScrollProgress />
      <header className={`header ${scrolled ? 'is-solid' : 'is-clear'}`}>
        <Link to="/" className="brand" aria-label="Seznik home">
          <img src="/favicon.svg" alt="" width={32} height={32} />
          <span>
            Seznik <b>A4</b>
          </span>
        </Link>
        <nav className="nav" aria-label="Main">
          {SITE_NAV.map((item) => (
            <NavLink key={item.to} to={item.to}>
              {({ isActive }) => (
                <>
                  {isActive ? <motion.span layoutId="nav-pill" className="nav-pill" transition={{ type: 'spring', stiffness: 380, damping: 30 }} /> : null}
                  <span className="nav-text">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="header-right">
          <Link
            to="/printer"
            className="icon-btn hide-sm"
            aria-label={printer.device ? `Printer: ${printer.device.name}, ${printer.status}` : 'Connect printer'}
            title={printer.device ? `${printer.device.name} · ${printer.status}` : 'Connect printer'}>
            <Printer size={19} />
            {printer.status === 'connected' || printer.status === 'printing' ? <span className={`printer-dot ${printer.status}`} /> : null}
          </Link>
          <button
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={scheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={scheme === 'dark' ? 'Light mode' : 'Dark mode'}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={scheme}
                style={{ display: 'grid' }}
                initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
                transition={{ duration: 0.25 }}>
                {scheme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
              </motion.span>
            </AnimatePresence>
          </button>
          <Link to="/cart" className="icon-btn" aria-label={`Cart, ${count} items`}>
            <ShoppingCart size={19} />
            <AnimatePresence>
              {count ? (
                <motion.span key={count} className="badge-dot" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                  {count}
                </motion.span>
              ) : null}
            </AnimatePresence>
          </Link>
          <Magnetic className="hide-sm">
            <Link to="/studio" className="btn btn-primary btn-sm">
              Open Studio
            </Link>
          </Magnetic>
          <button className="icon-btn menu-btn" onClick={() => setMenuOpenOn((open) => (open === here ? null : here))} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}>
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            className="menu-sheet"
            initial={{ clipPath: 'circle(0% at calc(100% - 40px) 34px)' }}
            animate={{ clipPath: 'circle(150% at calc(100% - 40px) 34px)' }}
            exit={{ clipPath: 'circle(0% at calc(100% - 40px) 34px)' }}
            transition={{ duration: 0.6, ease: EASE }}>
            <motion.nav
              className="menu-links"
              initial="hidden"
              animate="show"
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.15 } } }}>
              {[{ to: '/', label: 'Home' }, ...SITE_NAV, { to: '/studio', label: 'Open Studio' }, { to: '/printer', label: 'Connect printer' }].map((item) => (
                <motion.div key={item.to} variants={{ hidden: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0, transition: { ease: EASE, duration: 0.5 } } }}>
                  <NavLink to={item.to} end={item.to === '/'}>
                    {item.label}
                  </NavLink>
                </motion.div>
              ))}
            </motion.nav>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <motion.main
        key={pathname}
        className="site-main"
        initial={reduce ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE }}>
        {page}
      </motion.main>

      <SiteFooter />

    </>
  );
}

/** Shown for a moment while a page's code loads (routes are split per page). */
function PageLoading() {
  return (
    <div className="page-loading" role="status" aria-live="polite">
      <span className="page-loading-dot" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <img src="/favicon.svg" alt="" width={40} height={40} />
          <p className="footer-tag">Print anything on A4. No ink, ever.</p>
          <Link to="/studio" className="btn btn-primary btn-sm">
            Start printing
          </Link>
        </div>
        {FOOTER_COLUMNS.map((col) => (
          <div key={col.title} className="footer-col">
            <h3>{col.title}</h3>
            {col.links.map((l) => (
              <Link key={l.to} to={l.to}>
                {l.label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className="footer-giant" aria-hidden>
        seznik
      </div>
      <div className="footer-base">
        <span>© {new Date().getFullYear()} Seznik</span>
        <span>Thermal A4 printing, no ink</span>
      </div>
    </footer>
  );
}
