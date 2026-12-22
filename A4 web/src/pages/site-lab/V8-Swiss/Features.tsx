import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

import { Chat, Invoice, McpLog, MCP_TOOLS, Page } from './art';
import {
  AGREEMENT_COUNT,
  AGREEMENT_TITLES,
  ANYWHERE_STEPS,
  CLOUD_POINTS,
  COMPARE,
  KIDS_COUNT,
  KIDS_GROUPS,
  LABEL_COUNT,
  PAPER_COUNT,
  STUDY_COUNT,
  STUDY_GROUPS,
  TOOL_COUNT,
  TOOL_SECTIONS,
} from './content';
import { Btn, Cta, EASE, Marquee, Mask, Rise, SecHead, SOFT, stagger, up, VIEW } from './kit';

const TOC = [
  { id: 'v8-f01', t: 'The Studio' },
  { id: 'v8-f02', t: 'Live preview' },
  { id: 'v8-f03', t: 'Bills and business' },
  { id: 'v8-f04', t: 'Agreements and letters' },
  { id: 'v8-f05', t: 'Personal papers' },
  { id: 'v8-f06', t: 'Kids and study' },
  { id: 'v8-f07', t: 'Labels and Canvas' },
  { id: 'v8-f08', t: 'PDFs and posters' },
  { id: 'v8-f09', t: 'Cloud or offline' },
  { id: 'v8-f10', t: 'Print from anywhere' },
  { id: 'v8-f11', t: 'AI assistant and MCP' },
  { id: 'v8-f12', t: 'Web or phone' },
];

function Sec({ id, tone, children }: { id: string; tone?: 'black' | 'green'; children: ReactNode }) {
  return (
    <section className={`v8-sec ${tone ? `v8-${tone}` : ''}`} id={id}>
      <div className="v8-wrap">{children}</div>
    </section>
  );
}

function Points({ items, n }: { items: { t: string; b: string }[]; n: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.ol className="v8-points" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.08)}>
      {items.map((p, i) => (
        <motion.li key={p.t} variants={up}>
          <span>
            {n}.{i + 1}
          </span>
          <b>{p.t}</b>
          <p>{p.b}</p>
        </motion.li>
      ))}
    </motion.ol>
  );
}

