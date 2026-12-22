import { ArrowUpRight, Cloud, FileDown, HardDrive, History, IdCard, KeyRound, Laptop, Maximize2, Moon, Plug, Smartphone } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import { TOOL_SECTIONS } from '~/tools';
import type { SitePage } from '../types';
import { TileArt } from './drawings';
import { ANYWHERE_STEPS, COUNTS } from './data';
import { Cta } from './home';
import { Count, EASE, Item, Mark, Reveal, SheetHead, Stagger, Ticks } from './kit';

const INDEX = [
  { id: 'built', label: 'Built in' },
  { id: 'tools', label: 'Studio tools' },
  { id: 'gst', label: 'GST billing' },
  { id: 'make', label: 'Canvas, kids, study, labels' },
  { id: 'cloud', label: 'Cloud and anywhere' },
  { id: 'ai', label: 'AI assistant' },
  { id: 'mcp', label: 'MCP connector' },
  { id: 'compare', label: 'Web vs phone' },
];

const BUILT = [
  { icon: Maximize2, t: 'Live A4 preview', b: 'Every tool shows the A4 page next to the form. What you see is what prints.' },
  { icon: FileDown, t: 'Save as PDF', b: 'Keep a copy or send it on WhatsApp or email.' },
  { icon: Maximize2, t: 'Big posters', b: 'One picture across 4, 9 or 16 A4 sheets, ready to glue.' },
  { icon: IdCard, t: 'ID and passport photos', b: 'Passport-size photos on one sheet, or both sides of an ID card.' },
  { icon: History, t: 'Recent jobs', b: 'Your last prints stay in the browser, so printing again is one tap.' },
  { icon: Moon, t: 'Light and dark', b: 'Follows your device, or pick one yourself.' },
];

const BILL_TYPES = [
  { t: 'Tax invoice', b: 'GSTIN, HSN, CGST + SGST or IGST, amount in words.' },
  { t: 'Bill of supply', b: 'For composition dealers: no tax lines.' },
  { t: 'Estimate', b: 'Quote first, turn it into a bill later.' },
];
const DESIGNS = ['Classic', 'Modern', 'Bill book', 'Minimal', 'Elegant', 'Compact'];

const AI_SPEC = [
  ['Providers', 'Claude (Anthropic), Gemini (Google) or ChatGPT (OpenAI)'],
  ['Whose AI', 'Yours. You paste your own API key; Seznik has no AI key and never pays for a model call'],
  ['Your key', 'Checked, then stored encrypted. You only ever see a short preview like sk-…abcd'],
  ['Model', 'A fast, low-cost model is picked for you. Change it any time'],
  ['What it does', 'Makes and edits bills, looks up customers and documents, shows bills as cards with an A4 preview'],
  ['Printing', 'Never by the AI. Each bill card has a Print button that you tap'],
  ['Allowance', 'Up to 200 messages a month on Plus'],
  ['Where', 'The phone app and the website'],
];

const MCP_TOOLS = [
  ['search_documents', 'Find bills and documents'],
  ['get_document', 'Open one in full'],
  ['list_customers', 'Look up customers'],
  ['create_bill', 'Make a new GST bill'],
  ['update_bill', 'Change items, customer or status'],
  ['printer_status', 'Is the phone and printer ready?'],
  ['print_document', 'Send a bill to your phone to print'],
  ['get_print_job', 'Check if it printed'],
];

const COMPARE: { label: string; note?: string; web: boolean; app: boolean }[] = [
  { label: 'All the Studio tools', note: 'Bills, agreements, resume, posters, kids sheets and more', web: true, app: true },
  { label: 'Live A4 preview', web: true, app: true },
  { label: 'Connect to the printer directly', note: 'On the web: Chrome or Edge', web: true, app: true },
  { label: 'AI assistant (Plus)', web: true, app: true },
  { label: 'Nothing to install', web: true, app: false },
  { label: 'Works fully offline', web: false, app: true },
  { label: 'Scan papers with the camera', web: false, app: true },
  { label: 'Sign with your finger', note: 'On agreements, bills and receipts', web: false, app: true },
  { label: 'Photo to colouring outline', web: false, app: true },
  { label: 'Tattoo stencils', web: false, app: true },
];

