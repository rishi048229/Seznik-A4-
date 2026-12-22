import { ArrowUpRight, Bot, Check, Clock, Cloud, FileDown, FileText, Grid2x2, IdCard, Laptop, Minus, MoonStar, ScanText, Smartphone } from 'lucide-react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { AI_POINTS, ANYWHERE_STEPS, BILLING_POINTS, CLOUD_POINTS, COMPARE, COUNTS, MCP_POINTS, TOOL_SECTIONS } from './content';
import { Cta, Head, Mesh } from './Home';
import { AiTerminal, EASE, Glass, Kicker, Lines, Page, Reveal, StoryStage, ThermalBill, useLoop, useWide } from './kit';

const SECTIONS = [
  { id: 'f-built', label: 'Built in' },
  { id: 'f-tools', label: 'The Studio' },
  { id: 'f-business', label: 'Business' },
  { id: 'f-sync', label: 'Sync & anywhere' },
  { id: 'f-ai', label: 'AI & MCP' },
  { id: 'f-home', label: 'Kids, study, labels' },
  { id: 'f-compare', label: 'Web or app' },
  { id: 'f-data', label: 'Your data' },
];

function Sec({ id, onActive, children }: { id: string; onActive: (id: string) => void; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { margin: '-35% 0px -60% 0px' });
  useEffect(() => {
    if (inView) onActive(id);
  }, [inView, id, onActive]);
  return (
    <section ref={ref} id={id} className="d-fsec">
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ live preview: the form types, the page fills */

const TYPED = [
  { label: 'Name', value: 'Priya Sharma' },
  { label: 'Role', value: 'Accounts assistant' },
  { label: 'City', value: 'Jaipur' },
];

function LivePreview() {
  const { ref, step, reduce } = useLoop(TYPED.length + 2, (s) => (s === TYPED.length ? 2600 : s === TYPED.length + 1 ? 900 : 1100), TYPED.length);
  const filled = reduce ? TYPED.length : Math.min(step, TYPED.length);
  return (
    <div ref={ref} className="d-live" role="img" aria-label="A resume form filling in while the A4 preview updates">
      <div className="d-live-form">
        {TYPED.map((t, i) => (
          <label key={t.label}>
            <small>{t.label}</small>
            <span className={i < filled ? 'on' : ''}>{i < filled ? t.value : ''}</span>
          </label>
        ))}
        <span className="d-live-btn">Print</span>
      </div>
      <div className="d-live-page">
        <div className="d-live-sheet">
          <i className="av" />
          {TYPED.map((t, i) => (
            <motion.b key={t.label} initial={false} animate={{ opacity: i < filled ? 1 : 0.12 }} className={`r${i}`}>
              {i < filled ? t.value : '—'}
            </motion.b>
          ))}
          {[90, 80, 86, 60, 88, 72].map((w, k) => (
            <i key={k} className="l" style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function AutoStage() {
  const { ref, step } = useLoop(5, 2600, 3);
  return (
    <div ref={ref} className="d-fstage">
      <StoryStage step={step} />
    </div>
  );
}

const BUILT = [
  { icon: FileDown, title: 'Save as PDF', body: 'Keep a copy, or send it on WhatsApp or email.' },
  { icon: FileText, title: 'Ready formats', body: 'Fill in the blanks for GST bills, rent agreements, resumes and marriage biodata.' },
  { icon: Grid2x2, title: 'Big posters', body: 'One picture across 4, 9 or 16 A4 sheets.' },
  { icon: IdCard, title: 'ID & passport photos', body: 'Passport-size photos on one sheet, or both sides of an ID card on one page.' },
  { icon: ScanText, title: 'Text from photos', body: 'A photo of a page in, editable text out. Fix it, then print it clean.' },
  { icon: Clock, title: 'Recent jobs', body: 'Your last prints stay close, so printing again is one tap.' },
  { icon: MoonStar, title: 'Light and dark', body: 'Follows your device, or pick one yourself.' },
  { icon: Laptop, title: 'Phone or computer', body: 'The Studio works in the browser on your phone, tablet or computer. Nothing to install.' },
];

const HOME_TILES = [
  { kind: 'worksheet' as const, title: 'Kids corner', n: COUNTS.kids, unit: 'activities', body: 'Tracing, maths, colouring, mazes and stickers.', href: '/kids' },
  { kind: 'ruled' as const, title: 'Study corner', n: COUNTS.study, unit: 'sheets', body: 'Ruled, graph and practice papers, planners and flash cards.', href: '/study' },
  { kind: 'labels' as const, title: 'Labels', n: COUNTS.labels, unit: 'sizes', body: 'Shipping, jar, name and price labels on sticker sheets.', href: '/labels' },
  { kind: 'agreement' as const, title: 'Agreements', n: COUNTS.agreements, unit: 'formats', body: 'Rent, vehicle sale, affidavits and NOCs, ready to sign.', href: '/agreements' },
  { kind: 'canvas' as const, title: 'Canvas', n: null, unit: 'Free design', body: 'Text, shapes, photos and QR codes on a true-size page.', href: '/canvas' },
  { kind: 'ruled' as const, title: 'Paper', n: COUNTS.paper, unit: 'paper types', body: 'Ruled, graph, dot grid, music staff and planners, on demand.', href: '/paper' },
];

export default function Features() {
  const reduce = useReducedMotion();
  const wide = useWide(1000);
  const [active, setActive] = useState(SECTIONS[0].id);
  return (
    <>
      <section className="d-fhero">
        <Mesh variant="b" />
        <div className="d-beams" aria-hidden>
          <i />
          <i />
          <i />
        </div>
        <div className="d-wrap">
          <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <Kicker>Features</Kicker>
          </motion.div>
          <Lines as="h1" lines={['Everything it makes.', 'Everything it prints.']} glow={1} className="d-h1" />
          <Reveal delay={0.3} className="d-hero-lead">
            <p>Bills, agreements, resumes, posters and school sheets. Fill a short form, watch the A4 page update, then print it, save a PDF or send it to your phone.</p>
          </Reveal>
          <div className="d-fstats">
            {[
              [COUNTS.tools, 'tools'],
              [COUNTS.kids, 'kids activities'],
              [COUNTS.study, 'study sheets'],
              [COUNTS.labels, 'label sizes'],
              [COUNTS.agreements, 'agreements'],
              [COUNTS.paper, 'paper types'],
            ].map(([n, l], i) => (
              <Reveal key={l} delay={0.4 + i * 0.06} blur={false} y={14} className="d-fstat">
                <b>{n}</b>
                <span>{l}</span>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <div className="d-wrap d-fbody">
        {wide ? (
          <nav className="d-toc" aria-label="On this page">
            <small>On this page</small>
            {SECTIONS.map((s, i) => (
              <a key={s.id} href={`#${s.id}`} className={active === s.id ? 'on' : ''}>
                <span>0{i + 1}</span>
                {s.label}
                {active === s.id ? <motion.i layoutId="d-toc-bar" className="d-toc-bar" transition={{ type: 'spring', stiffness: 380, damping: 32 }} /> : null}
              </a>
            ))}
          </nav>
        ) : null}
        <div className="d-fmain">
          <Sec id="f-built" onActive={setActive}>
            <Head kicker="01 · Built in" lines={['What you see', 'is what prints.']} glow={1} lead="Every tool shows a live A4 preview next to the form. No surprises at the printer." />
            <Glass className="d-live-card">
              <LivePreview />
            </Glass>
            <div className="d-built">
              {BUILT.map((b, i) => (
                <Glass key={b.title} delay={(i % 4) * 0.06} className="d-built-card">
                  <b.icon size={20} className="d-ico" />
                  <b>{b.title}</b>
                  <p>{b.body}</p>
                </Glass>
              ))}
            </div>
          </Sec>

          <Sec id="f-tools" onActive={setActive}>
            <Head kicker="02 · The Studio" lines={[`${COUNTS.tools} tools.`, 'Pick one and type.']} glow={1} lead="Your details are saved for next time." />
            <div className="d-groups">
              {TOOL_SECTIONS.map((section, si) => (
                <Glass key={section.title} delay={(si % 2) * 0.06} className={`d-group ${si === TOOL_SECTIONS.length - 1 ? 'wide' : ''}`}>
                  <div className="d-group-head">
                    <h3>{section.title}</h3>
                    <span>{section.caption}</span>
                  </div>
                  <div className="d-group-tools">
                    {section.tools.map((tool) => {
                      const Icon = tool.icon;
                      return (
                        <a key={tool.key} href={tool.path}>
                          <Icon size={16} />
                          <span>{tool.label}</span>
                          {tool.tag ? <em>{tool.tag}</em> : null}
                          <ArrowUpRight size={13} className="go" />
                        </a>
                      );
                    })}
                  </div>
                </Glass>
              ))}
            </div>
          </Sec>

          <Sec id="f-business" onActive={setActive}>
            <Head kicker="03 · Business" lines={['Bills, tags, slips.', 'The counter, sorted.']} glow={1} lead="GST bills with tax worked out, plus the paperwork a shop or office prints every day." />
            <div className="d-fsplit">
              <Glass className="d-bill-glass">
                <span className="d-glass-label">GST bill · line by line</span>
                <ThermalBill />
              </Glass>
              <div className="d-flist">
                {BILLING_POINTS.map((p, i) => (
                  <Reveal key={p.title} delay={i * 0.08} blur={false} y={16} className="d-flist-item">
                    <span>0{i + 1}</span>
                    <div>
                      <b>{p.title}</b>
                      <p>{p.body}</p>
                    </div>
                  </Reveal>
                ))}
                <Reveal delay={0.25} blur={false} y={12} className="d-chips">
                  {['GST invoice', 'Quotation', 'Rent receipt', 'Salary slip', 'Visiting card', 'Certificate', 'Price tags', 'Shop signs', 'UPI standee'].map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </Reveal>
              </div>
            </div>
          </Sec>

          <Sec id="f-sync" onActive={setActive}>
            <Head
              kicker={
                <>
                  04 · Sync & anywhere <span className="d-tag sm">Plus</span>
                </>
              }
              lines={['One account.', 'Every device. Your printer.']}
              glow={1}
              lead="Save on the phone, open on the website. Send a page from anywhere and your phone prints it."
            />
            <div className="d-fsplit">
              <Glass className="d-fstage-card">
                <AutoStage />
              </Glass>
              <ol className="d-flow">
                {ANYWHERE_STEPS.map((s, i) => (
                  <Reveal key={s.title} delay={i * 0.08} blur={false} y={14}>
                    <li>
                      <span>{i + 1}</span>
                      <div>
                        <b>{s.title}</b>
                        <p>{s.body}</p>
                      </div>
                    </li>
                  </Reveal>
                ))}
              </ol>
            </div>
            <div className="d-quad two">
              {CLOUD_POINTS.map((p, i) => (
                <Glass key={p.title} delay={(i % 2) * 0.07} className="d-quad-card">
                  <Cloud size={18} className="d-ico" />
                  <b>{p.title}</b>
                  <p>{p.body}</p>
                </Glass>
              ))}
            </div>
          </Sec>

          <Sec id="f-ai" onActive={setActive}>
            <Head
              kicker={
                <>
                  05 · AI & MCP <span className="d-tag sm">Plus</span>
                </>
              }
              lines={['Your AI.', 'Your bills. Printed.']}
              glow={1}
              lead="Chat with the assistant on your own Claude, Gemini or ChatGPT key, or connect Seznik to the AI app you already use."
            />
            <div className="d-fsplit">
              <Glass className="d-ai-term">
                <AiTerminal />
              </Glass>
              <div className="d-flist">
                {AI_POINTS.map((p, i) => (
                  <Reveal key={p.title} delay={i * 0.08} blur={false} y={16} className="d-flist-item">
                    <Bot size={18} className="d-ico" />
                    <div>
                      <b>{p.title}</b>
                      <p>{p.body}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
            <div className="d-mcp-row">
              {MCP_POINTS.map((p, i) => (
                <Glass key={p.title} delay={i * 0.07} className="d-mcp-card">
                  <span className="d-mcp-n">MCP · {i + 1}</span>
                  <b>{p.title}</b>
                  <p>{p.body}</p>
                </Glass>
              ))}
            </div>
          </Sec>

          <Sec id="f-home" onActive={setActive}>
            <Head kicker="06 · Kids, study, labels, canvas" lines={['Homework to', 'shipping labels.']} glow={1} />
            <div className="d-home-grid">
              {HOME_TILES.map((t, i) => (
                <Glass key={t.title} delay={(i % 3) * 0.06} className="d-home-tile">
                  <a href={t.href}>
                    <div className="d-home-art">
                      <Page kind={t.kind} />
                    </div>
                    <div>
                      <small>{t.n !== null ? `${t.n} ${t.unit}` : t.unit}</small>
                      <h3>{t.title}</h3>
                      <p>{t.body}</p>
                    </div>
                  </a>
                </Glass>
              ))}
            </div>
          </Sec>

          <Sec id="f-compare" onActive={setActive}>
            <Head kicker="07 · Web or app" lines={['Same tools.', 'Two front doors.']} glow={1} lead="The website needs nothing installed. The phone app adds the camera and your finger." />
            <Glass className="d-compare">
              <table>
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="sr">Feature</span>
                    </th>
                    <th scope="col">
                      <Laptop size={15} /> Website
                    </th>
                    <th scope="col">
                      <Smartphone size={15} /> App
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARE.map((row, i) => (
                    <motion.tr key={row.label} initial={reduce ? false : { opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ delay: i * 0.04, duration: 0.5, ease: EASE }}>
                      <th scope="row">
                        {row.label}
                        {row.note ? <small>{row.note}</small> : null}
                      </th>
                      <td>{row.web ? <Check size={18} className="yes" aria-label="Yes" /> : <Minus size={18} className="no" aria-label="No" />}</td>
                      <td>{row.app ? <Check size={18} className="yes" aria-label="Yes" /> : <Minus size={18} className="no" aria-label="No" />}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </Glass>
          </Sec>

          <Sec id="f-data" onActive={setActive}>
            <Head kicker="08 · Your data" lines={['Your choice.', 'Cloud or this phone.']} glow={1} />
            <div className="d-data">
              <Glass className="d-data-card on">
                <Cloud size={22} className="d-ico" />
                <small>With an account</small>
                <h3>Sync and back up</h3>
                <p>Documents, Canvas designs, photos, settings and recent prints live in your Seznik account. See your devices, sign out everywhere, export or delete it all.</p>
              </Glass>
              <Glass className="d-data-card" delay={0.08}>
                <Smartphone size={22} className="d-ico" />
                <small>“This phone only”</small>
                <h3>Nothing leaves the phone</h3>
                <p>No account needed. Everything stays on the phone and nothing is sent anywhere. Printing works exactly the same.</p>
              </Glass>
            </div>
          </Sec>
        </div>
      </div>
      <Cta lines={['Open a tool.', 'Print in a minute.']} />
    </>
  );
}
