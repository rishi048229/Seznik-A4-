import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

import {
  AGREEMENT_COUNT,
  AGREEMENT_TITLES,
  AI_PROVIDERS,
  ANYWHERE_STEPS,
  CLOUD_POINTS,
  COMPARE,
  KIDS_COUNT,
  KIDS_GROUPS,
  LABEL_COUNT,
  MCP_APPS,
  PAPER_COUNT,
  STUDY_COUNT,
  STUDY_GROUPS,
  TOOL_COUNT,
  TOOL_SECTIONS,
} from './content';
import { ChapterHead, Cta, EASE, ProgressRail, Reveal, Tick, VIEW, Words, rise, stagger, type RailItem } from './parts';
import { Sheet } from './Sheets';

const RAIL: RailItem[] = [
  { id: 'v7-f01', n: '01', label: 'Every tool' },
  { id: 'v7-f02', n: '02', label: 'Live A4 preview' },
  { id: 'v7-f03', n: '03', label: 'Bills and business' },
  { id: 'v7-f04', n: '04', label: 'Agreements' },
  { id: 'v7-f05', n: '05', label: 'Personal papers' },
  { id: 'v7-f06', n: '06', label: 'Kids and study' },
  { id: 'v7-f07', n: '07', label: 'Labels and Canvas' },
  { id: 'v7-f08', n: '08', label: 'Print anything' },
  { id: 'v7-f09', n: '09', label: 'Cloud or offline' },
  { id: 'v7-f10', n: '10', label: 'Print from anywhere' },
  { id: 'v7-f11', n: '11', label: 'AI assistant' },
  { id: 'v7-f12', n: '12', label: 'Seznik MCP' },
  { id: 'v7-f13', n: '13', label: 'Web or phone' },
];

