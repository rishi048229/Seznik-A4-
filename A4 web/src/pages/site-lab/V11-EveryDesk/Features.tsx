import { ArrowRight, Baby, BookOpen, Check, Crown, FileText, Heart, IdCard, Layers, Maximize2, Palette, Receipt, Scale, Tag, User, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useRef, useState, type ReactNode } from 'react';

import type { SitePage } from '../types';
import { CONVERTERS } from './content';
import { CanvasDemo, ConvertDemo, PdfDemo } from './demos';
import { Fit, Sheet, type DocKind } from './docs';
import { useLoop, useOnScreen } from './engine';
import { EASE, FadeNote, Head, Item, Plans, Reveal, Stagger } from './kit';
import { FileIcon } from './screens';

type Go = (p: SitePage) => void;

function Loop({ Demo, seconds = 11 }: { Demo: (p: { t: number }) => ReactNode; seconds?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref);
  const t = useLoop(seconds, on, 0.9);
  return (
    <div ref={ref} className="v11-demo-stage">
      <Fit w={940} h={560}>
        <Demo t={t} />
      </Fit>
    </div>
  );
}

const SECTIONS = ['All', 'Office', 'Legal', 'School', 'Kids', 'Shop', 'Personal'] as const;
type Section = (typeof SECTIONS)[number];
const TEMPLATES: { name: string; kind: DocKind; section: Exclude<Section, 'All'>; plus: boolean }[] = [
  { name: 'Residence certificate', kind: 'certificate', section: 'Office', plus: true },
  { name: 'Office notice', kind: 'notice', section: 'Office', plus: false },
  { name: 'Affidavit format', kind: 'affidavit', section: 'Legal', plus: false },
  { name: 'Notice to appear', kind: 'notice', section: 'Legal', plus: true },
  { name: 'Chapter notes', kind: 'notes', section: 'School', plus: false },
  { name: 'Merit certificate', kind: 'certificate', section: 'School', plus: true },
  { name: 'Letter tracing', kind: 'worksheet', section: 'Kids', plus: false },
  { name: 'Mandala colouring', kind: 'stencil', section: 'Kids', plus: true },
  { name: 'Price tags · 8 up', kind: 'tags', section: 'Shop', plus: false },
  { name: 'Tax invoice', kind: 'bill', section: 'Shop', plus: false },
  { name: 'Two-column resume', kind: 'resume', section: 'Personal', plus: true },
  { name: 'Passport photos', kind: 'idphotos', section: 'Personal', plus: false },
];

