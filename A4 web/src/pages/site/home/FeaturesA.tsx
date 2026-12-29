/**
 * Feature sections, part 1: Canvas designer, PDF editor, Converters and Extract text (OCR).
 * The converter list and count come from CONVERT_TOOLS at runtime, so new converters show up by themselves.
 */
import { Morph, Check, Copy, Download, FileInput, Images, Layers, Monitor, PenLine, Printer, ScanText, Smartphone, Sparkles, type LucideIcon } from '~/components/icons/glyph';
import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { CONVERT_TOOLS, TOOL_GROUPS, type ConvertTool } from '@/lib/convert/tools';
import { FREE_LIMITS, PLUS_LIMITS } from '@/lib/convert/usage';
import { TEMPLATES } from '@/lib/canvas/templates';
import { EASE, Reveal } from '~/components/motion';

import { CanvasDemo, PdfDemo } from './demos';
import { Fit, Sheet } from './docs';
import { lerp, ph, seg, typed, useNarrow, useSceneClock, win } from './engine';
import { Checks, Head, MoreLink } from './kit';
import { FileIcon } from './screens';

const PREMIUM_COUNT = TEMPLATES.filter((tpl) => tpl.premium).length;

function DemoFrame({ Demo, seconds = 11 }: { Demo: (props: { t: number }) => ReactNode; seconds?: number }) {
  const { ref, t } = useSceneClock(seconds, 0.9);
  return (
    <div ref={ref} className="hm-demo" aria-hidden>
      <Fit w={940} h={560}>
        <Demo t={t} />
      </Fit>
    </div>
  );
}

/* ================================================================ Canvas */

export function CanvasFeature() {
  return (
    <section className="band hm-sec hm-canvas" id="canvas">
      <div className="container hm-split is-wide-art">
        <div>
          <Head
            eyebrow="Canvas designer"
            title={
              <>
                Design anything on A4. <em>Then print it.</em>
              </>
            }
            lead={`Start from one of ${TEMPLATES.length} templates, type your text, drag in a photo, a QR code, a stamp or Hindi text, and print. Make it on the website, print it from the phone.`}
          />
          <Checks
            items={[
              'Notices, certificates, letterheads, worksheets and posters',
              'Drag, resize, snap and undo, true to size on A4',
              `${PREMIUM_COUNT} premium templates with Plus`,
              'With Plus, saved designs open on the phone and the website',
            ]}
          />
          <MoreLink to="/canvas">Open Canvas</MoreLink>
        </div>
        <Reveal y={30} delay={0.08}>
          <DemoFrame Demo={CanvasDemo} />
        </Reveal>
      </div>
    </section>
  );
}

/* ================================================================ PDF editor */

export function PdfFeature() {
  return (
    <section className="band band-dark hm-sec hm-pdf" id="pdf-editor">
      <div className="container hm-split is-flip is-wide-art">
        <Reveal y={30}>
          <DemoFrame Demo={PdfDemo} />
        </Reveal>
        <div>
          <Head
            eyebrow="PDF editor"
            title={
              <>
                Fix the PDF. <em>Sign it. Print it.</em>
              </>
            }
            lead="Open any PDF, add a line of text, highlight, sign with your finger or mouse, and reorder or rotate pages. Print it from the browser, or with Plus send it to your phone."
          />
          <Checks items={['Add text, highlight, draw and white-out', 'Sign with a finger or a mouse', 'Reorder, rotate, delete and add pages', 'Fill PDF forms']} />
          <MoreLink to="/pdf/edit">Edit a PDF</MoreLink>
        </div>
      </div>
    </section>
  );
}

/* ================================================================ Converters */

const EXT_BY_ID: Record<string, string> = { images: 'JPG', word: 'DOCX', markdown: 'MD', text: 'TXT', sheet: 'XLSX', html: 'HTML', 'pdf-images': 'PDF' };

