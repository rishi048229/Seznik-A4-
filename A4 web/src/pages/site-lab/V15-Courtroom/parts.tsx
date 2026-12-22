/** V15 "Classroom to Courtroom": reveals, masthead nav, persona chapters, the wall, plans, paper note, footer. */
import { ArrowLeft, ArrowRight, Check, Crown, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { PAPER_NOTE, PLANS, persona, type Persona } from '../a4kit/content';
import { EASE, VIEW, seg } from '../a4kit/core';
import { Phone, Printer } from '../a4kit/devices';
import { Doc } from '../a4kit/docs';
import { Looping, TaskScreen } from '../a4kit/screens';
import type { SitePage } from '../types';
import { Figure, type FigureId } from './figures';

export type Go = (p: SitePage) => void;

export const TONE: Record<string, { c: string; bg: string; ink?: string }> = {
  kids: { c: '#e0a100', bg: '#fff1c7' },
  students: { c: '#3d7fe0', bg: '#e3eeff' },
  teachers: { c: '#3f9460', bg: '#dff1e4' },
  advocates: { c: '#a8362e', bg: '#f6dfd9' },
  government: { c: '#2d6a5a', bg: '#d9ede6' },
  police: { c: '#22407a', bg: '#dde4f3' },
  shops: { c: '#d9772b', bg: '#fde6d2' },
  tattoo: { c: '#2b2b2b', bg: '#e8e2d8' },
  home: { c: '#c25b8a', bg: '#f8e0ea' },
};
export const toneStyle = (id: string) => ({ '--c': TONE[id].c, '--cb': TONE[id].bg, '--k-accent': TONE[id].c } as CSSProperties);

export const CHAPTER_IDS = ['kids', 'students', 'teachers', 'advocates', 'government', 'police'] as const;
export const CHAPTERS: Persona[] = CHAPTER_IDS.map((id) => persona(id));

export function Reveal({ children, className, style, delay = 0, y = 24 }: { children: ReactNode; className?: string; style?: CSSProperties; delay?: number; y?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} style={style} initial={reduce ? false : { opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={VIEW} transition={{ duration: 0.9, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

export function Stagger({ children, className, gap = 0.08, style }: { children: ReactNode; className?: string; gap?: number; style?: CSSProperties }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} style={style} initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}>
      {children}
    </motion.div>
  );
}

export function Item({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <motion.div className={className} style={style} variants={{ hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } } }}>
      {children}
    </motion.div>
  );
}

/** Section opener: small caps rubric with a rule, serif title, lead. */
export function Rubric({ no, label, title, lead, center }: { no?: string; label: string; title: ReactNode; lead?: ReactNode; center?: boolean }) {
  return (
    <div className={`v15-rubric ${center ? 'center' : ''}`}>
      <Reveal y={10}>
        <span className="v15-rubric-k">
          {no ? <b>{no}</b> : null}
          {label}
        </span>
      </Reveal>
      <Reveal delay={0.05}>
        <h2 className="v15-h2">{title}</h2>
      </Reveal>
      {lead ? (
        <Reveal delay={0.1}>
          <p className="v15-lead">{lead}</p>
        </Reveal>
      ) : null}
    </div>
  );
}

const LINKS: { id: SitePage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'printers', label: 'Printers' },
];

