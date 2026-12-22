import { ArrowRight, ArrowUpRight, Bot, Check, Cloud, FileDown, HardDrive, History, IdCard, Laptop, Maximize2, Minus, Moon, Plug, Send, Smartphone, type LucideIcon } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import { TOOL_SECTIONS } from '~/tools';
import type { Nav } from './index';
import { AGREEMENT_COUNT, COMPARE, KIDS_GROUPS, LABEL_COUNT, PAPER_COUNT, STUDY_GROUPS, TOOL_COUNT } from './data';
import { Count, EASE, Head, Invoice, Item, Reveal, Stagger } from './parts';

const ORBIT = ['GST bills', 'Kids corner', 'Study', 'Labels', 'Canvas', 'Cloud sync', 'Print anywhere', 'AI assistant', 'MCP', 'Agreements', 'Posters', 'Resume'];
const JUMPS = [
  { id: 'v10f-studio', t: 'Studio tools' },
  { id: 'v10f-kids', t: 'Kids & study' },
  { id: 'v10f-layers', t: 'Cloud, anywhere, AI' },
  { id: 'v10f-compare', t: 'Web vs app' },
  { id: 'v10f-data', t: 'Your data' },
];

export function FeaturesPage({ go }: { go: Nav }) {
  return (
    <>
      <FeatHero />
      <Studio />
      <BuiltIn />
      <KidsStudy />
      <Layers />
      <Compare />
      <DataChoice />
      <section className="v10-sec v10-final">
        <div className="v10-wrap">
          <Reveal className="v10-final-card is-simple" y={40}>
            <div className="v10-final-copy">
              <span className="v10-kicker">
                <i aria-hidden /> nothing to install
              </span>
              <h2 className="v10-h2">Open the Studio and print.</h2>
              <p className="v10-lead">It runs in your browser. No account needed. Connect a printer in Chrome or Edge, or send the page to your phone.</p>
              <div className="v10-cta-row">
                <a href="/studio" className="v10-btn v10-btn-primary v10-btn-lg">
                  Open the Studio <ArrowRight size={18} />
                </a>
                <button type="button" className="v10-btn v10-btn-ghost v10-btn-lg" onClick={() => go('printers')}>
                  See the printers
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}

function FeatHero() {
  const reduce = useReducedMotion();
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  return (
    <section className="v10-page-hero">
      <span className="v10-glow g1" aria-hidden />
      <div className="v10-wrap v10-page-hero-in">
        <div>
          <motion.span className="v10-kicker" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
            <i aria-hidden /> Features
          </motion.span>
          <motion.h1
            className="v10-h1 v10-h1-page"
            initial={reduce ? false : { opacity: 0, y: 30, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 1, delay: 0.1, ease: EASE }}>
            Every feature, <span className="v10-grad-text">mapped.</span>
          </motion.h1>
          <motion.p className="v10-lead" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3, ease: EASE }}>
            Bills, agreements, resumes, worksheets, stickers and posters on the phone and the website. Then the network on top: cloud sync, printing from
            anywhere and your own AI.
          </motion.p>
          <motion.div className="v10-jumps" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.5 }}>
            {JUMPS.map((j) => (
              <button key={j.id} type="button" onClick={() => jump(j.id)}>
                {j.t} <ArrowRight size={14} />
              </button>
            ))}
          </motion.div>
        </div>
        <motion.div className="v10-orbit" aria-hidden initial={reduce ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.2, delay: 0.2, ease: EASE }}>
          <span className="v10-orbit-ring r1" />
          <span className="v10-orbit-ring r2" />
          <span className="v10-orbit-ring r3" />
          <div className="v10-orbit-spin">
            {ORBIT.map((t, i) => (
              <span key={t} className="v10-orbit-item" style={{ ['--a' as string]: `${(360 / ORBIT.length) * i}deg`, ['--r' as string]: i % 2 ? '36cqw' : '47cqw' }}>
                <span>{t}</span>
              </span>
            ))}
          </div>
          <span className="v10-orbit-core">
            <b className="v10-mono">
              <Count to={TOOL_COUNT} />
            </b>
            <small>tools</small>
          </span>
        </motion.div>
      </div>
    </section>
  );
}

