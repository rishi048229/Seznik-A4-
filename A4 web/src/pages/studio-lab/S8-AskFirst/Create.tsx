import { Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';

import { CATS, TOOLS, type Cat } from './data';
import { CommandBox, Hl, rise, stagger, useS8 } from './parts';

export function Create() {
  const { go, ask } = useS8();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Cat | 'All'>('All');
  const ql = q.trim().toLowerCase();
  const found = TOOLS.filter((t) => (cat === 'All' || t.cat === cat) && (!ql || `${t.label} ${t.hint} ${t.words ?? ''}`.toLowerCase().includes(ql)));
  const cats = CATS.filter((c) => found.some((t) => t.cat === c.id));

  return (
    <motion.div variants={stagger} initial="hidden" animate="show">
      <motion.div variants={rise}>
        <CommandBox
          eyebrow="Create"
          title="What do you want to print?"
          placeholder="Search 41 tools, or describe the page you need"
          suggestions={['Visiting cards with my UPI', 'Rent receipt', 'Marriage biodata in Hindi', 'Name stickers', 'OMR sheet']}
          query={q}
          onQuery={setQ}
        />
      </motion.div>

      <div className="s8-create">
        <motion.nav className="s8-cats" aria-label="Categories" variants={rise}>
          <button type="button" aria-pressed={cat === 'All'} onClick={() => setCat('All')}>
            <i /> All tools <em>{TOOLS.length}</em>
          </button>
          {CATS.map((c) => (
            <button key={c.id} type="button" data-tone={c.tone} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>
              <i /> {c.id} <em>{TOOLS.filter((t) => t.cat === c.id).length}</em>
            </button>
          ))}
        </motion.nav>

        <div>
          {found.length === 0 ? (
            <motion.div className="s8-empty" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <span className="s8-orb" style={{ width: 44, height: 44 }}>
                <Sparkles size={20} />
              </span>
              <b>No tool for “{q}” yet</b>
              <p>The Assistant can usually make it from a sentence, as a clean A4 page you can print.</p>
              <button type="button" className="s8-btn s8-pri" onClick={() => ask(`Make a page: ${q}`)}>
                <Sparkles size={16} /> Ask the Assistant to make it
              </button>
            </motion.div>
          ) : null}
          {cats.map((c) => {
            const list = found.filter((t) => t.cat === c.id);
            return (
              <section key={c.id} className="s8-cat" data-tone={c.tone}>
                <div className="s8-cat-h">
                  <h2>{c.id}</h2>
                  <span>{list.length}</span>
                </div>
                <motion.div className="s8-tools" variants={stagger} initial="hidden" animate="show" key={`${c.id}-${ql}-${cat}`}>
                  {list.map((t) => (
                    <motion.button
                      key={t.key}
                      type="button"
                      className="s8-tool"
                      data-tone={c.tone}
                      variants={rise}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => (c.id === 'Bills & shop' && ['gst', 'estimate', 'bos'].includes(t.key) ? go('bills') : undefined)}>
                      <span className="s8-ic lg">
                        <t.icon size={20} />
                      </span>
                      <span className="grow">
                        <b>
                          <Hl text={t.label} q={q.trim()} />
                        </b>
                        <span>{t.hint}</span>
                      </span>
                    </motion.button>
                  ))}
                </motion.div>
              </section>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
