/**
 * App and Studio screens built in HTML, each a pure function of a clock t (0..1). Wrap them in <Phone> or
 * <Browser>, or let <Looping> drive them on their own.
 */
import {
  ArrowLeft,
  Bluetooth,
  Bold,
  Check,
  ChevronDown,
  Circle,
  Cloud,
  Crown,
  Eye,
  FileText,
  Highlighter,
  Image as ImageIcon,
  Italic,
  KeyRound,
  Layers,
  MousePointer2,
  PenLine,
  Printer as PrinterIcon,
  Redo2,
  ScanLine,
  Send,
  Sparkles,
  Square,
  Stamp,
  Star,
  Type,
  Undo2,
  type LucideIcon,
} from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

import { seg, typed, useLoop } from './core';
import { Cursor, FILE_DOC, FILE_INFO, FileIcon, type FileKind } from './devices';
import { DOC_LABEL, Doc, type DocKind } from './docs';
import './kit.css';

const pct = (p: number) => `${Math.round(p * 100)}%`;

/** Runs a t-driven screen on its own looping clock. */
export function Looping({ ms, still, children, className, style }: { ms: number; still?: number; children: (t: number) => ReactNode; className?: string; style?: CSSProperties }) {
  const [ref, t] = useLoop<HTMLDivElement>(ms, still);
  return (
    <div ref={ref} className={className} style={style}>
      {children(t)}
    </div>
  );
}

function AppTop({ title, right, back = true }: { title: ReactNode; right?: ReactNode; back?: boolean }) {
  return (
    <div className="a4k-apptop">
      {back ? <ArrowLeft size={14} aria-hidden /> : null}
      <b>{title}</b>
      <span className="a4k-apptop-r">{right}</span>
    </div>
  );
}

