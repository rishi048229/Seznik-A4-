import { Layers, Check, Download, FileDiff, FileText, Info, KeyRound, Lock, LockOpen, PanelTop, Upload, Wrench } from '~/components/icons/glyph';
import { useState } from 'react';

import { addHeaderFooter, fillTokens, flattenPdf, formatDateIndia, readDetails, repairPdf, trimToPdfHeader, writeDetails, type HeaderFooterSlots, type PdfDetails } from '@/lib/convert/pdf-pages';
import { pdfEncryption, protectPdf, unlockPdf, type EncryptionInfo } from '@/lib/convert/pdf-security';
import { pdfInfo, PdfToolError, rasterPagesToPdf } from '@/lib/convert/pdf-tools';
import { kindLabel, sniffKind } from '@/lib/convert/sniff';
import { diffReportHtml, diffTexts, type DiffStats } from '@/lib/convert/text-diff';
import { Segmented, Toggle } from '~/components/ui';
import { canvasBytes, canvasTextRaster, downloadBytes, fileBytes, htmlToPdfBytes, loadPdfjs, renderPdfPage, sizeLabel } from '~/lib/pdf/render';
import { pdfPlainText } from '~/lib/pdf/text';
import { useToolUsage } from '~/lib/tools-usage';

import { OnePdfPage, useOnePdfTool } from './one-pdf';
import { message, OnePdf, useResult, type LoadedPdf } from './PageTools';
import { DropArea, FileChip, Honest, PdfResult, Progress, ToolFrame, outName, useCharge, useToastLine, type ResultFile } from './parts';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/* ------------------------------------------------------------------ header & footer */

const SLOT_KEYS = ['left', 'center', 'right'] as const;
const TOKENS = ['{page}', '{pages}', '{date}', '{title}', '{file}'];

export function HeaderFooterTool() {
  const s = useOnePdfTool();
  const [header, setHeader] = useState<HeaderFooterSlots>({ left: '{title}', center: '', right: '{date}' });
  const [footer, setFooter] = useState<HeaderFooterSlots>({ left: '', center: 'Page {page} of {pages}', right: '' });
  const [size, setSize] = useState(9);
  const [skipFirst, setSkipFirst] = useState(false);
  const pdf = s.pdf;
  const sample = (t?: string) => (t ? fillTokens(t, { page: 1, pages: pdf?.pageCount ?? 1, date: formatDateIndia(new Date()), title: (pdf?.name ?? '').replace(/\.pdf$/i, ''), file: pdf?.name ?? '' }) : '');

  const row = (label: string, value: HeaderFooterSlots, set: (v: HeaderFooterSlots) => void) => (
    <div className="pdf-field">
      {label}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
        {SLOT_KEYS.map((k) => (
          <input key={k} type="text" aria-label={`${label} ${k}`} placeholder={k === 'center' ? 'Centre' : k[0].toUpperCase() + k.slice(1)} value={value[k] ?? ''} onChange={(e) => (set({ ...value, [k]: e.target.value }), s.setResult(null))} />
        ))}
      </div>
    </div>
  );

  return (
    <OnePdfPage
      state={s}
      title="Header & footer"
      caption="Your name, the date, the file name and page numbers at the top and bottom of every page."
      icon={<PanelTop size={17} />}
      emptyTitle="Every page labelled"
      emptyText="Good for office submissions, assignments and case files: who, when and which page, on every sheet."
      options={
        <>
          {row('Header', header, setHeader)}
          {row('Footer', footer, setFooter)}
          <div className="pdf-row">
            <span className="caption">Fill in:</span>
            {TOKENS.map((t) => (
              <code key={t} className="pdf-pick" style={{ display: 'inline-flex', alignItems: 'center' }}>
                {t}
              </code>
            ))}
          </div>
          <Segmented label="Size" value={size} options={[{ value: 8, label: 'Small' }, { value: 9, label: 'Normal' }, { value: 11, label: 'Large' }]} onChange={(v) => (setSize(v), s.setResult(null))} />
          <Toggle label="Skip the first page (cover)" checked={skipFirst} onChange={(v) => (setSkipFirst(v), s.setResult(null))} />
        </>
      }
      action={{
        label: 'Add to every page',
        busyLabel: 'Adding…',
        onClick: () =>
          void s.run('Adding header and footer…', async () => {
            if (!pdf) return null;
            const bytes = await addHeaderFooter(pdf.bytes, { header, footer, sizePt: size, skipFirst, fileName: pdf.name }, canvasTextRaster);
            return { bytes, name: outName(pdf.name, ' labelled'), pageCount: pdf.pageCount };
          }),
      }}
      resultTitle="Header and footer added"
      preview={
        pdf ? (
          <div className="card" style={{ padding: 20, display: 'grid', justifyItems: 'center' }}>
            <div style={{ width: 'min(360px, 100%)', aspectRatio: '210 / 297', background: '#fff', boxShadow: '0 2px 12px rgba(0,0,0,.15)', borderRadius: 4, padding: '14px 16px', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'auto 1fr auto', fontSize: size + 2, color: '#333', overflow: 'hidden' }}>
              {[header, null, footer].map((slot, i) =>
                slot ? (
                  <div key={i} className="pdf-hf-row">
                    <span title={sample(slot.left)}>{sample(slot.left)}</span>
                    <span title={sample(slot.center)} style={{ textAlign: 'center' }}>
                      {sample(slot.center)}
                    </span>
                    <span title={sample(slot.right)} style={{ textAlign: 'right' }}>
                      {sample(slot.right)}
                    </span>
                  </div>
                ) : (
                  <div key={i} style={{ display: 'grid', alignContent: 'center', gap: 8, padding: '20px 6px' }}>
                    {[90, 100, 80, 95, 60, 100, 85].map((w, k) => (
                      <i key={k} style={{ display: 'block', height: 6, width: `${w}%`, background: '#e7ebe9', borderRadius: 3 }} />
                    ))}
                  </div>
                )
              )}
            </div>
            <span className="caption" style={{ marginTop: 8 }}>
              Page 1 preview. Long text is shortened with “…” so the three parts never overlap.
            </span>
          </div>
        ) : null
      }
    />
  );
}

