/**
 * The next home page, for review at /dev/landing-next (dev server only). The live home page (pages/site/Landing.tsx)
 * is untouched. Sections are independent, so any of them can be kept, changed or dropped.
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { Moon, Sun } from '~/components/icons/glyph';
import { toggleTheme, useScheme } from '~/lib/theme';
import { SITE_NAV } from '~/site';

import { Finale, Plans } from './Ending';
import { Heat } from './Heat';
import { HeroSwitch } from './Heroes';
import { Desks, Printers } from './Middle';
import { Anywhere, Convert, India, Read, Safe, Templates, Work } from './More';
import { ScrollTrigger, toTop, useSmoothPage } from './motion';
import { HERO_NAMES, ReviewBar } from './ReviewBar';
import { Steps } from './Steps';
import { Screens } from './Studio';
import '~/components/section-fonts.css';
import './landing-next.css';

export function LandingNext() {
  const scheme = useScheme();
  // Which hero is on show: ?hero=1..8 in the address, so one design can be sent as a link.
  const [hero, setHero] = useState(() => Math.min(HERO_NAMES.length - 1, Math.max(0, Number(new URLSearchParams(window.location.search).get('hero') ?? 1) - 1 || 0)));
  const showHero = (i: number) => {
    setHero(i);
    window.history.replaceState(window.history.state, '', `?hero=${i + 1}`);
    toTop();
  };
  const top = useRef<HTMLElement>(null);
  useSmoothPage();
  useEffect(() => {
    // Fonts and pictures change heights: measure the scenes again once they are in.
    void document.fonts.ready.then(() => ScrollTrigger.refresh());
    // The menu steps aside on the way down and comes back on the way up, so it never covers a headline.
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      top.current?.classList.toggle('is-away', y > last && y > 120);
      top.current?.classList.toggle('is-solid', y > 120);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <div className="ln">
      <header ref={top} className="ln-top">
        <Link to="/" className="ln-brand" aria-label="Seznik A4, current home page">
          <img src="/favicon.svg" alt="" width={32} height={32} />
          Seznik A4
        </Link>
        <nav aria-label="Main">
          {SITE_NAV.map((l) => (
            <Link key={l.to} to={l.to}>
              {l.label}
            </Link>
          ))}
        </nav>
        <button type="button" className="ln-theme" onClick={toggleTheme} aria-label={scheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
          {scheme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        <Link to="/studio" className="ln-btn is-small">
          Open Studio
        </Link>
      </header>
      <main>
        <HeroSwitch pick={hero} />
        <Heat />
        <Steps />
        <Desks />
        <Screens />
        <Convert />
        <Read />
        <Templates />
        <Work />
        <Anywhere />
        <Safe />
        <India />
        <Printers />
        <Plans />
        <Finale />
      </main>
      <ReviewBar hero={hero} onHero={showHero} />
    </div>
  );
}
