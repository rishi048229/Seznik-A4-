import { ArrowRight, ArrowUp, Cloud, Laptop, Printer, Smartphone, Sparkles, Tablet, WandSparkles } from 'lucide-react';
import { motion } from 'motion/react';

import { GROUPS, TOOLS, USER, type GroupId } from './data';
import { Panel, Paper, Ring, SOFT, SPRING, inr, useS2, type PaperKind } from './ui';

const SHELF: { title: string; meta: string; kind: PaperKind; badge?: string }[] = [
  { title: 'Sharma Traders · GHS/143', meta: 'Tax invoice · 12 min', kind: 'invoice', badge: '₹23,435' },
  { title: 'Diwali offer poster', meta: 'Poster · 1 h', kind: 'poster' },
  { title: 'Fittings aisle price tags', meta: 'Price tags · 10:40', kind: 'tags' },
  { title: 'Rent receipts, Apr to Dec', meta: 'Rent receipt · yesterday', kind: 'receipt' },
  { title: 'Aarav, Hindi varnamala', meta: 'Tracing · yesterday', kind: 'worksheet' },
  { title: 'Class 6 fractions test', meta: 'Question paper · Sat', kind: 'paper' },
];

const SPACES: { id: GroupId; tint: string; keys: string[] }[] = [
  { id: 'business', tint: 'rgba(0, 180, 81, 0.16)', keys: ['invoice', 'price-tags', 'upi', 'offer'] },
  { id: 'kids', tint: 'rgba(240, 130, 60, 0.18)', keys: ['trace', 'maze', 'colour', 'stickers'] },
  { id: 'study', tint: 'rgba(40, 150, 200, 0.16)', keys: ['maths', 'paper', 'qpaper', 'omr'] },
];

const WEEK = [38, 52, 44, 61, 47, 72, 58];

