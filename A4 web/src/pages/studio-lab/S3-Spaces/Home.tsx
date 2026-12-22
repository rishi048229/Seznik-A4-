import { ArrowRight, ArrowUpRight, BatteryMedium, Bluetooth, Cloud, Laptop, MessageSquareText, MoreHorizontal, Printer, Send, Smartphone, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import type { StudioPage } from '../types';
import { HERO, RECENTS, SPACES, STORAGE, TOOLS, USER, spaceOf, type SpaceId } from './data';
import { EASE, Thumb, Tone, spaceVars } from './parts';

const ASK: Record<SpaceId, string[]> = {
  business: ['Bill Gupta Electricals for 20 LED bulbs', 'Which bills are still unpaid?', 'Price tags for the fan shelf'],
  office: ['Rent receipts Jan–Mar for Mr. Kulkarni', 'Salary slip for Ravi, December', 'NOC for the shop lease'],
  personal: ['Make my resume one page', 'Biodata in Hindi and English', 'Passport photos, 8 on a page'],
  kids: ['Tracing sheet for Aarav’s name', 'An easy jungle maze', 'Reward chart for brushing teeth'],
  study: ['10 fraction sums for Class 5', '50-question OMR sheet', 'Flashcards: capitals of states'],
};

export function HomeScreen({ space, onSpace, onNavigate }: { space: SpaceId; onSpace: (s: SpaceId) => void; onNavigate: (p: StudioPage) => void }) {
  const sp = spaceOf(space);
  const hero = HERO[space];
  const tools = TOOLS[space].slice(0, 9);
  const recents = RECENTS[space];
  const [filter, setFilter] = useState<'all' | 'web' | 'phone'>('all');
  const shown = recents.filter((r) => filter === 'all' || r.device === filter);
  const hour = 14;
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="s3-home">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={space} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.28, ease: EASE }}>
          <section className="s3-hero">
            <div className="s3-hero-copy">
              <span className="s3-eyebrow">
                <i className="s3-dot" /> {sp.name} space
              </span>
              <h1>
                {greet}, {USER.name.split(' ')[0]}
              </h1>
              <p>{hero.line}</p>
              <div className="s3-next">
                {hero.next.map((n, i) => (
                  <motion.button
                    key={n.t}
                    type="button"
                    className="s3-next-i"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.12 + i * 0.06, duration: 0.3, ease: EASE }}
                    whileHover={{ y: -1 }}>
                    <i className="s3-dot" />
                    <span>
                      <b>{n.t}</b>
                      <small>{n.m}</small>
                    </span>
                    <ArrowRight size={15} />
                  </motion.button>
                ))}
              </div>
              <dl className="s3-hero-stats">
                {hero.stats.map((s) => (
                  <div key={s.k}>
                    <dt>{s.k}</dt>
                    <dd>{s.v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="s3-hero-start">
              <span className="s3-hero-start-t">Start in {sp.name}</span>
              {TOOLS[space].slice(0, 3).map((t, i) => (
                <motion.button
                  key={t.key}
                  type="button"
                  className={`s3-hero-btn${i === 0 ? ' is-main' : ''}`}
                  whileHover={{ x: 3 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onNavigate(space === 'business' && i === 0 ? 'bills' : 'create')}>
                  <span className="s3-hero-btn-ic">
                    <t.icon size={19} />
                  </span>
                  <span className="s3-grow">
                    <b>{t.label}</b>
                    <small>{t.hint}</small>
                  </span>
                  <ArrowRight size={17} />
                </motion.button>
              ))}
            </div>
            <div className="s3-hero-sheets" aria-hidden>
              <Thumb kind={recents[2]?.thumb ?? 'list'} />
              <Thumb kind={recents[1]?.thumb ?? 'list'} />
              <Thumb kind={recents[0]?.thumb ?? 'list'} />
            </div>
          </section>

          <div className="s3-home-grid">
            <div className="s3-home-main">
              <section className="s3-sec">
                <header className="s3-sec-h">
                  <h2>Tools in {sp.name}</h2>
                  <button type="button" className="s3-link" onClick={() => onNavigate('create')}>
                    All {TOOLS[space].length} tools <ArrowRight size={15} />
                  </button>
                </header>
                <div className="s3-tools">
                  {tools.map((t, i) => (
                    <motion.button
                      key={t.key}
                      type="button"
                      className="s3-tool"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.04 + i * 0.03, duration: 0.3, ease: EASE }}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => onNavigate(t.key === 'bill' || t.key === 'estimate' ? 'bills' : 'create')}>
                      <span className="s3-tool-ic">
                        <t.icon size={20} />
                      </span>
                      <b>{t.label}</b>
                      <small>{t.hint}</small>
                      {t.tag ? <em className="s3-tag">{t.tag}</em> : null}
                    </motion.button>
                  ))}
                  <motion.button type="button" className="s3-tool is-all" whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} onClick={() => onNavigate('create')}>
                    <span className="s3-tool-ic">
                      <ArrowRight size={20} />
                    </span>
                    <b>All tools</b>
                    <small>{TOOLS[space].length} in {sp.name}, 51 in all</small>
                  </motion.button>
                </div>
              </section>

              <section className="s3-sec">
                <header className="s3-sec-h">
                  <h2>Recent in {sp.name}</h2>
                  <div className="s3-seg" role="group" aria-label="Show">
                    {(
                      [
                        ['all', 'All'],
                        ['web', 'Made here'],
                        ['phone', 'From phone'],
                      ] as const
                    ).map(([k, l]) => (
                      <button key={k} type="button" aria-pressed={filter === k} className={filter === k ? 'is-on' : ''} onClick={() => setFilter(k)}>
                        {l}
                      </button>
                    ))}
                  </div>
                </header>
                <ul className="s3-recents">
                  <AnimatePresence initial={false}>
                    {shown.map((r, i) => (
                      <motion.li
                        key={r.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ delay: i * 0.035, duration: 0.28, ease: EASE }}
                        className="s3-recent">
                        <Thumb kind={r.thumb} size="s" />
                        <div className="s3-grow s3-recent-t">
                          <b>{r.title}</b>
                          <small>
                            {r.kind}
                            {r.pages ? ` · ${r.pages} pages` : ''}
                          </small>
                        </div>
                        {r.status ? <Tone tone={r.status.tone}>{r.status.label}</Tone> : <span />}
                        <span className="s3-recent-when">
                          {r.device === 'phone' ? <Smartphone size={13} /> : <Laptop size={13} />}
                          {r.when}
                        </span>
                        <span className="s3-recent-act">
                          <button type="button" className="s3-ibtn" aria-label={`Print ${r.title}`}>
                            <Printer size={16} />
                          </button>
                          <button type="button" className="s3-ibtn" aria-label="More">
                            <MoreHorizontal size={16} />
                          </button>
                        </span>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                  {shown.length === 0 ? (
                    <li className="s3-empty">
                      <Smartphone size={22} />
                      <b>Nothing from the phone here yet</b>
                      <small>Documents you make in the phone app show up here as soon as they sync.</small>
                    </li>
                  ) : null}
                </ul>
              </section>
            </div>

            <aside className="s3-rail">
              <section className="s3-card s3-printer">
                <div className="s3-card-h">
                  <span className="s3-card-ic">
                    <Printer size={18} />
                  </span>
                  <div className="s3-grow">
                    <b>Seznik A4 HD</b>
                    <small>
                      <Bluetooth size={12} /> Connected · ready
                    </small>
                  </div>
                  <Tone tone="ok">Ready</Tone>
                </div>
                <div className="s3-meters">
                  <div>
                    <span>
                      <BatteryMedium size={14} /> Battery
                    </span>
                    <b>82%</b>
                    <i className="s3-meter">
                      <motion.i initial={{ width: 0 }} animate={{ width: '82%' }} transition={{ duration: 0.9, ease: EASE }} />
                    </i>
                  </div>
                  <div>
                    <span>Paper roll</span>
                    <b>≈ 60 sheets</b>
                    <i className="s3-meter is-warn">
                      <motion.i initial={{ width: 0 }} animate={{ width: '34%' }} transition={{ duration: 0.9, delay: 0.1, ease: EASE }} />
                    </i>
                  </div>
                </div>
                <p className="s3-card-note">Print from anywhere is on: jobs from your phone print here when this tab is open.</p>
              </section>

              <section className="s3-card s3-ask">
                <div className="s3-card-h">
                  <span className="s3-card-ic is-sp">
                    <Sparkles size={18} />
                  </span>
                  <div className="s3-grow">
                    <b>Seznik Assistant</b>
                    <small>On your Claude key</small>
                  </div>
                </div>
                <label className="s3-ask-box">
                  <MessageSquareText size={17} />
                  <input placeholder={`Ask for anything in ${sp.name}…`} />
                  <button type="button" aria-label="Send">
                    <Send size={15} />
                  </button>
                </label>
                <div className="s3-ask-sugs">
                  {ASK[space].map((q) => (
                    <button key={q} type="button">
                      {q}
                    </button>
                  ))}
                </div>
              </section>

              <section className="s3-card">
                <div className="s3-card-h">
                  <span className="s3-card-ic">
                    <Cloud size={18} />
                  </span>
                  <div className="s3-grow">
                    <b>Plus · cloud storage</b>
                    <small>
                      {STORAGE.usedGb} GB of {STORAGE.totalGb} GB used
                    </small>
                  </div>
                  <button type="button" className="s3-link" onClick={() => onNavigate('me')}>
                    Manage
                  </button>
                </div>
                <div className="s3-stack" role="img" aria-label="Storage used per space">
                  {STORAGE.bySpace.map((b, i) => (
                    <motion.i
                      key={b.id}
                      style={{ background: spaceOf(b.id).c }}
                      title={`${spaceOf(b.id).name}: ${b.gb} GB`}
                      initial={{ width: 0 }}
                      animate={{ width: `${(b.gb / STORAGE.totalGb) * 100}%` }}
                      transition={{ duration: 0.7, delay: 0.1 + i * 0.06, ease: EASE }}
                    />
                  ))}
                </div>
                <ul className="s3-legend">
                  {STORAGE.bySpace.map((b) => (
                    <li key={b.id}>
                      <i style={{ background: spaceOf(b.id).c }} />
                      {spaceOf(b.id).name} <span>{b.gb} GB</span>
                    </li>
                  ))}
                </ul>
              </section>
            </aside>
          </div>
        </motion.div>
      </AnimatePresence>

      <section className="s3-sec s3-others">
        <header className="s3-sec-h">
          <h2>Your spaces</h2>
          <span className="s3-muted">Each space keeps its own tools and recent work</span>
        </header>
        <div className="s3-space-cards">
          {SPACES.map((s) => (
            <motion.button
              key={s.id}
              type="button"
              className={`s3-space-card${s.id === space ? ' is-on' : ''}`}
              style={spaceVars(s.id)}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                onSpace(s.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}>
              <span className="s3-space-card-top">
                <i className="s3-dot" />
                <b>{s.name}</b>
                {s.id === space ? <em>You are here</em> : <ArrowUpRight size={16} />}
              </span>
              <small>{s.blurb}</small>
              <span className="s3-space-card-foot">
                {TOOLS[s.id].length} tools · {RECENTS[s.id].length} recent
              </span>
              <span className="s3-space-card-ics">
                {TOOLS[s.id].slice(0, 4).map((t) => (
                  <i key={t.key}>
                    <t.icon size={14} />
                  </i>
                ))}
              </span>
            </motion.button>
          ))}
        </div>
      </section>
    </div>
  );
}
