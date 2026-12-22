import {
  Bluetooth,
  Check,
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
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';

import type { ToolKind } from '@/lib/convert/usage';
import { SendToPhone } from '~/components/SendToPhone';
import { PageHead, useDirectPrint } from '~/components/ui';
import { addJob } from '~/lib/jobs';
import { signInHref } from '~/lib/mcp/account';
import { downloadBytes, openPdfjs, pdfToPrintHtml, renderPdfPage, revokePrintHtml, sizeLabel } from '~/lib/pdf/render';
import { cancelPrint } from '~/lib/printer';
import { printHtml } from '~/lib/print';
import { useToolUsage, type ToolAccess } from '~/lib/tools-usage';
import { NotSetUp } from '~/pages/account/authUi';

import './pdf.css';

import { LimitPanel, UsageChip } from './usage-ui';

export { LimitPanel, UsageChip, UsageMeter } from './usage-ui';

/** Signed-out (or loading) state of every PDF & Convert page. */
export function AccessGate({ access, children }: { access: ToolAccess; children: ReactNode }) {
  if (access.state === 'ready') return <>{children}</>;
  if (access.state === 'loading') {
    return (
      <div className="pdf-panel" role="status">
        <LoaderCircle className="pdf-spin" size={26} />
        <p>Checking your account…</p>
      </div>
    );
  }
  if (access.state === 'not-configured') return <NotSetUp />;
  return <SignInPanel />;
}

export function SignInPanel() {
  const next = signInHref();
  return (
    <div className="card pdf-panel">
      <span className="big-ico">
        <LogIn size={28} />
      </span>
      <h2>Sign in to use the PDF tools</h2>
      <p>A free Seznik account is all you need. Your files never leave this device: converting and editing happen right here in the browser.</p>
      <ul>
        <li>
          <Check size={17} /> 10 conversions and 5 edited PDFs a day, free
        </li>
        <li>
          <Check size={17} /> 500 a day with Seznik Plus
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
  icon = <Upload size={28} />,
  types,
  compact,
}: {
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  title: string;
  hint?: string;
  icon?: ReactNode;
  types?: string[];
  compact?: boolean;
}) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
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
      <span className="ico">{icon}</span>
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
      <span className="thumb">{thumb ? <img src={thumb} alt="" /> : (icon ?? <FileText size={20} />)}</span>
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

export function useToastLine(): [ReactNode, (m: string) => void] {
  const [text, setText] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((m: string) => {
    setText(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setText(null), 3600);
  }, []);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  return [text ? <div className="pdf-toast" role="status">{text}</div> : null, show];
}

/* ------------------------------------------------------------------ charging once per result */

/**
 * Counts one use the first time a result is saved, printed or sent; later actions on the same result are free.
 * `key` changes when a new result is made.
 */
export function useCharge(tool: ReturnType<typeof useToolUsage>, kind: ToolKind, key: string, say: (m: string) => void, count = 1) {
  const paid = useRef<string | null>(null);
  return useCallback(async () => {
    if (paid.current === key) return true;
    const r = await tool.run(kind, count);
    if (r.ok) {
      paid.current = key;
      return true;
    }
    if (r.signin) window.location.assign(signInHref());
    else if (!/today|plan|offline/i.test(r.message)) say(r.message);
    return false;
  }, [tool, kind, key, say, count]);
}

/* ------------------------------------------------------------------ page thumbnails of a PDF */

export function PdfThumbs({ bytes, max = 12, big }: { bytes: Uint8Array; max?: number; big?: boolean }) {
  const [pages, setPages] = useState<{ url: string; w: number; h: number }[]>([]);
  const [count, setCount] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];
    void (async () => {
      const pdf = await openPdfjs(bytes);
      try {
        setCount(pdf.numPages);
        for (let i = 0; i < Math.min(max, pdf.numPages) && !cancelled; i += 1) {
          const { canvas, widthPt, heightPt } = await renderPdfPage(pdf, i, { maxWidth: big ? 440 : 300 });
          const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
          if (!blob || cancelled) break;
          const url = URL.createObjectURL(blob);
          urls.push(url);
          setPages((p) => [...p, { url, w: widthPt, h: heightPt }]);
        }
      } finally {
        void pdf.loadingTask.destroy();
      }
    })();
    return () => {
      cancelled = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
      setPages([]);
    };
  }, [bytes, max, big]);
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
 * A finished PDF: page previews and the actions. `charge` runs before the first save, print or send.
 * Printing turns the pages into images on A4 (200 dpi), the same path every Seznik print takes.
 */
export function PdfResult({ file, charge, onReset, title = 'Your PDF is ready', extra, note }: { file: ResultFile; charge: () => Promise<boolean>; onReset?: () => void; title?: string; extra?: ReactNode; note?: ReactNode }) {
  const [toast, say] = useToastLine();
  const { printer, busy, printDirect } = useDirectPrint();
  const [printHtmlDoc, setPrintHtmlDoc] = useState<string | null>(null);
  const [preparing, setPreparing] = useState<{ done: number; total: number } | null>(null);

  useEffect(() => {
    setPrintHtmlDoc(null);
  }, [file.bytes]);
  useEffect(() => () => void (printHtmlDoc && revokePrintHtml(printHtmlDoc)), [printHtmlDoc]);

  async function asHtml() {
    if (printHtmlDoc) return printHtmlDoc;
    setPreparing({ done: 0, total: file.pageCount });
    try {
      const html = await pdfToPrintHtml(file.bytes, file.name, (done, total) => setPreparing({ done, total }));
      setPrintHtmlDoc(html);
      return html;
    } finally {
      setPreparing(null);
    }
  }

  async function download() {
    if (!(await charge())) return;
    downloadBytes(file.bytes, file.name.endsWith('.pdf') ? file.name : `${file.name}.pdf`);
    say('Saved to your downloads');
  }

  async function printSeznik() {
    if (!(await charge())) return;
    const html = await asHtml();
    await printDirect(html, file.name, 'document', say);
  }

  async function printDialog() {
    if (!(await charge())) return;
    const html = await asHtml();
    addJob({ title: file.name, kind: 'document', html });
    printHtml(html, file.name);
  }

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
        <button type="button" className="btn btn-primary" onClick={() => void download()}>
          <Download size={18} /> Download PDF
        </button>
        <button type="button" className="btn btn-ghost" disabled={busy || !!preparing} onClick={() => void printSeznik()} title="Straight to your Seznik printer (Chrome or Edge)">
          {printer.status === 'connected' || busy ? <Printer size={18} /> : <Bluetooth size={18} />} {label}
        </button>
        {printer.status === 'printing' ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => cancelPrint()}>
            Stop
          </button>
        ) : null}
        <button type="button" className="btn btn-ghost" disabled={!!preparing} onClick={() => void printDialog()} title="Any printer, through the browser's print dialog">
          <Printer size={18} /> Print…
        </button>
        {printHtmlDoc ? <SendToPhone html={printHtmlDoc} name={file.name} /> : <SendLater onPrepare={async () => (await charge()) && void (await asHtml())} />}
        <span className="spacer" />
        <button type="button" className="btn btn-ghost btn-sm" onClick={openTab}>
          <ExternalLink size={16} /> Open
        </button>
        {extra}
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

/** "Send to phone" needs the pages as images first; this button prepares them, then the real button shows. */
function SendLater({ onPrepare }: { onPrepare: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-ghost"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        void onPrepare().finally(() => setBusy(false));
      }}
      title="Print from anywhere: send it to your phone">
      {busy ? <LoaderCircle size={18} className="pdf-spin" /> : <Upload size={18} />} Send to phone…
    </button>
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