/* ------------------------------------------------------------------ details (metadata) */

const DETAIL_FIELDS: [keyof PdfDetails, string][] = [
  ['title', 'Title'],
  ['author', 'Author'],
  ['subject', 'Subject'],
  ['keywords', 'Keywords (comma separated)'],
  ['creator', 'Made with'],
  ['producer', 'PDF producer'],
];

export function MetadataTool() {
  const s = useOnePdfTool();
  const [details, setDetails] = useState<PdfDetails | null>(null);
  const [clean, setClean] = useState(false);
  const pdf = s.pdf;
  return (
    <OnePdfPage
      state={s}
      title="Edit PDF details"
      caption="Change the title, author and keywords that show in PDF viewers and search, or wipe them before sharing."
      icon={<Info size={17} />}
      emptyTitle="The file's own details"
      emptyText="A PDF carries a title and author that show in the browser tab, WhatsApp previews and document search."
      onLoaded={(p) => {
        setDetails(null);
        void readDetails(p.bytes)
          .then(setDetails)
          .catch((e: unknown) => s.say(message(e, 'Could not read the details')));
      }}
      options={
        details ? (
          <>
            {DETAIL_FIELDS.map(([k, label]) => (
              <label key={k} className="pdf-field">
                {label}
                <input type="text" value={details[k] ?? ''} onChange={(e) => (setDetails({ ...details, [k]: e.target.value }), s.setResult(null))} />
              </label>
            ))}
            {details.created ? <span className="caption">Created {new Date(details.created).toLocaleString('en-IN')}</span> : null}
            <div className="pdf-row">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => (setDetails({ title: '', author: '', subject: '', keywords: '', creator: '', producer: '' }), setClean(true), s.setResult(null))}>
                Clear everything
              </button>
            </div>
            <Toggle label="Also remove other hidden details" checked={clean} onChange={(v) => (setClean(v), s.setResult(null))} />
          </>
        ) : (
          <Progress label="Reading the details…" />
        )
      }
      action={{
        label: 'Save details',
        busyLabel: 'Saving…',
        disabled: !details,
        onClick: () =>
          void s.run('Saving…', async () => {
            if (!pdf || !details) return null;
            const bytes = await writeDetails(pdf.bytes, details, { clean });
            return { bytes, name: pdf.name, pageCount: pdf.pageCount };
          }),
      }}
      resultTitle="Details saved"
    />
  );
}

