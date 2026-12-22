import { ArrowUpRight, Check, Cloud, FileDown, HardDrive, History, IdCard, Laptop, Maximize2, Minus, Moon, ScanText, Smartphone, Sun } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import { AI_POINTS, ANYWHERE_STEPS, CLOUD_POINTS, COMPARE, COUNTS, MCP_POINTS, TOOL_SECTIONS } from './content';
import { CtaCard } from './Home';
import { AiChatDemo, AnywhereDemo, BillDemo, CanvasDemo, Card, Doc, EASE, LabelsDemo, McpDemo, SectionHead, SyncDemo, TraceDemo, useLoop } from './kit';

const TYPED = [
  { label: 'Name', value: 'Priya Sharma' },
  { label: 'Role', value: 'Accounts assistant' },
  { label: 'City', value: 'Jaipur' },
];

/** Form on the left types itself; the A4 page on the right fills in. */
function LivePreview() {
  const { ref, step, reduce } = useLoop(TYPED.length + 2, (s) => (s === TYPED.length ? 2600 : s === TYPED.length + 1 ? 900 : 1100), TYPED.length);
  const filled = reduce ? TYPED.length : Math.min(step, TYPED.length);
  return (
    <div ref={ref} className="f-live" aria-hidden>
      <div className="f-form">
        <b className="f-form-title">Resume</b>
        {TYPED.map((f, i) => (
          <label key={f.label}>
            <small>{f.label}</small>
            <span className={`f-input ${i === filled && !reduce ? 'focus' : ''}`}>
              {i < filled ? f.value : ''}
              {i === filled && !reduce ? <i className="caret" /> : null}
            </span>
          </label>
        ))}
        <span className="b-btn b-btn-green b-btn-sm">Print</span>
      </div>
      <div className="f-page">
        <div className="f-page-head">
          <span className="f-avatar" />
          <div>
            <motion.b key={filled > 0 ? 'n' : 'e'} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }}>
              {filled > 0 ? TYPED[0].value : '\u00a0'}
            </motion.b>
            <small>{filled > 1 ? TYPED[1].value : '\u00a0'}</small>
            <small>{filled > 2 ? TYPED[2].value : '\u00a0'}</small>
          </div>
        </div>
        {[0, 1, 2].map((k) => (
          <div key={k} className="f-page-sec">
            <i className="d-blk w30 h3" />
            <i className="d-ln w90" />
            <i className="d-ln w75" />
          </div>
        ))}
        <span className="f-page-tag">A4 · what you see prints</span>
      </div>
    </div>
  );
}

function PosterTiles() {
  const reduce = useReducedMotion();
  return (
    <div className="f-poster" aria-hidden>
      {Array.from({ length: 9 }, (_, i) => (
        <motion.span
          key={i}
          initial={reduce ? false : { opacity: 0, scale: 0.6, rotate: i % 2 ? 8 : -8 }}
          whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ delay: 0.06 * i, type: 'spring', stiffness: 260, damping: 20 }}
        />
      ))}
    </div>
  );
}

function ThemeSwitch() {
  const { ref, step } = useLoop(2, 1800);
  return (
    <div ref={ref} className={`f-theme ${step ? 'dark' : ''}`} aria-hidden>
      <motion.span className="f-theme-knob" animate={{ x: step ? 34 : 0 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }}>
        {step ? <Moon size={14} /> : <Sun size={14} />}
      </motion.span>
    </div>
  );
}

