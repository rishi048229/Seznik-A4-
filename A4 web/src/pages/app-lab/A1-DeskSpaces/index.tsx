/**
 * A1 "Desk Spaces": the app is four desks people work at (Office, Legal, Study, Kids). The bottom tabs are the
 * desks, with a big print button in the middle. Each desk has its own colour and an animated header scene.
 * Tools that work on any desk (PDF & Convert, Canvas, Templates, Scan, OCR...) sit "across every desk".
 * Light theme, bold duotone icons.
 */
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react';
import { useState, type UIEvent } from 'react';

import type { AppPage, AppVariantMeta, AppVariantProps } from '../types';
import { DESKS, EVERYWHERE, PDF_TOOLS, RECENT, deskMemory, type Desk, type DeskId, type Tool } from './data';
import { Chevron, G, Glyph, IcCloud, IcInbox, IcLock, IcPrinter, IcTemplates } from './icons';
import { MiniDoc, type MiniKind } from './minidoc';
import { SCENES } from './scenes';
import { MeScreen, PrintScreen, ToolScreen } from './screens';
import { DESK_TONE, Press, StatusBar, deskVars } from './ui';
import './a1.css';

export const meta: AppVariantMeta = {
  id: 'a1',
  name: 'Desk Spaces',
  idea: 'Bottom tabs are the four desks people work at: Office, Legal, Study, Kids, each with its own colour and moving scene. A big print button sits in the middle.',
};

/* ---------------------------------------------------------------- tab bar */

function TabBar({ active, onDesk, onPrint }: { active: DeskId | null; onDesk: (d: DeskId) => void; onPrint: () => void }) {
  const left = DESKS.slice(0, 2);
  const right = DESKS.slice(2);
  const tab = (d: Desk) => {
    const on = active === d.id;
    return (
      <Press key={d.id} className={`a1-tab${on ? ' on' : ''}`} onClick={() => onDesk(d.id)} style={deskVars(d.id)} label={d.name} shot={`tab-${d.id}`}>
        {on && <motion.span layoutId="a1-tab-pill" className="a1-tab-pill" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
        <d.Icon size={30} play={on} />
        <span>{d.short}</span>
      </Press>
    );
  };
  return (
    <nav className="a1-tabbar" aria-label="Desks">
      <LayoutGroup id="a1-tabs">
        {left.map(tab)}
        <div className="a1-tab-mid">
          <Press className="a1-printbtn" onClick={onPrint} label="Print" shot="print-fab">
            <IcPrinter size={40} />
            <span className="a1-badge">2</span>
          </Press>
          <span>Print</span>
        </div>
        {right.map(tab)}
      </LayoutGroup>
    </nav>
  );
}

/* ------------------------------------------------------------------- home */

function Toast({ text, onOpen, onClose }: { text: string; onOpen: () => void; onClose: () => void }) {
  return (
    <motion.div className="a1-toast" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }}>
      <span>{text}</span>
      <button type="button" onClick={onOpen}>
        Try it
      </button>
      <button type="button" className="x" onClick={onClose} aria-label="Close">
        <Glyph d={G.close} size={16} />
      </button>
    </motion.div>
  );
}

function ToolTile({ t, onOpen, desk }: { t: Tool; onOpen: (t: Tool) => void; desk: DeskId }) {
  const Icon = t.icon;
  return (
    <Press className={`a1-tile${t.demo ? ' demo' : ''}`} onClick={() => onOpen(t)} style={deskVars(desk)} shot={t.demo ? 'open-affidavit' : undefined}>
      <span className="a1-tile-ic">
        <Icon size={38} />
      </span>
      <b>{t.name}</b>
      <small>{t.hint}</small>
      {t.demo && <span className="a1-tile-flag">Popular</span>}
    </Press>
  );
}