/* ------------------------------------------------------------------ flatten */

export function FlattenTool() {
  const s = useOnePdfTool();
  const pdf = s.pdf;
  return (
    <OnePdfPage
      state={s}
      title="Flatten PDF"
      caption="Turn filled forms, ticks, stamps and comments into part of the page, so they print exactly as shown and cannot be changed."
      icon={<Layers size={17} />}
      emptyTitle="Locked in place"
      emptyText="Government and bank forms filled on a computer sometimes print blank. Flattening fixes that."
      action={{
        label: 'Flatten',
        busyLabel: 'Flattening…',
        onClick: () =>
          void s.run('Flattening…', async () => {
            if (!pdf) return null;
            const out = await flattenPdf(pdf.bytes, canvasTextRaster);
            const parts = [out.fields ? `${out.fields} form ${out.fields === 1 ? 'field' : 'fields'}` : '', out.annotations ? `${out.annotations} ${out.annotations === 1 ? 'comment or stamp' : 'comments and stamps'}` : ''].filter(Boolean).join(' and ');
            return { bytes: out.bytes, name: outName(pdf.name, ' flat'), pageCount: pdf.pageCount, title: `Flattened ${parts}` };
          }),
      }}
      honest="Text stays selectable; only the form fields stop being editable. Keep the original if you need to change the answers later."
      resultTitle="Flattened"
    />
  );
}

/* ------------------------------------------------------------------ files pdf-lib refuses (repair, unlock) */

type RawPdf = { name: string; bytes: Uint8Array };

function RawPdfPick({ file, onPick, onClear, title }: { file: RawPdf | null; onPick: (f: RawPdf) => void; onClear: () => void; title: string }) {
  if (file) return <FileChip name={file.name} meta={sizeLabel(file.bytes.length)} onRemove={onClear} />;
  return <DropArea accept=".pdf,application/pdf" title={title} hint="or click to choose one" types={['PDF']} onFiles={(files) => void fileBytes(files[0]).then((bytes) => onPick({ name: files[0].name, bytes }))} />;
}

/** pdf.js is the most forgiving reader: draw every page it can (with a password if given) as a 200 dpi picture. */
async function redrawWithPdfjs(bytes: Uint8Array, password: string | undefined, title: string, onPage: (done: number, total: number) => void, dpi = 200) {
  const pdfjs = await loadPdfjs();
  const task = pdfjs.getDocument({ data: trimToPdfHeader(bytes).slice(), password });
  const doc = await task.promise;
  try {
    const pages: { jpeg: Uint8Array; widthPt: number; heightPt: number }[] = [];
    for (let i = 0; i < doc.numPages; i += 1) {
      try {
        const { canvas, widthPt, heightPt } = await renderPdfPage(doc, i, { scale: dpi / 72 });
        pages.push({ jpeg: await canvasBytes(canvas, 'image/jpeg', dpi < 200 ? 0.8 : 0.88), widthPt, heightPt });
        canvas.width = canvas.height = 0;
      } catch {
        // A page pdf.js cannot draw is left out.
      }
      onPage(i + 1, doc.numPages);
    }
    if (!pages.length) throw new Error('No pages could be drawn from this file.');
    return { bytes: await rasterPagesToPdf(pages, title), pageCount: pages.length, total: doc.numPages };
  } finally {
    void task.destroy();
  }
}