export function HomePage() {
  const { go, toast } = useS2();
  return (
    <div className="s2-wrap">
      <section className="s2-hero">
        <motion.span className="s2-eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.05 }}>
          Tuesday, 22 December
        </motion.span>
        <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.04 }}>
          Good afternoon, {USER.first}.
          <br />
          <span>What are we printing?</span>
        </motion.h1>
        <motion.form className="s2-ask" initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...SPRING, delay: 0.1 }} onSubmit={(e) => (e.preventDefault(), toast('Assistant is drafting it on your Claude key…'))}>
          <Sparkles size={20} />
          <input placeholder="Bill Sharma Traders for 24 CPVC pipes and 10 bags of putty…" aria-label="Ask the Seznik Assistant" />
          <span className="s2-chip is-plain">Claude</span>
          <motion.button type="submit" className="s2-ask-send" aria-label="Ask" whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.92 }} transition={SOFT}>
            <ArrowUp size={20} />
          </motion.button>
        </motion.form>
        <motion.div className="s2-sugg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}>
          <button type="button" onClick={() => go('bills')}>
            <WandSparkles size={14} /> New GST invoice
          </button>
          <button type="button" onClick={() => go('create')}>
            <WandSparkles size={14} /> Rent receipts for January
          </button>
          <button type="button" onClick={() => go('create')}>
            <WandSparkles size={14} /> Hindi tracing for Aarav
          </button>
          <button type="button" onClick={() => go('create')}>
            <WandSparkles size={14} /> Print a PDF
          </button>
        </motion.div>
      </section>

      <div className="s2-section-h">
        <h2>Pick up where you left off</h2>
        <span className="s2-muted">Synced from all your devices</span>
        <span className="s2-right">
          <button type="button" className="s2-link">
            All documents <ArrowRight size={14} />
          </button>
        </span>
      </div>
      <div className="s2-shelf">
        {SHELF.map((d, i) => (
          <motion.button
            key={d.title}
            type="button"
            className="s2-doc"
            initial={{ opacity: 0, y: 24, rotate: i % 2 ? 1.5 : -1.5 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ ...SPRING, delay: 0.12 + i * 0.05 }}
            whileHover={{ y: -6 }}
            onClick={() => (d.kind === 'invoice' ? go('bills') : toast(`Opening ${d.title}`))}>
            <span className="s2-doc-sheet">
              <Paper kind={d.kind} />
              {d.badge ? <span className="s2-doc-badge">{d.badge}</span> : null}
            </span>
            <span>
              <b>{d.title}</b>
              <small>{d.meta}</small>
            </span>
          </motion.button>
        ))}
      </div>

      <div className="s2-section-h">
        <h2>Today</h2>
      </div>
      <div className="s2-grid">
        <Panel className="s2-printer" delay={0.15}>
          <div>
            <span className="s2-status">
              <span className="s2-live" /> Connected · Bluetooth
            </span>
            <h3 style={{ marginTop: 8 }}>Seznik A4 Lite</h3>
            <p className="s2-muted" style={{ fontSize: 13.5 }}>
              Printing GHS/25-26/143, copy 1 of 2
            </p>
            <div className="s2-stats3">
              <div>
                <small>Battery</small>
                <b>64%</b>
              </div>
              <div>
                <small>Paper</small>
                <b>Ready</b>
              </div>
              <div>
                <small>Today</small>
                <b>18 pp</b>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <button type="button" className="s2-btn is-sm" onClick={() => toast('Test page sent to A4 Lite')}>
                <Printer size={15} /> Test page
              </button>
              <button type="button" className="s2-btn is-sm is-quiet" onClick={() => go('me')}>
                Settings
              </button>
            </div>
          </div>
          <motion.img src="/printers/a4-lite.webp" alt="Seznik A4 Lite printer" initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ ...SPRING, delay: 0.3 }} />
        </Panel>

        <Panel delay={0.2}>
          <div className="s2-panel-h">
            <h2>Billed today</h2>
            <span className="s2-right">
              <button type="button" className="s2-link" onClick={() => go('bills')}>
                Bills <ArrowRight size={14} />
              </button>
            </span>
          </div>
          <div className="s2-big">{inr(48210)}</div>
          <span className="s2-muted" style={{ fontSize: 13 }}>
            6 bills · ₹7,354 GST
          </span>
          <div className="s2-bars" aria-hidden>
            {WEEK.map((v, i) => (
              <motion.span key={i} className={i === WEEK.length - 1 ? 'is-today' : undefined} initial={{ height: 4 }} animate={{ height: `${v}%` }} transition={{ ...SPRING, delay: 0.3 + i * 0.04 }} />
            ))}
          </div>
          <div className="s2-kpi-row">
            <span className="s2-muted">Unpaid · 4 bills</span>
            <b style={{ color: 'var(--s2-red)' }}>{inr(36900)}</b>
          </div>
          <div className="s2-kpi-row" style={{ paddingBottom: 0 }}>
            <span className="s2-muted">December so far</span>
            <b>{inr(284560)}</b>
          </div>
        </Panel>

        <Panel delay={0.25}>
          <div className="s2-panel-h">
            <h2>Sync & storage</h2>
            <span className="s2-right">
              <span className="s2-tag">PLUS</span>
            </span>
          </div>
          <div className="s2-sync">
            <Ring value={0.142} size={78} stroke={8}>
              <b>1.42</b>
              <small>of 10 GB</small>
            </Ring>
            <div>
              <b style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Cloud size={16} color="var(--s2-green-ink)" /> All synced
              </b>
              <span className="s2-muted" style={{ fontSize: 13 }}>
                2 min ago · print from anywhere is on
              </span>
            </div>
          </div>
          <div className="s2-devs">
            <div className="s2-dev-row">
              <Laptop size={16} /> Chrome, this computer <em>now</em>
            </div>
            <div className="s2-dev-row">
              <Smartphone size={16} /> Pixel 8 → A4 Lite <em>2 min</em>
            </div>
            <div className="s2-dev-row">
              <Tablet size={16} /> iPad, shop counter <em>3 days</em>
            </div>
          </div>
        </Panel>
      </div>

      <div className="s2-section-h">
        <h2>Spaces</h2>
        <span className="s2-right">
          <button type="button" className="s2-link" onClick={() => go('create')}>
            All {TOOLS.length} tools <ArrowRight size={14} />
          </button>
        </span>
      </div>
      <div className="s2-spaces">
        {SPACES.map((s, i) => {
          const g = GROUPS.find((x) => x.id === s.id)!;
          return (
            <Panel key={s.id} className="s2-space" delay={0.3 + i * 0.06} style={{ ['--tint' as string]: s.tint }}>
              <h3>{g.label}</h3>
              <p>{g.caption}</p>
              <div className="s2-space-tiles">
                {s.keys.map((k) => {
                  const t = TOOLS.find((x) => x.key === k)!;
                  return (
                    <motion.button key={k} type="button" className="s2-mini" whileHover={{ y: -4, scale: 1.04 }} whileTap={{ scale: 0.95 }} transition={SOFT} onClick={() => go(t.target ?? 'create')} style={{ ['--hue' as string]: g.hue }}>
                      <span className="s2-squircle">
                        <t.icon size={22} />
                      </span>
                      <span>{t.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
