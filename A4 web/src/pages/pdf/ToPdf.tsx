import { Bluetooth, ClipboardPaste, Download, FileText, LoaderCircle, Printer, RefreshCw, Type, Upload } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { baseName, htmlToPrintHtml, textToHtml, type DocMargin, type DocOptions } from '@/lib/convert/doc-html';
import { docxToHtml, isLegacyDoc, markdownToHtml, readSheetBook, sheetsToHtml, suggestSheetLayout, type SheetBook } from '@/lib/convert/documents';
import { toolById, type ConvertToolId } from '@/lib/convert/tools';
import { A4Preview } from '~/components/A4Preview';
import { SendToPhone } from '~/components/SendToPhone';
import { Segmented, Toggle, useDirectPrint } from '~/components/ui';
import { addJob } from '~/lib/jobs';
import { downloadBytes, htmlToPdfBytes, sizeLabel } from '~/lib/pdf/render';
import { printHtml } from '~/lib/print';
import { cancelPrint } from '~/lib/printer';
import { useToolUsage } from '~/lib/tools-usage';

import { DropArea, FileChip, Honest, Progress, ToolFrame, outName, useCharge, useToastLine } from './parts';

type DocTool = 'word' | 'markdown' | 'text' | 'sheet' | 'html';

const COPY: Record<DocTool, { title: string; caption: string; types: string[]; paste?: string; honest?: string }> = {
  word: {
    title: 'Word to PDF',
    caption: 'Letters, affidavits, applications and notes from Word (.docx) on clean A4 pages.',
    types: ['DOCX'],
    honest:
      'Word layouts are approximated: headings, lists, tables, bold and italic, links and pictures come across, but page size, columns, text boxes, headers and footers, and exact fonts and spacing do not. For a copy that matches Word exactly, use File → Save as PDF in Word.',
  },
  markdown: { title: 'Markdown to PDF', caption: 'Notes with headings, lists, tables, quotes and code, typeset for A4.', types: ['MD', 'MARKDOWN', 'TXT'], paste: 'Paste or type Markdown…' },
  text: { title: 'Text to PDF', caption: 'Plain text files, logs or anything you paste, line by line on A4.', types: ['TXT', 'LOG'], paste: 'Paste or type text…' },
  sheet: { title: 'Excel / CSV to PDF', caption: 'Each sheet as a tidy table that fits across the page. Wide sheets turn sideways.', types: ['XLSX', 'XLS', 'CSV', 'ODS'], honest: 'Values are printed as the sheet shows them. Charts, pictures, merged-cell layouts and cell colours are not copied.' },
  html: { title: 'HTML to PDF', caption: 'An HTML file or pasted HTML, printed on A4. Scripts are removed.', types: ['HTML', 'HTM'], paste: 'Paste HTML…', honest: 'Pictures that point to the internet need a connection. Pages built by scripts show only what is in the file.' },
};

type Source = { kind: 'file'; file: File; bytes: Uint8Array; text?: string } | { kind: 'paste'; text: string };