/** Repair: rebuild the structure (text kept); failing that, let pdf.js draw what it can. Never throws. */
async function repairOrRedraw(f: RawPdf, onPage: (done: number, total: number) => void): Promise<(ResultFile & { title: string; note?: string }) | { error: string }> {
  const kind = sniffKind(f.bytes);
  if (kind !== 'pdf') return { error: kind === 'empty' ? `${f.name} is empty (0 bytes). Download it again and pick the new copy.` : `${f.name} isn’t a PDF: it looks like ${kindLabel(kind)}. Repair works on PDF files.` };
  const rebuilt = await repairPdf(f.bytes).catch((e: unknown) => e);
  if (!(rebuilt instanceof Error) && rebuilt && typeof rebuilt === 'object' && 'bytes' in rebuilt) {
    const out = rebuilt as Awaited<ReturnType<typeof repairPdf>>;
    return {
      bytes: out.bytes,
      name: outName(f.name, ' repaired'),
      pageCount: out.pages,
      title: out.skipped ? `Repaired: ${out.pages} ${out.pages === 1 ? 'page' : 'pages'} recovered, ${out.skipped} missing or damaged` : 'Repaired',
      note: out.skipped ? 'The file was cut short or damaged: the pages that survived were rebuilt. Text, links and forms on them are kept.' : 'Rebuilt with a fresh structure. Text, links and forms are kept.',
    };
  }
  if (rebuilt instanceof PdfToolError && rebuilt.code === 'encrypted') return { error: rebuilt.message };
  // Second try: let pdf.js draw what it can.
  const drawn = await redrawWithPdfjs(f.bytes, undefined, f.name.replace(/\.pdf$/i, ''), onPage).catch(() => null);
  if (!drawn) return { error: `${f.name} is too damaged to recover: none of its pages could be read. If it was a download, download it again.` };
  return {
    bytes: drawn.bytes,
    name: outName(f.name, ' repaired'),
    pageCount: drawn.pageCount,
    title: drawn.pageCount < drawn.total ? `Recovered ${drawn.pageCount} of ${drawn.total} pages` : 'Recovered every page',
    note: 'The file was too damaged to rebuild, so the readable pages were redrawn as pictures (text cannot be selected).',
  };
}

function useRawTool() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [file, setFileState] = useState<RawPdf | null>(null);
  const [result, setResult] = useResult<ResultFile & { title: string; note?: string }>();
  const [working, setWorking] = useState<{ label: string; done?: number; total?: number } | null>(null);
  const charge = useCharge(tool, 'convert', result?.id ?? '', say);
  const setFile = (f: RawPdf | null) => {
    setFileState(f);
    setResult(null);
  };
  return { tool, toast, say, file, setFile, result, setResult, working, setWorking, charge };
}