function BillThumb({ i }: { i: number }) {
  // Six wireframes, one per bill design: header shape and table rule style differ.
  const head = [
    <rect key="h" x="8" y="8" width="64" height="10" />,
    <rect key="h" x="0" y="0" width="80" height="20" className="is-fill" />,
    <>
      <rect key="h1" x="8" y="8" width="64" height="12" />
      <path key="h2" d="M8 14H72" />
    </>,
    <path key="h" d="M8 12H40" className="is-thick" />,
    <>
      <path key="h1" d="M26 10H54" className="is-thick" />
      <path key="h2" d="M20 16H60" />
    </>,
    <path key="h" d="M8 10H72M8 14H50" />,
  ][i];
  return (
    <svg viewBox="0 0 80 104" className="v5-billthumb" aria-hidden>
      <rect x="0.5" y="0.5" width="79" height="103" className="v5-billthumb-page" />
      {head}
      {Array.from({ length: i === 5 ? 9 : 6 }, (_, k) => (
        <path key={k} d={`M8 ${32 + k * (i === 5 ? 6 : 8)}H72`} className={i === 2 ? 'is-box' : undefined} />
      ))}
      <rect x="46" y="84" width="26" height="10" className={i === 1 ? 'is-fill' : undefined} />
    </svg>
  );
}