export function Nav({ page, go }: { page: SitePage; go: Go }) {
  const [open, setOpen] = useState(false);
  const nav = (p: SitePage) => {
    setOpen(false);
    go(p);
  };
  return (
    <header className="v15-nav">
      <div className="v15-wrap v15-nav-in">
        <button type="button" className="v15-mast" onClick={() => nav('home')} aria-label="Seznik A4 home">
          <span className="v15-mast-mark" aria-hidden>
            A4
          </span>
          <span className="v15-mast-name">Seznik</span>
        </button>
        <nav className="v15-links" aria-label="Main">
          {LINKS.map((l) => (
            <button key={l.id} type="button" className={page === l.id ? 'is-on' : ''} aria-current={page === l.id ? 'page' : undefined} onClick={() => nav(l.id)}>
              {l.label}
            </button>
          ))}
          <a href="/studio">Studio</a>
        </nav>
        <div className="v15-nav-r">
          <a href="/login" className="v15-nav-in-link">
            Sign in
          </a>
          <a href="/download" className="v15-btn v15-btn-ink">
            Get the app
          </a>
          <button type="button" className="v15-burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open ? (
          <motion.div className="v15-sheet" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            {LINKS.map((l) => (
              <button key={l.id} type="button" onClick={() => nav(l.id)} className={page === l.id ? 'is-on' : ''}>
                {l.label}
              </button>
            ))}
            <a href="/studio">Studio</a>
            <a href="/login">Sign in</a>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

export function Footer({ go }: { go: Go }) {
  return (
    <footer className="v15-footer">
      <div className="v15-wrap">
        <p className="v15-footer-big">
          One small printer. <em>Every desk.</em>
        </p>
        <div className="v15-footer-row">
          <div className="v15-footer-col">
            <span className="v15-footer-h">Read</span>
            <button type="button" onClick={() => go('home')}>
              Home
            </button>
            <button type="button" onClick={() => go('features')}>
              Features
            </button>
            <button type="button" onClick={() => go('printers')}>
              Printers
            </button>
          </div>
          <div className="v15-footer-col">
            <span className="v15-footer-h">Use</span>
            <a href="/studio">Studio</a>
            <a href="/download">Phone app</a>
            <a href="/printer">Connect a printer</a>
            <a href="/mcp.md">MCP setup</a>
          </div>
          <div className="v15-footer-col">
            <span className="v15-footer-h">Seznik</span>
            <a href="/support">Support</a>
            <a href="/about">About</a>
            <a href="/privacy">Privacy</a>
            <a href="/terms">Terms</a>
          </div>
        </div>
        <div className="v15-footer-base">
          <span>© Seznik · Made in India</span>
          <span>Classroom to courtroom</span>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ the journeys: swipe across six desks */

function ChapterStage({ p }: { p: Persona }) {
  return (
    <Looping ms={10500} still={0.55} className="v15-ch-stage">
      {(t) => {
        const i = Math.min(2, Math.floor(t * 3));
        const lt = t * 3 - i;
        return (
          <>
            <div className="v15-ch-phone">
              <Phone>
                <TaskScreen t={t} title={p.who} hello="Today’s printing" tasks={p.tasks} />
              </Phone>
            </div>
            <div className="v15-ch-printer">
              <Printer model={p.id === 'advocates' || p.id === 'government' ? 'hd' : 'lite'} p={seg(lt, 0.35, 0.92)} doc={p.tasks[i].doc} busy={lt > 0.35 && lt < 0.92} />
            </div>
          </>
        );
      }}
    </Looping>
  );
}

export function Journeys() {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const on = () => {
      const w = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth;
      setActive(Math.max(0, Math.min(CHAPTERS.length - 1, Math.round(el.scrollLeft / (w + 24)))));
    };
    el.addEventListener('scroll', on, { passive: true });
    return () => el.removeEventListener('scroll', on);
  }, []);
  const goTo = (i: number) => {
    const el = track.current;
    const child = el?.children[i] as HTMLElement | undefined;
    if (!el || !child) return;
    el.scrollTo({ left: child.offsetLeft - el.offsetLeft - parseFloat(getComputedStyle(el).paddingLeft || '0'), behavior: 'smooth' });
  };
  return (
    <div className="v15-journeys">
      <div className="v15-wrap v15-jbar">
        <div className="v15-jtabs" role="tablist" aria-label="Who">
          {CHAPTERS.map((c, i) => (
            <button key={c.id} type="button" role="tab" aria-selected={i === active} className={i === active ? 'is-on' : ''} style={toneStyle(c.id)} onClick={() => goTo(i)}>
              <i aria-hidden />
              {c.short}
            </button>
          ))}
        </div>
        <div className="v15-jarrows">
          <button type="button" onClick={() => goTo(Math.max(0, active - 1))} aria-label="Previous chapter" disabled={active === 0}>
            <ArrowLeft size={18} />
          </button>
          <button type="button" onClick={() => goTo(Math.min(CHAPTERS.length - 1, active + 1))} aria-label="Next chapter" disabled={active === CHAPTERS.length - 1}>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
      <div className="v15-jtrack" ref={track} tabIndex={0} aria-label="Six chapters, swipe or use the arrows">
        {CHAPTERS.map((c, i) => (
          <article key={c.id} className="v15-ch" style={toneStyle(c.id)} aria-label={`${i + 1} of 6: ${c.who}`}>
            <div className="v15-ch-text">
              <span className="v15-ch-num">
                Chapter {String(i + 1).padStart(2, '0')} <small>/ 06</small>
              </span>
              <h3 className="v15-ch-who">{c.who}</h3>
              <p className="v15-ch-line">{c.line}</p>
              <ol className="v15-ch-tasks">
                {c.tasks.map((t, j) => (
                  <li key={t.label}>
                    <span className="v15-ch-tno">{j + 1}</span>
                    <span className="v15-ch-tl">
                      <b>{t.label}</b>
                      <small>{t.sub}</small>
                    </span>
                  </li>
                ))}
              </ol>
              <div className="v15-ch-fig">
                <Figure id={c.id as FigureId} />
              </div>
            </div>
            <ChapterStage p={c} />
          </article>
        ))}
      </div>
      <div className="v15-wrap v15-jdots" aria-hidden>
        {CHAPTERS.map((c, i) => (
          <i key={c.id} className={i === active ? 'is-on' : ''} style={toneStyle(c.id)} />
        ))}
        <span>Swipe across, or use the arrows</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ who uses Seznik: the wall */

const WALL: { id: FigureId; kind: 'figure' | 'doc' | 'line'; text?: string }[] = [
  { id: 'government', kind: 'figure' },
  { id: 'advocates', kind: 'line', text: 'An affidavit drafted in the morning, signed and stamped as a PDF, printed outside the court by noon.' },
  { id: 'kids', kind: 'doc' },
  { id: 'police', kind: 'figure' },
  { id: 'students', kind: 'line', text: 'Notes written in Markdown on a laptop, turned into a clean A4 page the night before the exam.' },
  { id: 'tattoo', kind: 'doc' },
  { id: 'teachers', kind: 'figure' },
  { id: 'shops', kind: 'line', text: 'Price labels for the shelf and an offer poster for the window, from the counter.' },
  { id: 'home', kind: 'doc' },
  { id: 'advocates', kind: 'figure' },
  { id: 'government', kind: 'line', text: 'A notice typed in Word, converted, stamped and printed, on a desk with no office printer.' },
  { id: 'students', kind: 'doc' },
  { id: 'shops', kind: 'figure' },
  { id: 'kids', kind: 'line', text: 'Tracing sheets and name stickers, printed at home before the school bus comes.' },
  { id: 'tattoo', kind: 'figure' },
];

export function Wall() {
  return (
    <Stagger className="v15-wall" gap={0.05}>
      {WALL.map((w, i) => {
        const p = persona(w.id);
        return (
          <Item key={i} className={`v15-tile is-${w.kind}`} style={toneStyle(w.id)}>
            {w.kind === 'figure' ? (
              <>
                <div className="v15-tile-fig">
                  <Figure id={w.id} />
                </div>
                <b className="v15-tile-who">{p.who}</b>
                <span className="v15-tile-what">{p.tasks.map((t) => t.label).join(' · ')}</span>
              </>
            ) : w.kind === 'doc' ? (
              <>
                <div className="v15-tile-doc">
                  <Doc kind={p.doc} />
                </div>
                <b className="v15-tile-who">{p.who}</b>
                <span className="v15-tile-what">{(p.tasks.find((x) => x.doc === p.doc) ?? p.tasks[0]).label}</span>
              </>
            ) : (
              <>
                <p className="v15-tile-quote">{w.text}</p>
                <span className="v15-tile-what">
                  <p.icon size={14} aria-hidden /> {p.who}
                </span>
              </>
            )}
          </Item>
        );
      })}
    </Stagger>
  );
}

/* ------------------------------------------------------------------ plans + paper */

export function Plans() {
  return (
    <div className="v15-plans">
      <Reveal className="v15-plan">
        <span className="v15-plan-k">{PLANS.free.name}</span>
        <p className="v15-plan-price">{PLANS.free.price}</p>
        <span className="v15-plan-note">{PLANS.free.note}</span>
        <ul className="v15-plan-list">
          {PLANS.free.points.map((x) => (
            <li key={x}>
              <Check size={15} aria-hidden /> {x}
            </li>
          ))}
        </ul>
        <a href="/login" className="v15-btn v15-btn-line">
          Start free
        </a>
      </Reveal>
      <Reveal className="v15-plan is-plus" delay={0.08}>
        <span className="v15-plan-k">
          <Crown size={15} aria-hidden /> {PLANS.plus.name}
        </span>
        <p className="v15-plan-price">{PLANS.plus.price}</p>
        <span className="v15-plan-note">{PLANS.plus.note}</span>
        <ul className="v15-plan-list">
          {PLANS.plus.points.map((x) => (
            <li key={x}>
              <Check size={15} aria-hidden /> {x}
            </li>
          ))}
        </ul>
        <a href="/login" className="v15-btn v15-btn-ink">
          Keep me posted
        </a>
      </Reveal>
    </div>
  );
}

export function PaperNote() {
  return (
    <Reveal className="v15-note">
      <span className="v15-note-k">A note on paper</span>
      <p className="v15-note-title">{PAPER_NOTE.title}</p>
      <p className="v15-note-body">{PAPER_NOTE.body}</p>
      <p className="v15-note-govt">
        <b>Printing for a government office, a court or a police record?</b> Everyday thermal paper is not permanent. Use Seznik long-life paper for anything that must be kept.
      </p>
      <a href="/store?cat=paper" className="v15-link">
        Long-life paper <ArrowRight size={15} aria-hidden />
      </a>
    </Reveal>
  );
}

export function Cta({ go }: { go: Go }) {
  return (
    <section className="v15-cta">
      <div className="v15-wrap">
        <Reveal className="v15-cta-in">
          <div className="v15-cta-figs" aria-hidden>
            {(['kids', 'students', 'teachers', 'advocates', 'government', 'police'] as FigureId[]).map((id) => (
              <span key={id} style={toneStyle(id)}>
                <Figure id={id} />
              </span>
            ))}
          </div>
          <h2 className="v15-cta-h">
            Whoever you are, <em>it prints for you.</em>
          </h2>
          <div className="v15-cta-btns">
            <a href="/studio" className="v15-btn v15-btn-ink v15-btn-lg">
              Open the Studio <ArrowRight size={17} aria-hidden />
            </a>
            <button type="button" className="v15-btn v15-btn-line v15-btn-lg" onClick={() => go('printers')}>
              Meet the printer
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
