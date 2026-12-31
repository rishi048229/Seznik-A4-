/** The tools section: Canvas, PDF editor, converters and reading text from a photo, on one wide stage. */
import { Morph, Check, Copy, Download, FileInput, Images, Layers, Monitor, PenLine, Printer, ScanText, Smartphone, type LucideIcon } from '~/components/icons/glyph';
import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { CONVERT_TOOLS, TOOL_GROUPS, type ConvertTool } from '@/lib/convert/tools';
import { FREE_LIMITS } from '@/lib/convert/usage';
import { TEMPLATES } from '@/lib/canvas/templates';
import { EASE, Reveal } from '~/components/motion';

import { Duo } from './Devices';
import { Fit, Sheet } from './docs';
import { ph, seg, typed, useSceneClock, win } from './engine';
import { Checks, Head, MoreLink } from './kit';
import { FileIcon } from './screens';
import { useAutoSteps } from './steps';
import './real.css';

const PREMIUM_COUNT = TEMPLATES.filter((tpl) => tpl.premium).length;

const EXT_BY_ID: Record<string, string> = { images: 'JPG', word: 'DOCX', markdown: 'MD', text: 'TXT', sheet: 'XLSX', html: 'HTML', 'pdf-images': 'PDF' };

/** File type badge for a tool: known ids first, then the first extension in its `accept` list. */
function extOf(tool: ConvertTool) {
  if (EXT_BY_ID[tool.id]) return EXT_BY_ID[tool.id];
  const ext = tool.accept.split(',').find((a) => a.trim().startsWith('.'));
  if (ext) return ext.trim().slice(1, 5).toUpperCase();
  if (tool.accept.startsWith('image/')) return 'IMG';
  return 'PDF';
}

const INPUTS = CONVERT_TOOLS.filter((tool) => tool.group === 'to-pdf');

const DESK_SECONDS = 4;
const DESK_PAGES = ['notes', 'affidavit', 'notice', 'certificate', 'resume'] as const;

/** The converter as it looks on a laptop: files on the left, the finished A4 page on the right. Plays by itself. */
function ConvertDesk() {
  const list = (INPUTS.length ? INPUTS : CONVERT_TOOLS).slice(0, 5);
  const { ref, step, pick } = useAutoSteps(list.length, DESK_SECONDS);
  const tool = list[step] ?? list[0];
  return (
    <div ref={ref} className="cd">
      <div className="lap">
        <div className="lap-lid">
          <div className="lap-screen">
            <div className="cd-bar">
              <FileInput size={18} aria-hidden /> Convert to PDF
              <span>
                <Monitor size={14} aria-hidden /> Runs on your computer
              </span>
            </div>
            <div className="cd-body">
              <div className="cd-files">
                {list.map((item, i) => (
                  <button key={item.id} type="button" className={`cd-file ${i === step ? 'on' : ''}`} aria-pressed={i === step} onClick={() => pick(i)}>
                    <FileIcon ext={extOf(item)} size={28} />
                    <span>
                      {item.title.replace(/ to PDF$/i, '')}
                      <small>{extOf(item)} file</small>
                    </span>
                  </button>
                ))}
              </div>
              <div key={`mid-${tool.id}`} className="cd-mid" aria-hidden>
                <div>
                  <FileIcon ext={extOf(tool)} size={44} />
                  <span className="cd-dots">
                    <i />
                    <i />
                    <i />
                  </span>
                  <FileIcon ext="PDF" size={44} />
                </div>
                <b>{tool.title}</b>
                <span className="cd-track">
                  <i />
                </span>
              </div>
              <div key={`out-${tool.id}`} className="cd-out" aria-hidden>
                <Sheet kind={DESK_PAGES[step % DESK_PAGES.length]} />
                <span className="cd-done">
                  <Check size={14} /> A4 PDF ready
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="lap-base" aria-hidden />
      </div>
    </div>
  );
}

/* ================================================================ Extract text (OCR) */

