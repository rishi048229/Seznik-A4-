import { ArrowRight, BatteryMedium, Check, CloudCheck, Crown, FileText, IdCard, IndianRupee, Mic, Printer, Receipt, ScanLine, SendHorizontal, Sparkles, Tags, Wallet } from 'lucide-react';
import { motion } from 'motion/react';

import { BUSINESS, OWNER, RECENT, STORAGE, TODAY, TOOLS } from './data';
import { Hi, Mark, Switch, inr, press, rise, stagger, useS7 } from './parts';
import { useState } from 'react';

const HERO = [
  { key: 'pdf', label: 'Print a file', hi: 'फ़ाइल प्रिंट करें', text: 'PDF, Word or photo from this laptop', icon: FileText, tone: 'saffron' },
  { key: 'scan', label: 'Scan & sign', hi: 'स्कैन करें', text: 'Use the phone camera, sign and print', icon: ScanLine, tone: 'violet' },
  { key: 'tags', label: 'Price tags', hi: 'प्राइस टैग', text: 'MRP, offer and barcode', icon: Tags, tone: 'rose' },
  { key: 'id', label: 'Aadhaar & ID copy', hi: 'आधार कॉपी', text: 'Front and back on one page', icon: IdCard, tone: 'sky' },
];

const SPACES: { key: 'business' | 'kids' | 'study'; label: string; hi: string; tone: string; tools: string[] }[] = [
  { key: 'business', label: 'Business', hi: 'व्यापार', tone: 'saffron', tools: ['gst', 'estimate', 'card', 'rent'] },
  { key: 'kids', label: 'Kids', hi: 'बच्चे', tone: 'sun', tools: ['trace', 'colour', 'maze', 'stickers'] },
  { key: 'study', label: 'Study', hi: 'पढ़ाई', tone: 'sky', tools: ['maths', 'qpaper', 'paper', 'omr'] },
];