/** File type badge for a tool: known ids first, then the first extension in its `accept` list. */
function extOf(tool: ConvertTool) {
  if (EXT_BY_ID[tool.id]) return EXT_BY_ID[tool.id];
  const ext = tool.accept.split(',').find((a) => a.trim().startsWith('.'));
  if (ext) return ext.trim().slice(1, 5).toUpperCase();
  if (tool.accept.startsWith('image/')) return 'IMG';
  return 'PDF';
}

const GROUP_ICON: Record<string, LucideIcon> = { edit: PenLine, 'to-pdf': FileInput, pages: Layers, 'from-pdf': Images };

function groups() {
  const known = TOOL_GROUPS.map((g) => ({ ...g, tools: CONVERT_TOOLS.filter((tool) => tool.group === g.id) }));
  const extra = [...new Set(CONVERT_TOOLS.map((tool) => tool.group as string))].filter((id) => !TOOL_GROUPS.some((g) => g.id === id));
  return [
    ...known,
    ...extra.map((id) => ({ id, title: id.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase()), caption: '', tools: CONVERT_TOOLS.filter((tool) => tool.group === id) })),
  ].filter((g) => g.tools.length > 0);
}

const INPUTS = CONVERT_TOOLS.filter((tool) => tool.group === 'to-pdf');

function ConveyorScene() {
  const narrow = useNarrow(700);
  const list = INPUTS.length ? INPUTS : CONVERT_TOOLS.slice(0, 4);
  const n = list.length;
  const { ref, t } = useSceneClock(n * 2.2, 0.5);
  const k = t * n;
  const i = Math.min(n - 1, Math.floor(k));
  const f = k - i;
  const tool = list[i] ?? list[0];
  const W = narrow ? { w: 420, h: 520 } : { w: 1120, h: 300 };
  // Points: file enters, machine, page leaves.
  const A = narrow ? { x: 210, y: -40 } : { x: -40, y: 150 };
  const M = narrow ? { x: 210, y: 230 } : { x: 560, y: 150 };
  const B = narrow ? { x: 210, y: 470 } : { x: 960, y: 150 };
  const inK = ph(f, 0, 0.38);
  const outK = ph(f, 0.6, 0.95);
  const fileX = lerp(A.x, M.x, inK);
  const fileY = lerp(A.y, M.y, inK);
  const pageX = lerp(M.x, B.x, outK);
  const pageY = lerp(M.y, B.y, outK);
  const busy = f > 0.32 && f < 0.66;
  const done = list.slice(Math.max(0, i - 3), i);
  return (
    <div ref={ref} className={`cv-stage ${narrow ? 'is-narrow' : ''}`} aria-hidden>
      <Fit w={W.w} h={W.h}>
        <div className="cvx" style={{ width: W.w, height: W.h }}>
          <span className="cvx-belt a" />
          <span className="cvx-belt b" />
          <div className="cvx-file" style={{ left: fileX, top: fileY, opacity: 1 - seg(f, 0.34, 0.4), transform: `translate(-50%, -50%) rotate(${lerp(-8, 0, inK)}deg)` }}>
            <FileIcon ext={extOf(tool)} size={46} />
            <span>{tool.title.replace(/ to PDF$/i, '')}</span>
          </div>
          <div className={`cvx-machine ${busy ? 'is-busy' : ''}`} style={{ left: M.x, top: M.y }}>
            <span className="cvx-machine-glow" />
            <span className="cvx-machine-face">
              <Sparkles size={18} />
              <b>{tool.title}</b>
              <small>{busy ? 'Converting…' : 'Ready'}</small>
              <span className="cvx-machine-bar">
                <i style={{ width: `${ph(f, 0.34, 0.64) * 100}%` }} />
              </span>
            </span>
          </div>
          <div className="cvx-stack" style={{ left: B.x, top: B.y }}>
            {done.map((d, j) => (
              <span key={d.id} className="cvx-done" style={{ transform: `translate(-50%, -50%) translate(${(j - done.length) * (narrow ? 0 : 14)}px, ${(j - done.length) * (narrow ? 10 : -4)}px) rotate(${(j - done.length) * 3}deg)` }}>
                <Sheet kind={(['notes', 'affidavit', 'notice', 'certificate'] as const)[j % 4]} />
              </span>
            ))}
          </div>
          <div className="cvx-page" style={{ left: pageX, top: pageY, opacity: win(f, 0.6, 1.2, 0.04) }}>
            <Sheet kind={(['notes', 'affidavit', 'notice', 'certificate'] as const)[i % 4]} />
            <span className="cvx-page-tag">
              <FileIcon ext="PDF" size={16} /> A4 PDF
            </span>
          </div>
        </div>
      </Fit>
    </div>
  );
}

