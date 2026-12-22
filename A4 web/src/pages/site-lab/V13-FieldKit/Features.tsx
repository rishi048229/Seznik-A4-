import { ArrowRight, Baby, BookOpen, Bot, Check, Crown, Eye, Heart, IdCard, Maximize2, Palette, Plug, Receipt, Scale, Sparkles, Tag, User, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

import type { SitePage } from '../types';
import { CONVERTERS } from './content';
import type { DocKind } from './docs';
import { CanvasDemo, ConvertDemo, PdfDemo } from './demos';
import { Sheet } from './docs';
import { EASE, FadeNote, Head, Item, Loop, Plans, Reveal, Stagger } from './kit';
import { FileIcon } from './screens';

type Go = (p: SitePage) => void;

const INDEX = [
  { id: 'canvas', name: 'Canvas designer' },
  { id: 'pdf', name: 'PDF editor' },
  { id: 'convert', name: 'Converters' },
  { id: 'printables', name: 'Ready printables' },
  { id: 'devices', name: 'Phone and website' },
  { id: 'ai', name: 'Your AI' },
];

const SECTIONS = ['All', 'Office', 'Legal', 'School', 'Kids', 'Shop', 'Personal'] as const;
const TEMPLATES: { name: string; kind: DocKind; section: string; plus: boolean }[] = [
  { name: 'Residence certificate', kind: 'certificate', section: 'Office', plus: true },
  { name: 'Office notice', kind: 'notice', section: 'Office', plus: false },
  { name: 'Affidavit format', kind: 'affidavit', section: 'Legal', plus: false },
  { name: 'Chapter notes', kind: 'notes', section: 'School', plus: false },
  { name: 'Letter tracing', kind: 'worksheet', section: 'Kids', plus: false },
  { name: 'Mandala colouring', kind: 'stencil', section: 'Kids', plus: true },
  { name: 'Price tags · 8 up', kind: 'tags', section: 'Shop', plus: false },
  { name: 'Two-column resume', kind: 'resume', section: 'Personal', plus: true },
];

function TemplateShelf() {
  const [sec, setSec] = useState<(typeof SECTIONS)[number]>('All');
  const [preview, setPreview] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const list = TEMPLATES.map((x, i) => ({ ...x, i })).filter((x) => sec === 'All' || x.section === sec);
  const open = preview === null ? null : TEMPLATES[preview];

  useEffect(() => {
    if (preview === null) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPreview(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview]);

  return (
    <div className="v13-shelf">
      <div className="v13-chips" role="tablist" aria-label="Template sections">
        {SECTIONS.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={s === sec} className={s === sec ? 'on' : ''} onClick={() => setSec(s)}>
            {s}
          </button>
        ))}
      </div>
      <motion.div layout className="v13-tgrid">
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map((x) => (
            <motion.div
              layout
              key={x.name}
              className="v13-tpl"
              initial={reduce ? false : { opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? undefined : { opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.35, ease: EASE }}>
              <div className="v13-tpl-sheet">
                <Sheet kind={x.kind} />
                <button type="button" className="v13-tpl-eye" onClick={() => setPreview(x.i)}>
                  <Eye size={15} /> Preview
                </button>
              </div>
              <div className="v13-tpl-meta">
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
      <AnimatePresence>
        {open ? (
          <motion.div
            className="v13-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={`${open.name} preview`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreview(null)}>
            <motion.div
              className="v13-lightbox-card"
              initial={reduce ? false : { y: 24, scale: 0.97 }}
              animate={{ y: 0, scale: 1 }}
              exit={reduce ? undefined : { y: 12, scale: 0.98 }}
              transition={{ duration: 0.35, ease: EASE }}
              onClick={(e) => e.stopPropagation()}>
              <div className="v13-lightbox-sheet">
                <Sheet kind={open.kind} />
              </div>
              <div className="v13-lightbox-side">
                <span className="v13-kicker">{open.section}</span>
                <h3 className="v13-h3">{open.name}</h3>
                <p>{open.plus ? 'A premium template, included with Seznik Plus.' : 'Free for everyone. Fill it in and print.'}</p>
                <a className="v13-btn v13-btn-signal" href="/studio">
                  Use this template <ArrowRight size={15} />
                </a>
                <button type="button" className="v13-lightbox-x" onClick={() => setPreview(null)} aria-label="Close preview">
                  <X size={18} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

const TOOLS = [
  { icon: Baby, name: 'Kids corner', body: 'Tracing, maths, times tables, colouring and name stickers.' },
  { icon: BookOpen, name: 'Study sheets', body: 'Revision sheets, ruled and graph paper, homework PDFs.' },
  { icon: Scale, name: 'Agreements', body: 'Rent agreement, affidavit, NOC, vehicle sale and more.' },
  { icon: User, name: 'Resume', body: 'Clean one-page resumes, ready in minutes.' },
  { icon: Heart, name: 'Marriage biodata', body: 'Fill the blanks, add a photo, print.' },
  { icon: IdCard, name: 'ID and passport photos', body: 'Passport photos on one sheet, or both sides of an ID.' },
  { icon: Tag, name: 'Labels', body: 'Shelf labels, shipping labels and name stickers.' },
  { icon: Palette, name: 'Tattoo stencils', body: 'Flash designs and your own art on stencil paper. In the app.' },
  { icon: Maximize2, name: 'Big posters', body: 'One picture across 4, 9 or 16 A4 sheets.' },
  { icon: Receipt, name: 'GST bills', body: 'For the days a customer asks for a bill.' },
];

const COMPARE = [
  { label: 'Canvas, PDF editor and converters', web: true, app: true },
  { label: 'Live A4 preview', web: true, app: true },
  { label: 'Connect to the printer directly', note: 'Web: Chrome or Edge', web: true, app: true },
  { label: 'Send to phone to print', web: true, app: false },
  { label: 'Scan papers with the camera', web: false, app: true },
  { label: 'Tattoo studio', web: false, app: true },
  { label: 'Works offline', web: false, app: true },
];

export function FeaturesPage({ go }: { go: Go }) {
  const reduce = useReducedMotion();
  return (
    <>
      <section className="v13-page-hero">
        <div className="v13-hero-bg" aria-hidden />
        <div className="v13-wrap">
          <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }}>
            <span className="v13-chip">
              <i className="v13-led" /> Features · software in the kit
            </span>
            <h1 className="v13-h1">
              The tools that fill the page.
              <em>Before it prints.</em>
            </h1>
            <p className="v13-page-lead">The Canvas, the PDF editor and the converters, a shelf of ready printables, and the ways your phone, the website and your AI work together.</p>
          </motion.div>
          <Stagger className="v13-index" gap={0.05}>
            {INDEX.map((x, i) => (
              <Item key={x.id}>
                <a href={`#${x.id}`} className="v13-index-row">
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  <b>{x.name}</b>
                  <ArrowRight size={16} />
                </a>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v13-sec v13-light" id="canvas">
        <div className="v13-wrap">
          <Head
            num="01"
            kicker="Canvas designer"
            title={
              <>
                A template for every desk. <em>Premium ones with Plus.</em>
              </>
            }
            lead="Pick a template, type the names and dates, drop in a photo or a QR code, and print. Every page is laid out at the real A4 width."
          />
          <Reveal y={36}>
            <Loop Demo={CanvasDemo} seconds={12} />
          </Reveal>
          <TemplateShelf />
        </div>
      </section>

      <section className="v13-sec v13-ivory-2" id="pdf">
        <div className="v13-wrap v13-split">
          <Head
            num="02"
            kicker="PDF editor"
            title={
              <>
                Fix the PDF. <em>Print the pages you need.</em>
              </>
            }
            lead="Open a PDF from your phone, your computer or a converter, and change what needs changing."
          />
          <Stagger className="v13-actions" gap={0.05}>
            {['Add text anywhere on the page', 'Highlight a clause or a line', 'Sign it', 'Reorder pages by dragging', 'Save it back, or print it on A4'].map((x) => (
              <Item key={x} className="v13-action">
                <Check size={16} /> {x}
              </Item>
            ))}
          </Stagger>
        </div>
        <div className="v13-wrap">
          <Reveal y={36}>
            <Loop Demo={PdfDemo} seconds={12} />
          </Reveal>
        </div>
      </section>

      <section className="v13-sec v13-dark" id="convert">
        <div className="v13-wrap">
          <Head
            num="03"
            kicker="Converters"
            title={
              <>
                Any file in. <em>A clean A4 PDF out.</em>
              </>
            }
            lead="Free with limited use, very high limits with Plus."
          />
          <Stagger className="v13-conv-grid" gap={0.05}>
            {CONVERTERS.map((c) => (
              <Item key={c.from + c.to} className="v13-conv-card">
                <div className="v13-conv-flow" aria-hidden>
                  <FileIcon ext={c.ext} size={30} />
                  <span className="v13-conv-arrow">
                    <i />
                  </span>
                  <FileIcon ext={c.to === 'PDF' ? 'PDF' : c.ext} size={30} />
                </div>
                <b>
                  {c.from} → {c.to}
                </b>
                <small>{c.note}</small>
              </Item>
            ))}
          </Stagger>
          <Reveal y={36}>
            <Loop Demo={ConvertDemo} seconds={12} className="is-dark" />
          </Reveal>
        </div>
      </section>

      <section className="v13-sec v13-light" id="printables">
        <div className="v13-wrap">
          <Head
            num="04"
            kicker="Ready printables"
            title={
              <>
                The shelf of things <em>people print most.</em>
              </>
            }
          />
          <Stagger className="v13-tools" gap={0.04}>
            {TOOLS.map((x) => (
              <Item key={x.name} className="v13-tool">
                <span className="v13-tool-icon">
                  <x.icon size={19} />
                </span>
                <span>
                  <b>{x.name}</b>
                  <small>{x.body}</small>
                </span>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v13-sec v13-ivory-2" id="devices">
        <div className="v13-wrap">
          <Head
            num="05"
            kicker="Phone and website"
            title={
              <>
                Two ways in. <em>One Studio.</em>
              </>
            }
            lead="Your work syncs between the two. Use whichever is closer."
          />
          <Reveal className="v13-compare">
            <div className="v13-compare-head">
              <span />
              <b>Website</b>
              <b>Phone app</b>
            </div>
            {COMPARE.map((r) => (
              <div key={r.label} className="v13-compare-row">
                <span>
                  {r.label}
                  {r.note ? <small>{r.note}</small> : null}
                </span>
                <i className={r.web ? 'y' : 'n'}>{r.web ? <Check size={16} /> : '—'}</i>
                <i className={r.app ? 'y' : 'n'}>{r.app ? <Check size={16} /> : '—'}</i>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="v13-sec v13-dark" id="ai">
        <div className="v13-wrap">
          <Head
            num="06"
            kicker="Your AI"
            title={
              <>
                Ask for the page. <em>Press Print.</em>
              </>
            }
            lead="Seznik has no AI key of its own. Bring yours, and keep it."
          />
          <Stagger className="v13-ai" gap={0.08}>
            <Item className="v13-ai-card">
              <span className="v13-tool-icon">
                <Sparkles size={19} />
              </span>
              <h3>Seznik Assistant</h3>
              <p>Chat with your own Claude, Gemini or ChatGPT key in the app and on the website. It makes the page, you check it and print.</p>
              <div className="v13-chat" aria-hidden>
                <span className="me">Make a revision sheet for biology chapter 6</span>
                <span className="bot">Study sheet · A4 — ready to print</span>
              </div>
            </Item>
            <Item className="v13-ai-card">
              <span className="v13-tool-icon">
                <Plug size={19} />
              </span>
              <h3>Seznik MCP</h3>
              <p>Connect Claude, ChatGPT or Cursor with one prompt from the setup guide. They can create and edit bills and documents and send them to your phone to print.</p>
              <div className="v13-chat" aria-hidden>
                <span className="me">
                  <Bot size={13} /> Make a bill for Sharma Traders and print it
                </span>
                <span className="bot">Sent to your phone · printing</span>
              </div>
            </Item>
          </Stagger>
        </div>
      </section>

      <section className="v13-sec v13-light">
        <div className="v13-wrap">
          <Head
            kicker="Plans"
            title={
              <>
                Free to start. <em>Plus for every day.</em>
              </>
            }
            center
          />
          <Plans />
          <FadeNote />
        </div>
      </section>

      <section className="v13-cta">
        <div className="v13-hero-bg" aria-hidden />
        <div className="v13-wrap v13-cta-in">
          <Reveal>
            <h2>
              Fill a page. <em>Print it on site.</em>
            </h2>
            <p>The Studio opens in your browser. Nothing to install.</p>
            <div className="v13-ctas is-center">
              <a className="v13-btn v13-btn-signal" href="/studio">
                Open the Studio <ArrowRight size={16} />
              </a>
              <button type="button" className="v13-btn v13-btn-line" onClick={() => go('printers')}>
                See the printers
              </button>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
