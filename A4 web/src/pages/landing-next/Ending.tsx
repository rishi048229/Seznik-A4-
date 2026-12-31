/** 7. Plans and questions, 8. The last page. */
import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import { Link } from 'react-router';

import { FREE_LIMITS } from '@/lib/convert/usage';
import wordmark from '@/assets/brand/seznik-wordmark.svg';
import { FOOTER_COLUMNS } from '~/site';

import { PRO_NUMBERS, PRO_POINTS, STARTER_POINTS } from '@/lib/plus-tour';
import { FAQ, } from '../site/home/content';
import { calm, gsap, useRise, useScroll } from './motion';

export function Plans() {
  const title = useRef<HTMLHeadingElement>(null);
  const ask = useRef<HTMLHeadingElement>(null);
  const [open, setOpen] = useState<number | null>(0);
  useRise(title);
  useRise(ask);
  return (
    <section id="plans" className="ln-plans ln-wrap" data-section>
      <h2 ref={title}>Printing is free. Professional is for every day.</h2>
      <div className="ln-plan-grid">
        <div className="ln-plan">
          <h3>Free</h3>
          <p>₹0, with one account for the phone and the website.</p>
          <ul>
            {STARTER_POINTS.map((x) => (
              <li key={x}>{x}</li>
            ))}
            <li>
              {FREE_LIMITS.convert} conversions and {FREE_LIMITS.pdf_save} PDF saves a day
            </li>
          </ul>
        </div>
        <div className="ln-plan is-plus">
          <h3>Seznik Professional</h3>
          <p>Everything in Free, and more. Price coming soon.</p>
          <ul>
            {[...PRO_NUMBERS.map((n) => `${n.big} ${n.text}`), ...PRO_POINTS.map((p) => (p.soon ? `${p.text} (coming soon)` : p.text))].map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="ln-faq">
        <h2 ref={ask}>Good to know</h2>
        <div>
          {FAQ.map((f, i) => (
            <div key={f.q} className="ln-q">
              <button type="button" aria-expanded={open === i} aria-controls={`ln-a-${i}`} onClick={() => setOpen(open === i ? null : i)}>
                <span>{f.q}</span>
                <motion.i aria-hidden animate={{ rotate: open === i ? 45 : 0 }} transition={{ type: 'spring', stiffness: 400, damping: 28 }} />
              </button>
              <AnimatePresence initial={false}>
                {open === i ? (
                  <motion.div id={`ln-a-${i}`} className="ln-a" initial={calm() ? false : { height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
                    <p>{f.a}</p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Finale() {
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useRise(title);
  useScroll(root, (el) => {
    // The green opens out of a slot-shaped line until it fills the screen.
    gsap.fromTo('.ln-final-in', { clipPath: 'inset(46% 14% 46% 14% round 40px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 80%', end: 'top 5%', scrub: 0.4 } });
  });
  return (
    <>
      <section ref={root} id="start" className="ln-final" data-section>
        <div className="ln-final-in">
          <h2 ref={title}>Your next page is one tap away.</h2>
          <p>Start in the browser or on your phone. Both are free to start, with one account.</p>
          <div className="ln-actions">
            <Link to="/studio" className="ln-btn is-dark">
              Open the Studio, free
            </Link>
            <Link to="/download" className="ln-btn is-line">
              Get the app
            </Link>
          </div>
        </div>
      </section>
      <footer className="ln-foot ln-wrap">
        <div className="ln-foot-cols">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <h3>{col.title}</h3>
              {col.links.map((l) => (
                <Link key={l.to} to={l.to}>
                  {l.label}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <img src={wordmark} alt="Seznik" className="ln-wordmark" />
        <small>© {new Date().getFullYear()} Seznik</small>
      </footer>
    </>
  );
}
