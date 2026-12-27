/** A5 create: your profession's groups first, then everything else. Tap a persona chip to watch the order change. */
import { useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';

import type { AppPage } from '../types';
import { Icon, LockIcon } from './icons';
import { EVERYTHING, PERSONAS, TEMPLATES, type Persona, type PersonaId } from './data';
import { MiniPage, useSpotlight, useToast } from './parts';

const spring = { type: 'spring', stiffness: 420, damping: 34 } as const;

export function Create({ persona, onChoose, onNavigate }: { persona: Persona; onChoose: (id: PersonaId) => void; onNavigate: (p: AppPage) => void }) {
  const [open, setOpen] = useState<string | null>('PDF & convert');
  const toast = useToast();
  const spot = useSpotlight(EVERYTHING.length, 1700);
  const groups = persona.groups;

  return (
    <div className="a5-page a5-create">
      <motion.header className="a5-create-head" animate={{ backgroundColor: persona.tint }} transition={{ duration: 0.5 }}>
        <h1>Make a page</h1>
        <motion.label className="a5-search" initial="rest" whileHover="play" whileFocus="play">
          <Icon name="search" size={22} />
          <input placeholder={`Search ${persona.label.toLowerCase()} forms, PDF tools…`} aria-label="Search" />
        </motion.label>
        <div className="a5-pchips" role="tablist" aria-label="Show first for">
          {PERSONAS.map((p) => (
            <motion.button key={p.id} role="tab" aria-selected={p.id === persona.id} className={`a5-pchip${p.id === persona.id ? ' on' : ''}`} onClick={() => onChoose(p.id)} initial="rest" whileHover="play" whileTap="play" animate={p.id === persona.id ? 'play' : 'rest'}>
              {p.id === persona.id && <motion.span layoutId="a5-pchip-bg" className="a5-pchip-bg" transition={spring} />}
              <Icon name={p.glyph} size={20} />
              <span>{p.label}</span>
            </motion.button>
          ))}
        </div>
      </motion.header>

      <LayoutGroup>
        <div className="a5-stack">
          <motion.div layout className="a5-for" transition={spring}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={persona.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={spring}>
                <div className="a5-for-title">
                  <span className="a5-tag">First for you</span>
                  <h2>{persona.label} desk</h2>
                </div>
                {groups.map((g, gi) => (
                  <section key={g.title} className="a5-group">
                    <h3>{g.title}</h3>
                    <div className="a5-tiles">
                      {g.docs.map((d, i) => (
                        <motion.button
                          key={d.t}
                          className="a5-tile"
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0, transition: { delay: 0.05 + (gi * 4 + i) * 0.035 } }}
                          whileHover="play"
                          whileTap="play"
                          onClick={() => (d.tool ? onNavigate('tool') : toast.show(d.plus ? `${d.t} is a Plus template, coming soon` : `${d.t}: opens with your details filled`))}
                        >
                          <motion.span className="a5-tile-ico" variants={{ rest: { rotate: 0 }, play: { rotate: [0, -6, 0] } }}>
                            <Icon name={d.icon} size={28} />
                          </motion.span>
                          <b>{d.t}</b>
                          <small>{d.s}</small>
                          {d.plus && <span className="a5-tile-lock"><LockIcon locked size={18} /></span>}
                        </motion.button>
                      ))}
                    </div>
                  </section>
                ))}
                <div className="a5-shelf a5-shelf-in">
                  {TEMPLATES[persona.id].map((t) => (
                    <button key={t.t} className="a5-tpl" onClick={() => toast.show(t.plus ? 'Plus template: coming soon' : `${t.t}: open and fill`)}>
                      <MiniPage kind={t.kind} title={t.t} width={92} />
                      {t.plus && <span className="a5-plus">Plus</span>}
                      <span>{t.t}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </motion.div>

          <motion.section layout transition={spring} className="a5-else">
            <div className="a5-h2"><h2>Everything else</h2><span className="a5-count">108 templates · 41 PDF tools</span></div>
            {EVERYTHING.map((e, i) => {
              const isOpen = open === e.t;
              return (
                <motion.div layout key={e.t} className={`a5-row${isOpen ? ' open' : ''}`} transition={spring}>
                  <motion.button layout="position" className="a5-row-btn" onClick={() => setOpen(isOpen ? null : e.t)} animate={spot === i || isOpen ? 'play' : 'rest'} whileHover="play" aria-expanded={isOpen}>
                    <span className="a5-row-ico" style={{ background: e.tint }}><Icon name={e.icon} size={26} /></span>
                    <span className="a5-row-txt"><b>{e.t}</b><small>{e.items.slice(0, 3).join(', ')}…</small></span>
                    <span className="a5-row-n">{e.n}</span>
                    <motion.span className="a5-chev" animate={{ rotate: isOpen ? 90 : 0 }}>›</motion.span>
                  </motion.button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div className="a5-row-items" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25 }}>
                        <div>
                          {e.items.map((it) => (
                            <button key={it} className="a5-chip" onClick={() => toast.show(`${it}: opens the tool`)}>{it}</button>
                          ))}
                          {e.t === 'PDF & convert' && <span className="a5-chip ghost">+31 more</span>}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </motion.section>
        </div>
      </LayoutGroup>
      {toast.node}
    </div>
  );
}
