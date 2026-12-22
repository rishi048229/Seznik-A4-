import { motion, useInView, useReducedMotion } from 'motion/react';
import { useRef } from 'react';

import type { SitePage } from '../types';
import {
  AGREEMENT_TITLES,
  AI_POINTS,
  ANYWHERE_STEPS,
  AUDIENCES,
  CLOUD_POINTS,
  COMPARE,
  COUNTS,
  DATA_MODES,
  KIDS_SAMPLES,
  KIDS_SECTIONS,
  LINKS,
  MCP_POINTS,
  STUDIO_FEATURES,
  STUDY_SAMPLES,
  STUDY_SECTIONS,
  TOOL_SECTIONS,
} from './content';
import { BillSheet, MiniDoc, QrMark } from './docs';
import { BackCover } from './Home';
import { Arrow, Counter, EASE, Headline, Item, Kicker, Rise, Sheet, Stagger, Tick } from './parts';

function Opening() {
  const reduce = useReducedMotion();
  return (
    <section className="v1-cover-wrap">
      <div className="v1-cover v1-opening">
        <span className="v1-crop tl" aria-hidden />
        <span className="v1-crop tr" aria-hidden />
        <span className="v1-crop bl" aria-hidden />
        <span className="v1-crop br" aria-hidden />
        <div className="v1-nameplate">
          <span>The features issue</span>
          <span className="v1-nameplate-rule" aria-hidden />
          <span>Everything the app and Studio do</span>
        </div>
        <div className="v1-opening-grid">
          <div>
            <Kicker n="Features">In the app and the Studio</Kicker>
            <Headline as="h1" immediate className="v1-display" text="Everything you print, in one place." accent={['one', 'place.']} />
            <motion.p
              className="v1-dek"
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6, ease: EASE }}>
              Bills, agreements, resumes, posters and school sheets. Fill a short form, watch the A4 page update, then print it, save a PDF or send it
              to your phone.
            </motion.p>
          </div>
          <Stagger className="v1-stats">
            <Item className="v1-stat">
              <span className="v1-stat-n">
                <Counter to={COUNTS.tools} />
              </span>
              <span>tools in the Studio</span>
            </Item>
            <Item className="v1-stat">
              <span className="v1-stat-n">
                <Counter to={COUNTS.agreements} />
              </span>
              <span>agreement and letter formats</span>
            </Item>
            <Item className="v1-stat">
              <span className="v1-stat-n">
                <Counter from={9} to={0} />
              </span>
              <span>ink cartridges to buy</span>
            </Item>
          </Stagger>
        </div>
      </div>
    </section>
  );
}

function LivePreview() {
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, { once: true, amount: 0.2 });
  const fields = [
    ['Customer', 'Sharma Traders'],
    ['Item', 'Notebook, 200 pages × 20'],
    ['GST', '18% (CGST + SGST)'],
  ];
  return (
    <div className={`v1-live ${on ? 'is-on' : ''}`} ref={ref} aria-hidden>
      <div className="v1-live-form">
        {fields.map(([label, value], i) => (
          <div key={label} className="v1-live-field">
            <small>{label}</small>
            <span>
              <i style={{ animationDelay: `${0.3 + i * 0.6}s` }}>{value}</i>
            </span>
          </div>
        ))}
        <span className="v1-btn v1-btn-ink v1-btn-sm">Print</span>
      </div>
      <div className="v1-live-page">
        <BillSheet />
      </div>
    </div>
  );
}

