import {
  Morph,
  Bluetooth,
  Check,
  Cloud,
  Download,
  ExternalLink,
  FileText,
  LoaderCircle,
  LogIn,
  Printer,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from '~/components/icons/glyph';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';

import { friendlyError } from '@/lib/convert/sniff';
import type { ToolKind } from '@/lib/convert/usage';
import { TOOL_LIMITS } from '@/lib/plan';
import { SendToPhone, SendToPhoneLocked } from '~/components/SendToPhone';
import { PageHead, useDirectPrint } from '~/components/ui';
import { addJob } from '~/lib/jobs';
import { signInHref } from '~/lib/mcp/account';
import { PagePicker, usePageChoice } from '~/components/PagePicker';
import { downloadBytes, openPdfjs, pdfToPrintHtml, renderPdfPage, revokePrintHtml, sizeLabel } from '~/lib/pdf/render';
import { PaperBar } from '~/components/PaperSetup';
import { cancelPrint, ensureConnected, PrinterError, printerSupport } from '~/lib/printer';
import { printHtml } from '~/lib/print';
import { syncController } from '~/lib/sync/manager';
import { useFreePlan, useStoredMode } from '~/lib/sync/status';
import { dismissSessionExpired, useChargeStatus, useToolUsage, type ToolAccess } from '~/lib/tools-usage';

import './pdf.css';

import { LimitPanel, UsageChip } from './usage-ui';
import { StoryBox } from '~/components/icons/story/StoryIcon';
import { FileIcon } from '~/components/FileIcon';
import { saveToCloud } from '~/lib/cloud-files';
import { useHandedFile } from '~/lib/hand-file';

export { LimitPanel, UsageChip, UsageMeter } from './usage-ui';

/**
 * The loading state of every PDF & Convert page. Nobody is asked to sign in before using a tool: signed out
 * (or on a site without cloud) the uses are counted in this browser (tools-usage.ts).
 */
export function AccessGate({ access, children }: { access: ToolAccess; children: ReactNode }) {
  if (access.state === 'loading') {
    return (
      <div className="pdf-panel" role="status">
        <LoaderCircle className="pdf-spin" size={26} />
        <p>Getting ready…</p>
      </div>
    );
  }
  return <>{children}</>;
}

/** "Getting your file ready…" while a slow count runs, and the "sign in again" note after a rejected session. */
export function ChargeNotices() {
  const status = useChargeStatus();
  return (
    <>
      {status.charging > 0 && status.slow ? (
        <div className="pdf-toast" role="status" aria-live="polite">
          <LoaderCircle size={16} className="pdf-spin" style={{ verticalAlign: '-3px', marginRight: 8 }} />
          Getting your file ready… this is taking longer than usual. Your file is safe.
        </div>
      ) : null}
      {status.sessionExpired ? (
        <div className="notice pdf-session" role="alert">
          <LogIn size={17} />
          <span className="grow">
            Your sign-in has expired. That one went through and your work is still here. <a href={signInHref()} target="_blank" rel="noopener">Sign in again</a> (opens a new tab) to keep counting on your account.
          </span>
          <button type="button" className="icon-btn" aria-label="Dismiss" onClick={dismissSessionExpired}>
            <X size={16} />
          </button>
        </div>
      ) : null}
    </>
  );
}

export function SignInPanel() {
  const next = signInHref();
  return (
    <div className="card pdf-panel">
      <StoryBox className="big-ico">
        <LogIn size={28} />
      </StoryBox>
      <h2>Sign in to use the PDF tools</h2>
      <p>A free Seznik account is all you need. Your files never leave this device: converting and editing happen right here in the browser.</p>
      <ul>
        <li>
          <Check size={17} /> {TOOL_LIMITS.free.convert} conversions and {TOOL_LIMITS.free.pdf_save} edited PDFs a day, free
        </li>
        <li>
          <Check size={17} /> {TOOL_LIMITS.plus.convert} a day with Seznik Plus
        </li>
        <li>
          <ShieldCheck size={17} /> Nothing is uploaded. A free account does not sync your files.
        </li>
      </ul>
      <div className="pdf-row">
        <Link to={next} className="btn btn-primary">
          <LogIn size={17} /> Sign in
        </Link>
        <Link to={next.replace('/auth?', '/auth/sign-up?')} className="btn btn-ghost">
          Create a free account
        </Link>
      </div>
    </div>
  );
}

/** Page frame of a tool: header with the usage chip, then the gate. */
export function ToolFrame({ title, caption, eyebrow = 'PDF & Convert', kind, tool, children, wide }: { title: string; caption?: string; eyebrow?: string; kind: ToolKind; tool: ReturnType<typeof useToolUsage>; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`pdf-page${wide ? ' wide' : ''}`}>
      <PageHead back="/pdf" eyebrow={eyebrow} title={title} caption={caption} right={<UsageChip usage={tool.usage} kind={kind} />} />
      <ChargeNotices />
      <AccessGate access={tool.access}>{children}</AccessGate>
      {tool.limit ? <LimitPanel kind={tool.limit.kind} usage={tool.limit.usage} message={tool.limit.message} onClose={tool.clearLimit} /> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ files */

export function DropArea({
  accept,
  multiple,
  onFiles,
  title,
  hint,
  icon,
  types,
  compact,
  capture,
}: {
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  title: string;
  hint?: string;
  icon?: ReactNode;
  types?: string[];
  compact?: boolean;
  /** Opens the camera on phones ('environment' = the back camera). */
  capture?: 'environment' | 'user';
}) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useHandedFile(onFiles);
  return (
    <div
      role="button"
      tabIndex={0}
      className={`pdf-drop${over ? ' over' : ''}${compact ? ' compact' : ''}`}
      onClick={() => input.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          input.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const files = Array.from(e.dataTransfer.files ?? []);
        if (files.length) onFiles(multiple ? files : files.slice(0, 1));
      }}>
      <StoryBox className="ico">{icon ?? <Upload size={28} />}</StoryBox>
      <div>
        <b>{title}</b>
        {hint && !compact ? <div className="small">{hint}</div> : null}
      </div>
      {types && !compact ? (
        <div className="types">
          {types.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      ) : null}
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        capture={capture}
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          if (files.length) onFiles(files);
        }}
      />
    </div>
  );
}