function Home({ desk, setDesk, nav }: { desk: DeskId; setDesk: (d: DeskId) => void; nav: (p: AppPage) => void }) {
  const d = DESKS.find((x) => x.id === desk) ?? DESKS[0];
  const Scene = SCENES[desk];
  const [toast, setToast] = useState<string | null>(null);
  const open = (t: Tool) => (t.demo ? nav('tool') : setToast(t.name));
  const order = DESKS.map((x) => x.id);
  const idx = order.indexOf(desk);

  return (
    <>
      <div className="a1-scroll" style={deskVars(desk)}>
        <header className="a1-top">
          <div className="a1-brand">
            <span className="a1-logo">A4</span>
            <div>
              <b>Seznik A4</b>
              <Press className="a1-pchip" onClick={() => nav('print')} label="Printer A4 Lite, ready, 82%">
                <span className="dot" /> A4 Lite · ready · 82%
              </Press>
            </div>
          </div>
          <div className="a1-top-r">
            <Press className="a1-round" onClick={() => nav('create')} label="All desks and tools" shot="all-desks">
              <Glyph d={G.grid} />
            </Press>
            <Press className="a1-avatar" onClick={() => nav('me')} label="Me" shot="me">
              RK
            </Press>
          </div>
        </header>

        <motion.section className="a1-hero" animate={{ backgroundColor: DESK_TONE[desk].bg }} transition={{ duration: 0.45 }}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={desk} className="a1-hero-in" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
              <div className="a1-hero-txt">
                <span className="a1-hero-hi">
                  {d.hindi} · Desk {idx + 1} of 4
                </span>
                <h1>{d.name}</h1>
                <p>{d.line}</p>
                <Press className="a1-hero-count" onClick={() => nav('create')}>
                  {d.count} pages <Chevron size={14} />
                </Press>
              </div>
              <div className="a1-scene">
                <Scene />
              </div>
            </motion.div>
          </AnimatePresence>
          <div className="a1-hero-dots" aria-hidden>
            {order.map((id) => (
              <span key={id} className={id === desk ? 'on' : ''} />
            ))}
          </div>
        </motion.section>

        <div className="a1-sec-h">
          <h2>Start on this desk</h2>
          <button type="button" onClick={() => nav('create')}>
            See all {d.count} <Chevron size={14} />
          </button>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={desk} className="a1-tiles" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
            {d.tools.slice(0, 6).map((t) => (
              <ToolTile key={t.name} t={t} onOpen={open} desk={desk} />
            ))}
          </motion.div>
        </AnimatePresence>

        <Press className="a1-inbox" onClick={() => nav('print')} shot="inbox">
          <span className="a1-inbox-ic">
            <IcInbox count={2} size={46} />
          </span>
          <span className="a1-inbox-t">
            <b>2 pages from your AI</b>
            <small>Claude sent “Notice to tenant, Flat 3B”. ChatGPT sent “Class 5 worksheet”.</small>
          </span>
          <span className="a1-inbox-go">Print</span>
        </Press>

        <div className="a1-sec-h">
          <h2>Across every desk</h2>
          <button type="button" onClick={() => nav('create')}>
            All tools <Chevron size={14} />
          </button>
        </div>
        <div className="a1-rail">
          {EVERYWHERE.map((t) => {
            const Icon = t.icon;
            return (
              <Press key={t.name} className="a1-rail-card" onClick={() => setToast(t.name)}>
                <Icon size={36} />
                <b>{t.name}</b>
                <small>{t.count ?? t.hint}</small>
              </Press>
            );
          })}
        </div>

        <div className="a1-sec-h">
          <h2>Recent pages</h2>
        </div>
        <div className="a1-rail">
          {RECENT.map((r) => (
            <Press key={r.title} className="a1-recent" style={deskVars(r.kind)} onClick={() => setDesk(r.kind)}>
              <span className="a1-mini-page">
                <MiniDoc kind={r.mini} />
              </span>
              <b>{r.title}</b>
              <small>
                {r.who} · {r.when}
              </small>
            </Press>
          ))}
        </div>
        <div className="a1-swipe-hint">
          Tap a desk below to switch · {DESKS[(idx + 1) % 4].short} is next
        </div>
      </div>
      <AnimatePresence>{toast && <Toast key={toast} text={`${toast} is ready in the full app. Try the address affidavit here.`} onOpen={() => nav('tool')} onClose={() => setToast(null)} />}</AnimatePresence>
    </>
  );
}

