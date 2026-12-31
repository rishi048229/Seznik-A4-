import { Morph, Bluetooth, ClipboardPaste, Download, FileText, LoaderCircle, Printer, RefreshCw, Type, Upload } from '~/components/icons/glyph';
import { useEffect, useMemo, useState } from 'react';

import { baseName, decodeText, htmlToPrintHtml, textToHtml, type DocMargin, type DocOptions } from '@/lib/convert/doc-html';
import { docxToHtml, isLegacyDoc, markdownToHtml, readSheetBook, sheetBookLandscape, sheetsToHtml, type SheetBook } from '@/lib/convert/documents';
import { expectKind, friendlyError, garbageRatio, type SniffedKind } from '@/lib/convert/sniff';
import { toolById, type ConvertToolId } from '@/lib/convert/tools';
import { A4Preview } from '~/components/A4Preview';
import { PaperBar } from '~/components/PaperSetup';
import { SendToPhone, SendToPhoneLocked } from '~/components/SendToPhone';
import { Segmented, Toggle, useDirectPrint } from '~/components/ui';
import { addJob } from '~/lib/jobs';
import { downloadBytes, htmlToPdfBytes, sizeLabel } from '~/lib/pdf/render';
import { printHtml } from '~/lib/print';
import { cancelPrint } from '~/lib/printer';
import { syncController } from '~/lib/sync/manager';
import { useFreePlan, useStoredMode } from '~/lib/sync/status';
import { useChargeStatus, useToolUsage } from '~/lib/tools-usage';

import { DropArea, FileChip, Honest, Progress, ToolFrame, connectFirst, outName, useCharge, useToastLine, type Say } from './parts';
import { StoryBox } from '~/components/icons/story/StoryIcon';

type DocTool = 'word' | 'markdown' | 'text' | 'sheet' | 'html' | 'odt' | 'rtf' | 'epub' | 'svg';

const COPY: Record<DocTool, { title: string; caption: string; types: string[]; paste?: string; honest?: string }> = {
  word: {
    title: 'Word to PDF',
    caption: 'Letters, affidavits, applications and notes from Word (.docx) on clean A4 pages.',
    types: ['DOCX'],
    honest:
      'Pictures, text boxes, tables, headers and footers keep their place. Lines can break a little differently when a font is not on this computer, and text in columns prints as one column. For an exact copy, use File → Save as PDF in Word.',
  },
  markdown: { title: 'Markdown to PDF', caption: 'Notes with headings, lists, tables, quotes and code, typeset for A4.', types: ['MD', 'MARKDOWN', 'TXT'], paste: 'Paste or type Markdown…' },
  text: { title: 'Text to PDF', caption: 'Plain text files, logs or anything you paste, line by line on A4.', types: ['TXT', 'LOG'], paste: 'Paste or type text…' },
  sheet: { title: 'Excel / CSV to PDF', caption: 'Your sheets as they look in Excel, fitted to A4. Wide sheets turn sideways.', types: ['XLSX', 'XLS', 'CSV', 'ODS'], honest: 'Excel files (.xlsx) keep their colours, borders, merged cells and pictures. Charts are redrawn in a simpler form. Printed headers and footers are left out.' },
  odt: { title: 'ODT to PDF', caption: 'LibreOffice and OpenOffice documents (.odt) on clean A4 pages.', types: ['ODT'], honest: 'Pictures, frames, tables, headers and footers keep their place. Lines can break a little differently when a font is not on this computer, and text in columns prints as one column.' },
  rtf: { title: 'RTF to PDF', caption: 'Rich Text files from WordPad, old office software and court or bank systems.', types: ['RTF'], honest: 'Pictures, tables, lists, headers and footers keep their place. Lines can break a little differently when a font is not on this computer, and text in columns prints as one column.' },
  epub: { title: 'EPUB to PDF', caption: 'E-books and study material (.epub) as printable A4 pages, chapter by chapter.', types: ['EPUB'], honest: 'Works for e-books without copy protection (DRM). Long books make many pages; check the page count before printing.' },
  svg: { title: 'SVG to PDF', caption: 'Logos, diagrams and drawings centred on an A4 page.', types: ['SVG'], honest: 'Download PDF saves the drawing as a sharp picture. For lines that stay sharp at any zoom, use Other printer and choose Save as PDF.' },
  html: { title: 'HTML to PDF', caption: 'An HTML file or pasted HTML, printed on A4. Scripts are removed.', types: ['HTML', 'HTM'], paste: 'Paste HTML…', honest: 'Pictures that point to the internet need a connection. Pages built by scripts show only what is in the file.' },
};