export function Features({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  const reduce = useReducedMotion();
  return (
    <>
      <section className="v5-hero v5-dark is-page">
        <div className="v5-wrap">
          <div className="v5-page-hero">
            <div>
              <motion.p className="v5-kicker" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }}>
                <span className="v5-dotlive" /> Specification · Features
              </motion.p>
              <motion.h1 className="v5-h1 is-page" initial={reduce ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }}>
                Everything Seznik A4 does, <span className="is-accent">specified.</span>
              </motion.h1>
              <motion.p className="v5-lead" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2, ease: EASE }}>
                Bills, agreements, resumes, posters and school sheets. Fill a short form, watch the A4 page update, then print it, save a PDF or send it to
                your phone.
              </motion.p>
              <Stagger className="v5-stats" as="ul">
                <Item as="li">
                  <b>
                    <Count to={COUNTS.tools} />
                  </b>
                  <span>tools in the Studio</span>
                </Item>
                <Item as="li">
                  <b>
                    <Count to={COUNTS.agreements} />
                  </b>
                  <span>agreement and letter formats</span>
                </Item>
                <Item as="li">
                  <b>
                    <Count to={COUNTS.labels} />
                  </b>
                  <span>label sizes</span>
                </Item>
                <Item as="li">
                  <b>
                    <Count to={0} from={9} />
                  </b>
                  <span>ink cartridges to buy</span>
                </Item>
              </Stagger>
            </div>
            <motion.nav className="v5-index" aria-label="On this page" initial={reduce ? false : { opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.3, ease: EASE }}>
              <Ticks />
              <span className="v5-index-h">Index of sheets</span>
              <ol>
                {INDEX.map((s, i) => (
                  <li key={s.id}>
                    <a href={`#v5f-${s.id}`}>
                      <span>F{String(i + 1).padStart(2, '0')}</span>
                      {s.label}
                      <i aria-hidden />
                    </a>
                  </li>
                ))}
              </ol>
            </motion.nav>
          </div>
        </div>
      </section>

      <section className="v5-sec v5-paper" id="v5f-built">
        <div className="v5-wrap">
          <SheetHead sheet="F01" label="Built in" title={<>Made for <em>real paperwork.</em></>} lead="The things you print every week, done properly and fast." />
          <Stagger className="v5-grid3">
            {BUILT.map((b, i) => (
              <Item key={b.t} className="v5-spec is-card">
                <span className="v5-spec-code">F01.{i + 1}</span>
                <b.icon size={24} strokeWidth={1.5} aria-hidden />
                <b>{b.t}</b>
                <p>{b.b}</p>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v5-sec v5-dark" id="v5f-tools">
        <div className="v5-wrap">
          <SheetHead sheet="F02" label="The Studio" title={<>Every tool, <em>grouped.</em></>} lead="The same groups as the phone app. Pick one and start typing. Your details are saved for next time." />
          <div className="v5-groups">
            {TOOL_SECTIONS.map((section, gi) => (
              <Reveal key={section.title} className="v5-group" delay={gi * 0.06}>
                <div className="v5-group-head">
                  <span>G{gi + 1}</span>
                  <b>{section.title}</b>
                  <small>{section.caption}</small>
                </div>
                <ul>
                  {section.tools.map((tool) => (
                    <li key={tool.key}>
                      <a href={tool.path}>
                        <tool.icon size={17} strokeWidth={1.6} aria-hidden />
                        <span>{tool.label}</span>
                        {tool.tag ? <em>{tool.tag}</em> : null}
                        <ArrowUpRight size={15} aria-hidden className="v5-go" />
                      </a>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="v5-sec v5-paper" id="v5f-gst">
        <div className="v5-wrap">
          <SheetHead sheet="F03" label="GST billing" title={<>Three bill types. <em>Six designs.</em></>} lead="Save your shop once: GSTIN, state, UPI ID, bank details, terms and signature. Products and customers are remembered, and numbers run per financial year." />
          <div className="v5-split is-top">
            <Stagger className="v5-billtypes" as="ul">
              {BILL_TYPES.map((t, i) => (
                <Item as="li" key={t.t}>
                  <span className="v5-spec-code">T{i + 1}</span>
                  <b>{t.t}</b>
                  <p>{t.b}</p>
                </Item>
              ))}
              <Item as="li">
                <span className="v5-spec-code">T+</span>
                <b>Paid, part-paid or unpaid</b>
                <p>Track what is due, with a UPI QR for the exact amount on every bill.</p>
              </Item>
            </Stagger>
            <Stagger className="v5-designs" gap={0.07}>
              {DESIGNS.map((d, i) => (
                <Item key={d} className="v5-design">
                  <BillThumb i={i} />
                  <span>{d}</span>
                </Item>
              ))}
            </Stagger>
          </div>
        </div>
      </section>

      <section className="v5-sec v5-dark" id="v5f-make">
        <div className="v5-wrap">
          <SheetHead sheet="F04" label="Make anything" title={<>Canvas, kids, study <em>and labels.</em></>} />
          <Stagger className="v5-tiles is-dark">
            {[
              { kind: 'canvas' as const, t: 'Canvas design', b: 'Drag in text, photos, shapes, QR codes and barcodes on A4, labels or cards. Snap, rotate, undo.', to: '/canvas' },
              { kind: 'kids' as const, t: `Kids corner · ${COUNTS.kids} sheets`, b: 'Letter tracing, maths practice, puzzles, charts, colouring and name stickers.', to: '/kids' },
              { kind: 'study' as const, t: `Study · ${COUNTS.study} sheets`, b: `Worksheets, exam papers, planners and ${COUNTS.papers} kinds of ruled and graph paper.`, to: '/study' },
              { kind: 'labels' as const, t: `Labels · ${COUNTS.labels} sizes`, b: 'Sticker sheets, round labels, serial numbers and barcodes, on A4 or a label printer.', to: '/labels' },
            ].map((t, i) => (
              <Item key={t.kind} className="v5-tile">
                <a href={t.to} className="v5-tile-in">
                  <span className="v5-tile-no">F04.{i + 1}</span>
                  <div className="v5-tile-art">
                    <TileArt kind={t.kind} />
                  </div>
                  <b className="v5-tile-title">{t.t}</b>
                  <p>{t.b}</p>
                  <span className="v5-link">
                    Open <ArrowUpRight size={16} aria-hidden />
                  </span>
                </a>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v5-sec v5-paper" id="v5f-cloud">
        <div className="v5-wrap">
          <SheetHead sheet="F05" label="Your data, your choice" title={<>Keep it here, <em>or sync it everywhere.</em></>} lead="Pick where your saved work lives. You can switch whenever you like." />
          <div className="v5-duo is-flat">
            <Reveal className="v5-mode">
              <Ticks />
              <HardDrive size={26} strokeWidth={1.5} aria-hidden />
              <span className="v5-spec-code">MODE A · default</span>
              <b>Offline: this device only</b>
              <p>Bills, designs and settings stay on the phone or in the browser you are using. No account, and the app sends nothing to a server.</p>
            </Reveal>
            <Reveal className="v5-mode is-hl" delay={0.1}>
              <Ticks />
              <Cloud size={26} strokeWidth={1.5} aria-hidden />
              <span className="v5-spec-code">MODE B · Plus</span>
              <b>Cloud: signed in and synced</b>
              <p>Sign in with email, Google or a mobile number. Bills, Canvas designs, shop details and settings follow you between the app and the website. Download or delete it all.</p>
            </Reveal>
          </div>
          <Stagger className="v5-mini-flow" as="ol">
            {ANYWHERE_STEPS.map((s, i) => (
              <Item as="li" key={s.title}>
                <span className="v5-flow-n">0{i + 1}</span>
                <s.icon size={20} strokeWidth={1.6} aria-hidden />
                <b>{s.title}</b>
                <p>{s.body}</p>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v5-sec v5-dark" id="v5f-ai">
        <div className="v5-wrap v5-split is-top">
          <SheetHead sheet="F06" label="AI assistant · Plus" title={<>Your own AI, <em>wired into Seznik.</em></>} lead="Chat with the assistant in the app or on the website. Ask for a bill in plain words and get a bill card with an A4 preview and a Print button.">
            <Reveal className="v5-provs">
              {['Claude', 'Gemini', 'ChatGPT'].map((p) => (
                <span key={p} className="v5-prov">
                  <KeyRound size={14} aria-hidden /> {p}
                </span>
              ))}
            </Reveal>
          </SheetHead>
          <Reveal className="v5-spectable-wrap" delay={0.1}>
            <table className="v5-spectable">
              <caption>Assistant specification</caption>
              <tbody>
                {AI_SPEC.map(([k, v]) => (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        </div>
      </section>

      <section className="v5-sec v5-paper" id="v5f-mcp">
        <div className="v5-wrap v5-split is-top">
          <SheetHead sheet="F07" label="Seznik MCP · Plus" title={<>Plug Seznik into <em>Claude, ChatGPT and Cursor.</em></>} lead="The Seznik MCP connector lets the AI app you already use make and print your bills. Sign in once, allow access, and ask.">
            <Reveal className="v5-actions">
              <a href="/account/ai" className="v5-btn">
                <Plug size={18} aria-hidden /> Connect an AI app
              </a>
            </Reveal>
          </SheetHead>
          <Stagger className="v5-tools-list" as="ul" gap={0.06}>
            {MCP_TOOLS.map(([name, what]) => (
              <Item as="li" key={name}>
                <code>{name}</code>
                <span>{what}</span>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v5-sec v5-dark" id="v5f-compare">
        <div className="v5-wrap">
          <SheetHead sheet="F08" label="Web or phone" title={<>Web Studio <em>vs phone app.</em></>} lead="Use whichever is in your hand. The phone app adds a few things that need a camera or a finger." />
          <Reveal className="v5-cmp-wrap">
            <table className="v5-cmp">
              <thead>
                <tr>
                  <th scope="col">
                    <span className="v5-sr">Feature</span>
                  </th>
                  <th scope="col">
                    <Laptop size={18} aria-hidden /> Web Studio
                  </th>
                  <th scope="col">
                    <Smartphone size={18} aria-hidden /> Phone app
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((r) => (
                  <tr key={r.label}>
                    <th scope="row">
                      <b>{r.label}</b>
                      {r.note ? <small>{r.note}</small> : null}
                    </th>
                    <td>
                      <Mark ok={r.web} label={r.web ? 'Yes' : 'No'} />
                    </td>
                    <td>
                      <Mark ok={r.app} label={r.app ? 'Yes' : 'No'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
          <Reveal className="v5-actions is-center">
            <button type="button" className="v5-btn is-ghost" onClick={() => onNavigate('printers')}>
              See the printers
            </button>
          </Reveal>
        </div>
      </section>

      <Cta title="Open the Studio and print." lead="It runs in your browser. No account needed, nothing to install." />
    </>
  );
}
