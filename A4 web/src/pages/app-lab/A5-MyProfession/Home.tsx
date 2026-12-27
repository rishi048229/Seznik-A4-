/** A5 home: the chosen profession's own front page. Switching persona rearranges everything below the header. */
import { useState } from 'react';
import { AnimatePresence, motion, type Variants } from 'motion/react';

import type { AppPage } from '../types';
import { BatteryIcon, CheckIcon, CloudIcon, Icon, PrinterIcon } from './icons';
import { TEMPLATES, type Persona, type PersonaId } from './data';
import { MiniPage, PersonaSwitch, useSpotlight, useToast } from './parts';

const list: Variants = { hide: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } }, out: { transition: { staggerChildren: 0.03, staggerDirection: -1 } } };
const item: Variants = {
  hide: { opacity: 0, y: 22, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 380, damping: 30 } },
  out: { opacity: 0, y: -10, scale: 0.97, transition: { duration: 0.14 } },
};

export function Home({ persona, onChoose, onNavigate }: { persona: Persona; onChoose: (id: PersonaId) => void; onNavigate: (p: AppPage) => void }) {
  const spot = useSpotlight(4);
  const toast = useToast();
  const [done, setDone] = useState<Record<string, boolean>>({});
  const first = persona.name.replace(/^(SI|Adv\.)\s+/, '').split(' ')[0];
  const doneCount = persona.today.filter((t) => done[t]).length;

  return (
    <div className="a5-page">
      <motion.header className="a5-hero" animate={{ backgroundColor: persona.tint }} transition={{ duration: 0.6 }}>
        <div className="a5-hero-row">
          <motion.div className="a5-avatar" initial="rest" animate="play" key={persona.id}>
            <motion.span initial={{ scale: 0.3, rotate: -40, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 16 }}>
              <Icon name={persona.glyph} size={34} />
            </motion.span>
          </motion.div>
          <div className="a5-hero-txt">
            <span className="a5-hello">Good morning,</span>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.h1 key={persona.id} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -24, opacity: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }}>
                {first}
              </motion.h1>
            </AnimatePresence>
          </div>
          <button className="a5-round" onClick={() => onNavigate('me')} aria-label="Cloud: all synced">
            <CloudIcon state="synced" size={26} />
          </button>
        </div>
        <div className="a5-hero-row2">
          <PersonaSwitch persona={persona} onChoose={onChoose} />
        </div>
        <motion.p className="a5-hero-note" key={persona.hello} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}>
          {persona.hello} · {persona.role.split(' · ')[1]}
        </motion.p>
      </motion.header>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={persona.id} className="a5-stack" variants={list} initial="hide" animate="show" exit="out">
          <motion.div variants={item}>
            <motion.button className="a5-inbox-pill" onClick={() => onNavigate('me')} initial="rest" animate="play" whileTap={{ scale: 0.98 }}>
              <span className="a5-inbox-ico"><Icon name="inbox" size={24} /></span>
              <span><b>2 pages waiting to print</b> from Claude and the website</span>
              <span className="a5-chev">›</span>
            </motion.button>
          </motion.div>

          <motion.section variants={item}>
            <div className="a5-h2"><h2>Your top documents</h2><button onClick={() => onNavigate('create')}>All</button></div>
            <div className="a5-docs">
              {persona.top.map((d, i) => (
                <motion.button
                  key={d.t}
                  className="a5-doc"
                  animate={spot === i ? 'play' : 'rest'}
                  whileHover="play"
                  whileTap="play"
                  onClick={() => (d.tool ? onNavigate('tool') : toast.show(`${d.t}: opens the form, filled with your details`))}
                >
                  <span className="a5-doc-ico"><Icon name={d.icon} size={32} /></span>
                  <b>{d.t}</b>
                  <small>{d.s}</small>
                </motion.button>
              ))}
            </div>
          </motion.section>

          <motion.section variants={item} className="a5-card a5-today">
            <div className="a5-h2">
              <h2>Today</h2>
              <span className="a5-count">{doneCount} of {persona.today.length} done</span>
            </div>
            <div className="a5-bar"><motion.i animate={{ scaleX: doneCount / persona.today.length }} transition={{ type: 'spring', stiffness: 200, damping: 24 }} /></div>
            {persona.today.map((t) => (
              <button key={t} className={`a5-check-row${done[t] ? ' done' : ''}`} onClick={() => setDone((d) => ({ ...d, [t]: !d[t] }))}>
                <CheckIcon on={!!done[t]} />
                <span>{t}</span>
              </button>
            ))}
          </motion.section>

          <motion.section variants={item}>
            <motion.div className="a5-card a5-quick" initial="rest" whileHover="play" whileTap="play">
            <div className="a5-quick-top">
              <span className="a5-doc-ico"><Icon name="idcard" size={30} /></span>
              <div>
                <h2>Quick fill from My details</h2>
                <p>Saved once, filled into every form.</p>
              </div>
            </div>
            <div className="a5-chips">
              {persona.details.map((d) => <span key={d} className="a5-chip">{d}</span>)}
            </div>
            <motion.button className="a5-cta" whileTap={{ scale: 0.97 }} onClick={() => onNavigate('tool')}>
              Address affidavit, filled for {persona.people[0].name.split(' ')[0]} <span>→</span>
            </motion.button>
            </motion.div>
          </motion.section>

          <motion.section variants={item}>
            <div className="a5-h2"><h2>Templates for {persona.label.toLowerCase()}s</h2><button onClick={() => onNavigate('create')}>108</button></div>
            <div className="a5-shelf">
              {TEMPLATES[persona.id].map((t) => (
                <button key={t.t} className="a5-tpl" onClick={() => toast.show(t.plus ? 'Plus template: coming soon' : `${t.t}: open and fill`)}>
                  <MiniPage kind={t.kind} title={t.t} width={104} />
                  {t.plus && <span className="a5-plus">Plus</span>}
                  <span>{t.t}</span>
                </button>
              ))}
            </div>
          </motion.section>

          <motion.button variants={item} className="a5-card a5-printer-strip" onClick={() => onNavigate('print')}>
            <span className="a5-doc-ico"><PrinterIcon state="idle" size={30} /></span>
            <span className="a5-ps-txt"><b>Seznik A4 Lite</b><small>Connected · paper loaded</small></span>
            <span className="a5-ps-bat"><BatteryIcon level={0.82} size={28} /> 82%</span>
          </motion.button>
        </motion.div>
      </AnimatePresence>
      {toast.node}
    </div>
  );
}