/** Files that carry their own margins, fonts and sizes: those are kept unless the person picks others. */
const OWN_LAYOUT: ReadonlySet<DocTool> = new Set<DocTool>(['word', 'odt', 'rtf', 'sheet']);

type Source = { n: number; kind: 'file'; file: File; bytes: Uint8Array; text?: string } | { n: number; kind: 'paste'; text: string };
type Converted = { key: string; html: string | null; notes: string[]; error: string | null };

/** What each tool accepts, checked by the file's first bytes (a renamed photo or random file is turned away). */
const ACCEPTS: Record<DocTool, { kinds: SniffedKind[]; what: string }> = {
  word: { kinds: ['zip'], what: 'a Word document (.docx)' },
  odt: { kinds: ['zip'], what: 'an ODT document' },
  epub: { kinds: ['zip'], what: 'an EPUB e-book' },
  sheet: { kinds: ['zip', 'ole', 'text'], what: 'a spreadsheet (Excel, ODS or CSV)' },
  rtf: { kinds: ['rtf'], what: 'an RTF document' },
  markdown: { kinds: ['text'], what: 'a Markdown or text file' },
  text: { kinds: ['text'], what: 'a text file' },
  html: { kinds: ['text'], what: 'an HTML file' },
  svg: { kinds: ['text'], what: 'an SVG drawing' },
};

let sourceCount = 0;
const nextSourceId = () => (sourceCount += 1);