function Paperwork() {
  return (
    <Sheet id="v1f-paperwork" folio={2} running="Built in">
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="02">Built in</Kicker>
          <Headline className="v1-h2" text="Made for real paperwork." accent={['real']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">The things you print every week, done properly and fast. On the phone, in the browser, or both.</p>
        </Rise>
      </div>
      <div className="v1-feature-lead">
        <Rise>
          <LivePreview />
        </Rise>
        <div>
          <h3 className="v1-h3">{STUDIO_FEATURES[0].title}</h3>
          <p className="v1-lead">{STUDIO_FEATURES[0].body}</p>
        </div>
      </div>
      <Stagger className="v1-columns three v1-ruled">
        {STUDIO_FEATURES.slice(1).map((feature) => (
          <Item key={feature.title} className="v1-col">
            <h3>{feature.title}</h3>
            <p>{feature.body}</p>
          </Item>
        ))}
      </Stagger>
    </Sheet>
  );
}

function Business() {
  return (
    <Sheet id="v1f-business" folio={3} running="Business papers" tilt={-1}>
      <div className="v1-bills">
        <div className="v1-bills-copy">
          <Kicker n="03">Business</Kicker>
          <Headline className="v1-h2" text="Bills, agreements and letters." accent={['agreements']} />
          <Rise delay={0.1}>
            <p className="v1-lead">
              GST bills with CGST, SGST and a UPI QR. {COUNTS.agreements} agreement and letter formats. Rent receipts, salary slips, certificates
              and visiting cards, all from your saved shop details.
            </p>
          </Rise>
          <Rise delay={0.15}>
            <p className="v1-index-head">The formats</p>
          </Rise>
          <Stagger as="ul" className="v1-index">
            {AGREEMENT_TITLES.map((title) => (
              <Item as="li" key={title}>
                {title}
              </Item>
            ))}
          </Stagger>
        </div>
        <div className="v1-bills-art">
          <Rise className="v1-bills-paper" y={40}>
            <BillSheet />
          </Rise>
        </div>
      </div>
    </Sheet>
  );
}

function Making() {
  const reduce = useReducedMotion();
  return (
    <Sheet id="v1f-making" folio={4} running="Canvas, posters, photos" tone="cream">
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="04">Make your own</Kicker>
          <Headline className="v1-h2" text="Design anything. Print it true to size." accent={['true', 'size.']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">Canvas is a blank A4, label or card. Drag in text, photos, shapes, QR codes and barcodes. Snap, rotate, undo and print.</p>
        </Rise>
      </div>
      <div className="v1-make">
        <Rise className="v1-make-card big">
          <div className="v1-canvas" aria-hidden>
            <div className="v1-canvas-page">
              <motion.span
                className="v1-canvas-title"
                animate={reduce ? undefined : { x: [0, 10, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
                Grand opening
              </motion.span>
              <motion.span className="v1-canvas-photo" animate={reduce ? undefined : { rotate: [-4, 3, -4] }} transition={{ duration: 6, repeat: Infinity }} />
              <QrMark className="v1-canvas-qr" />
              <span className="v1-canvas-bar" />
            </div>
            <div className="v1-canvas-tools">
              {['Text', 'Photo', 'Shape', 'QR', 'Barcode'].map((tool) => (
                <span key={tool}>{tool}</span>
              ))}
            </div>
          </div>
          <h3>Canvas</h3>
          <p>A4, labels or cards. Everything prints at the real size you set.</p>
        </Rise>
        <Rise className="v1-make-card" delay={0.1}>
          <div aria-hidden>
            <Stagger className="v1-poster">
              {Array.from({ length: 9 }, (_, i) => (
                <Item key={i} className="v1-poster-tile" style={{ ['--x' as string]: i % 3, ['--y' as string]: Math.floor(i / 3) }}>
                  <span />
                </Item>
              ))}
            </Stagger>
          </div>
          <h3>Big posters</h3>
          <p>One picture across 4, 9 or 16 A4 sheets. Glue them into a poster.</p>
        </Rise>
        <Rise className="v1-make-card" delay={0.2}>
          <div className="v1-make-doc">
            <MiniDoc kind="photos" />
          </div>
          <h3>ID and passport photos</h3>
          <p>Passport-size photos on one sheet, or both sides of an ID card on one page.</p>
        </Rise>
      </div>
    </Sheet>
  );
}

function School() {
  return (
    <Sheet id="v1f-school" folio={5} running="Kids and study" tilt={-1}>
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="05">Kids corner · Study</Kicker>
          <Headline className="v1-h2" text="Homework, sorted the night before." accent={['sorted']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">
            {COUNTS.kids} kids sheets and {COUNTS.study} study sheets, made fresh each time with your child’s name, level and topic.
          </p>
        </Rise>
      </div>
      <div className="v1-school">
        {[
          { title: 'Kids corner', count: COUNTS.kids, sections: KIDS_SECTIONS, samples: KIDS_SAMPLES, href: '/kids', doc: 'worksheet' as const },
          { title: 'Study', count: COUNTS.study, sections: STUDY_SECTIONS, samples: STUDY_SAMPLES, href: '/study', doc: 'pdf' as const },
        ].map((block, i) => (
          <Rise key={block.title} delay={i * 0.1} className="v1-school-col">
            <div className="v1-school-top">
              <div className="v1-school-doc">
                <MiniDoc kind={block.doc} />
              </div>
              <div>
                <p className="v1-big-n">{block.count}</p>
                <h3 className="v1-h3">{block.title}</h3>
              </div>
            </div>
            <dl className="v1-school-sections">
              {block.sections.map((section) => (
                <div key={section.id}>
                  <dt>{section.title}</dt>
                  <dd>{section.hint}</dd>
                </div>
              ))}
            </dl>
            <p className="v1-school-samples">
              {block.samples.slice(0, 14).join(' · ')}
              {block.samples.length > 14 ? ' · and more' : ''}
            </p>
            <a className="v1-link" href={block.href}>
              Open {block.title.toLowerCase()} <Arrow />
            </a>
          </Rise>
        ))}
      </div>
    </Sheet>
  );
}

function PlusFeatures() {
  const blocks = [
    { title: 'Cloud sync', kicker: 'Phone and website, live', body: CLOUD_POINTS[0].body, more: CLOUD_POINTS.slice(1).map((p) => p.title) },
    { title: 'Print from anywhere', kicker: 'Your phone is the bridge', body: ANYWHERE_STEPS[1].body, more: ANYWHERE_STEPS.map((s) => s.title) },
    { title: 'AI assistant', kicker: 'On your own AI key', body: AI_POINTS[0].body, more: AI_POINTS.slice(1).map((p) => p.title) },
    { title: 'Seznik MCP', kicker: 'Claude, ChatGPT, Cursor', body: MCP_POINTS[0].body, more: [MCP_POINTS[1].title] },
  ];
  return (
    <Sheet id="v1f-plus" folio={6} running="Seznik Plus" tone="ink">
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="06">Seznik Plus</Kicker>
          <Headline className="v1-h2" text="The cloud, your phone, and your AI." accent={['your', 'AI.']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">Printing is always free. Plus adds the things that need an account: sync, sending pages to your phone, and AI that makes bills.</p>
        </Rise>
      </div>
      <Stagger className="v1-columns four v1-plus-cols">
        {blocks.map((block, i) => (
          <Item key={block.title} className="v1-col">
            <span className="v1-plus-n">{String(i + 1).padStart(2, '0')}</span>
            <p className="v1-plus-kicker">{block.kicker}</p>
            <h3 className="v1-h3">{block.title}</h3>
            <p>{block.body}</p>
            <ul className="v1-ticks small">
              {block.more.map((line) => (
                <li key={line}>
                  <Tick /> {line}
                </li>
              ))}
            </ul>
          </Item>
        ))}
      </Stagger>
      <Rise>
        <div className="v1-cta-row">
          <a className="v1-btn v1-btn-paper" href={LINKS.signUp}>
            Create an account
          </a>
          <a className="v1-btn v1-btn-line-light" href={LINKS.assistant}>
            Try the assistant <Arrow />
          </a>
        </div>
      </Rise>
    </Sheet>
  );
}

function Tools() {
  return (
    <Sheet id="v1f-tools" folio={7} running="Every tool">
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="07">Index</Kicker>
          <Headline className="v1-h2" text="Every tool, grouped." accent={['grouped.']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">The same groups as the phone app. Pick one and start typing. Your details are saved for next time.</p>
        </Rise>
      </div>
      <div className="v1-toolindex">
        {TOOL_SECTIONS.map((section, i) => (
          <Rise key={section.title} delay={i * 0.06} className="v1-toolindex-col">
            <p className="v1-toolindex-head">
              <b>{section.title}</b>
              <span>{section.caption}</span>
            </p>
            <ul>
              {section.tools.map((tool) => (
                <li key={tool.key}>
                  <a href={tool.path}>
                    <span>{tool.label}</span>
                    {tool.tag ? <em>{tool.tag}</em> : null}
                    <Arrow />
                  </a>
                </li>
              ))}
            </ul>
          </Rise>
        ))}
      </div>
      <Rise>
        <p className="v1-index-head">Made for</p>
      </Rise>
      <Stagger className="v1-columns four v1-ruled v1-audience">
        {AUDIENCES.map((a) => (
          <Item key={a.title} className="v1-col">
            <h3>{a.title}</h3>
            <p>{a.body}</p>
          </Item>
        ))}
      </Stagger>
    </Sheet>
  );
}

function Compare() {
  const reduce = useReducedMotion();
  return (
    <Sheet id="v1f-compare" folio={8} running="Web or phone" tilt={-1}>
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="08">Web or phone</Kicker>
          <Headline className="v1-h2" text="Web Studio and phone app, side by side." accent={['side', 'by', 'side.']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">Use whichever is in your hand. The phone app adds a few things that need a camera or a finger.</p>
        </Rise>
      </div>
      <table className="v1-table">
        <thead>
          <tr>
            <th scope="col">
              <span className="v1-sr">Feature</span>
            </th>
            <th scope="col">Web Studio</th>
            <th scope="col">Phone app</th>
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
                {row.label}
                {row.note ? <small>{row.note}</small> : null}
              </th>
              <td>{row.web ? <Tick /> : <span className="v1-dash">No</span>}</td>
              <td>{row.app ? <Tick /> : <span className="v1-dash">No</span>}</td>
            </motion.tr>
          ))}
        </tbody>
      </table>
      <Rise>
        <p className="v1-caption">Direct printer connection on the web needs Chrome or Edge. Other browsers can still print through the print dialog.</p>
      </Rise>
    </Sheet>
  );
}

function Data() {
  return (
    <Sheet id="v1f-data" folio={9} running="Your data" tone="green">
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="09">Your data, your choice</Kicker>
          <Headline className="v1-h2" text="Keep it here, or sync it everywhere." accent={['everywhere.']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">Pick where your saved work lives. You can switch whenever you like.</p>
        </Rise>
      </div>
      <Stagger className="v1-columns two v1-data">
        {DATA_MODES.map((mode, i) => (
          <Item key={mode.title} className="v1-col">
            <p className="v1-big-n">{i ? 'Cloud' : 'Offline'}</p>
            <h3 className="v1-h3">{mode.title}</h3>
            <p>{mode.body}</p>
          </Item>
        ))}
      </Stagger>
    </Sheet>
  );
}

export function FeaturesPage({ onNavigate }: { onNavigate: (page: SitePage) => void }) {
  return (
    <>
      <Opening />
      <div className="v1-stack">
        <Paperwork />
        <Business />
        <Making />
        <School />
        <PlusFeatures />
        <Tools />
        <Compare />
        <Data />
      </div>
      <BackCover
        title="Open the Studio and print."
        accent={['print.']}
        dek="It runs in your browser. No account needed, nothing to install."
        primary={{ label: 'Open the Studio', href: LINKS.studio }}
        secondary={{ label: 'See the printers', onClick: () => onNavigate('printers') }}
      />
    </>
  );
}