/** /pdf/word, /pdf/markdown, /pdf/text, /pdf/sheet, /pdf/html */
export function ToPdf({ tool: id }: { tool: DocTool }) {
  const info = toolById(id)!;
  const copy = COPY[id];
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [source, setSource] = useState<Source | null>(null);
  const [paste, setPaste] = useState('');
  const [pasteMode, setPasteMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const [working, setWorking] = useState(false);
  const [book, setBook] = useState<SheetBook | null>(null);
  const [sheets, setSheets] = useState<string[]>([]);

  // Options
  const [margin, setMargin] = useState<DocMargin>('normal');
  const [fontPt, setFontPt] = useState(id === 'sheet' ? 0 : 11);
  const [font, setFont] = useState<'sans' | 'serif'>(id === 'word' ? 'serif' : 'sans');
  const [mono, setMono] = useState(false);
  const [landscape, setLandscape] = useState<boolean | null>(null);
  const [header, setHeader] = useState(true);
  const [grid, setGrid] = useState(true);

  const name = source?.kind === 'file' ? source.file.name : id === 'markdown' ? 'Notes.md' : id === 'html' ? 'Page.html' : 'Text.txt';
  const resultKey = `${name}|${html?.length ?? 0}|${margin}|${fontPt}|${font}|${mono}|${landscape}|${header}|${grid}|${sheets.join(',')}`;
  const charge = useCharge(tool, 'convert', resultKey, say);

  async function pick(files: File[]) {
    const file = files[0];
    setError(null);
    if (id === 'word' && isLegacyDoc(file.name)) {
      setError(`${file.name} is an old Word 97–2003 file (.doc). Open it in Word or Google Docs and save it as .docx, then pick it again.`);
      return;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const textual = id === 'markdown' || id === 'text' || id === 'html' || /\.csv$/i.test(file.name);
    const text = textual ? new TextDecoder('utf-8').decode(bytes) : undefined;
    setBook(null);
    setSheets([]);
    setLandscape(null);
    setSource({ kind: 'file', file, bytes, text });
  }

  // Spreadsheets: read the workbook once, then lay it out with the options.
  useEffect(() => {
    if (id !== 'sheet' || !source || source.kind !== 'file') return;
    let cancelled = false;
    setWorking(true);
    readSheetBook(source.text !== undefined ? { text: source.text } : { bytes: source.bytes })
      .then((b) => {
        if (cancelled) return;
        setBook(b);
        setSheets(b.names);
      })
      .catch(() => !cancelled && setError(`${source.file.name} could not be read as a spreadsheet.`))
      .finally(() => !cancelled && setWorking(false));
    return () => {
      cancelled = true;
    };
  }, [id, source]);

  const options: DocOptions = useMemo(() => ({ margin, fontPt: fontPt || undefined, font }), [margin, fontPt, font]);

  useEffect(() => {
    if (!source) {
      setHtml(null);
      return;
    }
    let cancelled = false;
    const run = async () => {
      const text = source.kind === 'paste' ? source.text : (source.text ?? '');
      if (id === 'markdown') return { html: await markdownToHtml(text, options), notes: [] };
      if (id === 'text') return { html: textToHtml(text, { ...options, mono, title: source.kind === 'file' ? source.file.name : undefined }), notes: [] };
      if (id === 'html') return { html: htmlToPrintHtml(text, options), notes: [] };
      if (id === 'word' && source.kind === 'file') {
        const r = await docxToHtml(source.bytes, options);
        return { html: r.html, notes: r.messages.length ? ['Some Word styles were simplified.'] : [] };
      }
      if (id === 'sheet' && book) {
        const r = sheetsToHtml(book, { ...options, fontPt: fontPt || undefined, landscape: landscape ?? undefined, sheets, header, gridlines: grid });
        return { html: r.html, notes: r.rows > 2000 ? ['This is a long sheet: it may take a while to print.'] : [] };
      }
      return null;
    };
    setWorking(true);
    run()
      .then((r) => {
        if (cancelled || !r) return;
        setHtml(r.html);
        setNotes(r.notes);
        setError(null);
      })
      .catch((e) => !cancelled && setError(e instanceof Error && e.message ? `Could not convert this file: ${e.message}` : 'Could not convert this file.'))
      .finally(() => !cancelled && setWorking(false));
    return () => {
      cancelled = true;
    };
  }, [id, source, options, mono, book, sheets, landscape, header, grid, fontPt]);

  const autoLandscape = useMemo(() => (book ? suggestSheetLayout(sheets.flatMap((s) => book.read(s))).landscape : false), [book, sheets]);

  function reset() {
    setSource(null);
    setHtml(null);
    setError(null);
    setPaste('');
    setBook(null);
  }

  return (
    <ToolFrame title={copy.title} caption={copy.caption} kind="convert" tool={tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          {!source ? (
            <>
              {pasteMode && copy.paste ? (
                <div className="card pdf-card">
                  <label className="pdf-field">
                    <span>{copy.paste}</span>
                    <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={12} autoFocus spellCheck={id !== 'html'} />
                  </label>
                  <div className="pdf-row">
                    <button type="button" className="btn btn-primary" disabled={!paste.trim()} onClick={() => setSource({ kind: 'paste', text: paste })}>
                      <FileText size={17} /> Make the pages
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => setPasteMode(false)}>
                      Pick a file instead
                    </button>
                  </div>
                </div>
              ) : (
                <DropArea accept={info.accept} onFiles={(f) => void pick(f)} title={`Drop your ${copy.types[0]} file here`} hint="or click to choose one" types={copy.types} icon={<Upload size={28} />} />
              )}
              {copy.paste && !pasteMode ? (
                <button type="button" className="btn btn-ghost" onClick={() => setPasteMode(true)}>
                  <ClipboardPaste size={17} /> Paste text instead
                </button>
              ) : null}
            </>
          ) : (
            <div className="pdf-files">
              <FileChip
                name={source.kind === 'file' ? source.file.name : 'Pasted text'}
                meta={source.kind === 'file' ? sizeLabel(source.file.size) : `${source.text.length.toLocaleString()} characters`}
                icon={<FileText size={20} />}
                onRemove={reset}
              />
              {source.kind === 'paste' ? (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSource(null)}>
                  Edit the text
                </button>
              ) : null}
            </div>
          )}

          {error ? (
            <div className="notice" role="alert">
              {error}
            </div>
          ) : null}

          {source ? (
            <div className="card pdf-card">
              <h3>Page</h3>
              <Segmented label="Margins" value={margin} options={[{ value: 'narrow' as DocMargin, label: 'Narrow' }, { value: 'normal' as DocMargin, label: 'Normal' }, { value: 'wide' as DocMargin, label: 'Wide' }]} onChange={setMargin} />
              {id === 'sheet' ? (
                <Segmented label="Text size" value={fontPt} options={[{ value: 0, label: 'Auto' }, { value: 8, label: 'Small' }, { value: 10, label: 'Normal' }, { value: 12, label: 'Large' }]} onChange={setFontPt} />
              ) : (
                <Segmented label="Text size" value={fontPt} options={[{ value: 10, label: 'Small' }, { value: 11, label: 'Normal' }, { value: 13, label: 'Large' }, { value: 15, label: 'Bigger' }]} onChange={setFontPt} />
              )}
              {id !== 'sheet' && id !== 'html' ? (
                <Segmented label="Font" value={font} options={[{ value: 'sans' as const, label: 'Clean' }, { value: 'serif' as const, label: 'Classic' }]} onChange={setFont} />
              ) : null}
              {id === 'text' ? <Toggle label="Typewriter font (keeps columns lined up)" checked={mono} onChange={setMono} /> : null}
              {id === 'sheet' ? (
                <>
                  <Toggle label={`Sideways page${landscape === null ? ` (auto: ${autoLandscape ? 'on' : 'off'})` : ''}`} checked={landscape ?? autoLandscape} onChange={setLandscape} />
                  <Toggle label="First row is the header (repeats on every page)" checked={header} onChange={setHeader} />
                  <Toggle label="Grid lines" checked={grid} onChange={setGrid} />
                  {book && book.names.length > 1 ? (
                    <div className="pdf-field">
                      <span>Sheets</span>
                      <div className="pdf-row">
                        {book.names.map((n) => (
                          <button
                            key={n}
                            type="button"
                            className={`btn btn-sm ${sheets.includes(n) ? 'btn-primary' : 'btn-ghost'}`}
                            onClick={() => setSheets((s) => (s.includes(n) ? (s.length > 1 ? s.filter((x) => x !== n) : s) : book.names.filter((x) => x === n || s.includes(x))))}>
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </>
              ) : null}
            </div>
          ) : null}

          {copy.honest ? <Honest>{copy.honest}</Honest> : null}
          {notes.map((n) => (
            <Honest key={n}>{n}</Honest>
          ))}
        </div>

        <div className="pdf-main">
          {html ? (
            <>
              <HtmlActions html={html} name={baseName(name)} charge={charge} say={say} onReset={reset} />
              <div className="card pdf-preview-a4">
                <A4Preview html={withScreenMargins(html)} maxHeight={1200} />
              </div>
            </>
          ) : working ? (
            <Progress label="Converting…" />
          ) : (
            <div className="card pdf-panel">
              <span className="big-ico">
                <Type size={28} />
              </span>
              <h2>Your A4 pages show here</h2>
              <p>Pick a file and you will see every page before you save or print. Nothing is uploaded.</p>
            </div>
          )}
        </div>
      </div>
      {toast}
    </ToolFrame>
  );
}

/** Save / print a converted document. The first action counts one conversion. */
function HtmlActions({ html, name, charge, say, onReset }: { html: string; name: string; charge: () => Promise<boolean>; say: (m: string) => void; onReset: () => void }) {
  const { printer, busy, printDirect } = useDirectPrint();
  const [making, setMaking] = useState<{ done: number; total: number } | null>(null);
  const [sendReady, setSendReady] = useState(false);

  useEffect(() => setSendReady(false), [html]);

  async function download() {
    if (!(await charge())) return;
    setMaking({ done: 0, total: 1 });
    try {
      const pdf = await htmlToPdfBytes(html, (done, total) => setMaking({ done, total }), name);
      downloadBytes(pdf.bytes, outName(name));
      say(`Saved ${pdf.pageCount} ${pdf.pageCount === 1 ? 'page' : 'pages'} to your downloads`);
    } catch (e) {
      say(e instanceof Error ? e.message : 'Could not make the PDF');
    } finally {
      setMaking(null);
    }
  }

  async function sharp() {
    if (!(await charge())) return;
    addJob({ title: name, kind: 'document', html });
    printHtml(html, name);
    say('Choose “Save as PDF” as the printer for a PDF with selectable text');
  }

  async function seznik() {
    if (!(await charge())) return;
    await printDirect(html, name, 'document', say);
  }

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div className="pdf-actions" style={{ borderTop: 0 }}>
        <button type="button" className="btn btn-primary" disabled={!!making} onClick={() => void download()}>
          {making ? <LoaderCircle size={18} className="pdf-spin" /> : <Download size={18} />} Download PDF
        </button>
        <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void seznik()}>
          {printer.status === 'connected' || busy ? <Printer size={18} /> : <Bluetooth size={18} />}{' '}
          {printer.status === 'printing' ? `Printing${printer.progress ? ` ${printer.progress.page}/${printer.progress.pages}` : ''}…` : printer.status === 'connecting' ? 'Connecting…' : 'Print on Seznik'}
        </button>
        {printer.status === 'printing' ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => cancelPrint()}>
            Stop
          </button>
        ) : null}
        <button type="button" className="btn btn-ghost" onClick={() => void sharp()} title="The print dialog: pick Save as PDF for selectable text, or any printer">
          <Printer size={18} /> Print / sharp PDF…
        </button>
        {sendReady ? (
          <SendToPhone html={html} name={name} />
        ) : (
          <button type="button" className="btn btn-ghost" onClick={() => void charge().then((ok) => ok && setSendReady(true))}>
            <Upload size={18} /> Send to phone…
          </button>
        )}
        <span className="spacer" />
        <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
          <RefreshCw size={15} /> New file
        </button>
      </div>
      {making ? <Progress label="Making your PDF…" done={making.done} total={making.total} /> : null}
      <p className="caption" style={{ padding: '0 16px 12px' }}>
        Download PDF saves the pages exactly as shown (as pictures, 300 dpi). For a PDF with selectable text, use Print / sharp PDF and choose “Save as PDF”.
      </p>
    </div>
  );
}

export const DOC_TOOLS: ConvertToolId[] = ['word', 'markdown', 'text', 'sheet', 'html'];

/**
 * The preview frame is a screen, where @page margins do not apply; pad the body by the same margins so the
 * preview shows the text where it will print. Only the preview gets this: printing and the PDF use @page.
 */
function withScreenMargins(html: string) {
  const m = /@page\s*\{[^}]*margin:\s*([\d.]+)mm/i.exec(html);
  const mm = m ? Number(m[1]) : 10;
  return html.replace('</head>', `<style>@media screen { body { box-sizing: border-box; padding: ${mm}mm !important; } }</style></head>`);
}
