import { ArrowRight, BellRing, CloudCheck, Crown, FileClock, House, Printer, Receipt } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';

import { DOCS, OWNER, STORAGE, TOOLS } from './data';
import { CommandBox, Switch, rise, stagger, useS8 } from './parts';

const PICKS = [
  { icon: Receipt, tone: 'peach', title: 'Sharma Traders’ bill is ready to print', text: 'SEH/25-26/319 · 4 reams of A4 paper · ₹1,416', cta: 'Review and print', to: 'bills' as const },
  { icon: House, tone: 'mint', title: 'December rent receipt for Shop 12', text: 'You printed November’s on 1 Dec. Same tenant, same ₹18,000?', cta: 'Make it', to: 'create' as const },
  { icon: BellRing, tone: 'rose', title: '2 bills unpaid · ₹35,542', text: 'Mehta Builders owes ₹20,792 since yesterday', cta: 'See unpaid bills', to: 'bills' as const },
];

const SPACES = [
  { name: 'Business', tone: 'peach', keys: ['gst', 'estimate', 'tags', 'upi'] },
  { name: 'Kids', tone: 'sun', keys: ['trace', 'colour', 'maze', 'stickers'] },
  { name: 'Study', tone: 'sky', keys: ['maths', 'qpaper', 'paper', 'omr'] },
];

export function Home() {
  const { go, toast } = useS8();
  const [anywhere, setAnywhere] = useState(true);

  return (
    <motion.div variants={stagger} initial="hidden" animate="show">
      <motion.div variants={rise}>
        <CommandBox
          eyebrow={`Good afternoon, ${OWNER.first}`}
          title="What do you want to print?"
          placeholder="GST bill for Sharma Traders, 4 reams at ₹300"
          suggestions={['GST bill for Sharma Traders, 4 reams at ₹300', 'Agarwal bills', 'Rent receipt', 'Price tags for LED bulbs', 'Class 4 maths worksheet']}
        />
      </motion.div>

      <motion.div className="s8-sec-h" variants={rise} style={{ marginTop: 6 }}>
        <h2>Picked up for you</h2>
        <p>From your bills, prints and calendar</p>
      </motion.div>
      <motion.div className="s8-picks" variants={stagger}>
        {PICKS.map((p) => (
          <motion.button key={p.title} type="button" className="s8-pick" data-tone={p.tone} variants={rise} whileHover={{ y: -3 }} whileTap={{ scale: 0.98 }} onClick={() => go(p.to)}>
            <span className="s8-pick-top">
              <span className="s8-ic">
                <p.icon size={18} />
              </span>
              <b>{p.title}</b>
            </span>
            <p>{p.text}</p>
            <span className="s8-link">
              {p.cta} <ArrowRight size={14} />
            </span>
          </motion.button>
        ))}
      </motion.div>

      <div className="s8-home">
        <motion.section className="s8-card s8-pad" variants={rise}>
          <div className="s8-card-h">
            <span className="s8-ic" data-tone="indigo">
              <FileClock size={18} />
            </span>
            <div>
              <h2>Recent</h2>
              <p>Bills, documents and prints, on every device</p>
            </div>
            <span className="s8-sp" />
            <button type="button" className="s8-link" onClick={() => go('bills')}>
              All <ArrowRight size={14} />
            </button>
          </div>
          <motion.div className="s8-docs" variants={stagger}>
            {DOCS.map((d) => (
              <motion.div key={d.id} className="s8-doc" data-tone={d.tone} variants={rise}>
                <span className="s8-ic">
                  <d.icon size={17} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <b>{d.title}</b>
                  <span className="m">
                    {d.meta} · <span className="s8-badge" data-s={d.status} style={{ height: 19, fontSize: 11 }}>{d.status}</span>
                  </span>
                </div>
                <span className="when">{d.when}</span>
                <motion.button type="button" className="s8-icbtn" aria-label={`Print ${d.title}`} whileTap={{ scale: 0.9 }} onClick={() => toast(`Printing ${d.title.split(' · ')[0].toLowerCase()} on A4 HD`)}>
                  <Printer size={16} />
                </motion.button>
              </motion.div>
            ))}
          </motion.div>
        </motion.section>

        <div className="s8-stack">
          <motion.section className="s8-card s8-pad" variants={rise}>
            <div className="s8-status-row">
              <span className="s8-printer-img">
                <img src="/printers/a4-hd.webp" alt="" />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>Seznik A4 HD</b>
                <span>
                  <span className="s8-led" style={{ display: 'inline-block', marginRight: 6, verticalAlign: 1 }} />
                  Ready · Bluetooth · 78%
                </span>
              </div>
            </div>
            <div className="s8-bar" style={{ marginTop: 14 }}>
              <i style={{ width: '78%', background: '#1fb57a', borderRadius: 99 }} />
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button type="button" className="s8-btn s8-out s8-sm" onClick={() => toast('Test page sent')}>
                Test page
              </button>
              <button type="button" className="s8-btn s8-out s8-sm" onClick={() => toast('Looking for printers…')}>
                Change
              </button>
            </div>
          </motion.section>

          <motion.section className="s8-card s8-pad" variants={rise} style={{ display: 'grid', gap: 10 }}>
            <div className="s8-status-row">
              <span className="s8-ic" data-tone="mint">
                <CloudCheck size={18} />
              </span>
              <div>
                <b>Synced</b>
                <span>Phone and this PC match · 1 min ago</span>
              </div>
            </div>
            <div className="s8-toggle-row">
              Print from anywhere
              <Switch on={anywhere} onChange={setAnywhere} label="Print from anywhere" />
            </div>
          </motion.section>

          <motion.section className="s8-card s8-pad" variants={rise} style={{ display: 'grid', gap: 10 }}>
            <div className="s8-status-row">
              <span className="s8-ic" data-tone="indigo">
                <Crown size={18} />
              </span>
              <div style={{ flex: 1 }}>
                <b>Seznik Plus</b>
                <span>
                  {STORAGE.used} GB of {STORAGE.total} GB cloud storage
                </span>
              </div>
            </div>
            <div className="s8-bar">
              {STORAGE.parts.map((p) => (
                <i key={p.label} style={{ width: `${(p.value / STORAGE.total) * 100}%`, background: p.color }} />
              ))}
            </div>
            <button type="button" className="s8-link" onClick={() => go('me')}>
              Plan and storage <ArrowRight size={14} />
            </button>
          </motion.section>
        </div>
      </div>

      <motion.div className="s8-sec-h" variants={rise}>
        <h2>Spaces</h2>
        <p>Shortcuts by what you are doing</p>
        <span className="s8-sp" />
        <button type="button" className="s8-link" onClick={() => go('create')}>
          All 41 tools <ArrowRight size={14} />
        </button>
      </motion.div>
      <motion.div className="s8-spaces" variants={stagger}>
        {SPACES.map((s) => (
          <motion.div key={s.name} className="s8-card s8-space" data-tone={s.tone} variants={rise}>
            <div className="s8-card-h" style={{ marginBottom: 8 }}>
              <h2>{s.name}</h2>
            </div>
            <div className="s8-space-list">
              {s.keys.map((k) => {
                const t = TOOLS.find((x) => x.key === k)!;
                return (
                  <button key={k} type="button" onClick={() => (k === 'gst' || k === 'estimate' ? go('bills') : go('create'))}>
                    <span className="s8-ic">
                      <t.icon size={15} />
                    </span>
                    {t.label}
                  </button>
                );
              })}
            </div>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}