export function RepairTool() {
  const t = useRawTool();
  async function repair() {
    if (!t.file) return;
    const f = t.file;
    t.setWorking({ label: 'Rebuilding the file…' });
    const out = await repairOrRedraw(f, (done, total) => t.setWorking({ label: 'Redrawing the pages that can be read…', done, total }));
    t.setWorking(null);
    if ('error' in out) t.say(out.error);
    else t.setResult(out);
  }
  return (
    <ToolFrame title="Repair PDF" caption="Fix PDFs that will not open, show blank pages or fail to print." kind="convert" tool={t.tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          <RawPdfPick file={t.file} onPick={t.setFile} onClear={() => t.setFile(null)} title="Drop the broken PDF here" />
          {t.file ? (
            <button type="button" className="btn btn-primary pdf-convert-btn" disabled={!!t.working} onClick={() => void repair()}>
              <Wrench size={19} /> {t.working ? 'Repairing…' : 'Repair'}
            </button>
          ) : null}
          {t.working ? <Progress label={t.working.label} done={t.working.done} total={t.working.total} /> : null}
          <Honest>First the file is rebuilt from every object that can still be read. If that fails, the pages that can be drawn are saved as pictures.</Honest>
        </div>
        <div className="pdf-main">
          {t.result ? (
            <PdfResult file={t.result.value} charge={t.charge} onReset={() => t.setResult(null)} title={t.result.value.title} note={t.result.value.note ? <Honest>{t.result.value.note}</Honest> : undefined} />
          ) : (
            <div className="card pdf-panel">
              <StoryBox className="big-ico">
                <Wrench size={28} />
              </StoryBox>
              <h2>Broken downloads, fixed</h2>
              <p>Half-downloaded e-mail attachments, files that crash the printer, PDFs with a damaged index: most open again after a repair.</p>
            </div>
          )}
        </div>
      </div>
      {t.toast}
    </ToolFrame>
  );
}

/* ------------------------------------------------------------------ unlock */

/**
 * Unlock: decrypt (text kept). Only encryption this browser cannot remove falls back to copying the pages as
 * pictures (150 dpi), and the result says so before anything is saved or counted. Never throws.
 */
async function unlockOrRedraw(f: RawPdf, password: string, onPage: (done: number, total: number) => void): Promise<(ResultFile & { title: string; note?: string }) | { error: string }> {
  const bytes = await unlockPdf(f.bytes, password).catch((e: unknown) => e);
  if (bytes instanceof Uint8Array) {
    const count = await pdfInfo(bytes).then(
      (i) => i.pageCount,
      () => 0
    );
    return { bytes, name: outName(f.name, ' unlocked'), pageCount: count, title: 'Password removed', note: 'Text, links and forms are kept, exactly as they were.' };
  }
  if (!(bytes instanceof PdfToolError && bytes.code === 'range')) return { error: message(bytes, 'Could not remove the password.') };
  const drawn = await redrawWithPdfjs(f.bytes, password, f.name.replace(/\.pdf$/i, ''), onPage, 150).catch((e2: unknown) => e2);
  if (drawn instanceof Error || !drawn || typeof drawn !== 'object') {
    const text = drawn instanceof Error ? `${drawn.name} ${drawn.message}` : '';
    return { error: /password/i.test(text) ? 'That password is not right. Check capital letters and try again.' : message(drawn, 'Could not open this PDF.') };
  }
  const out = drawn as Awaited<ReturnType<typeof redrawWithPdfjs>>;
  return {
    bytes: out.bytes,
    name: outName(f.name, ' unlocked'),
    pageCount: out.pageCount,
    title: 'Password removed (as pictures)',
    note: 'This PDF’s encryption cannot be removed in this browser, so its pages were copied as pictures: they print the same, but text cannot be selected or searched. Nothing is counted until you save or print.',
  };
}

export function UnlockTool() {
  const t = useRawTool();
  const [info, setInfo] = useState<EncryptionInfo | null>(null);
  const [password, setPassword] = useState('');
  /** Opens for anyone, but is locked against changes (an owner password): nothing to type. */
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function pick(f: RawPdf | null) {
    t.setFile(f);
    setInfo(null);
    setError(null);
    setPassword('');
    setOpen(false);
    if (f) {
      void pdfEncryption(f.bytes)
        .then(async (found) => {
          if (found.encrypted) {
            setOpen(
              await unlockPdf(f.bytes, '').then(
                () => true,
                () => false
              )
            );
          }
          setInfo(found);
        })
        .catch((e: unknown) => setError(message(e, 'This file could not be read.')));
    }
  }

  async function unlock() {
    if (!t.file) return;
    const f = t.file;
    setError(null);
    t.setWorking({ label: 'Removing the password…' });
    const out = await unlockOrRedraw(f, password, (done, total) => t.setWorking({ label: 'Copying the pages as pictures…', done, total }));
    t.setWorking(null);
    if ('error' in out) setError(out.error);
    else t.setResult(out);
  }

  return (
    <ToolFrame title="Unlock PDF" caption="Remove the password from a PDF you are allowed to open: bank statements, Aadhaar, salary slips." kind="convert" tool={t.tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          <RawPdfPick file={t.file} onPick={pick} onClear={() => pick(null)} title="Drop the locked PDF here" />
          {t.file && info ? (
            info.encrypted ? (
              <div className="card pdf-card">
                <h3>
                  <KeyRound size={17} /> Password ({info.algorithm})
                </h3>
                {open ? <p className="caption">This PDF opens without a password, but it is locked against changes. No password is needed to remove the lock. Do this only with files you have the right to change.</p> : null}
                {open ? null : <label className="pdf-field">
                  The PDF’s password
                  <input
                    type="password"
                    className="pdf-input"
                    value={password}
                    autoComplete="off"
                    onChange={(e) => (setPassword(e.target.value), setError(null))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && password) void unlock();
                    }}
                  />
                </label>}
                {open ? null : <span className="caption">Bank statements often use your date of birth (DDMMYYYY) or the first letters of your name with it.</span>}
                {error ? <div className="notice">{error}</div> : null}
                <button type="button" className="btn btn-primary pdf-convert-btn" disabled={(!password && !open) || !!t.working} onClick={() => void unlock()}>
                  <LockOpen size={19} /> {t.working ? 'Unlocking…' : 'Unlock'}
                </button>
              </div>
            ) : (
              <div className="notice">This PDF has no password. It opens and prints as it is.</div>
            )
          ) : null}
          {error && !info ? <div className="notice">{error}</div> : null}
          {t.working ? <Progress label={t.working.label} done={t.working.done} total={t.working.total} /> : null}
          <Honest>You need the password: this removes it, it does not guess it. Everything happens in this browser.</Honest>
        </div>
        <div className="pdf-main">
          {t.result ? (
            <PdfResult file={t.result.value} charge={t.charge} onReset={() => t.setResult(null)} title={t.result.value.title} note={t.result.value.note ? <Honest>{t.result.value.note}</Honest> : undefined} />
          ) : (
            <div className="card pdf-panel">
              <StoryBox className="big-ico">
                <LockOpen size={28} />
              </StoryBox>
              <h2>Type it once, not every time</h2>
              <p>Save a copy without the password so it opens straight away and prints on your Seznik printer.</p>
            </div>
          )}
        </div>
      </div>
      {t.toast}
    </ToolFrame>
  );
}