export function FileChip({ name, meta, thumb, icon, onRemove, actions, grip, ...drag }: { name: string; meta?: string; thumb?: string; icon?: ReactNode; onRemove?: () => void; actions?: ReactNode; grip?: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className="pdf-file" {...drag}>
      <span className="grip">{grip}</span>
      {thumb || icon ? <span className="thumb">{thumb ? <img src={thumb} alt="" /> : icon}</span> : <FileIcon name={name} />}
      <div style={{ minWidth: 0 }}>
        <b title={name}>{name}</b>
        {meta ? <span className="meta">{meta}</span> : null}
      </div>
      <span className="acts">
        {actions}
        {onRemove ? (
          <button type="button" className="icon-btn" aria-label={`Remove ${name}`} onClick={onRemove}>
            <X size={16} />
          </button>
        ) : null}
      </span>
    </div>
  );
}

export function Progress({ label, done, total }: { label: string; done?: number; total?: number }) {
  const f = total ? Math.max(0.06, (done ?? 0) / total) : 0.5;
  return (
    <div className="card pdf-progress" role="status" aria-live="polite">
      <div className="pdf-row">
        <LoaderCircle size={18} className="pdf-spin" />
        <b>{label}</b>
        {total ? (
          <span className="caption">
            {done ?? 0} / {total}
          </span>
        ) : null}
      </div>
      <div className="pdf-bar">
        <span style={{ width: `${f * 100}%` }} />
      </div>
    </div>
  );
}

export type Tone = 'ok' | 'error';
export type Say = (message: string, tone?: Tone) => void;

/** Short confirmations ("Saved", "Copied") vanish; anything else is a problem and stays until closed. */
const OK_WORDS = /^(saved|copied|printed|sent|done|choose “save as pdf”)/i;

/**
 * The message line of a tool page. Confirmations show for a few seconds; errors and "nothing to do"
 * outcomes stay on screen (with a close button) until the next message or until closed.
 */