/** What the reader finds on the photo; `y` is where the line sits on the paper (0..1), used to time the scan. */
const OCR_BLOCKS: { kind: string; y: number; text: string }[] = [
  { kind: 'Heading', y: 0.09, text: 'कार्यालय तहसीलदार, सदर' },
  { kind: 'Heading', y: 0.15, text: 'Notice for verification' },
  { kind: 'Field', y: 0.21, text: 'Name: Ramesh Yadav' },
  { kind: 'Field', y: 0.26, text: 'Date: 18.12.2026' },
  { kind: 'Paragraph', y: 0.34, text: 'You are asked to bring your land papers and Aadhaar card to the office for verification.' },
  { kind: 'Table', y: 0.48, text: 'Khasra no. | Area | Village' },
  { kind: 'Field', y: 0.6, text: 'Phone: 98765 43210' },
];

function OcrScene() {
  const { ref, t } = useSceneClock(10, 0.75);
  const scan = ph(t, 0.06, 0.5);
  const hit = (j: number) => (scan > OCR_BLOCKS[j].y ? 'on' : '');
  const fixK = ph(t, 0.6, 0.7);
  const fixed = typed('Ramesh Kumar Yadav', fixK);
  const print = t > 0.78 && t < 0.82;
  return (
    <div ref={ref} className="oc-stage" aria-hidden>
      <Fit w={900} h={480}>
        <div className="oc">
          <div className="oc-photo">
            <div className="oc-paper">
              <b className={`oc-l h oc-hit ${hit(0)}`}>कार्यालय तहसीलदार, सदर</b>
              <b className={`oc-l h2 oc-hit ${hit(1)}`}>Notice for verification</b>
              <span className={`oc-l oc-hit ${hit(2)}`}>Name: Ramesh Yadav</span>
              <span className={`oc-l oc-hit ${hit(3)}`}>Date: 18.12.2026</span>
              <span className={`oc-l p oc-hit ${hit(4)}`}>You are asked to bring your land papers and Aadhaar card to the office for verification.</span>
              <table className={`oc-table oc-hit ${hit(5)}`}>
                <tbody>
                  <tr>
                    <th>Khasra no.</th>
                    <th>Area</th>
                    <th>Village</th>
                  </tr>
                  <tr>
                    <td>214/2</td>
                    <td>0.42 ha</td>
                    <td>Rampur</td>
                  </tr>
                </tbody>
              </table>
              <span className={`oc-l oc-hit ${hit(6)}`}>Phone: 98765 43210</span>
              <span className="oc-scan" style={{ top: `${scan * 100}%`, opacity: win(t, 0.06, 0.5, 0.02) }} />
            </div>
            <span className="oc-photo-tag">
              <ScanText size={13} /> Photo · read in your browser
            </span>
          </div>
          <div className="oc-editor">
            <div className="oc-editor-head">
              <b>Extracted text</b>
              <span>English + हिंदी</span>
            </div>
            <div className="oc-blocks">
              {OCR_BLOCKS.map((b, i) => {
                const show = scan > b.y;
                const isName = i === 2;
                return (
                  <div key={b.text} className={`oc-block k-${b.kind.toLowerCase()} ${show ? 'on' : ''} ${isName && fixK > 0 && fixK < 1 ? 'is-edit' : ''}`}>
                    <i>{b.kind}</i>
                    <span>
                      {isName && fixK > 0 ? (
                        <>
                          Name: {fixed}
                          {fixK < 1 ? <em className="s-caret" /> : null}
                        </>
                      ) : (
                        b.text
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="oc-found" style={{ opacity: seg(t, 0.5, 0.55) }}>
              <small>Found</small>
              <span>18.12.2026</span>
              <span>98765 43210</span>
            </div>
            <div className="oc-actions">
              <span className="oc-btn">
                <Copy size={12} /> Copy all
              </span>
              <span className="oc-btn">
                <Download size={12} /> .txt
              </span>
              <span className={`oc-btn oc-print ${print ? 'is-down' : ''}`}>
                <Morph when={t > 0.82} on={Check} off={Printer} size={13} /> {t > 0.82 ? 'Clean copy printed' : 'Print a clean copy'}
              </span>
            </div>
          </div>
        </div>
      </Fit>
    </div>
  );
}

/* ================================================================ The workbench */

type Bench = { id: string; icon: LucideIcon; tab: string; hint: string; title: ReactNode; text: string; points: string[]; to: string; link: string; art: () => ReactNode };

const ALL_BENCH: Bench[] = [
  {
    id: 'canvas', icon: PenLine, tab: 'Design', hint: `${TEMPLATES.length} templates`,
    title: <>Design anything on A4.</>,
    text: 'Start from a template or a blank page. Type, drag in a photo, a QR code or a stamp, and print.',
    points: ['Notices, certificates, letterheads, posters', 'Hindi and English on the same page', `${PREMIUM_COUNT} premium templates with Professional`],
    to: '/canvas', link: 'Open Canvas',
    art: () => <Duo web={['canvas', 'studio']} app={['canvas', 'preview']} webAlt="The canvas designer in the Workspace" appAlt="The app: canvas, then print preview" />,
  },
  {
    id: 'pdf', icon: Layers, tab: 'Edit PDF', hint: 'Change, sign, reorder',
    title: <>Fix the PDF. Sign it. Print it.</>,
    text: 'Open any PDF and change its words, highlight, white-out, sign or move pages around.',
    points: ['Sign with a finger or a mouse', 'Add, rotate, delete and reorder pages', 'Fill forms'],
    to: '/pdf/edit', link: 'Edit a PDF',
    art: () => <Duo web={['pdf', 'pdfs']} app={['pdf', 'preview']} webAlt="The PDF editor in the Workspace" appAlt="The app: PDF tools, then print preview" />,
  },
  {
    id: 'convert', icon: FileInput, tab: 'Convert', hint: `${CONVERT_TOOLS.length} tools`,
    title: <>Any file in. A clean PDF out.</>,
    text: 'Word, Excel, PowerPoint, photos and web pages become tidy A4 PDFs, on your own device.',
    points: [`Starter: ${FREE_LIMITS.convert} conversions a day`, 'Professional: 500 a day for each converter', 'Merge, split, compress and number pages too'],
    to: '/pdf', link: 'See all PDF tools',
    art: () => <ConvertDesk />,
  },
  {
    id: 'read', icon: ScanText, tab: 'Read a photo', hint: 'Hindi and English',
    title: <>Photo of a page in. Text out.</>,
    text: 'Snap a notice, a form or an old letter. Fix a word and print a clean copy.',
    points: ['Keeps headings, fields and tables', 'Finds dates and phone numbers', 'The photo is not uploaded'],
    to: '/extract', link: 'Extract text',
    art: () => <OcrScene />,
  },
];
/** Converting files has its own section right below (Showcase.tsx, Convert). */
const BENCH = ALL_BENCH.filter((b) => b.id !== 'convert');
const BENCH_SECONDS = 9;

/** Three tools, one wide stage. It moves on by itself; a tap on a tab stops it there. */
export function Workbench() {
  const { ref, step, pick, playing } = useAutoSteps(BENCH.length, BENCH_SECONDS);
  const now = BENCH[step];
  return (
    <section className="band hm-sec wb" id="tools">
      <div className="container">
        <Head
          align="center"
          eyebrow="Tools"
          title={
            <>
              Make it, fix it, read it. <em>All on one desk.</em>
            </>
          }
          lead="The same tools in the phone app and on the website, with one account."
        />
        <div ref={ref} className="wb-box">
          <div className="wb-tabs" role="tablist" aria-label="Tools">
            {BENCH.map((b, i) => (
              <button key={b.id} type="button" role="tab" id={`wb-${b.id}`} aria-selected={i === step} aria-controls="wb-panel" className={i === step ? 'on' : ''} onClick={() => pick(i)}>
                <b.icon size={22} aria-hidden />
                <span>
                  <b>{b.tab}</b>
                  <small>{b.hint}</small>
                </span>
                {i === step && playing ? <i className="st-time" style={{ animationDuration: `${BENCH_SECONDS}s` }} aria-hidden /> : null}
              </button>
            ))}
          </div>
          <div key={now.id} className="wb-panel" id="wb-panel" role="tabpanel" aria-labelledby={`wb-${now.id}`}>
            <div className="wb-copy">
              <h3>{now.title}</h3>
              <p>{now.text}</p>
              <ul>
                {now.points.map((x) => (
                  <li key={x}>
                    <Check size={17} aria-hidden /> {x}
                  </li>
                ))}
              </ul>
              <Link to={now.to} className="btn btn-primary">
                {now.link}
              </Link>
            </div>
            <div className="wb-art">{now.art()}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