/* ------------------------------------------------------------------ protect */

export function ProtectTool() {
  const s = useOnePdfTool();
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [allowPrint, setAllowPrint] = useState(true);
  const [allowCopy, setAllowCopy] = useState(true);
  const pdf = s.pdf;
  const mismatch = !!again && password !== again;
  const result = s.result?.value;

  return (
    <OnePdfPage
      state={s}
      title="Protect PDF"
      caption="Add a password that must be typed to open the file. Share it separately, never in the same message."
      icon={<Lock size={17} />}
      emptyTitle="For your eyes only"
      emptyText="Salary slips, ID copies and bank papers sent over WhatsApp or e-mail can only be opened with the password."
      options={
        <>
          <label className="pdf-field">
            Password
            <input type="password" className="pdf-input" autoComplete="new-password" value={password} onChange={(e) => (setPassword(e.target.value), s.setResult(null))} />
          </label>
          <label className="pdf-field">
            Type it again
            <input type="password" className="pdf-input" autoComplete="new-password" value={again} onChange={(e) => (setAgain(e.target.value), s.setResult(null))} />
          </label>
          {mismatch ? <div className="notice">The two passwords are different.</div> : null}
          {password && password.length < 6 ? <span className="caption">Use at least 6 characters; longer is safer.</span> : null}
          <Toggle label="Allow printing" checked={allowPrint} onChange={(v) => (setAllowPrint(v), s.setResult(null))} />
          <Toggle label="Allow copying text" checked={allowCopy} onChange={(v) => (setAllowCopy(v), s.setResult(null))} />
        </>
      }
      action={{
        label: 'Protect with password',
        busyLabel: 'Locking…',
        disabled: !password || password !== again,
        onClick: () =>
          void s.run('Locking…', async () => {
            if (!pdf) return null;
            const bytes = await protectPdf(pdf.bytes, { password, allowPrinting: allowPrint, allowCopying: allowCopy });
            return { bytes, name: outName(pdf.name, ' protected'), pageCount: pdf.pageCount };
          }),
      }}
      honest="Uses the standard 128-bit PDF password that every reader understands. Seznik never sees the password or the file. If you forget it, the file cannot be opened, so keep the original."
      resultTitle="Protected"
      result={result ? <LockedResult file={result} charge={s.charge} onReset={() => s.setResult(null)} /> : undefined}
    />
  );
}

/** A password-protected file cannot be previewed or printed here: download only. */
function LockedResult({ file, charge, onReset }: { file: ResultFile; charge: () => Promise<boolean>; onReset: () => void }) {
  const [toast, say] = useToastLine();
  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div className="pdf-result-head">
        <span className="ok">
          <Check size={20} />
        </span>
        <div className="grow" style={{ minWidth: 0 }}>
          <b>Protected with your password</b>
          <div className="caption">
            {file.name} · {file.pageCount} {file.pageCount === 1 ? 'page' : 'pages'} · {sizeLabel(file.bytes.length)}
          </div>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
          Start again
        </button>
      </div>
      <div className="pdf-actions">
        <button type="button" className="btn btn-primary" onClick={() => void charge().then((ok) => ok && (downloadBytes(file.bytes, file.name), say('Saved to your downloads')))}>
          <Download size={18} /> Download PDF
        </button>
      </div>
      <div className="card pdf-panel" style={{ boxShadow: 'none' }}>
        <StoryBox className="big-ico">
          <Lock size={28} />
        </StoryBox>
        <p>To print, use the original file; printing asks for the password every time otherwise.</p>
      </div>
      {toast}
    </div>
  );
}