export function Features() {
  const reduce = useReducedMotion();
  return (
    <>
      <section className="v8-hero v8-hero-page">
        <div className="v8-wrap">
          <motion.div className="v8-hero-meta" initial={reduce ? false : 'hidden'} animate="show" variants={stagger(0.08, 0.1)}>
            <motion.span variants={up}>Features</motion.span>
            <motion.span variants={up}>Everything the app and the Studio do</motion.span>
            <motion.span variants={up}>Sections 01 — 12</motion.span>
            <motion.span variants={up}>{TOOL_COUNT} tools</motion.span>
          </motion.div>
          <Mask as="h1" lines={['Every', '*feature.*']} className="v8-h1" immediate delay={0.1} />
          <div className="v8-fhero-row">
            <Rise as="p" className="v8-hero-lead" delay={0.5}>
              Bills, agreements, resumes, posters and school sheets. Fill a short form, watch the A4 page update, then print it, save a PDF or send it to your phone.
            </Rise>
            <motion.ol className="v8-toc" initial={reduce ? false : 'hidden'} animate="show" variants={stagger(0.04, 0.5)}>
              {TOC.map((s, i) => (
                <motion.li key={s.id} variants={up}>
                  <a href={`#${s.id}`}>
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    {s.t}
                  </a>
                </motion.li>
              ))}
            </motion.ol>
          </div>
        </div>
      </section>
      <Marquee items={TOOL_SECTIONS.flatMap((s) => s.tools.map((t) => t.label))} tone="black" speed={90} />

      <Sec id="v8-f01">
        <SecHead n="01" label="The Studio" lines={[`${TOOL_COUNT} tools.`, 'Grouped like the *app.*']} lead="The same groups as the phone app’s home screen. Pick one and start typing; your details are saved for next time." side="Web and phone" />
        <motion.div className="v8-groups" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.08)}>
          {TOOL_SECTIONS.map((section, si) => (
            <motion.div key={section.title} className="v8-group" variants={up}>
              <span className="v8-group-k">01.{si + 1}</span>
              <h3>{section.title}</h3>
              <p>{section.caption}</p>
              <ul>
                {section.tools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <li key={tool.key}>
                      <a href={tool.path}>
                        <Icon size={16} aria-hidden />
                        <span>{tool.label}</span>
                        {tool.tag ? <em>{tool.tag}</em> : null}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          ))}
        </motion.div>
      </Sec>

      <Sec id="v8-f02" tone="black">
        <SecHead n="02" label="Live preview" lines={['See the page', 'as you *type.*']} lead="Every tool shows a live A4 preview next to the form. What you see is what prints, so there are no surprises." side="What you see prints" />
        <div className="v8-split">
          <Points
            n="02"
            items={[
              { t: 'Print on your Seznik', b: 'Or use Print… to send it to any printer the computer already has.' },
              { t: 'Save as PDF', b: 'Share it on WhatsApp or email in a tap.' },
              { t: 'Recent jobs stay', b: 'Printing the same page again is one tap.' },
            ]}
          />
          <Rise className="v8-live">
            <div className="v8-live-form">
              <label>
                Customer
                <span className="v8-type">Ravi Sharma</span>
              </label>
              <label>
                Item
                <span className="v8-type d2">Basmati rice 5 kg × 2</span>
              </label>
              <label>
                GST
                <span>5% · CGST + SGST</span>
              </label>
              <span className="v8-live-btn">Print</span>
            </div>
            <Page kind="bill" className="v8-live-page" />
          </Rise>
        </div>
      </Sec>

      <Sec id="v8-f03">
        <SecHead n="03" label="Bills and business" lines={['GST bills that', 'add *themselves.*']} lead="Tax invoices, bills of supply and estimates with CGST, SGST or IGST worked out, plus the papers a shop or office prints every week." side="Shop kit · Office" />
        <div className="v8-split">
          <Points
            n="03"
            items={[
              { t: 'Shop details, GSTIN and UPI QR', b: 'Set once, printed on every bill.' },
              { t: 'Saved customers and products', b: 'With HSN codes and rates, ready to pick.' },
              { t: 'Six bill designs', b: 'Classic, modern, bill book and more.' },
              { t: 'Paid, unpaid, partial', b: 'Track every bill and print it again later.' },
              { t: 'The office shelf', b: 'Shop kit, visiting cards, rent receipts, salary slips, certificates.' },
            ]}
          />
          <Invoice />
        </div>
      </Sec>

      <Sec id="v8-f04" tone="green">
        <SecHead n="04" label="Agreements and letters" lines={[`${AGREEMENT_COUNT} legal formats,`, 'ready to *sign.*']} lead="Fill in the blanks and get a properly worded page. In the phone app you can sign with your finger." side="Rent · Affidavit · NOC" />
        <motion.ol className="v8-biglist" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.04)}>
          {AGREEMENT_TITLES.map((t, i) => (
            <motion.li key={t} variants={up}>
              <a href="/agreements">
                <span>{String(i + 1).padStart(2, '0')}</span>
                {t}
              </a>
            </motion.li>
          ))}
        </motion.ol>
      </Sec>

      <Sec id="v8-f05">
        <SecHead n="05" label="Personal papers" lines={['Life’s paperwork,', 'done *properly.*']} lead="A clean resume, a marriage biodata, cards and invites, and passport photos on one sheet or both sides of an ID card on one page." side="Resume · Biodata · ID" />
        <motion.div className="v8-cards3" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.12)}>
          {[
            { t: 'Resume and biodata', b: 'One-page layouts that read well and print clean.', kind: 'resume' as const, href: '/resume' },
            { t: 'Cards and invites', b: 'Birthday, wedding and shop-opening cards on A4.', kind: 'biodata' as const, href: '/cards' },
            { t: 'ID and passport photos', b: 'A full sheet of photos, or both sides of an ID card.', kind: 'photo' as const, href: '/id-photos' },
          ].map((c, i) => (
            <motion.a key={c.t} href={c.href} className="v8-card" variants={up}>
              <Page kind={c.kind} className="v8-card-page" />
              <span className="v8-card-k">05.{i + 1}</span>
              <h3>{c.t}</h3>
              <p>{c.b}</p>
            </motion.a>
          ))}
        </motion.div>
      </Sec>

      <Sec id="v8-f06" tone="black">
        <SecHead n="06" label="Kids and study" lines={[`${KIDS_COUNT + STUDY_COUNT} school sheets,`, 'made in a *minute.*']} lead={`${KIDS_COUNT} kids sheets and ${STUDY_COUNT} study sheets, including ${PAPER_COUNT} kinds of ruled and graph paper. Maths sheets come with new problems at a tap.`} side="Home and school" />
        <div className="v8-split v8-split-even">
          <Rise className="v8-kidcol">
            <span className="v8-big">{KIDS_COUNT}</span>
            <h3>Kids corner</h3>
            <ul className="v8-dashlist">
              {KIDS_GROUPS.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </Rise>
          <Rise className="v8-kidcol" delay={0.12}>
            <span className="v8-big">{STUDY_COUNT}</span>
            <h3>Study sheets</h3>
            <ul className="v8-dashlist">
              {STUDY_GROUPS.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </Rise>
        </div>
      </Sec>

      <Sec id="v8-f07">
        <SecHead n="07" label="Labels and Canvas" lines={['Stickers, tags and', 'your own *designs.*']} lead={`Labels in ${LABEL_COUNT} sizes with serial numbers and barcodes, and Canvas for anything else: text, photos, shapes, QR codes and barcodes, true to size.`} side="Labels · Canvas" />
        <div className="v8-pair">
          <Rise className="v8-pair-a">
            <Page kind="label" className="v8-pair-page" />
            <div>
              <span className="v8-card-k">07.1</span>
              <h3>Labels</h3>
              <p>Sticker sheets and round labels, on A4 or on a Seznik label printer (100 mm, TSPL).</p>
            </div>
          </Rise>
          <Rise className="v8-pair-b" delay={0.12}>
            <Page kind="design" className="v8-pair-page" />
            <div>
              <span className="v8-card-k">07.2</span>
              <h3>Canvas</h3>
              <p>Snap, rotate, undo, print. Your own posters, signs and shop boards.</p>
            </div>
          </Rise>
        </div>
      </Sec>

      <Sec id="v8-f08">
        <SecHead n="08" label="PDFs and posters" lines={['PDFs, photos', 'and *posters* too.']} lead="Drop in a PDF from WhatsApp or a photo. Print one picture across 4, 9 or 16 A4 sheets and glue them into a poster, or pull the text out of a photo of a page." side="Print anything" />
        <div className="v8-split">
          <Points
            n="08"
            items={[
              { t: 'PDF and photo printing', b: 'Notes, tickets, forms and photos, sized to A4.' },
              { t: 'Big posters and collages', b: 'Across 4, 9 or 16 sheets.' },
              { t: 'Text from photos, notes and QR codes', b: 'Snap a page and print it clean.' },
            ]}
          />
          <PosterArt />
        </div>
      </Sec>

      <Sec id="v8-f09" tone="black">
        <SecHead n="09" label="Cloud or offline" lines={['Keep it here,', 'or sync it *everywhere.*']} lead="Pick where your saved work lives. You can switch whenever you like." side="Your data, your choice" />
        <div className="v8-modes">
          <Rise className="v8-mode">
            <span className="v8-card-k">Default</span>
            <h3>Offline: this device only</h3>
            <p>Bills, designs and settings are saved on the phone or in the browser you are using. No account, and the app sends nothing to a server.</p>
          </Rise>
          <Rise className="v8-mode plus" delay={0.12}>
            <span className="v8-card-k">Plus</span>
            <h3>Cloud: signed in and synced</h3>
            <p>Sign in with email, Google or a mobile number. Saved bills, Canvas designs, shop details and settings follow you between the phone app and the website.</p>
          </Rise>
        </div>
        <motion.div className="v8-cols4" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.1)}>
          {CLOUD_POINTS.map((p, i) => (
            <motion.div key={p.title} variants={up}>
              <span>09.{i + 1}</span>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </motion.div>
          ))}
        </motion.div>
      </Sec>

      <Sec id="v8-f10" tone="green">
        <SecHead n="10" label="Print from anywhere · Plus" lines={['Make it on the web.', 'Print it at the *shop.*']} lead="Your phone is the bridge to the printer. Anything you make on the website, or on another phone signed in to your account, can be sent to it and printed." side="Send to phone" />
        <motion.ol className="v8-steps4" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.12)}>
          {ANYWHERE_STEPS.map((s, i) => (
            <motion.li key={s.title} variants={up}>
              <span className="v8-route-n">{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </motion.li>
          ))}
        </motion.ol>
        <Rise as="p" className="v8-note">
          <b>What you need:</b> Seznik Cloud (part of Plus) signed in on both, and the Seznik A4 app open on the phone that is connected to the printer. Jobs sent while the phone is away wait in its queue.
        </Rise>
      </Sec>

      <Sec id="v8-f11">
        <SecHead n="11" label="AI assistant and MCP · Plus" lines={['Your AI,', 'your *key.*']} lead="Connect a Claude, Gemini or ChatGPT API key. The assistant makes and edits bills, looks up customers and documents, and shows each bill as a card with a Print button." side="Seznik has no AI key of its own" />
        <div className="v8-ai-grid">
          <div className="v8-ai-a">
            <span className="v8-tag">11.A · Seznik Assistant</span>
            <Chat />
            <ul className="v8-facts">
              <li>Seznik never pays for, or picks, your AI.</li>
              <li>Keys are encrypted; you only see a preview like sk-…abcd.</li>
              <li>200 messages a month on Plus.</li>
              <li>The AI never prints by itself: you tap Print.</li>
            </ul>
          </div>
          <div className="v8-ai-b">
            <span className="v8-tag">11.B · Seznik MCP</span>
            <h3 className="v8-h3">Let the AI apps you use make and print bills.</h3>
            <McpLog />
            <ol className="v8-mcp-steps">
              <li>
                <b>Add Seznik</b> Paste one prompt or the server URL into your AI app’s connector settings.
              </li>
              <li>
                <b>Sign in and Allow</b> A Seznik page opens. Sign in with your Plus account and press Allow.
              </li>
              <li>
                <b>Ask</b> It’s made, saved and sent to your phone.
              </li>
            </ol>
            <div className="v8-chips" aria-label="MCP tools">
              {MCP_TOOLS.map((t) => (
                <code key={t}>{t}</code>
              ))}
            </div>
            <Btn href="/mcp.md" kind="line-w">
              Set up the MCP
            </Btn>
          </div>
        </div>
      </Sec>

      <Sec id="v8-f12" tone="black">
        <SecHead n="12" label="Web or phone" lines={['Web Studio', 'or phone *app.*']} lead="Use whichever is in your hand. The phone app adds a few things that need a camera or a finger." side="Compare" />
        <Rise className="v8-table v8-table-3">
          <div className="v8-tr v8-th">
            <span>Feature</span>
            <span>Web Studio</span>
            <span>Phone app</span>
          </div>
          {COMPARE.map((row) => (
            <div className="v8-tr" key={row.label}>
              <span>
                <b>{row.label}</b>
                {row.note ? <small>{row.note}</small> : null}
              </span>
              <span className={row.web ? 'yes' : 'no'}>{row.web ? 'Yes' : '—'}</span>
              <span className={row.app ? 'yes' : 'no'}>{row.app ? 'Yes' : '—'}</span>
            </div>
          ))}
        </Rise>
      </Sec>

      <Cta n="13" lines={['Open the Studio.', '*Print.*']} lead="It runs in your browser. No account needed, nothing to install." links={[{ href: '/studio', label: 'Open Studio' }, { href: '/download', label: 'Get the app' }]} />
    </>
  );
}

function PosterArt() {
  const reduce = useReducedMotion();
  return (
    <div className="v8-poster" aria-hidden>
      {Array.from({ length: 9 }, (_, i) => (
        <motion.span
          key={i}
          className={i === 2 ? 'g' : undefined}
          initial={reduce ? false : { opacity: 0, scale: 0.6 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={VIEW}
          transition={{ delay: 0.1 + i * 0.06, duration: 0.6, ease: i % 2 ? SOFT : EASE }}
        />
      ))}
      <b>
        BIG
        <br />
        <i>SALE</i>
      </b>
      <span className="v8-poster-cap">1 photo · 9 A4 sheets</span>
    </div>
  );
}