function Progress({ p, label, done, doneLabel = 'Printed' }: { p: number; label: string; done?: boolean; doneLabel?: string }) {
  return (
    <div className={`a4k-prog ${done ? 'done' : ''}`}>
      <div className="a4k-prog-top">
        <span>{done ? doneLabel : label}</span>
        {done ? <Check size={12} aria-hidden /> : <small>{pct(p)}</small>}
      </div>
      <span className="a4k-prog-bar">
        <i style={{ transform: `scaleX(${done ? 1 : p})` }} />
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ converter (phone) */

const CONVERTERS: { kind: Exclude<FileKind, 'pdf'>; title: string; icon: LucideIcon }[] = [
  { kind: 'word', title: 'Word → PDF', icon: FileText },
  { kind: 'md', title: 'Markdown → PDF', icon: Type },
  { kind: 'image', title: 'Image → PDF', icon: ImageIcon },
  { kind: 'scan', title: 'Scan → PDF', icon: ScanLine },
];

/** Phone: pick a converter, the file turns into a PDF page, then it prints. */
export function ConverterApp({ t, kind = 'word', printer = 'A4 Lite' }: { t: number; kind?: Exclude<FileKind, 'pdf'>; printer?: string }) {
  const phase = t < 0.2 ? 0 : t < 0.45 ? 1 : 2;
  const conv = seg(t, 0.22, 0.43);
  const pressing = t > 0.12 && t < 0.2;
  const printPress = t > 0.72 && t < 0.77;
  const printing = t >= 0.74;
  const pp = seg(t, 0.76, 0.95);
  return (
    <div className="a4k a4k-scr a4k-conv">
      <AppTop title="Convert to PDF" right={<span className="a4k-chip">Free</span>} />
      <div className="a4k-panes">
        <div className={`a4k-pane ${phase === 0 ? 'on' : ''}`}>
          <p className="a4k-scr-h">What do you want to turn into a PDF?</p>
          <div className="a4k-conv-grid">
            {CONVERTERS.map((c) => (
              <span key={c.kind} className={`a4k-conv-tile ${c.kind === kind && pressing ? 'press' : ''} ${c.kind === kind ? 'pick' : ''}`}>
                <FileIcon kind={c.kind} />
                <b>{c.title}</b>
              </span>
            ))}
          </div>
          <p className="a4k-scr-note">Or share a file to Seznik from any app.</p>
        </div>
        <div className={`a4k-pane a4k-conv-run ${phase === 1 ? 'on' : ''}`}>
          <div className="a4k-morph" style={{ '--c': conv } as CSSProperties}>
            <FileIcon kind={kind} className="from" />
            <FileIcon kind="pdf" className="to" />
          </div>
          <b className="a4k-conv-name">{FILE_INFO[kind].name}</b>
          <Progress p={conv} label="Converting to PDF" />
        </div>
        <div className={`a4k-pane a4k-conv-done ${phase === 2 ? 'on' : ''}`}>
          <div className="a4k-conv-page">
            <Doc kind={FILE_DOC[kind]} />
            <span className="a4k-pdf-tag">PDF</span>
          </div>
          <p className="a4k-conv-meta">
            <Check size={12} aria-hidden /> {FILE_INFO[kind].name.replace(/\.\w+$/, '.pdf')} · 1 page · A4
          </p>
          <div className="a4k-btnrow">
            <span className="a4k-btn ghost">Edit</span>
            <span className={`a4k-btn ${printPress ? 'press' : ''}`}>
              <PrinterIcon size={12} aria-hidden /> Print
            </span>
          </div>
        </div>
      </div>
      <div className={`a4k-sheet ${printing ? 'on' : ''}`}>
        <Progress p={pp} label={`Printing on ${printer}`} done={t > 0.95} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ PDF editor (browser) */

const PDF_TOOLS: { icon: LucideIcon; label: string }[] = [
  { icon: MousePointer2, label: 'Select' },
  { icon: Type, label: 'Text' },
  { icon: Highlighter, label: 'Highlight' },
  { icon: PenLine, label: 'Sign' },
  { icon: Stamp, label: 'Stamp' },
  { icon: Layers, label: 'Pages' },
  { icon: Undo2, label: 'Undo' },
];

/** Web Studio PDF editor: highlight a clause, sign, stamp, print. Fixed 16:10 so the cursor path lines up. */
export function PdfEditor({ t, doc = 'agreement', printer = 'A4 HD', file = 'Rent agreement.pdf' }: { t: number; doc?: DocKind; printer?: string; file?: string }) {
  const tool = t < 0.12 ? 0 : t < 0.36 ? 2 : t < 0.6 ? 3 : t < 0.8 ? 4 : 0;
  const hi = seg(t, 0.15, 0.3);
  const sig = seg(t, 0.4, 0.56);
  const stamp = t > 0.66 ? 1 : 0;
  const toast = t > 0.82;
  const pp = seg(t, 0.84, 0.97);
  // cursor path (percent of the screen)
  let c = { x: 70, y: 60, down: false };
  if (t < 0.08) c = { x: 70 - 45 * seg(t, 0, 0.08), y: 60 - 55 * seg(t, 0, 0.08), down: false };
  else if (t < 0.15) c = { x: 25, y: 5, down: t > 0.1 && t < 0.13 };
  else if (t < 0.3) c = { x: 28.6 + 30.6 * hi, y: 41.8, down: true };
  else if (t < 0.36) c = { x: 35, y: 5, down: t > 0.33 };
  else if (t < 0.4) c = { x: 46, y: 80, down: false };
  else if (t < 0.56) c = { x: 46 + 13 * sig, y: 80 - 4 * Math.sin(sig * 12), down: true };
  else if (t < 0.62) c = { x: 45, y: 5, down: t > 0.59 };
  else if (t < 0.7) c = { x: 33, y: 81, down: t > 0.65 && t < 0.68 };
  else if (t < 0.84) c = { x: 33 + 57 * seg(t, 0.7, 0.78), y: 81 - 76 * seg(t, 0.7, 0.78), down: t > 0.79 && t < 0.83 };
  else c = { x: 90, y: 5, down: false };
  return (
    <div className="a4k a4k-scr a4k-pdfed">
      <div className="a4k-pdfed-tools">
        {PDF_TOOLS.map((tl, i) => (
          <span key={tl.label} className={tool === i ? 'on' : ''}>
            <tl.icon size={13} aria-hidden />
            <small>{tl.label}</small>
          </span>
        ))}
        <span className={`a4k-pdfed-print ${t > 0.79 && t < 0.83 ? 'press' : ''}`}>
          <PrinterIcon size={13} aria-hidden /> Print
        </span>
      </div>
      <div className="a4k-pdfed-thumbs">
        <span className="on">
          <Doc kind={doc} edits={{ hi, sig, stamp }} />
          <small>1</small>
        </span>
        <span>
          <Doc kind="affidavit" />
          <small>2</small>
        </span>
      </div>
      <div className="a4k-pdfed-page">
        <Doc kind={doc} edits={{ hi, sig, stamp }} />
      </div>
      <div className="a4k-pdfed-side">
        <b className="a4k-side-h">{file}</b>
        <small className="a4k-side-sub">2 pages · edited just now</small>
        <div className={`a4k-side-card ${tool === 3 ? 'on' : ''}`}>
          <small>Your signature</small>
          <svg viewBox="0 0 100 40" aria-hidden>
            <path d="M4 30 C 12 6, 22 4, 20 27 S 30 38, 38 18 S 50 6, 49 28 S 62 36, 68 16 S 80 12, 78 28 S 90 30, 97 20" />
          </svg>
        </div>
        <div className={`a4k-side-card ${tool === 4 ? 'on' : ''}`}>
          <small>Stamps</small>
          <div className="a4k-side-stamps">
            <i>VERIFIED</i>
            <i>RECEIVED</i>
            <i>COPY</i>
          </div>
        </div>
        <div className="a4k-side-card">
          <small>Print</small>
          <span className="a4k-side-row">
            <PrinterIcon size={11} aria-hidden /> {printer} <ChevronDown size={11} aria-hidden />
          </span>
        </div>
      </div>
      <div className={`a4k-toast ${toast ? 'on' : ''}`}>
        <Progress p={pp} label={`Sent to ${printer} · printing`} done={t > 0.97} />
      </div>
      <Cursor x={c.x} y={c.y} down={c.down} />
    </div>
  );
}

/* ------------------------------------------------------------------ Canvas designer (browser) */

const RAIL: { kind: DocKind; plus?: boolean }[] = [
  { kind: 'worksheet' },
  { kind: 'poster', plus: true },
  { kind: 'certificate', plus: true },
  { kind: 'resume', plus: true },
  { kind: 'labels' },
];

/** Canvas: pick a premium template, type the title, size it, drop a shape, print. */
export function CanvasEditor({ t, title = 'SCIENCE FAIR' }: { t: number; title?: string }) {
  const picked = t > 0.1;
  const typedTitle = typed(title, seg(t, 0.18, 0.38));
  const size = 1 + 0.35 * seg(t, 0.44, 0.58);
  const drag = seg(t, 0.62, 0.78);
  const dropped = t > 0.78;
  const toast = t > 0.86;
  let c = { x: 60, y: 50, down: false };
  if (t < 0.1) c = { x: 60 - 53.5 * seg(t, 0, 0.08), y: 50 - 7 * seg(t, 0, 0.08), down: t > 0.08 };
  else if (t < 0.18) c = { x: 6.5 + 33.5 * seg(t, 0.1, 0.17), y: 43 - 18 * seg(t, 0.1, 0.17), down: false };
  else if (t < 0.4) c = { x: 40, y: 25, down: false };
  else if (t < 0.44) c = { x: 40 + 44 * seg(t, 0.4, 0.44), y: 25 + 9.5 * seg(t, 0.4, 0.44), down: false };
  else if (t < 0.58) c = { x: 84 + 9.3 * seg(t, 0.44, 0.58), y: 34.5, down: true };
  else if (t < 0.62) c = { x: 93.3 - 8.4 * seg(t, 0.58, 0.62), y: 34.5 + 22.5 * seg(t, 0.58, 0.62), down: false };
  else if (t < 0.8) c = { x: 84.9 - 30 * drag, y: 57 - 0.9 * drag, down: t < 0.79 };
  else c = { x: 54.9 + 40 * seg(t, 0.8, 0.85), y: 56 - 51.5 * seg(t, 0.8, 0.85), down: t > 0.85 && t < 0.88 };
  return (
    <div className="a4k a4k-scr a4k-canvas">
      <div className="a4k-canvas-top">
        <b>Science fair poster</b>
        <span className="a4k-plus">
          <Crown size={10} aria-hidden /> Premium template
        </span>
        <span className="a4k-canvas-sp" />
        <span className="a4k-sync">
          <Cloud size={11} aria-hidden /> Saved
        </span>
        <span className={`a4k-btn sm ${t > 0.85 && t < 0.88 ? 'press' : ''}`}>
          <PrinterIcon size={11} aria-hidden /> Print
        </span>
      </div>
      <div className="a4k-canvas-rail">
        <small>Templates</small>
        {RAIL.map((r, i) => (
          <span key={r.kind} className={i === 1 && picked ? 'on' : ''}>
            <Doc kind={r.kind} />
            {r.plus ? (
              <i className="a4k-plus-dot" aria-label="Plus">
                <Crown size={8} />
              </i>
            ) : null}
          </span>
        ))}
      </div>
      <div className="a4k-canvas-stage">
        <div className={`a4k-board ${picked ? 'on' : ''}`}>
          <small className="a4k-board-k">CLASS 8 PRESENTS</small>
          <div className={`a4k-board-title ${t > 0.15 && t < 0.62 ? 'sel' : ''}`} style={{ '--s': size } as CSSProperties}>
            {typedTitle || '\u00a0'}
            {t > 0.18 && t < 0.4 ? <i className="a4k-caret" /> : null}
          </div>
          <div className="a4k-board-art" aria-hidden>
            <i />
            <i />
            <i />
          </div>
          <b className="a4k-board-date">Sat 20 Dec · 10 am</b>
          <small className="a4k-board-foot">School hall · everyone welcome</small>
          <span className={`a4k-board-star ${dropped ? 'in' : ''}`} aria-hidden>
            <Star size={14} />
          </span>
        </div>
      </div>
      <div className="a4k-canvas-panel">
        <small>Text</small>
        <div className="a4k-fontrow">
          <span>Switzer Black</span>
          <ChevronDown size={10} aria-hidden />
        </div>
        <div className="a4k-slider">
          <i style={{ width: `${30 + 46 * seg(t, 0.44, 0.58)}%` }} />
          <b style={{ left: `${30 + 46 * seg(t, 0.44, 0.58)}%` }} />
        </div>
        <div className="a4k-tools3">
          <Bold size={11} />
          <Italic size={11} />
          <Undo2 size={11} />
          <Redo2 size={11} />
        </div>
        <small>Shapes</small>
        <div className="a4k-shapes">
          <Square size={14} />
          <Circle size={14} />
          <span className={drag > 0 && !dropped ? 'lift' : ''}>
            <Star size={14} />
          </span>
        </div>
        <small>Layers</small>
        <div className="a4k-layers">
          <span>T Title</span>
          <span>▢ Art</span>
          <span>T Date</span>
        </div>
      </div>
      {drag > 0 && !dropped ? (
        <span className="a4k-ghost-star" style={{ left: `${84.9 - 30 * drag}%`, top: `${57 - 0.9 * drag}%` }} aria-hidden>
          <Star size={14} />
        </span>
      ) : null}
      <div className={`a4k-toast ${toast ? 'on' : ''}`}>
        <Progress p={seg(t, 0.88, 0.98)} label="Printing on A4 Lite" done={t > 0.98} />
      </div>
      <Cursor x={c.x} y={c.y} down={c.down} />
    </div>
  );
}

/* ------------------------------------------------------------------ templates gallery */

export const TEMPLATE_CATS: { name: string; docs: { kind: DocKind; plus?: boolean }[] }[] = [
  { name: 'Kids & school', docs: [{ kind: 'worksheet' }, { kind: 'tables' }, { kind: 'labels' }, { kind: 'certificate', plus: true }] },
  { name: 'Study', docs: [{ kind: 'study' }, { kind: 'notes' }, { kind: 'poster', plus: true }, { kind: 'tables' }] },
  { name: 'Legal & office', docs: [{ kind: 'agreement' }, { kind: 'affidavit', plus: true }, { kind: 'notice' }, { kind: 'bill' }] },
  { name: 'Personal', docs: [{ kind: 'resume', plus: true }, { kind: 'biodata', plus: true }, { kind: 'idphotos' }, { kind: 'stencil', plus: true }] },
];

/** Template browser: categories switch, a Plus template opens in a big preview. */
export function TemplatesGallery({ t, compact }: { t: number; compact?: boolean }) {
  const cat = Math.min(TEMPLATE_CATS.length - 1, Math.floor(t * TEMPLATE_CATS.length));
  const lt = t * TEMPLATE_CATS.length - cat;
  const pick = (cat + 1) % 4;
  const open = lt > 0.45 && lt < 0.92;
  const item = TEMPLATE_CATS[cat].docs[pick];
  return (
    <div className={`a4k a4k-scr a4k-tpl ${compact ? 'compact' : ''}`}>
      {compact ? <AppTop title="Templates" right={<span className="a4k-plus">Plus</span>} /> : null}
      <div className="a4k-tpl-chips">
        {TEMPLATE_CATS.map((c, i) => (
          <span key={c.name} className={i === cat ? 'on' : ''}>
            {c.name}
          </span>
        ))}
      </div>
      <div className="a4k-tpl-grid" key={cat}>
        {TEMPLATE_CATS[cat].docs.map((d, i) => (
          <span key={`${d.kind}${i}`} className={`a4k-tpl-card ${i === pick && lt > 0.25 ? 'hover' : ''}`} style={{ animationDelay: `${i * 70}ms` }}>
            <Doc kind={d.kind} />
            {d.plus ? (
              <i className="a4k-plus a4k-plus-abs">
                <Crown size={9} aria-hidden /> Plus
              </i>
            ) : null}
            <b>{DOC_LABEL[d.kind]}</b>
            <em className="a4k-tpl-prev">
              <Eye size={10} aria-hidden /> Preview
            </em>
          </span>
        ))}
      </div>
      <div className={`a4k-tpl-modal ${open ? 'on' : ''}`}>
        <div className="a4k-tpl-modal-page">
          <Doc kind={item.kind} />
        </div>
        <div className="a4k-tpl-modal-side">
          {item.plus ? (
            <span className="a4k-plus">
              <Crown size={10} aria-hidden /> Plus template
            </span>
          ) : (
            <span className="a4k-chip">Free</span>
          )}
          <b>{DOC_LABEL[item.kind]}</b>
          <small>A4 · edit every word</small>
          <span className="a4k-btn">Use this</span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ print from anywhere */

/** Website: "Send to my phone" — the job leaves the browser for the phone that is next to the printer. */
export function WebSend({ t, doc = 'agreement', file = 'Rent agreement.pdf' }: { t: number; doc?: DocKind; file?: string }) {
  const press = t > 0.16 && t < 0.22;
  const sent = t > 0.22;
  const c = t < 0.16 ? { x: 30 + 42 * seg(t, 0, 0.14), y: 30 + 52 * seg(t, 0, 0.14) } : { x: 72, y: 82 };
  return (
    <div className="a4k a4k-scr a4k-websend">
      <div className="a4k-websend-page">
        <Doc kind={doc} />
      </div>
      <div className="a4k-websend-side">
        <b>{file}</b>
        <small>Ready to print · 2 pages</small>
        <span className="a4k-side-row">
          <Bluetooth size={11} aria-hidden /> No printer here
        </span>
        <span className={`a4k-btn ${press ? 'press' : ''} ${sent ? 'ok' : ''}`}>
          {sent ? <Check size={12} aria-hidden /> : <Send size={12} aria-hidden />} {sent ? 'Sent to your phone' : 'Send to my phone'}
        </span>
      </div>
      <Cursor x={c.x} y={c.y} down={press} />
    </div>
  );
}

/** Phone next to the printer: the job arrives and prints. */
export function RemoteQueue({ t, file = 'Rent agreement.pdf', printer = 'A4 Lite' }: { t: number; file?: string; printer?: string }) {
  const banner = t > 0.1 && t < 0.42;
  const arrived = t > 0.12;
  const pp = seg(t, 0.3, 0.75);
  const done = t > 0.75;
  return (
    <div className="a4k a4k-scr a4k-queue">
      <div className={`a4k-banner ${banner ? 'on' : ''}`}>
        <span className="a4k-banner-ic">
          <PrinterIcon size={12} aria-hidden />
        </span>
        <span>
          <b>New print from the website</b>
          <small>{file} · 2 pages</small>
        </span>
      </div>
      <AppTop title="Print queue" back={false} right={<span className="a4k-chip on">Live</span>} />
      <div className="a4k-connected">
        <Bluetooth size={12} aria-hidden />
        <span>
          <b>{printer}</b>
          <small>Connected · paper ready</small>
        </span>
        <i className="a4k-pulse" />
      </div>
      <div className={`a4k-job ${arrived ? 'in' : ''}`}>
        <span className="a4k-job-doc">
          <Doc kind="agreement" />
        </span>
        <span className="a4k-job-main">
          <b>{file}</b>
          <small>From the website · just now</small>
          {arrived ? <Progress p={pp} label={t < 0.3 ? 'Waiting' : 'Printing page ' + (pp < 0.5 ? 1 : 2) + ' of 2'} done={done} /> : null}
        </span>
      </div>
      <div className="a4k-job in old">
        <span className="a4k-job-doc">
          <Doc kind="worksheet" />
        </span>
        <span className="a4k-job-main">
          <b>Kids worksheet.pdf</b>
          <small>From another phone · 9:12</small>
          <span className="a4k-done">
            <Check size={11} aria-hidden /> Printed
          </span>
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ AI assistant */

const ASK = 'Write a 2-day leave letter for my son, Class 5';
const REPLY = 'Done. A leave letter for 15–16 December, with today’s date filled in. Shall I print it?';

export function Assistant({ t, provider = 'Claude', printer = 'A4 HD' }: { t: number; provider?: string; printer?: string }) {
  const ask = typed(ASK, seg(t, 0.04, 0.24));
  const thinking = t > 0.27 && t < 0.36;
  const reply = typed(REPLY, seg(t, 0.36, 0.56));
  const card = t > 0.58;
  const press = t > 0.72 && t < 0.77;
  const printing = t > 0.75;
  return (
    <div className="a4k a4k-scr a4k-ai">
      <AppTop
        title={
          <>
            <Sparkles size={12} aria-hidden /> Assistant
          </>
        }
        right={
          <span className="a4k-chip">
            <KeyRound size={10} aria-hidden /> Your {provider} key
          </span>
        }
      />
      <div className="a4k-chat">
        {ask ? <p className="a4k-msg k-me">{ask}</p> : <p className="a4k-msg k-hint">Ask for any page: a letter, a worksheet, a notice…</p>}
        {thinking ? (
          <p className="a4k-msg k-ai k-typing" aria-label="typing">
            <i />
            <i />
            <i />
          </p>
        ) : null}
        {reply ? <p className="a4k-msg k-ai">{reply}</p> : null}
        <div className={`a4k-aicard ${card ? 'on' : ''}`}>
          <span className="a4k-aicard-doc">
            <Doc kind="letter" />
          </span>
          <span>
            <b>Leave letter.pdf</b>
            <small>1 page · A4</small>
            <span className="a4k-btnrow">
              <span className="a4k-btn ghost sm">Open in Studio</span>
              <span className={`a4k-btn sm ${press ? 'press' : ''}`}>
                <PrinterIcon size={10} aria-hidden /> Print
              </span>
            </span>
          </span>
        </div>
        {printing ? <Progress p={seg(t, 0.77, 0.95)} label={`Printing on ${printer}`} done={t > 0.95} /> : null}
      </div>
      <div className="a4k-chat-in">
        <span>Message</span>
        <Send size={12} aria-hidden />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ persona: top three tasks */

export interface PersonaTask {
  icon: LucideIcon;
  label: string;
  sub: string;
  doc: DocKind;
}

/** Phone home for one kind of user: three tasks; the active one opens and prints. */
export function TaskScreen({ t, title, hello, tasks }: { t: number; title: string; hello: string; tasks: PersonaTask[] }) {
  const active = Math.min(tasks.length - 1, Math.floor(t * tasks.length));
  const lt = t * tasks.length - active;
  const task = tasks[active];
  return (
    <div className="a4k a4k-scr a4k-tasks">
      <div className="a4k-tasks-head">
        <small>{hello}</small>
        <b>{title}</b>
      </div>
      <div className="a4k-tasks-list">
        {tasks.map((tk, i) => (
          <span key={tk.label} className={`a4k-task ${i === active ? 'on' : ''} ${i < active ? 'done' : ''}`}>
            <i className="a4k-task-ic">
              <tk.icon size={13} aria-hidden />
            </i>
            <span>
              <b>{tk.label}</b>
              <small>{tk.sub}</small>
            </span>
            {i < active ? <Check size={12} aria-hidden className="a4k-task-ok" /> : null}
          </span>
        ))}
      </div>
      <div className="a4k-tasks-prev" key={active}>
        <span className="a4k-tasks-doc">
          <Doc kind={task.doc} />
        </span>
        <Progress p={seg(lt, 0.35, 0.9)} label={lt < 0.35 ? 'Ready to print' : 'Printing'} done={lt > 0.9} />
      </div>
    </div>
  );
}