function Studio() {
  return (
    <section className="v10-sec" id="v10f-studio">
      <div className="v10-wrap">
        <Head
          kicker="The Studio"
          title={
            <>
              Every tool, <span className="v10-grad-text">grouped.</span>
            </>
          }
          lead="The same groups as the phone app. Pick one and start typing. Your details are saved in this browser for next time."
        />
        <Stagger className="v10-clusters" gap={0.08}>
          {TOOL_SECTIONS.map((section) => (
            <Item key={section.title} className="v10-cluster">
              <div className="v10-cluster-head">
                <h3>{section.title}</h3>
                <span className="v10-mono">{section.caption}</span>
              </div>
              <ul>
                {section.tools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <li key={tool.key}>
                      <a href={tool.path}>
                        <Icon size={16} />
                        <span>{tool.label}</span>
                        {tool.tag ? <em className="v10-mono">new</em> : null}
                        <ArrowUpRight size={14} className="v10-cluster-go" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </Item>
          ))}
          <Item className="v10-cluster v10-cluster-cta">
            <span className="v10-mono">~/studio</span>
            <b>
              <Count to={TOOL_COUNT} /> tools, one account
            </b>
            <p>Every group works in the browser and in the phone app. Make it on one, print it from the other.</p>
            <a className="v10-btn v10-btn-primary v10-btn-sm" href="/studio">
              Open the Studio <ArrowUpRight size={15} />
            </a>
          </Item>
        </Stagger>
      </div>
    </section>
  );
}

const BUILT: { icon?: LucideIcon; t: string; b: string; cls: string; art?: 'live' }[] = [
  { t: 'See the A4 page as you type', b: 'Every tool shows a live A4 preview next to the form. What you see is what prints.', cls: 'wide', art: 'live' },
  { icon: FileDown, t: 'Save as PDF', b: 'Keep a copy or send it on WhatsApp or email.', cls: '' },
  { icon: Maximize2, t: 'Big posters', b: 'One picture across 4, 9 or 16 A4 sheets.', cls: '' },
  { icon: IdCard, t: 'ID & passport photos', b: 'Passport-size photos on one sheet, or both sides of an ID card on one page.', cls: '' },
  { icon: History, t: 'Recent jobs', b: 'Your last prints stay in this browser, so printing again is one tap.', cls: '' },
  { icon: Moon, t: 'Light and dark', b: 'Follows your device, or pick one yourself.', cls: '' },
  { icon: Laptop, t: 'Phone or computer', b: 'The Studio works in the browser on your phone, tablet or computer.', cls: '' },
];

function BuiltIn() {
  const reduce = useReducedMotion();
  return (
    <section className="v10-sec v10-builtin">
      <div className="v10-wrap">
        <Head
          align="center"
          kicker="Built in"
          title={
            <>
              Made for <span className="v10-grad-text">real paperwork.</span>
            </>
          }
          lead={`GST bills, ${AGREEMENT_COUNT} agreement and letter formats, rent receipts, salary slips, certificates, resumes and marriage biodata, done properly and fast.`}
        />
        <Stagger className="v10-bento" gap={0.06}>
          {BUILT.map((b) => (
            <Item key={b.t} className={`v10-bento-card ${b.cls}`}>
              {b.art === 'live' ? (
                <div className="v10-livebox" aria-hidden>
                  <div className="v10-live-form">
                    {['Customer', 'Item', 'GST'].map((l, i) => (
                      <span key={l} className="v10-live-field">
                        <small className="v10-mono">{l}</small>
                        <motion.i
                          initial={reduce ? false : { width: '0%' }}
                          whileInView={{ width: ['0%', '72%', '72%'] }}
                          viewport={{ once: true, amount: 0.2 }}
                          transition={{ duration: 1.2, delay: 0.3 + i * 0.5, ease: EASE }}
                        />
                      </span>
                    ))}
                  </div>
                  <span className="v10-live-arrow" />
                  <div className="v10-live-page">
                    <Invoice compact />
                  </div>
                </div>
              ) : null}
              {b.icon ? (
                <span className="v10-point-icon">
                  <b.icon size={18} />
                </span>
              ) : null}
              <h3>{b.t}</h3>
              <p>{b.b}</p>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

function DirBody({ groups }: { groups: typeof KIDS_GROUPS }) {
  return (
    <div className="v10-dir-body v10-mono">
      {groups.map((g, gi) => (
        <div key={g.title} className="v10-dir-group">
          <div className="v10-dir-folder">
            <span className="v10-dir-branch">{gi === groups.length - 1 ? '└─' : '├─'}</span> <b>{g.title}/</b> <small># {g.hint}</small>
          </div>
          <div className="v10-dir-files">
            {g.tools.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function KidsStudy() {
  return (
    <section className="v10-sec v10-dirs" id="v10f-kids">
      <div className="v10-wrap v10-dir-layout">
        <div className="v10-dir-left">
          <Head
            kicker="Kids corner & Study"
            title={
              <>
                A whole directory of <span className="v10-grad-text">school sheets.</span>
              </>
            }
            lead={`Every entry is a ready-made tool in the app and the Studio, including ${PAPER_COUNT} kinds of ruled, graph, dot and music paper and ${LABEL_COUNT} label sizes.`}
          />
          <Reveal className="v10-dir" delay={0}>
              <div className="v10-dir-bar v10-mono">
                <i />
                <i />
                <i />
                <span>~/kids</span>
              </div>
              <DirBody groups={KIDS_GROUPS} />
            </Reveal>
        </div>
        <Reveal className="v10-dir" delay={0.1}>
              <div className="v10-dir-bar v10-mono">
                <i />
                <i />
                <i />
                <span>~/study</span>
              </div>
              <DirBody groups={STUDY_GROUPS} />
            </Reveal>
      </div>
    </section>
  );
}

const LAYERS: { icon: LucideIcon; tag: string; t: string; b: string; points: string[] }[] = [
  {
    icon: Cloud,
    tag: 'L1 · sync',
    t: 'Cloud sync',
    b: 'Sign in with email, Google or a mobile number. Bills, Canvas designs, photos, shop details and settings follow you between the phone app and the website, live.',
    points: ['Real-time, both ways', 'See and sign out devices', 'Export or delete everything'],
  },
  {
    icon: Send,
    tag: 'L2 · relay',
    t: 'Print from anywhere',
    b: 'Make a page on the website or another phone and tap Send to phone. The phone connected to your Seznik receives the job and prints it. Jobs wait in its queue.',
    points: ['Website → your phone', 'Phone → phone', 'Queue while away'],
  },
  {
    icon: Bot,
    tag: 'L3 · assistant',
    t: 'AI assistant, your own key',
    b: 'Chat in the app or on the website to make and edit bills and find customers. Connect your own Claude, Gemini or ChatGPT key; Seznik has no AI key of its own.',
    points: ['200 messages a month', 'Key encrypted at rest', 'Bill cards with A4 preview'],
  },
  {
    icon: Plug,
    tag: 'L4 · connector',
    t: 'Seznik MCP',
    b: 'Add the Seznik MCP server to Claude, ChatGPT, Cursor or Gemini CLI and approve on a Seznik page. They can then make, find, edit and print your bills.',
    points: ['OAuth sign-in', 'Works in AI apps you use', 'Plus plan'],
  },
];

function Layers() {
  return (
    <section className="v10-sec v10-layers" id="v10f-layers">
      <span className="v10-glow g3" aria-hidden />
      <div className="v10-wrap">
        <Head
          align="center"
          kicker="Seznik Plus · the network"
          title={
            <>
              Four layers on top of <span className="v10-grad-text">a printer that works offline.</span>
            </>
          }
          lead="The basics never need the internet. Plus adds these when you want your pages, your phones and your AI connected."
        />
        <div className="v10-layer-list">
          {LAYERS.map((l, i) => (
            <Reveal key={l.t} className="v10-layer" delay={i * 0.06}>
              <span className="v10-layer-icon">
                <l.icon size={24} />
              </span>
              <div className="v10-layer-main">
                <span className="v10-mono v10-layer-tag">{l.tag}</span>
                <h3>{l.t}</h3>
                <p>{l.b}</p>
              </div>
              <ul className="v10-layer-points">
                {l.points.map((p) => (
                  <li key={p}>
                    <Check size={14} /> {p}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Compare() {
  const reduce = useReducedMotion();
  return (
    <section className="v10-sec" id="v10f-compare">
      <div className="v10-wrap v10-compare-wrap">
        <Head kicker="Web or phone" title={<>Web Studio vs phone app</>} lead="Use whichever is in your hand. The phone app adds a few things that need a camera or a finger." />
        <Reveal className="v10-matrix">
          <div className="v10-matrix-row head">
            <span className="v10-mono">capability</span>
            <span>
              <Laptop size={16} /> Web
            </span>
            <span>
              <Smartphone size={16} /> App
            </span>
          </div>
          {COMPARE.map((row, i) => (
            <motion.div
              key={row.label}
              className="v10-matrix-row"
              initial={reduce ? false : { opacity: 0, x: -14 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: i * 0.04, ease: EASE }}>
              <span>
                <b>{row.label}</b>
                {row.note ? <small>{row.note}</small> : null}
              </span>
              <span className={row.web ? 'yes' : 'no'} aria-label={row.web ? 'Yes' : 'No'}>
                {row.web ? <Check size={16} /> : <Minus size={16} />}
              </span>
              <span className={row.app ? 'yes' : 'no'} aria-label={row.app ? 'Yes' : 'No'}>
                {row.app ? <Check size={16} /> : <Minus size={16} />}
              </span>
            </motion.div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

function DataChoice() {
  return (
    <section className="v10-sec" id="v10f-data">
      <div className="v10-wrap">
        <Head align="center" kicker="Your data, your choice" title="Keep it here, or sync it everywhere." lead="Pick where your saved work lives. You can switch whenever you like." />
        <Stagger className="v10-data-grid" gap={0.1}>
          <Item className="v10-data-card">
            <span className="v10-point-icon">
              <HardDrive size={20} />
            </span>
            <span className="v10-mono v10-plan-tag">
              <i className="off" /> local
            </span>
            <h3>Offline: this device only</h3>
            <p>The default. Bills, designs and settings are saved on the phone or in the browser you are using. No account, and the app sends nothing to a server.</p>
          </Item>
          <Item className="v10-data-card is-cloud">
            <span className="v10-point-icon">
              <Cloud size={20} />
            </span>
            <span className="v10-mono v10-plan-tag">
              <i /> synced
            </span>
            <h3>Cloud: signed in and synced</h3>
            <p>Sign in with email, Google or a mobile number. Saved work follows you between the phone app and this website. You can download or delete it all.</p>
          </Item>
        </Stagger>
      </div>
    </section>
  );
}