export function ConvertersFeature() {
  const reduce = useReducedMotion();
  const all = groups();
  return (
    <section className="band hm-sec hm-convert" id="converters">
      <div className="container">
        <Head
          align="center"
          eyebrow={`${CONVERT_TOOLS.length} PDF & convert tools`}
          title={
            <>
              Any file in. <em>A clean A4 PDF out.</em>
            </>
          }
          lead={`Word, Excel, images, Markdown, text and web pages become tidy A4 PDFs. Then merge, split, compress, number or stamp them. Free for ${FREE_LIMITS.convert} conversions a day, ${PLUS_LIMITS.convert} a day with Plus.`}
        />
        <Reveal y={30}>
          <ConveyorScene />
        </Reveal>
        <div className="cvg">
          {all.map((g) => {
            const Icon = GROUP_ICON[g.id] ?? Layers;
            return (
              <div key={g.id} className="cvg-group">
                <div className="cvg-head">
                  <Icon size={16} aria-hidden />
                  <b>{g.title}</b>
                  {g.caption ? <small>{g.caption}</small> : null}
                </div>
                <div className="cvg-grid">
                  {g.tools.map((tool, j) => (
                    <motion.div
                      key={tool.id}
                      initial={reduce ? false : { opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{ duration: 0.5, delay: (j % 6) * 0.05, ease: EASE }}>
                      <Link to={tool.id === 'edit' ? '/pdf/edit' : `/pdf/${tool.id}`} className="cvg-tool">
                      <FileIcon ext={extOf(tool)} size={26} />
                      <span className="cvg-tool-text">
                        <b>
                          {tool.title}
                          {tool.tag ? <i>{tool.tag}</i> : null}
                        </b>
                        <small>{tool.caption}</small>
                      </span>
                      <span className="cvg-where" title={[tool.web ? 'Website' : '', tool.app ? 'Phone app' : ''].filter(Boolean).join(' and ')}>
                        {tool.web ? <Monitor size={13} aria-label="Website" /> : null}
                        {tool.app ? <Smartphone size={13} aria-label="Phone app" /> : null}
                      </span>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <Reveal className="hm-center" y={12}>
          <MoreLink to="/pdf">See all PDF tools</MoreLink>
        </Reveal>
      </div>
    </section>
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

export function OcrFeature() {
  return (
    <section className="band band-alt hm-sec hm-ocr" id="extract-text">
      <div className="container hm-split">
        <div>
          <Head
            eyebrow="Extract text"
            title={
              <>
                Photo of a page in. <em>Editable text out.</em>
              </>
            }
            lead="Snap a notice, a form or an old letter. Seznik reads the English and Hindi text, keeps headings, fields and tables, and lets you fix a word and print a clean copy."
          />
          <Checks items={['Photos, scans and PDFs', 'English and Hindi', 'Finds dates and phone numbers', 'Read in your browser: the photo is not uploaded']} />
          <MoreLink to="/extract">Extract text</MoreLink>
        </div>
        <Reveal y={30} delay={0.08}>
          <OcrScene />
        </Reveal>
      </div>
    </section>
  );
}