export function Features() {
  const reduce = useReducedMotion();
  return (
    <>
      <section className="b-sec b-hero b-hero-sub">
        <div className="b-wrap b-grid">
          <motion.div className="b-card c-8 b-sub-main" initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }}>
            <span className="b-pill">Features</span>
            <h1 className="b-h1">
              Everything you print, <span className="hl">in one place.</span>
            </h1>
            <p className="b-lead">Bills, agreements, resumes, posters and school sheets. Fill a short form, watch the A4 page update, then print it, save a PDF or send it to your phone.</p>
            <div className="b-row">
              <a href="/studio" className="b-btn b-btn-green b-btn-lg">
                Open the Studio <ArrowUpRight size={18} />
              </a>
              <a href="#tools" className="b-btn b-btn-ghost b-btn-lg">
                See every tool
              </a>
            </div>
          </motion.div>
          <div className="c-4 b-stack">
            {[
              { big: String(COUNTS.tools), small: 'tools in the Studio' },
              { big: String(COUNTS.agreements), small: 'agreement and letter formats' },
              { big: '0', small: 'ink cartridges to buy' },
            ].map((s, i) => (
              <motion.div
                key={s.small}
                className={`b-card b-stat ${i === 2 ? 'mint' : ''}`}
                initial={reduce ? false : { opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, delay: 0.2 + i * 0.1, ease: EASE }}>
                <b>{s.big}</b>
                <span>{s.small}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="b-sec">
        <div className="b-wrap">
          <SectionHead
            num="01"
            kicker="Built in"
            title={
              <>
                Made for real paperwork, <em>done properly and fast.</em>
              </>
            }
            lead="Every tool shows a live A4 preview next to the form. What you see is what prints, so there are no surprises."
          />
          <div className="b-grid">
            <Card className="c-7 r-2" tilt={3}>
              <div className="b-card-label">
                <span className="b-dot" /> Live A4 preview
              </div>
              <LivePreview />
            </Card>
            <Card className="c-5 b-split" delay={0.06}>
              <div>
                <span className="b-ico">
                  <FileDown size={20} />
                </span>
                <h3 className="b-h3">Save as PDF</h3>
                <p className="b-muted">Keep a copy, or send it on WhatsApp or email.</p>
              </div>
              <Doc kind="pdf" className="f-mini" />
            </Card>
            <Card className="c-5" delay={0.12}>
              <h3 className="b-h3">Ready formats</h3>
              <p className="b-muted">Fill in the blanks for GST bills, rent agreements, resumes and marriage biodata.</p>
              <div className="b-tags-row">
                {['GST bill', 'Rent agreement', 'Resume', 'Biodata'].map((t) => (
                  <span key={t} className="b-chip b-chip-green">
                    {t}
                  </span>
                ))}
              </div>
            </Card>
            <Card className="c-4 b-split">
              <div>
                <span className="b-ico">
                  <Maximize2 size={20} />
                </span>
                <h3 className="b-h3">Big posters</h3>
                <p className="b-muted">One picture across 4, 9 or 16 A4 sheets.</p>
              </div>
              <PosterTiles />
            </Card>
            <Card className="c-4" delay={0.06}>
              <span className="b-ico">
                <IdCard size={20} />
              </span>
              <h3 className="b-h3">ID & passport photos</h3>
              <p className="b-muted">Passport-size photos on one sheet, or both sides of an ID card on one page.</p>
            </Card>
            <Card className="c-4" delay={0.12}>
              <span className="b-ico">
                <ScanText size={20} />
              </span>
              <h3 className="b-h3">Text from photos</h3>
              <p className="b-muted">A photo of a page in, editable text out. Fix it, then print it clean.</p>
            </Card>
            <Card className="c-4">
              <span className="b-ico">
                <History size={20} />
              </span>
              <h3 className="b-h3">Recent jobs</h3>
              <p className="b-muted">Your last prints stay close, so printing again is one tap.</p>
            </Card>
            <Card className="c-4 b-split" delay={0.06}>
              <div>
                <h3 className="b-h3">Light and dark</h3>
                <p className="b-muted">Follows your device, or pick one yourself.</p>
              </div>
              <ThemeSwitch />
            </Card>
            <Card className="c-4" delay={0.12}>
              <div className="f-devices" aria-hidden>
                <span className="b-ico">
                  <Smartphone size={20} />
                </span>
                <i />
                <span className="b-ico">
                  <Laptop size={20} />
                </span>
              </div>
              <h3 className="b-h3">Phone or computer</h3>
              <p className="b-muted">The Studio works in the browser on your phone, tablet or computer. Nothing to install.</p>
            </Card>
          </div>
        </div>
      </section>

      <section className="b-sec b-sec-tint" id="tools">
        <div className="b-wrap">
          <SectionHead
            num="02"
            kicker="The Studio"
            title={
              <>
                Every tool, <em>grouped like the app.</em>
              </>
            }
            lead="Pick one and start typing. Your details are saved for next time."
          />
          <div className="b-grid">
            {TOOL_SECTIONS.map((section, si) => (
              <Card key={section.title} className={`f-group tone-${section.tone} ${['c-6', 'c-6', 'c-5', 'c-7', 'c-12'][si] ?? 'c-6'}`} delay={(si % 2) * 0.06} tilt={2}>
                <div className="f-group-head">
                  <h3 className="b-h3">{section.title}</h3>
                  <span className="b-chip">{section.caption}</span>
                </div>
                <div className="f-tools">
                  {section.tools.map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <a key={tool.key} href={tool.path} className="f-tool">
                        <span className="f-tool-ico">
                          <Icon size={18} />
                        </span>
                        <span>{tool.label}</span>
                        {tool.tag ? <em>{tool.tag}</em> : null}
                        <ArrowUpRight size={14} className="f-tool-go" />
                      </a>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="b-sec">
        <div className="b-wrap">
          <SectionHead
            num="03"
            kicker="Business"
            title={
              <>
                GST bills that <em>add themselves up.</em>
              </>
            }
            lead="CGST and SGST, or IGST for another state. Price tags, a UPI QR standee and office papers in the same place."
          />
          <div className="b-grid">
            <Card className="c-7" tilt={3}>
              <BillDemo />
            </Card>
            <Card className="c-5 b-list-card" delay={0.08}>
              <h3 className="b-h3">In the Business group</h3>
              <ul className="b-checks">
                {['GST bills with tax worked out', 'Shop kit: price tags, signs, UPI QR standee', 'Visiting cards', 'Rent receipts and salary slips', 'Certificates', `${COUNTS.agreements} agreement and letter formats`].map((t) => (
                  <li key={t}>
                    <Check size={15} /> {t}
                  </li>
                ))}
              </ul>
              <div className="f-biz-art" aria-hidden>
                <Doc kind="tags" />
                <Doc kind="invoice" />
                <Doc kind="agreement" />
              </div>
            </Card>
          </div>
        </div>
      </section>

      <section className="b-sec b-sec-tint">
        <div className="b-wrap">
          <SectionHead
            num="04"
            kicker="Cloud sync & print from anywhere · Plus"
            title={
              <>
                Make it on one screen. <em>Print it from another.</em>
              </>
            }
            lead="With Seznik Plus, your pages sync live between the phone app and the website, and anything you make can be sent to your phone to print."
          />
          <div className="b-grid">
            <Card className="c-7 b-sync-card" tilt={3}>
              <SyncDemo />
            </Card>
            <Card className="c-5 b-list-card" delay={0.06}>
              {CLOUD_POINTS.map((p) => (
                <div key={p.title} className="f-point">
                  <Check size={16} />
                  <div>
                    <b>{p.title}</b>
                    <p>{p.body}</p>
                  </div>
                </div>
              ))}
            </Card>
            <Card className="c-12 b-any-card" tilt={2}>
              <AnywhereDemo />
              <div className="f-any-steps">
                {ANYWHERE_STEPS.map((s, i) => (
                  <div key={s.title}>
                    <span className="b-step-n sm">{String(i + 1).padStart(2, '0')}</span>
                    <b>{s.title}</b>
                    <p>{s.body}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </section>

      <section className="b-sec b-sec-ai">
        <div className="b-wrap">
          <SectionHead
            num="05"
            kicker="AI · Plus"
            title={
              <>
                An assistant on your own AI, <em>and an MCP for the rest.</em>
              </>
            }
            lead="Seznik has no AI of its own. Connect Claude, Gemini or ChatGPT with your key, or add the Seznik connector to Claude, ChatGPT or Cursor."
          />
          <div className="b-grid">
            <Card className="c-6 b-chat-card" tilt={3}>
              <AiChatDemo />
            </Card>
            <Card className="c-6 b-mcp-card" delay={0.08} tilt={3}>
              <McpDemo />
              <div className="f-mcp-points">
                {MCP_POINTS.map((p) => (
                  <div key={p.title}>
                    <b>{p.title}</b>
                    <p>{p.body}</p>
                  </div>
                ))}
              </div>
            </Card>
            {AI_POINTS.map((p, i) => (
              <Card key={p.title} className="c-4" delay={i * 0.06}>
                <h3 className="b-h3">{p.title}</h3>
                <p className="b-muted">{p.body}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="b-sec">
        <div className="b-wrap">
          <SectionHead
            num="06"
            kicker="Kids, study, labels & canvas"
            title={
              <>
                School, stickers <em>and a blank page.</em>
              </>
            }
          />
          <div className="b-grid">
            <Card className="c-6 r-2 b-canvas-card">
              <h3 className="b-h3 lg">Canvas</h3>
              <p className="b-muted">Text, photos, shapes, QR codes and barcodes on A4, labels or cards. Printed true to size.</p>
              <CanvasDemo />
            </Card>
            <Card className="c-6 b-kids" delay={0.06}>
              <div>
                <h3 className="b-h3">
                  <span className="b-num">{COUNTS.kids}</span> kids sheets
                </h3>
                <p className="b-muted">Letter tracing, maths practice, charts, colouring pages and name stickers.</p>
              </div>
              <TraceDemo />
            </Card>
            <Card className="c-3 b-study" delay={0.1}>
              <h3 className="b-h3">
                <span className="b-num">{COUNTS.study}</span> study sheets
              </h3>
              <p className="b-muted">Worksheets, exam papers, planners and {COUNTS.paper} kinds of ruled and graph paper.</p>
              <div className="b-ruled" aria-hidden>
                {Array.from({ length: 6 }, (_, k) => (
                  <i key={k} />
                ))}
              </div>
            </Card>
            <Card className="c-3 b-labels" delay={0.14}>
              <h3 className="b-h3">
                <span className="b-num">{COUNTS.labels}</span> label sizes
              </h3>
              <LabelsDemo />
            </Card>
          </div>
        </div>
      </section>

      <section className="b-sec b-sec-tint">
        <div className="b-wrap">
          <SectionHead
            num="07"
            kicker="Web or phone"
            title={
              <>
                Web Studio <em>or phone app.</em>
              </>
            }
            lead="Use whichever is in your hand. The phone app adds a few things that need a camera or a finger."
          />
          <Card className="f-compare" tilt={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr">Feature</span>
                  </th>
                  <th scope="col">
                    <span className="f-col">
                      <Laptop size={16} /> Web Studio
                    </span>
                  </th>
                  <th scope="col">
                    <span className="f-col">
                      <Smartphone size={16} /> Phone app
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((row, i) => (
                  <motion.tr
                    key={row.label}
                    initial={reduce ? false : { opacity: 0, x: -14 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.5, delay: i * 0.04, ease: EASE }}>
                    <th scope="row">
                      <b>{row.label}</b>
                      {row.note ? <small>{row.note}</small> : null}
                    </th>
                    {[row.web, row.app].map((ok, k) => (
                      <td key={k}>
                        <span className={`f-mark ${ok ? 'yes' : 'no'}`} aria-label={ok ? 'Yes' : 'No'}>
                          {ok ? <Check size={15} /> : <Minus size={15} />}
                        </span>
                      </td>
                    ))}
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      </section>

      <section className="b-sec">
        <div className="b-wrap">
          <SectionHead
            num="08"
            kicker="Your data, your choice"
            title={
              <>
                Keep it here, <em>or sync it everywhere.</em>
              </>
            }
            lead="Pick where your saved work lives. You can switch whenever you like."
          />
          <div className="b-grid">
            <Card className="c-6 b-data">
              <span className="b-ico">
                <HardDrive size={20} />
              </span>
              <h3 className="b-h3">Offline: this device only</h3>
              <p className="b-muted">The default. Bills, designs and settings are saved on the phone or in the browser you are using. No account, and the app sends nothing to a server.</p>
            </Card>
            <Card className="c-6 b-data mint" delay={0.08}>
              <span className="b-ico">
                <Cloud size={20} />
              </span>
              <h3 className="b-h3">Cloud: signed in and synced</h3>
              <p className="b-muted">Sign in with email, Google or a mobile number. Bills, Canvas designs, shop details and settings follow you between the phone app and the website. You can download or delete it all.</p>
            </Card>
          </div>
        </div>
      </section>

      <CtaCard title="Open the Studio and print." lead="It runs in your browser. No account needed, nothing to install." />
    </>
  );
}