function Chapter({
  id,
  n,
  eyebrow,
  title,
  accent,
  lead,
  children,
  art,
  soft,
  flip,
}: {
  id: string;
  n: string;
  eyebrow: string;
  title: string;
  accent?: string[];
  lead: ReactNode;
  children?: ReactNode;
  art?: ReactNode;
  soft?: boolean;
  flip?: boolean;
}) {
  return (
    <section className={`v7-band ${soft ? 'v7-band-soft' : ''}`} id={id}>
      <div className={`v7-wrap v7-fchap ${flip ? 'flip' : ''} ${art ? '' : 'solo'}`}>
        <div className="v7-fchap-text">
          <ChapterHead n={n} eyebrow={eyebrow} title={title} accent={accent} lead={lead} />
          {children}
        </div>
        {art ? (
          <Reveal className="v7-fchap-art" y={50}>
            {art}
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}

function Points({ items }: { items: string[] }) {
  const reduce = useReducedMotion();
  return (
    <motion.ul className="v7-points" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.07)}>
      {items.map((p) => (
        <motion.li key={p} variants={rise}>
          <Tick /> {p}
        </motion.li>
      ))}
    </motion.ul>
  );
}

export function Features() {
  const reduce = useReducedMotion();
  return (
    <>
      <ProgressRail items={RAIL} />
      <section className="v7-phero">
        <div className="v7-hero-sky" aria-hidden>
          <span className="a" />
          <span className="b" />
        </div>
        <div className="v7-wrap">
          <motion.span className="v7-eyebrow" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <i /> Features · 13 chapters
          </motion.span>
          <Words as="h1" text="Everything you print, chapter by chapter." accent={['chapter', 'by']} className="v7-h1" immediate />
          <motion.p className="v7-lead" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.7, ease: EASE }}>
            Bills, agreements, resumes, posters and school sheets. Fill a short form, watch the A4 page update, then print it, save a PDF or send it to your phone.
          </motion.p>
          <motion.dl className="v7-stats" initial={reduce ? false : 'hidden'} animate="show" variants={stagger(0.1, 0.6)}>
            {[
              { v: TOOL_COUNT, l: 'tools in the Studio' },
              { v: AGREEMENT_COUNT, l: 'agreement and letter formats' },
              { v: 3, l: 'AIs you can connect' },
              { v: 0, l: 'ink cartridges to buy' },
            ].map((s) => (
              <motion.div key={s.l} variants={rise}>
                <dt>{s.v}</dt>
                <dd>{s.l}</dd>
              </motion.div>
            ))}
          </motion.dl>
        </div>
      </section>

      <Chapter id="v7-f01" n="01" eyebrow="The Studio" title="Every tool, grouped like the app." accent={['grouped']} lead="The same groups as the phone app’s home screen. Pick one and start typing; your details are saved for next time.">
        <motion.div className="v7-groups" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.08)}>
          {TOOL_SECTIONS.map((section) => (
            <motion.div key={section.title} className={`v7-group v7-tone-${section.tone}`} variants={rise}>
              <div className="v7-group-h">
                <h3>{section.title}</h3>
                <span>{section.caption}</span>
              </div>
              <ul>
                {section.tools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <li key={tool.key}>
                      <a href={tool.path}>
                        <span className="v7-group-ic">
                          <Icon size={17} aria-hidden />
                        </span>
                        {tool.label}
                        {tool.tag ? <em>{tool.tag}</em> : null}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          ))}
        </motion.div>
      </Chapter>

      <Chapter
        id="v7-f02"
        n="02"
        eyebrow="Live preview"
        title="See the A4 page as you type."
        accent={['as', 'you', 'type.']}
        lead="Every tool shows a live A4 preview next to the form. What you see is what prints, so there are no surprises."
        soft
        art={<LiveArt />}>
        <Points items={['Print on your Seznik, or Print… to any printer', 'Save as PDF to send on WhatsApp or email', 'Recent jobs stay, so printing again is one tap']} />
      </Chapter>

      <Chapter
        id="v7-f03"
        n="03"
        eyebrow="Bills and business"
        title="GST bills that fill themselves."
        accent={['fill', 'themselves.']}
        lead="Tax invoices, bills of supply and estimates with CGST, SGST or IGST worked out, plus the papers a shop or office prints every week."
        flip
        art={
          <div className="v7-art-stack">
            <Sheet kind="bill" className="big" />
            <Sheet kind="tag" className="back" />
          </div>
        }>
        <Points items={['Shop details, GSTIN and a pay-by-UPI QR', 'Saved customers and products with HSN codes', 'Six bill designs: classic, modern, bill book and more', 'Shop kit, visiting cards, rent receipts, salary slips, certificates']} />
      </Chapter>

      <Chapter
        id="v7-f04"
        n="04"
        eyebrow="Agreements and letters"
        title={`${AGREEMENT_COUNT} legal formats, ready to sign.`}
        accent={['ready', 'to', 'sign.']}
        lead="Fill in the blanks and get a properly worded page. In the phone app you can sign with your finger."
        soft
        art={
          <div className="v7-art-stack">
            <Sheet kind="agreement" className="big" />
          </div>
        }>
        <Reveal>
          <div className="v7-chips">
            {AGREEMENT_TITLES.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </Reveal>
      </Chapter>

      <Chapter
        id="v7-f05"
        n="05"
        eyebrow="Personal papers"
        title="Life’s paperwork, done properly."
        accent={['properly.']}
        lead="A clean resume, a marriage biodata, cards and invites, and passport photos on one sheet or both sides of an ID card on one page."
        flip
        art={
          <div className="v7-art-fan">
            <Sheet kind="resume" />
            <Sheet kind="biodata" />
            <Sheet kind="photo" />
          </div>
        }>
        <Points items={['Resume and marriage biodata', 'Cards and invites', 'ID and passport photos']} />
      </Chapter>

      <Chapter
        id="v7-f06"
        n="06"
        eyebrow="Kids and study"
        title="School sheets, made in a minute."
        accent={['minute.']}
        lead={`${KIDS_COUNT} kids sheets and ${STUDY_COUNT} study sheets, including ${PAPER_COUNT} kinds of ruled and graph paper. Maths sheets come with new problems at a tap.`}
        soft
        art={
          <div className="v7-art-fan">
            <Sheet kind="worksheet" />
            <Sheet kind="pdf" />
          </div>
        }>
        <div className="v7-two-lists">
          <Reveal>
            <h4>Kids corner</h4>
            <p>{KIDS_GROUPS.join(' · ')}</p>
          </Reveal>
          <Reveal delay={0.08}>
            <h4>Study</h4>
            <p>{STUDY_GROUPS.join(' · ')}</p>
          </Reveal>
        </div>
      </Chapter>

      <Chapter
        id="v7-f07"
        n="07"
        eyebrow="Labels and Canvas"
        title="Stickers, tags and your own designs."
        accent={['own', 'designs.']}
        lead={`Labels in ${LABEL_COUNT} sizes with serial numbers and barcodes, and Canvas for anything else: text, photos, shapes, QR codes and barcodes, true to size.`}
        flip
        art={
          <div className="v7-art-fan">
            <Sheet kind="label" />
            <Sheet kind="design" />
          </div>
        }>
        <Points items={['Sticker sheets and round labels', 'On A4, or on a Seznik label printer', 'Canvas: snap, rotate, undo, print']} />
      </Chapter>

      <Chapter
        id="v7-f08"
        n="08"
        eyebrow="Print anything"
        title="PDFs, photos and posters too."
        accent={['posters']}
        lead="Drop in a PDF from WhatsApp or a photo. Print one picture across 4, 9 or 16 A4 sheets and glue them into a poster, or pull the text out of a photo of a page."
        soft
        art={<PosterArt />}>
        <Points items={['PDF and photo printing', 'Big posters and collages', 'Text from photos, notes and QR codes']} />
      </Chapter>

      <Chapter
        id="v7-f09"
        n="09"
        eyebrow="Your data, your choice"
        title="Keep it here, or sync it everywhere."
        accent={['sync']}
        lead="Pick where your saved work lives. You can switch whenever you like.">
        <motion.div className="v7-data" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.12)}>
          <motion.article variants={rise}>
            <span className="v7-pill">Default</span>
            <h3>Offline: this device only</h3>
            <p>Bills, designs and settings are saved on the phone or in the browser you are using. No account, and the app sends nothing to a server.</p>
          </motion.article>
          <motion.article variants={rise} className="on">
            <span className="v7-pill">Plus</span>
            <h3>Cloud: signed in and synced</h3>
            <p>Sign in with email, Google or a mobile number. Saved bills, Canvas designs, shop details and settings follow you between the phone app and the website.</p>
          </motion.article>
        </motion.div>
        <div className="v7-mini-grid">
          {CLOUD_POINTS.map((c, i) => (
            <Reveal key={c.title} delay={i * 0.06} y={18}>
              <h4>{c.title}</h4>
              <p>{c.body}</p>
            </Reveal>
          ))}
        </div>
      </Chapter>

      <Chapter id="v7-f10" n="10" eyebrow="Print from anywhere · Plus" title="Make it on the web. Print it at the shop." accent={['web.', 'shop.']} lead="Your phone is the bridge to the printer. Anything you make on the website, or on another phone signed in to your account, can be sent to it and printed." soft>
        <motion.ol className="v7-steps" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.12)}>
          {ANYWHERE_STEPS.map((s, i) => (
            <motion.li key={s.title} variants={rise}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              <h4>{s.title}</h4>
              <p>{s.body}</p>
            </motion.li>
          ))}
        </motion.ol>
        <Reveal>
          <p className="v7-note">
            <b>What you need:</b> Seznik Cloud (part of Plus) signed in on both, and the Seznik A4 app open on the phone that is connected to the printer. Jobs sent while the phone is away wait in its queue.
          </p>
        </Reveal>
      </Chapter>

      <Chapter
        id="v7-f11"
        n="11"
        eyebrow="AI assistant · Plus"
        title="An assistant that runs on your own AI."
        accent={['your', 'own', 'AI.']}
        lead="Connect a Claude, Gemini or ChatGPT API key. The assistant makes and edits bills, looks up customers and documents, and shows each bill as a card with a Print button."
        art={<AssistantArt />}>
        <Points items={['Seznik has no AI key of its own; it never pays for, or picks, your AI', 'Keys are encrypted; you only see a preview like sk-…abcd', '200 messages a month on Plus', 'The AI never prints by itself: you tap Print']} />
      </Chapter>

      <Chapter
        id="v7-f12"
        n="12"
        eyebrow="Seznik MCP · Plus"
        title="Let the AI apps you use make and print bills."
        accent={['make', 'print']}
        lead={`Add the Seznik connector to ${MCP_APPS.join(', ').replace(/, ([^,]*)$/, ' or $1')}. Sign in on the Seznik page and press Allow.`}
        soft
        flip
        art={<McpArt />}>
        <motion.ol className="v7-steps compact" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.1)}>
          {[
            { t: 'Add Seznik', b: 'Paste one prompt or the server URL into your AI app’s connector settings.' },
            { t: 'Sign in and Allow', b: 'A Seznik page opens. Sign in with your Plus account and press Allow.' },
            { t: 'Ask', b: '“Make a bill for Mehta Traders and print it.” It’s made, saved and sent to your phone.' },
          ].map((s, i) => (
            <motion.li key={s.t} variants={rise}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              <h4>{s.t}</h4>
              <p>{s.b}</p>
            </motion.li>
          ))}
        </motion.ol>
      </Chapter>

      <Chapter id="v7-f13" n="13" eyebrow="Web or phone" title="Web Studio vs phone app." accent={['phone', 'app.']} lead="Use whichever is in your hand. The phone app adds a few things that need a camera or a finger.">
        <Reveal>
          <div className="v7-table-wrap">
            <table className="v7-table">
              <thead>
                <tr>
                  <th scope="col">
                    <span className="v7-sr">Feature</span>
                  </th>
                  <th scope="col">Web Studio</th>
                  <th scope="col">Phone app</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((row, i) => (
                  <motion.tr key={row.label} initial={reduce ? false : { opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={VIEW} transition={{ duration: 0.5, delay: i * 0.05, ease: EASE }}>
                    <th scope="row">
                      <b>{row.label}</b>
                      {row.note ? <small>{row.note}</small> : null}
                    </th>
                    <td>{row.web ? <Tick /> : <span className="v7-no">No</span>}</td>
                    <td>{row.app ? <Tick /> : <span className="v7-no">No</span>}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </Chapter>

      <Cta title="Open the Studio and print." accent={['print.']} lead="It runs in your browser. No account needed, nothing to install." />
    </>
  );
}

/* ---------------------------------------------------------------- art */

function LiveArt() {
  return (
    <div className="v7-live" aria-hidden>
      <div className="v7-live-form">
        {[
          { l: 'Customer', v: 'Ravi Sharma' },
          { l: 'Item', v: 'Basmati rice 5 kg × 2' },
          { l: 'GST', v: '5% · CGST + SGST' },
        ].map((f, i) => (
          <div key={f.l} className="v7-live-field" style={{ ['--i' as string]: i }}>
            <small>{f.l}</small>
            <span>
              <b>{f.v}</b>
            </span>
          </div>
        ))}
        <span className="v7-live-btn">Print</span>
      </div>
      <div className="v7-live-arrow">→</div>
      <Sheet kind="bill" className="v7-live-sheet" />
    </div>
  );
}

function PosterArt() {
  const reduce = useReducedMotion();
  return (
    <div className="v7-poster" aria-hidden>
      {Array.from({ length: 9 }, (_, i) => (
        <motion.span
          key={i}
          initial={reduce ? false : { opacity: 0, scale: 0.6, rotate: i % 2 ? 8 : -8 }}
          whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
          viewport={VIEW}
          transition={{ delay: 0.07 * i, type: 'spring', stiffness: 240, damping: 20 }}
        />
      ))}
      <b>BIG SALE</b>
    </div>
  );
}

function AssistantArt() {
  return (
    <div className="v7-asst" aria-hidden>
      <div className="v7-asst-head">
        <b>Assistant</b>
        <span>
          {AI_PROVIDERS.map((p) => (
            <i key={p.id} className={p.id === 'claude' ? 'on' : ''}>
              {p.mark}
            </i>
          ))}
        </span>
      </div>
      <div className="me">Make a bill for Patel Dairy: 40 litres of milk at ₹56, no GST.</div>
      <div className="tool">✓ Created INV/25-26/106</div>
      <div className="bill">
        <div>
          <b>Patel Dairy</b>
          <span>INV/25-26/106</span>
        </div>
        <div>
          <span>Milk × 40 L</span>
          <span>₹2,240</span>
        </div>
        <div className="tot">
          <span>Total</span>
          <b>₹2,240</b>
        </div>
        <span className="print">Print</span>
      </div>
      <div className="usage">13 of 200 messages this month</div>
    </div>
  );
}

function McpArt() {
  return (
    <div className="v7-mcp" aria-hidden>
      <div className="v7-mcp-bar">
        <i />
        <i />
        <i />
        <span>Your AI app</span>
      </div>
      <div className="v7-mcp-body">
        <div className="me">Make a bill for Mehta Traders, 10 reams of A4 at ₹450, 18% GST, and print it.</div>
        <div className="tool">
          <i /> seznik · create_bill <b>INV/25-26/105</b>
        </div>
        <div className="tool">
          <i /> seznik · print_document <b>sent to your phone</b>
        </div>
        <div className="ai">Done. ₹5,310 with GST, printing on your A4 Lite.</div>
      </div>
      <div className="v7-mcp-apps">
        {MCP_APPS.map((a) => (
          <span key={a}>{a}</span>
        ))}
      </div>
    </div>
  );
}