/** Reads a picked file, checks it really is what the tool takes, and (for sheets) opens the workbook. */
async function readSource(id: DocTool, file: File): Promise<{ source: Source; book: SheetBook | null }> {
  if (id === 'word' && isLegacyDoc(file.name)) {
    throw new Error(`${file.name} is an old Word 97–2003 file (.doc). Open it in Word or Google Docs and save it as .docx, then pick it again.`);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = expectKind(bytes, ACCEPTS[id].kinds, ACCEPTS[id].what, file.name);
  if (id === 'word' && kind === 'ole') throw new Error(`${file.name} is an old Word 97–2003 file. Save it as .docx in Word or Google Docs, then pick it again.`);
  if (id === 'svg' && !/<svg[\s>]/i.test(decodeText(bytes.subarray(0, 65536)))) throw new Error(`${file.name} does not look like an SVG drawing.`);
  const textual = kind === 'text';
  const text = textual ? decodeText(bytes) : id === 'rtf' ? (await import('@/lib/convert/open-docs')).rtfText(bytes) : undefined;
  const source: Source = { n: nextSourceId(), kind: 'file', file, bytes, text };
  if (id !== 'sheet') return { source, book: null };
  if (textual && garbageRatio(bytes) > 0.02) throw new Error(`${file.name} could not be read as a spreadsheet.`);
  const book = await readSheetBook(text !== undefined ? { text } : { bytes }).catch((e: unknown) => {
    throw new Error(friendlyError(e, `${file.name} could not be read as a spreadsheet. If it is open in Excel, save it again and retry.`, file.name));
  });
  if (!book.names.length) throw new Error(`${file.name} has no sheets with anything in them.`);
  return { source, book };
}

type ConvertInput = { id: DocTool; source: Source; options: DocOptions; mono: boolean; book: SheetBook | null; sheets: string[]; landscape: boolean | null; header: boolean; grid: boolean | null; fontPt: number };

/** The A4 HTML for a source with the chosen options. */
async function convertSource({ id, source, options, mono, book, sheets, landscape, header, grid, fontPt }: ConvertInput): Promise<{ html: string; notes: string[] } | null> {
  const text = source.kind === 'paste' ? source.text : (source.text ?? '');
  if (id === 'markdown') return { html: await markdownToHtml(text, options), notes: [] };
  if (id === 'text') return { html: textToHtml(text, { ...options, mono, title: source.kind === 'file' ? source.file.name : undefined }), notes: [] };
  if (id === 'html') return { html: htmlToPrintHtml(text, options), notes: [] };
  if (id === 'word' && source.kind === 'file') {
    const r = await docxToHtml(source.bytes, options);
    return { html: r.html, notes: r.messages };
  }
  if ((id === 'odt' || id === 'rtf' || id === 'epub' || id === 'svg') && source.kind === 'file') {
    const open = await import('@/lib/convert/open-docs');
    if (id === 'odt') return open.odtToHtml(source.bytes, options);
    if (id === 'rtf') return open.rtfToPages(text, options);
    if (id === 'epub') {
      const r = await open.epubToHtml(source.bytes, options);
      return { html: r.html, notes: [...r.notes, ...(r.chapters > 1 ? [`${r.chapters} chapters, each starting on a new page.`] : [])] };
    }
    // Seznik prints upright A4: a wide drawing is fitted across the page rather than turned.
    return { html: open.svgToHtml(text, { ...options, landscape: false }).html, notes: [] };
  }
  if (id === 'sheet' && book) {
    const r = sheetsToHtml(book, { ...options, fontPt: fontPt || undefined, landscape: landscape ?? undefined, sheets, header, gridlines: grid ?? undefined });
    return { html: r.html, notes: [...r.notes, ...(r.rows > 2000 ? ['This is a long sheet: it may take a while to print.'] : [])] };
  }
  return null;
}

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
  const [reading, setReading] = useState(false);
  const [book, setBook] = useState<SheetBook | null>(null);
  const [sheets, setSheets] = useState<string[]>([]);

  // Options
  const [margin, setMargin] = useState<DocMargin | 'file'>(OWN_LAYOUT.has(id) ? 'file' : 'normal');
  const [fontPt, setFontPt] = useState(id === 'sheet' || OWN_LAYOUT.has(id) ? 0 : 11);
  const [font, setFont] = useState<'sans' | 'serif' | 'file'>(OWN_LAYOUT.has(id) ? 'file' : id === 'epub' ? 'serif' : 'sans');
  const [mono, setMono] = useState(false);
  const [landscape, setLandscape] = useState<boolean | null>(null);
  const [header, setHeader] = useState(true);
  /** null: as the file has it. */
  const [grid, setGrid] = useState<boolean | null>(null);

  const name = source?.kind === 'file' ? source.file.name : id === 'markdown' ? 'Notes.md' : id === 'html' ? 'Page.html' : 'Text.txt';
  function pick(files: File[]) {
    const file = files[0];
    if (!file) return;
    setError(null);
    setReading(true);
    readSource(id, file)
      .then(({ source: next, book: b }) => {
        setBook(b);
        setSheets(b?.names ?? []);
        setLandscape(null);
        setSource(next);
      })
      .catch((e: unknown) => setError(friendlyError(e, `${file.name} could not be opened.`, file.name)))
      .then(() => setReading(false));
  }

  const options: DocOptions = useMemo(() => ({ margin: margin === 'file' ? undefined : margin, fontPt: fontPt || undefined, font: font === 'file' ? undefined : font }), [margin, fontPt, font]);
  // Everything the pages depend on; a result is shown only for the inputs it was made from.
  const inputKey = source ? `${source.n}|${margin}|${fontPt}|${font}|${mono}|${landscape}|${header}|${grid}|${sheets.join('\u0001')}` : '';
  const [converted, setConverted] = useState<Converted | null>(null);
  const current = converted && converted.key === inputKey ? converted : null;
  const html = current?.html ?? null;
  const notes = current?.notes ?? [];
  const working = reading || (!!source && !current);
  const shownError = error ?? current?.error ?? null;
  const charge = useCharge(tool, 'convert', html ? inputKey : '', say);

  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    convertSource({ id, source, options, mono, book, sheets, landscape, header, grid, fontPt })
      .then((r) => !cancelled && setConverted({ key: inputKey, html: r?.html ?? null, notes: r?.notes ?? [], error: r ? null : 'Pick a file to convert.' }))
      .catch((e: unknown) => !cancelled && setConverted({ key: inputKey, html: null, notes: [], error: friendlyError(e, 'Could not convert this file. It may be damaged, or not the kind of file this tool reads.') }));
    return () => {
      cancelled = true;
    };
  }, [id, source, options, mono, book, sheets, landscape, header, grid, fontPt, inputKey]);

  const autoLandscape = useMemo(() => (book ? sheetBookLandscape(book, { sheets, margin: options.margin }) : false), [book, sheets, options.margin]);

  function reset() {
    setSource(null);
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
                    <button type="button" className="btn btn-primary" disabled={!paste.trim()} onClick={() => setSource({ n: nextSourceId(), kind: 'paste', text: paste })}>
                      <FileText size={17} /> Make the pages
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => setPasteMode(false)}>
                      Pick a file instead
                    </button>
                  </div>
                </div>
              ) : (
                <DropArea accept={info.accept} onFiles={pick} title={`Drop your ${copy.types[0]} file here`} hint="or click to choose one" types={copy.types} icon={<Upload size={28} />} />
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
                icon={source.kind === 'file' ? undefined : <FileText size={20} />}
                onRemove={reset}
              />
              {source.kind === 'paste' ? (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSource(null)}>
                  Edit the text
                </button>
              ) : null}
            </div>
          )}

          {shownError ? (
            <div className="notice" role="alert">
              {shownError}
            </div>
          ) : null}

          {source ? (
            <div className="card pdf-card">
              <h3>Page</h3>
              <Segmented label="Margins" value={margin} options={[...(OWN_LAYOUT.has(id) ? [{ value: 'file' as const, label: 'As in file' }] : []), { value: 'narrow' as DocMargin, label: 'Narrow' }, { value: 'normal' as DocMargin, label: 'Normal' }, { value: 'wide' as DocMargin, label: 'Wide' }]} onChange={setMargin} />
              {id === 'svg' ? null : id === 'sheet' ? (
                <Segmented label="Text size" value={fontPt} options={[{ value: 0, label: 'As in file' }, { value: 8, label: 'Small' }, { value: 10, label: 'Normal' }, { value: 12, label: 'Large' }]} onChange={setFontPt} />
              ) : (
                <Segmented label="Text size" value={fontPt} options={[...(OWN_LAYOUT.has(id) ? [{ value: 0, label: 'As in file' }] : []), { value: 10, label: 'Small' }, { value: 11, label: 'Normal' }, { value: 13, label: 'Large' }, { value: 15, label: 'Bigger' }]} onChange={setFontPt} />
              )}
              {id !== 'sheet' && id !== 'html' && id !== 'svg' ? (
                <Segmented label="Font" value={font} options={[...(OWN_LAYOUT.has(id) ? [{ value: 'file' as const, label: 'As in file' }] : []), { value: 'sans' as const, label: 'Clean' }, { value: 'serif' as const, label: 'Classic' }]} onChange={setFont} />
              ) : null}
              {id === 'text' ? <Toggle label="Typewriter font (keeps columns lined up)" checked={mono} onChange={setMono} /> : null}
              {id === 'sheet' ? (
                <>
                  <Toggle label={`Sideways page${landscape === null ? ` (auto: ${autoLandscape ? 'on' : 'off'})` : ''}`} checked={landscape ?? autoLandscape} onChange={setLandscape} />
                  <Toggle label="First row is the header (repeats on every page)" checked={header} onChange={setHeader} />
                  <Segmented label="Grid lines" value={grid === null ? 'file' : grid ? 'on' : 'off'} options={[{ value: 'file' as const, label: 'As in file' }, { value: 'on' as const, label: 'On' }, { value: 'off' as const, label: 'Off' }]} onChange={(v) => setGrid(v === 'file' ? null : v === 'on')} />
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
                <A4Preview html={html} maxHeight={1200} />
              </div>
            </>
          ) : working ? (
            <Progress label="Converting…" />
          ) : (
            <div className="card pdf-panel">
              <StoryBox className="big-ico">
                <Type size={28} />
              </StoryBox>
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

type Made = { html: string; bytes: Uint8Array; pageCount: number };

/** Save / print a converted document. The first action counts one conversion; the PDF is made before anything is counted. */
function HtmlActions({ html, name, charge, say, onReset }: { html: string; name: string; charge: () => Promise<boolean>; say: Say; onReset: () => void }) {
  const { printer, busy, printDirect } = useDirectPrint();
  const charging = useChargeStatus().charging > 0;
  const mode = useStoredMode();
  const freePlan = useFreePlan();
  const [making, setMaking] = useState<{ done: number; total: number } | null>(null);
  const [made, setMade] = useState<Made | null>(null);
  const [acting, setActing] = useState(false);
  const [sendFor, setSendFor] = useState<string | null>(null);
  const pdf = made && made.html === html ? made : null;
  const sendReady = sendFor === html;

  /** One action at a time: a second click while the first runs does nothing. */
  async function once(action: () => Promise<void>) {
    if (acting) return;
    setActing(true);
    await action().catch((e: unknown) => say(friendlyError(e, 'Could not make the PDF. Try again.'), 'error'));
    setActing(false);
  }

  async function makePdf(): Promise<Made | null> {
    if (pdf) return pdf;
    setMaking({ done: 0, total: 1 });
    const r = await htmlToPdfBytes(html, (done, total) => setMaking({ done, total }), name).catch((e: unknown) => {
      say(friendlyError(e, 'Could not make the PDF. Try a smaller file, or use Other printer and choose Save as PDF.'), 'error');
      return null;
    });
    setMaking(null);
    if (!r) return null;
    const next = { html, bytes: r.bytes, pageCount: r.pageCount };
    setMade(next);
    return next;
  }

  const download = () =>
    once(async () => {
      const r = await makePdf();
      if (!r || !(await charge())) return;
      downloadBytes(r.bytes, outName(name));
      say(`Saved ${r.pageCount} ${r.pageCount === 1 ? 'page' : 'pages'} (${sizeLabel(r.bytes.length)}) to your downloads`, 'ok');
    });

  const sharp = () =>
    once(async () => {
      if (!(await charge())) return;
      addJob({ title: name, kind: 'document', html });
      printHtml(html, name);
      say('Choose “Save as PDF” as the printer for a PDF, or pick any printer', 'ok');
    });

  const seznik = () =>
    once(async () => {
      if (!(await connectFirst(say)) || !(await charge())) return;
      await printDirect(html, name, 'document', say);
    });

  /** Send to phone needs Plus (cloud): checked before anything is counted. */
  const prepareSend = () =>
    once(async () => {
      if (!syncController().canPrintRemotely()) {
        say('Print from anywhere (send to your phone) comes with Seznik Professional. Download the PDF instead, or print it here.', 'error');
        return;
      }
      if (await charge()) setSendFor(html);
    });

  const blocked = acting || charging || !!making;

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div className="pdf-actions" style={{ borderTop: 0 }}>
        <button type="button" className="btn btn-primary" disabled={blocked} aria-busy={blocked} onClick={() => void download()}>
          <Morph when={blocked} on={LoaderCircle} off={Download} size={18} /> {making ? 'Making PDF…' : charging ? 'Preparing…' : 'Download PDF'}
        </button>
        <button type="button" className="btn btn-ghost" disabled={busy || blocked} onClick={() => void seznik()}>
          <Morph when={printer.status === 'connected' || busy} on={Printer} off={Bluetooth} size={18} />{' '}
          {printer.status === 'printing' ? `Printing${printer.progress ? ` ${printer.progress.page}/${printer.progress.pages}` : ''}…` : printer.status === 'connecting' ? 'Connecting…' : 'Print on Seznik'}
        </button>
        {printer.status === 'printing' ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => cancelPrint()}>
            Stop
          </button>
        ) : null}
        <button type="button" className="btn btn-ghost" disabled={blocked} onClick={() => void sharp()} title="The print dialog: pick Save as PDF, or any printer">
          <Printer size={18} /> Other printer
        </button>
        {freePlan ? (
          <SendToPhoneLocked newTab />
        ) : mode.mode === 'cloud' ? (
          sendReady ? (
            <SendToPhone html={html} name={name} />
          ) : (
            <button type="button" className="btn btn-ghost" disabled={blocked} onClick={() => void prepareSend()} title="Print from anywhere: send it to your phone">
              <Upload size={18} /> Send to phone…
            </button>
          )
        ) : null}
        <span className="spacer" />
        <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
          <RefreshCw size={15} /> New file
        </button>
        <PaperBar />
      </div>
      {making ? <Progress label="Making your PDF…" done={making.done} total={making.total} /> : null}
      <p className="caption" style={{ padding: '0 16px 12px' }}>
        Download PDF keeps the words as real text you can search and copy. Lines, pictures and scripts the PDF fonts cannot write (such as Hindi) are kept as a sharp picture under the text.
      </p>
    </div>
  );
}

export const DOC_TOOLS: ConvertToolId[] = ['word', 'markdown', 'text', 'sheet', 'html', 'odt', 'rtf', 'epub', 'svg'];