/* ----------------------------------------------------------------- create */

const TEMPLATES: { name: string; desk: DeskId; plus: boolean; kind: MiniKind }[] = [
  { name: 'Rent receipt · Classic', desk: 'office', plus: false, kind: 'receipt' },
  { name: 'Wedding biodata', desk: 'kids', plus: true, kind: 'bio' },
  { name: 'Weekly timetable', desk: 'study', plus: false, kind: 'grid' },
  { name: 'Legal notice', desk: 'legal', plus: true, kind: 'letter' },
  { name: 'Tracing अ आ इ', desk: 'kids', plus: false, kind: 'trace' },
  { name: 'Maths worksheet', desk: 'study', plus: false, kind: 'sheet' },
];

function Create({ nav, onDesk }: { nav: (p: AppPage) => void; onDesk: (d: DeskId) => void }) {
  const [q, setQ] = useState('');
  const [jump, setJump] = useState<string>('office');
  const ql = q.trim().toLowerCase();
  const match = (t: { name: string; hint: string }) => !ql || t.name.toLowerCase().includes(ql) || t.hint.toLowerCase().includes(ql);
  const go = (id: string) => {
    setJump(id);
    document.getElementById(`a1-sec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const spy = (e: UIEvent<HTMLDivElement>) => {
    const top = e.currentTarget.scrollTop;
    let cur = 'office';
    for (const id of ['office', 'legal', 'study', 'kids', 'every']) {
      const el = document.getElementById(`a1-sec-${id}`);
      if (el && el.offsetTop - 90 <= top) cur = id;
    }
    if (cur !== jump) setJump(cur);
  };
  const hits = DESKS.reduce((n, d) => n + d.tools.filter(match).length, 0) + EVERYWHERE.filter(match).length;

  return (
    <div className="a1-scroll create" onScroll={spy}>
      <header className="a1-create-h">
        <Press className="a1-round" onClick={() => nav('home')} label="Back">
          <Chevron dir="left" />
        </Press>
        <div>
          <h1>All desks</h1>
          <p>4 desks · 57 pages · 41 PDF tools · 108 templates</p>
        </div>
      </header>
      <label className="a1-search">
        <Glyph d={G.search} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: affidavit, receipt, worksheet…" />
        {q && (
          <button type="button" onClick={() => setQ('')} aria-label="Clear">
            <Glyph d={G.close} size={16} />
          </button>
        )}
      </label>
      <div className="a1-jump">
        <LayoutGroup id="a1-jump">
          {[...DESKS.map((d) => ({ id: d.id as string, label: d.short })), { id: 'every', label: 'Every desk' }].map((c) => (
            <button key={c.id} type="button" className={jump === c.id ? 'on' : ''} onClick={() => go(c.id)} style={c.id !== 'every' ? deskVars(c.id as DeskId) : undefined}>
              {jump === c.id && <motion.span layoutId="a1-jump-pill" className="a1-jump-pill" />}
              <span>{c.label}</span>
            </button>
          ))}
        </LayoutGroup>
      </div>
      {ql && <p className="a1-hits">{hits ? `${hits} matches for “${q}”` : `Nothing for “${q}”. Try “receipt” or “PDF”.`}</p>}

      {DESKS.map((d) => {
        const list = d.tools.filter(match);
        if (ql && !list.length) return null;
        return (
          <section key={d.id} id={`a1-sec-${d.id}`} className="a1-desk-sec" style={deskVars(d.id)}>
            <Press className="a1-desk-band" onClick={() => onDesk(d.id)}>
              <d.Icon size={44} />
              <span>
                <b>{d.name}</b>
                <small>
                  {d.hindi} · {d.count} pages
                </small>
              </span>
              <em>Open desk</em>
            </Press>
            <div className="a1-list">
              {list.map((t) => {
                const Icon = t.icon;
                return (
                  <Press key={t.name} className={`a1-row${t.demo ? ' demo' : ''}`} onClick={() => (t.demo ? nav('tool') : undefined)} shot={t.demo ? 'open-affidavit' : undefined}>
                    <Icon size={32} />
                    <span>
                      <b>{t.name}</b>
                      <small>{t.hint}</small>
                    </span>
                  </Press>
                );
              })}
            </div>
            {d.id === 'legal' && !ql && <p className="a1-more">+ 11 more: birth date, domicile, character, marriage, single status, minor’s consent, indemnity bond…</p>}
          </section>
        );
      })}

      <section id="a1-sec-every" className="a1-every">
        <div className="a1-every-h">
          <h2>Across every desk</h2>
          <p>Works on any page, from any desk</p>
        </div>
        <div className="a1-every-grid">
          {EVERYWHERE.filter(match).map((t) => {
            const Icon = t.icon;
            return (
              <Press key={t.name} className="a1-every-card">
                <Icon size={40} />
                <b>{t.name}</b>
                <small>{t.hint}</small>
              </Press>
            );
          })}
        </div>
        {!ql && (
          <>
            <div className="a1-sub-h">
              <b>PDF & Convert</b>
              <span>41 tools</span>
            </div>
            <div className="a1-pdf-grid">
              {PDF_TOOLS.map((t) => {
                const Icon = t.icon;
                return (
                  <Press key={t.name} className="a1-pdf-tool">
                    <Icon size={34} />
                    <span>{t.name}</span>
                  </Press>
                );
              })}
            </div>
            <div className="a1-sub-h">
              <b>Templates</b>
              <span>108 · 50 Plus</span>
            </div>
            <div className="a1-rail tpl">
              {TEMPLATES.map((t) => (
                <Press key={t.name} className="a1-tpl" style={deskVars(t.desk)}>
                  <span className="a1-tpl-page">
                    <MiniDoc kind={t.kind} />
                    {t.plus && (
                      <span className="a1-tpl-lock">
                        <IcLock size={26} />
                      </span>
                    )}
                  </span>
                  <b>{t.name}</b>
                  <small>{t.plus ? 'Plus · coming soon' : 'Free'}</small>
                </Press>
              ))}
              <Press className="a1-tpl more">
                <IcTemplates size={40} />
                <b>See all 108</b>
              </Press>
            </div>
          </>
        )}
      </section>
      <div className="a1-sync-foot">
        <IcCloud state="synced" size={28} /> Your pages sync with seznik.in · last synced 2 min ago
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- root */

export default function DeskSpaces({ page, onNavigate }: AppVariantProps) {
  const [desk, setDeskState] = useState<DeskId>(() => deskMemory.desk);
  const setDesk = (d: DeskId) => {
    deskMemory.desk = d;
    setDeskState(d);
  };
  const toDesk = (d: DeskId) => {
    setDesk(d);
    if (page !== 'home') onNavigate('home');
  };
  const showTabs = page === 'home' || page === 'create' || page === 'me';

  return (
    <MotionConfig reducedMotion="user">
      <div className="ap-a1">
        <StatusBar />
        {page === 'home' && <Home desk={desk} setDesk={setDesk} nav={onNavigate} />}
        {page === 'create' && <Create nav={onNavigate} onDesk={toDesk} />}
        {page === 'tool' && <ToolScreen nav={onNavigate} />}
        {page === 'print' && <PrintScreen nav={onNavigate} />}
        {page === 'me' && <MeScreen nav={onNavigate} />}
        {showTabs && <TabBar active={page === 'home' ? desk : null} onDesk={toDesk} onPrint={() => onNavigate('print')} />}
        <div className="a1-homebar" aria-hidden />
      </div>
    </MotionConfig>
  );
}