/* ------------------------------------------------------------------ compare */

/** The report of what changed between two PDFs, as a PDF with real text. */
async function compareReport(a: LoadedPdf, b: LoadedPdf, progress: (label: string, done?: number, total?: number) => void) {
  const [ta, tb] = await Promise.all([pdfPlainText(a.bytes), pdfPlainText(b.bytes)]);
  if (!ta.join('').trim() && !tb.join('').trim()) throw new Error('Neither PDF has text to compare (they look like scans). Run OCR PDF on them first.');
  progress('Finding the changes…');
  const { ops, stats } = diffTexts(ta, tb);
  const html = diffReportHtml(ops, stats, { before: a.name, after: b.name });
  const pdf = await htmlToPdfBytes(html, (done, total) => progress('Making the report…', done, total), 'Comparison');
  return { ...pdf, stats };
}

export function CompareTool() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [a, setA] = useState<LoadedPdf | null>(null);
  const [b, setB] = useState<LoadedPdf | null>(null);
  const [working, setWorking] = useState<{ label: string; done?: number; total?: number } | null>(null);
  const [result, setResult] = useResult<ResultFile & { stats: DiffStats }>();
  const charge = useCharge(tool, 'convert', result?.id ?? '', say);

  async function compare() {
    if (!a || !b) return;
    setWorking({ label: 'Reading both files…' });
    const out = await compareReport(a, b, (label, done, total) => setWorking({ label, done, total })).catch((e: unknown) => {
      say(message(e, 'Could not compare these files'), 'error');
      return null;
    });
    setWorking(null);
    if (out) setResult({ bytes: out.bytes, name: outName(b.name, ' changes'), pageCount: out.pageCount, stats: out.stats });
  }

  const stats = result?.value.stats;
  return (
    <ToolFrame title="Compare PDFs" caption="Two versions of a document side by side: what was added, what was removed." kind="convert" tool={tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          <b>Before (older version)</b>
          <OnePdf loaded={a} onLoad={(p) => (setA(p), setResult(null))} onClear={() => (setA(null), setResult(null))} title="Drop the older PDF" />
          <b>After (newer version)</b>
          <OnePdf loaded={b} onLoad={(p) => (setB(p), setResult(null))} onClear={() => (setB(null), setResult(null))} title="Drop the newer PDF" />
          {a && b ? (
            <button type="button" className="btn btn-primary pdf-convert-btn" disabled={!!working} onClick={() => void compare()}>
              <FileDiff size={19} /> {working ? 'Comparing…' : 'Compare'}
            </button>
          ) : null}
          {working ? <Progress label={working.label} done={working.done} total={working.total} /> : null}
          <Honest>Compares the words, not the look: changed spacing, fonts or pictures are not reported. Scanned PDFs need OCR first.</Honest>
        </div>
        <div className="pdf-main">
          {result && stats ? (
            <>
              <div className="pdf-stats" style={{ justifyContent: 'flex-start' }}>
                <div className="plus">
                  <b>+{stats.added.toLocaleString('en-IN')}</b> words added
                </div>
                <div>
                  <b>−{stats.removed.toLocaleString('en-IN')}</b> removed
                </div>
                <div>
                  <b>{stats.same.toLocaleString('en-IN')}</b> unchanged
                </div>
              </div>
              <PdfResult file={result.value} charge={charge} onReset={() => setResult(null)} title={stats.added + stats.removed ? 'Changes marked' : 'No differences in the text'} />
            </>
          ) : (
            <div className="card pdf-panel">
              <StoryBox className="big-ico">
                <Upload size={28} />
              </StoryBox>
              <h2>Spot every change</h2>
              <p>Rent agreements, quotations and contracts: see exactly which words changed between the draft and the final copy.</p>
            </div>
          )}
        </div>
      </div>
      {toast}
    </ToolFrame>
  );
}