function TemplateGallery() {
  const [sec, setSec] = useState<Section>('All');
  const reduce = useReducedMotion();
  const list = TEMPLATES.filter((x) => sec === 'All' || x.section === sec);
  return (
    <div className="v11-gallery">
      <div className="v11-chips" role="tablist" aria-label="Template sections">
        {SECTIONS.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={s === sec} className={s === sec ? 'on' : ''} onClick={() => setSec(s)}>
            {s}
          </button>
        ))}
      </div>
      <motion.div layout className="v11-tgrid">
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map((x) => (
            <motion.div
              layout
              key={x.name}
              className="v11-tpl"
              initial={reduce ? false : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? undefined : { opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.35, ease: EASE }}>
              <div className="v11-tpl-sheet">
                <Sheet kind={x.kind} />
              </div>
              <div className="v11-tpl-meta">
                <b>{x.name}</b>
                <span className={x.plus ? 'plus' : 'free'}>
                  {x.plus ? (
                    <>
                      <Crown size={11} /> Plus
                    </>
                  ) : (
                    'Free'
                  )}
                </span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

const TOOLS = [
  { icon: Baby, name: 'Kids corner', body: 'Tracing, maths, times tables, colouring and name stickers.' },
  { icon: BookOpen, name: 'Study sheets', body: 'Revision sheets, ruled and graph paper, homework PDFs.' },
  { icon: Tag, name: 'Labels', body: 'Shelf labels, shipping labels and name stickers.' },
  { icon: Palette, name: 'Tattoo stencils', body: 'Flash designs and your own art, on stencil paper. In the app.' },
  { icon: User, name: 'Resume', body: 'Clean one-page resumes, ready in minutes.' },
  { icon: Heart, name: 'Marriage biodata', body: 'Fill the blanks, add a photo, print.' },
  { icon: Scale, name: 'Agreements', body: 'Rent agreement, affidavit, NOC, vehicle sale and more.' },
  { icon: IdCard, name: 'ID & passport photos', body: 'Passport photos on one sheet, or both sides of an ID.' },
  { icon: Maximize2, name: 'Big posters', body: 'One picture across 4, 9 or 16 A4 sheets.' },
  { icon: Receipt, name: 'GST bills', body: 'For the days a customer asks for a bill.' },
];

const COMPARE = [
  { label: 'Canvas, PDF editor and converters', web: true, app: true },
  { label: 'Live A4 preview', web: true, app: true },
  { label: 'Connect to the printer directly', note: 'Web: Chrome or Edge', web: true, app: true },
  { label: 'Nothing to install', web: true, app: false },
  { label: 'Scan papers with the camera', web: false, app: true },
  { label: 'Sign with your finger', web: false, app: true },
  { label: 'Tattoo studio', web: false, app: true },
];

export function FeaturesPage({ go }: { go: Go }) {
  const reduce = useReducedMotion();
  return (
    <>
      <section className="v11-page-hero">
        <div className="v11-hero-bg" aria-hidden />
        <div className="v11-wrap">
          <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
            <span className="v11-kicker">Features</span>
            <h1 className="v11-h1">
              Design it, edit it, convert it. <em>Print it on A4.</em>
            </h1>
            <p className="v11-hero-lead">The three things people use most, plus a shelf of ready printables. On the website and in the phone app.</p>
          </motion.div>
          <Stagger className="v11-jump" gap={0.08}>
            {[
              { id: 'canvas', icon: Palette, name: 'Canvas designer', body: 'Templates, text, photos, QR codes and stickers.' },
              { id: 'pdf', icon: FileText, name: 'PDF editor', body: 'Add text, highlight, sign and reorder pages.' },
              { id: 'convert', icon: Layers, name: 'Converters', body: 'Word, Markdown and images to PDF, and more.' },
            ].map((x) => (
              <Item key={x.id}>
                <a className="v11-jump-card" href={`#${x.id}`}>
                  <span className="v11-person-icon">
                    <x.icon size={20} />
                  </span>
                  <b>{x.name}</b>
                  <small>{x.body}</small>
                  <ArrowRight size={16} className="v11-jump-arrow" />
                </a>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v11-sec" id="canvas">
        <div className="v11-wrap">
          <Head
            kicker="Canvas designer"
            title={
              <>
                Templates for every desk. <em>Premium ones on Plus.</em>
              </>
            }
            lead="Pick a template, change the words, add a photo, a QR code, a barcode or Hindi text, and print. Every section has free templates; Plus adds premium ones."
          />
          <Reveal className="v11-feature-demo">
            <Loop Demo={CanvasDemo} />
          </Reveal>
          <TemplateGallery />
        </div>
      </section>

      <section className="v11-sec v11-sec-alt" id="pdf">
        <div className="v11-wrap v11-split">
          <div>
            <Head kicker="PDF editor" title={<>Fix the PDF <em>before it prints.</em></>} lead="A client’s draft, a form from an office, a chapter from a teacher: open it, change what you need, print." />
            <Stagger className="v11-checks" gap={0.06}>
              {['Add text anywhere on the page', 'Highlight lines', 'Sign with a finger or a mouse', 'Reorder, rotate and remove pages', 'Saved and synced with Plus'].map((x) => (
                <Item key={x} className="v11-check">
                  <Check size={16} /> {x}
                </Item>
              ))}
            </Stagger>
          </div>
          <Reveal delay={0.1}>
            <Loop Demo={PdfDemo} />
          </Reveal>
        </div>
      </section>

      <section className="v11-sec" id="convert">
        <div className="v11-wrap">
          <Head
            kicker="Converters"
            title={
              <>
                Drop a file. <em>Get a clean A4 PDF.</em>
              </>
            }
            lead="Free with limited use. Plus gives very high limits for offices, chambers and students who convert every day."
          />
          <Stagger className="v11-converters" gap={0.06}>
            {CONVERTERS.map((c) => (
              <Item key={c.from + c.to} className="v11-converter">
                <div className="v11-converter-icons">
                  <FileIcon ext={c.ext} size={30} />
                  <span className="v11-converter-arrow" />
                  <FileIcon ext={c.to === 'PDF' ? 'PDF' : 'IMG'} size={30} />
                </div>
                <b>
                  {c.from} → {c.to}
                </b>
                <small>{c.note}</small>
              </Item>
            ))}
          </Stagger>
          <Reveal className="v11-feature-demo">
            <Loop Demo={ConvertDemo} />
          </Reveal>
        </div>
      </section>

      <section className="v11-sec v11-sec-alt">
        <div className="v11-wrap">
          <Head kicker="Ready printables" title={<>Fill in, preview, <em>print.</em></>} lead="Ready tools for the pages people print again and again." />
          <Stagger className="v11-tools" gap={0.04}>
            {TOOLS.map((x) => (
              <Item key={x.name} className="v11-tool">
                <x.icon size={18} />
                <b>{x.name}</b>
                <small>{x.body}</small>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v11-sec">
        <div className="v11-wrap v11-split">
          <div>
            <Head kicker="Website and app" title={<>Same tools. <em>Two places.</em></>} lead="Sign in with Plus and your designs, PDFs and settings sync between them. Or keep everything on the phone and stay offline." />
          </div>
          <Reveal className="v11-compare">
            <div className="v11-compare-head">
              <span />
              <b>Website</b>
              <b>Phone app</b>
            </div>
            {COMPARE.map((r) => (
              <div key={r.label} className="v11-compare-row">
                <span>
                  {r.label}
                  {r.note ? <small>{r.note}</small> : null}
                </span>
                <i className={r.web ? 'y' : 'n'}>{r.web ? <Check size={15} /> : <X size={15} />}</i>
                <i className={r.app ? 'y' : 'n'}>{r.app ? <Check size={15} /> : <X size={15} />}</i>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="v11-sec v11-sec-alt">
        <div className="v11-wrap">
          <Head kicker="Plans" title={<>Free to start. <em>Plus for every day.</em></>} center />
          <Plans />
          <FadeNote compact />
        </div>
      </section>

      <section className="v11-cta">
        <div className="v11-wrap v11-cta-in is-single">
          <Reveal>
            <h2>
              Try it on <em>your own page.</em>
            </h2>
            <p>Open the Studio and print your first page, or see which printer fits your work.</p>
            <div className="v11-ctas">
              <a className="v11-btn v11-btn-primary" href="/studio">
                Open the Studio <ArrowRight size={16} />
              </a>
              <button type="button" className="v11-btn v11-btn-ghost" onClick={() => go('printers')}>
                See the printers
              </button>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