export function useToastLine(): [ReactNode, Say] {
  const [line, setLine] = useState<{ text: string; tone: Tone; n: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback<Say>((m, tone) => {
    const t: Tone = tone ?? (OK_WORDS.test(m.trim()) ? 'ok' : 'error');
    setLine((cur) => ({ text: m, tone: t, n: (cur?.n ?? 0) + 1 }));
    if (timer.current) clearTimeout(timer.current);
    timer.current = t === 'ok' ? setTimeout(() => setLine(null), 3600) : null;
  }, []);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  let node: ReactNode = null;
  if (line?.tone === 'ok') {
    node = (
      <div key={line.n} className="pdf-toast" role="status">
        {line.text}
      </div>
    );
  } else if (line) {
    node = (
      <div key={line.n} className="pdf-toast pdf-toast-error" role="alert">
        <span className="grow">{line.text}</span>
        <button type="button" className="icon-btn" aria-label="Close" onClick={() => setLine(null)}>
          <X size={16} />
        </button>
      </div>
    );
  }
  return [node, show];
}

/* ------------------------------------------------------------------ charging once per result */

/**
 * Counts one use the first time a result is saved, printed or sent; later actions on the same result are free.
 * `key` changes when a new result is made. Single flight: clicks while the count is on its way share it, so
 * one result is never counted twice. A failing or slow server never blocks (tools-usage.ts lets it through).
 */
export function useCharge(tool: ReturnType<typeof useToolUsage>, kind: ToolKind, key: string, say: Say, count = 1) {
  const paid = useRef<string | null>(null);
  const pending = useRef<{ key: string; promise: Promise<boolean> } | null>(null);
  const run = tool.run;
  return useCallback((): Promise<boolean> => {
    if (!key) return Promise.resolve(false);
    if (paid.current === key) return Promise.resolve(true);
    if (pending.current?.key === key) return pending.current.promise;
    const promise = run(kind, count).then(
      (r) => {
        if (r.ok) {
          paid.current = key;
          return true;
        }
        // Over the limit: the limit panel is already showing.
        if (!r.limit) say(r.message, 'error');
        return false;
      },
      () => {
        // Never lose a result to a counting failure.
        paid.current = key;
        return true;
      }
    );
    pending.current = { key, promise };
    void promise.then(() => {
      if (pending.current?.promise === promise) pending.current = null;
    });
    return promise;
  }, [run, kind, key, say, count]);
}

/* ------------------------------------------------------------------ page thumbnails of a PDF */

type Thumb = { url: string; w: number; h: number };

/** Draws the first `max` pages one at a time; `onPage` gets each as it is ready. */
async function drawPageThumbs(bytes: Uint8Array, max: number, width: number, alive: () => boolean, onCount: (n: number) => void, onPage: (t: Thumb) => void) {
  const pdf = await openPdfjs(bytes);
  try {
    onCount(pdf.numPages);
    for (let i = 0; i < Math.min(max, pdf.numPages) && alive(); i += 1) {
      const { canvas, widthPt, heightPt } = await renderPdfPage(pdf, i, { maxWidth: width });
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
      if (!blob || !alive()) break;
      onPage({ url: URL.createObjectURL(blob), w: widthPt, h: heightPt });
    }
  } finally {
    void pdf.loadingTask.destroy();
  }
}

export function PdfThumbs({ bytes, max = 12, big }: { bytes: Uint8Array; max?: number; big?: boolean }) {
  // Keyed by the bytes they were drawn from, so a new file never shows the old pages.
  const [drawn, setDrawn] = useState<{ src: Uint8Array; pages: Thumb[]; count: number } | null>(null);
  useEffect(() => {
    let alive = true;
    const urls: string[] = [];
    drawPageThumbs(
      bytes,
      max,
      big ? 440 : 300,
      () => alive,
      (count) => setDrawn({ src: bytes, pages: [], count }),
      (t) => {
        urls.push(t.url);
        setDrawn((d) => (d && d.src === bytes ? { ...d, pages: [...d.pages, t] } : d));
      },
    ).catch(() => undefined);
    return () => {
      alive = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [bytes, max, big]);
  const pages = drawn?.src === bytes ? drawn.pages : [];
  const count = drawn?.src === bytes ? drawn.count : 0;
  return (
    <div className={`pdf-pages${big ? ' big' : ''}`}>
      {pages.map((p, i) => (
        <div key={p.url} className="pdf-thumb" style={{ animationDelay: `${i * 40}ms` }}>
          <div className="paper">
            <img src={p.url} alt={`Page ${i + 1}`} />
          </div>
          <span className="num">{i + 1}</span>
        </div>
      ))}
      {count > pages.length && pages.length >= max ? <div className="pdf-thumb caption">+{count - max} more pages</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ the output PDF: save, print, send */

export type ResultFile = { bytes: Uint8Array; name: string; pageCount: number };

/**
 * Connects the Seznik printer before a use is counted: a closed picker or a printer that is switched off costs
 * nothing. Runs first after the click, while the browser still allows the printer picker.
 */
export async function connectFirst(say: Say): Promise<boolean> {
  const support = printerSupport();
  if (!support.any) {
    say(support.platform === 'ios' ? 'This browser can’t reach the printer. Use Print or Save PDF.' : 'Open this site in Chrome or Edge to print directly', 'error');
    return false;
  }
  try {
    await ensureConnected();
    return true;
  } catch (e) {
    if (!(e instanceof PrinterError && e.code === 'cancelled')) say(e instanceof Error ? e.message : 'Could not connect to the printer', 'error');
    return false;
  }
}

/**
 * A finished PDF: page previews and the actions. `charge` runs at the first save, print or send, once the
 * output is ready (a failed print preparation is not counted). Printing turns the pages into images on A4
 * (200 dpi), the same path every Seznik print takes.
 */
export function PdfResult({ file, charge, onReset, title = 'Your PDF is ready', extra, note }: { file: ResultFile; charge: () => Promise<boolean>; onReset?: () => void; title?: string; extra?: ReactNode; note?: ReactNode }) {
  const [toast, say] = useToastLine();
  const { printer, busy, printDirect } = useDirectPrint();
  const [copies, setCopies] = useState(1);
  const charging = useChargeStatus().charging > 0;
  // The print pages belong to one result: a new result (new bytes) starts without them.
  const [printDoc, setPrintDoc] = useState<{ bytes: Uint8Array; html: string } | null>(null);
  const printHtmlDoc = printDoc && printDoc.bytes === file.bytes ? printDoc.html : null;
  const pages = usePageChoice(printHtmlDoc ?? '', file.pageCount);
  const [preparing, setPreparing] = useState<{ done: number; total: number } | null>(null);
  const [acting, setActing] = useState(false);
  const [sendFor, setSendReady] = useState<Uint8Array | null>(null);
  const mode = useStoredMode();
  const freePlan = useFreePlan();

  useEffect(() => () => void (printDoc && revokePrintHtml(printDoc.html)), [printDoc]);

  async function asHtml(): Promise<string | null> {
    if (printHtmlDoc) return printHtmlDoc;
    setPreparing({ done: 0, total: file.pageCount });
    const html = await pdfToPrintHtml(file.bytes, file.name, (done, total) => setPreparing({ done, total })).catch((e: unknown) => {
      say(friendlyError(e, 'Could not prepare the pages for printing.', 'this PDF'), 'error');
      return null;
    });
    setPreparing(null);
    if (html) setPrintDoc({ bytes: file.bytes, html });
    return html;
  }

  /** One action at a time: a second click while the first runs does nothing. */
  async function once(action: () => Promise<void>) {
    if (acting) return;
    setActing(true);
    await action().catch((e: unknown) => say(friendlyError(e, 'Something went wrong. Try again.'), 'error'));
    setActing(false);
  }

  const download = () =>
    once(async () => {
      if (!(await charge())) return;
      downloadBytes(file.bytes, file.name.endsWith('.pdf') ? file.name : `${file.name}.pdf`);
      say('Saved to your downloads', 'ok');
    });

  const printSeznik = () =>
    once(async () => {
      if (!(await connectFirst(say))) return;
      const html = await asHtml();
      if (!html || !(await charge())) return;
      await printDirect(pages.pick(html), file.name, 'document', say, undefined, { copies });
    });

  const printDialog = () =>
    once(async () => {
      const html = await asHtml();
      if (!html || !(await charge())) return;
      const chosen = pages.pick(html);
      addJob({ title: file.name, kind: 'document', html: chosen });
      printHtml(chosen, file.name);
    });

  const keep = () =>
    once(async () => {
      if (!(await charge())) return;
      const name = file.name.endsWith('.pdf') ? file.name : `${file.name}.pdf`;
      await saveToCloud(new File([file.bytes as BlobPart], name, { type: 'application/pdf' }));
      say('Saved to Cloud files', 'ok');
    });

  /** Send to phone needs Plus (cloud): checked before anything is counted. */
  const prepareSend = () =>
    once(async () => {
      if (!syncController().canPrintRemotely()) {
        say('Print from anywhere (send to your phone) comes with Seznik Plus. Download the PDF instead, or print it here.', 'error');
        return;
      }
      const html = await asHtml();
      if (!html || !(await charge())) return;
      setSendReady(file.bytes);
    });
  const sendReady = sendFor === file.bytes && !!printHtmlDoc;

  function openTab() {
    const url = URL.createObjectURL(new Blob([file.bytes as BlobPart], { type: 'application/pdf' }));
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 120_000);
  }

  const label =
    printer.status === 'connecting'
      ? 'Connecting…'
      : printer.status === 'printing'
        ? printer.progress && printer.progress.pages > 1
          ? `Printing ${printer.progress.page}/${printer.progress.pages}…`
          : 'Printing…'
        : 'Print on Seznik';
  const blocked = acting || charging || !!preparing;

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div className="pdf-result-head">
        <span className="ok">
          <Check size={20} />
        </span>
        <div className="grow" style={{ minWidth: 0 }}>
          <b>{title}</b>
          <div className="caption">
            {file.name} · {file.pageCount} {file.pageCount === 1 ? 'page' : 'pages'} · {sizeLabel(file.bytes.length)}
          </div>
        </div>
        {onReset ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
            Start again
          </button>
        ) : null}
      </div>
      <div className="pdf-actions">
        <button type="button" className="btn btn-primary" disabled={blocked} aria-busy={acting || charging} onClick={() => void download()}>
          <Morph when={acting || charging} on={LoaderCircle} off={Download} size={18} /> {acting || charging ? 'Preparing…' : 'Download PDF'}
        </button>
        <button type="button" className="btn btn-ghost" disabled={busy || blocked || pages.none} onClick={() => void printSeznik()} title="Straight to your Seznik printer (Chrome or Edge)">
          <Morph when={printer.status === 'connected' || busy} on={Printer} off={Bluetooth} size={18} /> {label}
        </button>
        {printer.status === 'printing' ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => cancelPrint()}>
            Stop
          </button>
        ) : null}
        <button type="button" className="btn btn-ghost" disabled={blocked || pages.none} onClick={() => void printDialog()} title="Any printer, through the browser's print dialog">
          <Printer size={18} /> Other printer
        </button>
        {freePlan ? (
          <SendToPhoneLocked newTab />
        ) : mode.mode === 'cloud' ? (
          sendReady && printHtmlDoc ? (
            <SendToPhone html={pages.html} name={file.name} disabled={pages.none} />
          ) : (
            <button type="button" className="btn btn-ghost" disabled={blocked} onClick={() => void prepareSend()} title="Print from anywhere: send it to your phone">
              <Upload size={18} /> Send to phone…
            </button>
          )
        ) : null}
        {mode.mode === 'cloud' && !freePlan ? (
          <button type="button" className="btn btn-ghost" disabled={blocked} onClick={() => void keep()} title="Keep it in your account, on every device">
            <Cloud size={18} /> Save to Cloud
          </button>
        ) : null}
        <span className="spacer" />
        <button type="button" className="btn btn-ghost btn-sm" onClick={openTab}>
          <ExternalLink size={16} /> Open
        </button>
        {extra}
        <PagePicker count={pages.count} range={pages.range} onChange={pages.setRange} />
        <PaperBar copies={copies} onCopies={setCopies} />
      </div>
      {preparing ? <Progress label="Preparing pages for printing…" done={preparing.done} total={preparing.total} /> : null}
      {note ? <div style={{ padding: '0 16px 12px' }}>{note}</div> : null}
      <div style={{ padding: '0 16px 16px' }}>
        <PdfThumbs bytes={file.bytes} />
      </div>
      {toast}
    </div>
  );
}

/** Small amber note about what a converter cannot do. */
export function Honest({ children }: { children: ReactNode }) {
  return (
    <p className="pdf-honest">
      <Sparkles size={15} />
      <span>{children}</span>
    </p>
  );
}

export function outName(original: string, suffix = '') {
  const base = original.replace(/\.[^./\\]+$/, '') || 'document';
  return `${base}${suffix}.pdf`;
}