export function Home() {
  const { go, openPrinter, toast } = useS7();
  const [anywhere, setAnywhere] = useState(true);
  const [ask, setAsk] = useState('');

  return (
    <motion.div variants={stagger} initial="hidden" animate="show">
      <motion.div className="s7-hello" variants={rise}>
        <div style={{ flex: 1, minWidth: 260 }}>
          <h1>Namaste, {OWNER.first} ji</h1>
          <p>
            Monday, 22 December · {BUSINESS.name} <Hi>· नमस्ते</Hi>
          </p>
        </div>
        <div className="s7-today">
          <div className="s7-today-item">
            <span className="s7-ico sm" data-tone="teal">
              <Receipt size={22} />
            </span>
            <div>
              <b className="num">{inr(TODAY.amount)}</b>
              <span>{TODAY.bills} bills today</span>
            </div>
          </div>
          <button type="button" className="s7-today-item" onClick={() => go('bills')} style={{ textAlign: 'left' }}>
            <span className="s7-ico sm" data-tone="rose">
              <Wallet size={22} />
            </span>
            <div>
              <b className="num">{inr(TODAY.unpaidAmount)}</b>
              <span>{TODAY.unpaid} bills not paid</span>
            </div>
          </button>
        </div>
      </motion.div>

      <div className="s7-hero">
        <motion.button type="button" className="s7-big feature" variants={rise} {...press} onClick={() => go('bills')}>
          <span className="s7-receipt-art" aria-hidden>
            <i className="dark" />
            <i />
            <i style={{ width: '80%' }} />
            <i />
            <i style={{ width: '70%' }} />
            <i />
            <i style={{ width: '85%' }} />
            <i className="t" />
          </span>
          <span className="s7-go" aria-hidden>
            <ArrowRight size={28} />
          </span>
          <span className="s7-ico">
            <IndianRupee size={36} />
          </span>
          <b>Make a GST bill</b>
          <Hi>जीएसटी बिल बनाएँ</Hi>
          <p>Customer, items, print. CGST and SGST worked out for you.</p>
          <span className="s7-resume">
            <Receipt size={18} /> Continue: Sharma Traders · ₹2,083
          </span>
        </motion.button>
        {HERO.map((h) => (
          <motion.button key={h.key} type="button" className="s7-big" data-tone={h.tone} variants={rise} {...press} onClick={() => go('create')}>
            <span className="s7-go" aria-hidden>
              <ArrowRight size={22} />
            </span>
            <span className="s7-ico" data-tone={h.tone}>
              <h.icon size={28} />
            </span>
            <b>{h.label}</b>
            <Hi>{h.hi}</Hi>
            <p>{h.text}</p>
          </motion.button>
        ))}
      </div>

      <div className="s7-status">
        <motion.div className="s7-card s7-card-pad" variants={rise}>
          <div className="s7-printer">
            <div className="s7-printer-photo">
              <img src="/printers/a4-hd.webp" alt="Seznik A4 HD printer" />
            </div>
            <div style={{ flex: 1, minWidth: 0, display: 'grid', gap: 8 }}>
              <div className="s7-okline">
                <span className="tick">
                  <Check size={20} strokeWidth={3} />
                </span>
                Printer is ready
              </div>
              <span className="s7-sub">Seznik A4 HD · connected by Bluetooth</span>
              <div className="s7-kv">
                <span>
                  <BatteryMedium size={16} style={{ verticalAlign: -3 }} /> Battery
                </span>
                <b>78%</b>
              </div>
              <div className="s7-meter">
                <i style={{ width: '78%', background: '#22a35a' }} />
              </div>
            </div>
          </div>
          <div className="s7-btnrow" style={{ display: 'flex', gap: 10, marginTop: 18 }}>
            <button type="button" className="s7-btn soft" onClick={() => openPrinter({ title: 'a test page', pages: 1 })}>
              <Printer size={20} /> Test print
            </button>
            <button type="button" className="s7-btn ghost" onClick={() => openPrinter()}>
              Change printer
            </button>
          </div>
        </motion.div>

        <motion.div className="s7-card s7-card-pad" variants={rise} style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          <div className="s7-okline">
            <span className="tick" style={{ background: 'var(--sky-soft)', color: 'var(--sky-ink)' }}>
              <CloudCheck size={19} />
            </span>
            Everything is saved
          </div>
          <span className="s7-sub">Phone and this laptop show the same bills and documents.</span>
          <div className="s7-switch-row">
            <span>
              Print from anywhere
              <br />
              <span className="s7-sub" style={{ fontWeight: 600, fontSize: 14 }}>
                Jobs go to your phone
              </span>
            </span>
            <Switch on={anywhere} onChange={(v) => { setAnywhere(v); toast(v ? 'Print from anywhere is on' : 'Print from anywhere is off'); }} label="Print from anywhere" />
          </div>
        </motion.div>

        <motion.div className="s7-card s7-card-pad" variants={rise} style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          <div className="s7-okline">
            <span className="tick" style={{ background: '#fff0d6', color: '#8a4b00' }}>
              <Crown size={18} />
            </span>
            Seznik Plus
          </div>
          <span className="s7-sub">Cloud storage</span>
          <div className="s7-kv">
            <b className="num" style={{ fontSize: 22 }}>
              {STORAGE.used} GB
            </b>
            <span>of {STORAGE.total} GB used</span>
          </div>
          <div className="s7-meter">
            {STORAGE.parts.map((p) => (
              <i key={p.label} data-tone={p.tone} style={{ width: `${(p.value / STORAGE.total) * 100}%`, background: 'var(--t)' }} />
            ))}
          </div>
          <button type="button" className="s7-link" onClick={() => go('me')}>
            See plan and storage <ArrowRight size={18} />
          </button>
        </motion.div>
      </div>

      <motion.div className="s7-ask" variants={rise}>
        <span className="s7-ico">
          <Sparkles size={30} />
        </span>
        <div style={{ minWidth: 0 }}>
          <h3>
            Ask Seznik Assistant <Hi>· बोलकर बिल बनाएँ</Hi>
          </h3>
          <p>Say what you need. It makes the bill, you check it and print.</p>
          <form
            className="s7-ask-field"
            onSubmit={(e) => {
              e.preventDefault();
              go('bills');
            }}>
            <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Bill for Sharma Traders, 4 reams at ₹300" aria-label="Ask the assistant" />
            <button type="button" className="mic" aria-label="Speak">
              <Mic size={22} />
            </button>
            <button type="submit" aria-label="Send">
              <SendHorizontal size={22} />
            </button>
          </form>
        </div>
        <div className="s7-ask-side">
          <span className="s7-ask-badge">
            <Mark id="anthropic" /> Your Claude key
          </span>
        </div>
      </motion.div>

      <section className="s7-section">
        <div className="s7-section-h">
          <h2>Continue</h2>
          <Hi>जहाँ छोड़ा था</Hi>
          <span className="sp" />
          <button type="button" className="s7-link" onClick={() => go('bills')}>
            All documents <ArrowRight size={18} />
          </button>
        </div>
        <motion.div className="s7-recent" variants={stagger}>
          {RECENT.map((r) => (
            <motion.article key={r.id} className="s7-doc" data-tone={r.tone} variants={rise} whileHover={{ y: -4 }}>
              <div className="s7-doc-thumb">
                <span className="s7-doc-pages">
                  {r.pages} {r.pages === 1 ? 'page' : 'pages'}
                </span>
                <div className="s7-doc-sheet">
                  <i />
                  <i />
                  <i style={{ width: '80%' }} />
                  <i />
                  <i style={{ width: '60%' }} />
                  <r.icon size={22} style={{ marginTop: 4 }} />
                </div>
              </div>
              <div className="s7-doc-body">
                <b>{r.title}</b>
                <span>{r.kind}</span>
                <div className="s7-doc-foot">
                  <span className="s7-pill" data-s={r.status}>
                    {r.status === 'printed' ? `Printed ${r.when}` : r.status === 'phone' ? 'Sent to phone' : 'Saved'}
                  </span>
                  <span className="sp" />
                  <motion.button type="button" className="s7-iconbtn" aria-label={`Print ${r.title} again`} whileTap={{ scale: 0.9 }} onClick={() => openPrinter({ title: r.title.split(' · ')[0].toLowerCase(), pages: r.pages })}>
                    <Printer size={22} />
                  </motion.button>
                </div>
              </div>
            </motion.article>
          ))}
        </motion.div>
      </section>

      <section className="s7-section">
        <div className="s7-section-h">
          <h2>For your shop and home</h2>
          <Hi>दुकान और घर के लिए</Hi>
          <span className="sp" />
          <button type="button" className="s7-link" onClick={() => go('create')}>
            All 44 tools <ArrowRight size={18} />
          </button>
        </div>
        <motion.div className="s7-spaces" variants={stagger}>
          {SPACES.map((s) => {
            return (
              <motion.div key={s.key} className="s7-space" data-tone={s.tone} variants={rise}>
                <div className="s7-space-h">
                  <span className="s7-ico" data-tone={s.tone}>
                    {s.key === 'business' ? <Receipt size={26} /> : s.key === 'kids' ? <Sparkles size={26} /> : <FileText size={26} />}
                  </span>
                  <div>
                    <b>{s.label}</b>
                    <Hi>{s.hi}</Hi>
                  </div>
                </div>
                <div className="s7-space-grid">
                  {s.tools.map((key) => {
                    const t = TOOLS.find((x) => x.key === key)!;
                    return (
                      <motion.button key={key} type="button" className="s7-mini" data-tone={s.tone} onClick={() => (key === 'gst' || key === 'estimate' ? go('bills') : go('create'))} whileTap={{ scale: 0.96 }}>
                        <span className="s7-ico" data-tone={s.tone}>
                          <t.icon size={22} />
                        </span>
                        {t.label}
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </section>
    </motion.div>
  );
}
