import { PdfToTxt, PdfToWord, Morph, Bluetooth, Check, Copy, Download, FileText, Images, LoaderCircle, Presentation, Printer, ScanText, Upload } from '~/components/icons/glyph';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { addTextLayer } from '@/lib/convert/pdf-pages';
import { imagesToPdf } from '@/lib/convert/pdf-tools';
import { expectKind } from '@/lib/convert/sniff';
import { docToText, ocrDocHtml, toEditableDoc, type OcrDoc } from '@/lib/ocr';
import { A4Preview } from '~/components/A4Preview';
import { PaperBar } from '~/components/PaperSetup';
import { Segmented, Toggle, useDirectPrint } from '~/components/ui';
import type { OcrLangCode } from '~/lib/ocr/tesseract';
import { prepareImage } from '~/lib/pdf/images';
import { canvasBytes, downloadBytes, fileBytes, openPdfjs, renderPdfPage, sizeLabel } from '~/lib/pdf/render';
import { useChargeStatus, useToolUsage } from '~/lib/tools-usage';

import { OnePdfPage, useOnePdfTool } from './one-pdf';
import { Empty, message, MultiResult, OnePdf, useResult, type LoadedPdf, type OutFile } from './PageTools';
import { DropArea, FileChip, Honest, PdfResult, PdfThumbs, Progress, ToolFrame, connectFirst, outName, useCharge, useToastLine, type ResultFile } from './parts';

type Working = { label: string; done?: number; total?: number } | null;

const LANGS: { value: 'eng' | 'eng+hin'; label: string }[] = [
  { value: 'eng', label: 'English' },
  { value: 'eng+hin', label: 'English + Hindi' },
];
const langCodes = (v: 'eng' | 'eng+hin'): OcrLangCode[] => (v === 'eng' ? ['eng'] : ['eng', 'hin']);

type Step = (w: Working) => void;

async function pdfToDoc(pdf: LoadedPdf, ocr: boolean, lang: 'eng' | 'eng+hin', word: boolean, step: Step) {
  const { pdfTextPages } = await import('~/lib/pdf/text');
  const read = await pdfTextPages(pdf.bytes, { ocr: ocr ? 'auto' : 'never', langs: langCodes(lang), pictures: word, onProgress: (label, done, total) => step({ label, done, total }) });
  const base = pdf.name.replace(/\.pdf$/i, '');
  const d = toEditableDoc(read.pages, base);
  // In plain text a table row stays on one line.
  const text = docToText({ ...d, blocks: d.blocks.map((b) => (b.kind === 'table' ? { ...b, rows: b.rows.map((row) => row.map((cell) => cell.replace(/\s*\n\s*/g, ' '))) } : b)) });
  if (!text.trim()) throw new Error(ocr ? 'No text was found in this PDF.' : 'This PDF has no text layer (it looks like a scan). Turn on “Read scans and Hindi with OCR” and try again.');
  let file: OutFile;
  if (word) {
    step({ label: 'Writing the Word file…' });
    const { docToDocx, DOCX_TYPE } = await import('@/lib/convert/docx-write');
    file = { name: `${base}.docx`, bytes: await docToDocx(d, { pageBreaks: true, pictures: read.pictures }), type: DOCX_TYPE };
  } else {
    file = { name: `${base}.txt`, bytes: new TextEncoder().encode(text.replace(/\n/g, '\r\n')), type: 'text/plain;charset=utf-8' };
  }
  return { doc: d, ocrPages: read.ocrPages, text, file };
}

async function pdfToPptx(pdf: LoadedPdf, step: Step): Promise<OutFile> {
  step({ label: 'Drawing the pages…', done: 0, total: pdf.pageCount });
  const doc = await openPdfjs(pdf.bytes);
  try {
    const { default: PptxGenJS } = await import('pptxgenjs');
    const pptx = new PptxGenJS();
    const first = pdf.pages[0];
    const wIn = first.width / 72;
    const hIn = first.height / 72;
    // PowerPoint slides are at most 56 inches; keep the page's shape.
    const k = Math.min(1, 13.333 / Math.max(wIn, hIn));
    const W = wIn * k;
    const H = hIn * k;
    pptx.defineLayout({ name: 'PDF', width: W, height: H });
    pptx.layout = 'PDF';
    pptx.title = pdf.name.replace(/\.pdf$/i, '');
    for (let i = 0; i < pdf.pageCount; i += 1) {
      const { canvas } = await renderPdfPage(doc, i, { scale: 150 / 72 });
      const jpeg = await canvasBytes(canvas, 'image/jpeg', 0.88);
      const ratio = canvas.width / canvas.height;
      canvas.width = canvas.height = 0;
      let w = W;
      let h = W / ratio;
      if (h > H) {
        h = H;
        w = H * ratio;
      }
      const slide = pptx.addSlide();
      slide.background = { color: 'FFFFFF' };
      slide.addImage({ data: `data:image/jpeg;base64,${base64(jpeg)}`, x: (W - w) / 2, y: (H - h) / 2, w, h });
      step({ label: 'Drawing the pages…', done: i + 1, total: pdf.pageCount });
    }
    step({ label: 'Writing the PowerPoint file…' });
    const out = (await pptx.write({ outputType: 'uint8array' })) as Uint8Array;
    return { name: `${pdf.name.replace(/\.pdf$/i, '')}.pptx`, bytes: out, type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', pages: pdf.pageCount };
  } finally {
    void doc.loadingTask.destroy();
  }
}

async function findImages(pdf: LoadedPdf, skipSmall: boolean, step: Step) {
  const { extractPdfImages } = await import('@/lib/convert/pdf-images');
  return extractPdfImages(pdf.bytes, { minSide: skipSmall ? 48 : 1, baseName: pdf.name.replace(/\.pdf$/i, ''), onProgress: (done, total) => step({ label: 'Saving the pictures…', done, total }) });
}

async function imagesOnA4(files: OutFile[], name: string): Promise<ResultFile> {
  const images = [];
  for (const f of files) {
    const image = await prepareImage(new File([f.bytes as BlobPart], f.name, { type: f.type }));
    URL.revokeObjectURL(image.url);
    images.push(image);
  }
  const bytes = await imagesToPdf(images, { perPage: 1, fit: 'fit', marginMm: 10, orientation: 'auto', title: name.replace(/\.pdf$/i, '') });
  return { bytes, name: outName(name, ' pictures'), pageCount: images.length };
}

async function pptxToPdf(f: { name: string; bytes: Uint8Array }, step: Step) {
  expectKind(f.bytes, ['zip'], 'a PowerPoint (.pptx) file', f.name);
  const { pptxToHtml } = await import('@/lib/convert/pptx');
  const deck = await pptxToHtml(f.bytes);
  const { slidesToPdf } = await import('~/lib/pdf/slides');
  const pdf = await slidesToPdf(deck.html, deck.title || f.name.replace(/\.pptx$/i, ''), deck.landscape, (done, total) => step({ label: 'Drawing the slides…', done, total }));
  return { bytes: pdf.bytes, name: f.name.replace(/\.pptx$/i, '.pdf'), pageCount: pdf.pageCount, notes: deck.notes };
}

/** A file that is not a PDF (Word, text, PowerPoint): download, optional copy and print, and a preview. */
function FileResult({ file, title, charge, onReset, preview, copyText, printHtml, note }: { file: OutFile; title: string; charge: () => Promise<boolean>; onReset: () => void; preview?: ReactNode; copyText?: string; printHtml?: string; note?: ReactNode }) {
  const [toast, say] = useToastLine();
  const { printer, busy, printDirect } = useDirectPrint();
  const charging = useChargeStatus().charging > 0;
  const [acting, setActing] = useState(false);
  /** One action at a time: a second click while the first runs does nothing. */
  async function once(action: () => Promise<void>) {
    if (acting) return;
    setActing(true);
    await action().catch((e: unknown) => say(message(e, 'Something went wrong. Try again.'), 'error'));
    setActing(false);
  }
  const download = () =>
    once(async () => {
      if (!(await charge())) return;
      downloadBytes(file.bytes, file.name, file.type);
      say('Saved to your downloads', 'ok');
    });
  const copy = () =>
    once(async () => {
      if (!copyText || !(await charge())) return;
      await navigator.clipboard.writeText(copyText).then(
        () => say('Copied', 'ok'),
        () => say('The browser did not allow copying; download the file instead', 'error')
      );
    });
  const print = () =>
    once(async () => {
      if (!printHtml || !(await connectFirst(say)) || !(await charge())) return;
      await printDirect(printHtml, file.name, 'document', say);
    });
  const blocked = acting || charging;
  return (
    <>
      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="pdf-result-head">
          <span className="ok">
            <Check size={20} />
          </span>
          <div className="grow" style={{ minWidth: 0 }}>
            <b>{title}</b>
            <div className="caption">
              {file.name} · {sizeLabel(file.bytes.length)}
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
            Start again
          </button>
        </div>
        <div className="pdf-actions">
          <button type="button" className="btn btn-primary" disabled={blocked} aria-busy={blocked} onClick={() => void download()}>
            <Morph when={blocked} on={LoaderCircle} off={Download} size={18} /> {blocked ? 'Preparing…' : `Download ${file.name.split('.').pop()?.toUpperCase()}`}
          </button>
          {copyText ? (
            <button type="button" className="btn btn-ghost" disabled={blocked} onClick={() => void copy()}>
              <Copy size={18} /> Copy text
            </button>
          ) : null}
          {printHtml ? (
            <button type="button" className="btn btn-ghost" disabled={busy || blocked} onClick={() => void print()}>
              <Morph when={printer.status === 'connected' || busy} on={Printer} off={Bluetooth} size={18} /> {printer.status === 'printing' ? 'Printing…' : printer.status === 'connecting' ? 'Connecting…' : 'Print on Seznik'}
            </button>
          ) : null}
          {printHtml ? <PaperBar /> : null}
        </div>
        {note ? <div style={{ padding: '0 16px 12px' }}>{note}</div> : null}
        {toast}
      </div>
      {preview}
    </>
  );
}

/* ------------------------------------------------------------------ PDF → Word / text */

export function PdfToDocTool({ mode }: { mode: 'word' | 'text' }) {
  const s = useOnePdfTool();
  const [ocr, setOcr] = useState(true);
  const [lang, setLang] = useState<'eng' | 'eng+hin'>('eng');
  const [doc, setDoc] = useState<{ doc: OcrDoc; ocrPages: number; text: string; file: OutFile } | null>(null);
  const [working, setWorking] = useState<Working>(null);
  const [result, setResult] = useResult<OutFile>();
  const charge = useCharge(s.tool, 'convert', result?.id ?? '', s.say);
  const pdf = s.pdf;
  const word = mode === 'word';

  async function make() {
    if (!pdf || working) return;
    setWorking({ label: 'Reading the text…' });
    const r = await pdfToDoc(pdf, ocr, lang, word, setWorking).catch((e: unknown) => {
      s.say(message(e, 'Could not read this PDF'), 'error');
      return null;
    });
    setWorking(null);
    if (!r) return;
    setDoc(r);
    setResult(r.file);
  }

  const html = result && doc ? ocrDocHtml(doc.doc) : '';
  return (
    <ToolFrame title={word ? 'PDF to Word' : 'PDF to text'} caption={word ? 'An editable Word (.docx) file with the headings, paragraphs, lists and tables of your PDF.' : 'All the words of a PDF as plain text, to copy, search or paste anywhere.'} kind="convert" tool={s.tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          <OnePdf loaded={pdf} onLoad={(p) => (s.setPdf(p), setResult(null))} onClear={() => (s.setPdf(null), setResult(null))} />
          {pdf ? (
            <div className="card pdf-card">
              <h3><Morph when={word} on={FileText} off={ScanText} size={17} /> Reading</h3>
              <Toggle label="Read scans and Hindi with OCR" checked={ocr} onChange={(v) => (setOcr(v), setResult(null))} />
              {ocr ? <Segmented label="Language on scans" value={lang} options={LANGS} onChange={(v) => (setLang(v), setResult(null))} /> : null}
              <button type="button" className="btn btn-primary pdf-convert-btn" disabled={!!working} onClick={() => void make()}>
                <Morph when={word} on={FileText} off={ScanText} size={19} /> {working ? 'Converting…' : word ? 'Convert to Word' : 'Get the text'}
              </button>
            </div>
          ) : null}
          {working ? <Progress label={working.label} done={working.done} total={working.total} /> : null}
          <Honest>
            {word
              ? 'The words, headings, lists, tables and pictures come across and can be edited. Colours, exact fonts and positions do not: it is a clean document, not a copy of the page.'
              : 'Text is read in reading order, column by column.'}{' '}
            Scanned pages, and Hindi that the PDF does not store as proper text, are read with OCR on this device (a one-time download of the reading model).
          </Honest>
        </div>
        <div className="pdf-main">
          {result && doc ? (
            <FileResult
              file={result.value}
              title={word ? 'Your Word file is ready' : 'Your text is ready'}
              charge={charge}
              onReset={() => setResult(null)}
              copyText={doc.text}
              printHtml={html}
              note={doc.ocrPages ? <Honest>{`${doc.ocrPages} ${doc.ocrPages === 1 ? 'page was' : 'pages were'} read with OCR: check names and numbers.`}</Honest> : undefined}
              preview={
                word ? (
                  <div className="card pdf-preview-a4">
                    <A4Preview html={html} maxHeight={1100} />
                  </div>
                ) : (
                  <pre className="card" style={{ padding: 16, whiteSpace: 'pre-wrap', maxHeight: 640, overflow: 'auto', fontSize: 13, lineHeight: 1.5 }}>
                    {doc.text.length > 20000 ? `${doc.text.slice(0, 20000)}\n…` : doc.text}
                  </pre>
                )
              }
            />
          ) : (
            <Empty icon={word ? <PdfToWord size={28} /> : <PdfToTxt size={28} />} title={word ? 'Edit a PDF in Word' : 'Every word, copyable'} text={word ? 'Change a letter, an affidavit or a CV that you only have as a PDF. Works on scans too.' : 'Pull the text out of notices, notes and scanned papers to paste into WhatsApp, e-mail or a form.'} />
          )}
        </div>
      </div>
      {s.toast}
    </ToolFrame>
  );
}

/* ------------------------------------------------------------------ PDF → PowerPoint */

export function PdfToPptxTool() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [working, setWorking] = useState<Working>(null);
  const [result, setResult] = useResult<OutFile>();
  const charge = useCharge(tool, 'convert', result?.id ?? '', say);

  async function make() {
    if (!pdf || working) return;
    const out = await pdfToPptx(pdf, setWorking).catch((e: unknown) => {
      say(message(e, 'Could not make the slides'), 'error');
      return null;
    });
    setWorking(null);
    if (out) setResult(out);
  }

  return (
    <ToolFrame title="PDF to PowerPoint" caption="Each page as a slide, ready to present or to add your own notes and titles." kind="convert" tool={tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          <OnePdf loaded={pdf} onLoad={(p) => (setPdf(p), setResult(null))} onClear={() => (setPdf(null), setResult(null))} />
          {pdf ? (
            <button type="button" className="btn btn-primary pdf-convert-btn" disabled={!!working} onClick={() => void make()}>
              <Presentation size={19} /> {working ? 'Making slides…' : `Make ${pdf.pageCount} ${pdf.pageCount === 1 ? 'slide' : 'slides'}`}
            </button>
          ) : null}
          {working ? <Progress label={working.label} done={working.done} total={working.total} /> : null}
          <Honest>Every page becomes a sharp picture on its own slide, so it looks exactly like the PDF. The words on the slide cannot be edited; add text boxes on top in PowerPoint or Google Slides.</Honest>
        </div>
        <div className="pdf-main">
          {result && pdf ? (
            <FileResult
              file={result.value}
              title="Your slides are ready"
              charge={charge}
              onReset={() => setResult(null)}
              preview={
                <div className="card" style={{ overflow: 'hidden' }}>
                  <PdfThumbs bytes={pdf.bytes} />
                </div>
              }
            />
          ) : (
            <Empty icon={<Presentation size={28} />} title="Present any PDF" text="Project reports, brochures and notes as a slide show for class or a meeting." />
          )}
        </div>
      </div>
      {toast}
    </ToolFrame>
  );
}

function base64(bytes: Uint8Array) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/* ------------------------------------------------------------------ extract images */

export function ExtractImagesTool() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [skipSmall, setSkipSmall] = useState(true);
  const [working, setWorking] = useState<Working>(null);
  const [result, setResult] = useResult<{ files: OutFile[]; skipped: number; tiny: number }>();
  const [sheet, setSheet] = useResult<ResultFile>();
  const charge = useCharge(tool, 'convert', result?.id ?? '', say);
  const sheetCharge = useCharge(tool, 'convert', sheet?.id ?? '', say);
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  async function make() {
    if (!pdf || working) return;
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current = [];
    setSheet(null);
    setWorking({ label: 'Looking for pictures…' });
    const out = await findImages(pdf, skipSmall, setWorking).catch((e: unknown) => {
      say(message(e, 'Could not read the pictures'), 'error');
      return null;
    });
    setWorking(null);
    if (!out) return;
    if (!out.images.length) {
      say(out.tiny ? 'Only small icons and lines were found. Turn off “Skip tiny pictures” to get them.' : out.skipped ? 'The pictures in this PDF use a format that cannot be saved here. Use PDF to images instead.' : 'This PDF has no pictures inside. To save whole pages as pictures, use PDF to images.', 'error');
      return;
    }
    const files = out.images.map((img) => {
      const thumb = URL.createObjectURL(new Blob([img.bytes as BlobPart], { type: img.type }));
      urls.current.push(thumb);
      return { name: img.name, bytes: img.bytes, type: img.type, thumb };
    });
    setResult({ files, skipped: out.skipped, tiny: out.tiny });
  }

  async function onA4() {
    if (!result || !pdf || working) return;
    setWorking({ label: 'Putting them on A4…' });
    const made = await imagesOnA4(result.value.files, pdf.name).catch((e: unknown) => {
      say(message(e, 'Could not make the PDF'), 'error');
      return null;
    });
    setWorking(null);
    if (made) setSheet(made);
  }

  return (
    <ToolFrame title="Extract images" caption="The photos, logos and scans inside a PDF, saved at their original quality." kind="convert" tool={tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          <OnePdf loaded={pdf} onLoad={(p) => (setPdf(p), setResult(null), setSheet(null))} onClear={() => (setPdf(null), setResult(null), setSheet(null))} />
          {pdf ? (
            <div className="card pdf-card">
              <h3>
                <Images size={17} /> Pictures
              </h3>
              <Toggle label="Skip tiny pictures (icons, lines)" checked={skipSmall} onChange={(v) => (setSkipSmall(v), setResult(null))} />
              <button type="button" className="btn btn-primary pdf-convert-btn" disabled={!!working} onClick={() => void make()}>
                <Images size={19} /> {working ? 'Working…' : 'Extract pictures'}
              </button>
            </div>
          ) : null}
          {working ? <Progress label={working.label} done={working.done} total={working.total} /> : null}
          <Honest>Photos come out exactly as stored (no re-compression). To save whole pages as pictures instead, use PDF to images.</Honest>
        </div>
        <div className="pdf-main">
          {sheet ? (
            <PdfResult file={sheet.value} charge={sheetCharge} onReset={() => setSheet(null)} title="Pictures on A4 pages" />
          ) : result && pdf ? (
            <>
              <MultiResult files={result.value.files} zipName={`${pdf.name.replace(/\.pdf$/i, '')} pictures.zip`} charge={charge} onReset={() => setResult(null)} title={`${result.value.files.length} ${result.value.files.length === 1 ? 'picture' : 'pictures'} found`} />
              <div className="pdf-row" style={{ marginTop: 12 }}>
                <button type="button" className="btn btn-ghost" disabled={!!working} onClick={() => void onA4()}>
                  <Printer size={18} /> Put them on A4 pages to print
                </button>
                {result.value.skipped ? <span className="caption">{result.value.skipped} pictures in an unusual format were left out.</span> : null}
              </div>
            </>
          ) : (
            <Empty icon={<Upload size={28} />} title="Get the photo back" text="The passport photo in a form, the logo in a letterhead, the pictures in a brochure: saved as JPG or PNG." />
          )}
        </div>
      </div>
      {toast}
    </ToolFrame>
  );
}

/* ------------------------------------------------------------------ OCR → searchable PDF */

async function ocrToSearchable(pdf: LoadedPdf, lang: 'eng' | 'eng+hin', all: boolean, progress: (done: number, total: number, label?: string) => void) {
  const { ocrPdfWords } = await import('~/lib/pdf/text');
  const read = await ocrPdfWords(pdf.bytes, { langs: langCodes(lang), all, onProgress: (label, done, total) => progress(done, total, label) });
  if (!read.read) throw new Error('Every page of this PDF already has text you can search. Turn on “Also read pages that already have text” to read them again.');
  return { read, out: await addTextLayer(pdf.bytes, read.words) };
}

export function OcrPdfTool() {
  const s = useOnePdfTool();
  const [lang, setLang] = useState<'eng' | 'eng+hin'>('eng');
  const [all, setAll] = useState(false);
  const pdf = s.pdf;
  return (
    <OnePdfPage
      state={s}
      title="OCR PDF"
      caption="Make a scanned PDF searchable: the pages look the same, but you can find, select and copy the words."
      icon={<ScanText size={17} />}
      emptyTitle="Scans you can search"
      emptyText="Find a name in a 40-page scanned file with Ctrl+F, or copy a paragraph out of a photographed notice."
      options={
        <>
          <Segmented label="Language" value={lang} options={LANGS} onChange={(v) => (setLang(v), s.setResult(null))} />
          <Toggle label="Also read pages that already have text" checked={all} onChange={(v) => (setAll(v), s.setResult(null))} />
        </>
      }
      action={{
        label: 'Make searchable',
        busyLabel: 'Reading…',
        onClick: () =>
          void s.run('Reading the pages…', async (progress) => {
            if (!pdf) return null;
            const { read, out } = await ocrToSearchable(pdf, lang, all, progress);
            const skippedNote = out.skipped ? ` ${out.skipped.toLocaleString('en-IN')} words could not be added.` : '';
            return {
              bytes: out.bytes,
              name: outName(pdf.name, ' searchable'),
              pageCount: pdf.pageCount,
              title: `${out.words.toLocaleString('en-IN')} words made searchable on ${read.read} ${read.read === 1 ? 'page' : 'pages'}`,
              note: <Honest>{`Open it in any PDF reader and press Ctrl+F. OCR can misread smudged or handwritten words.${skippedNote}`}</Honest>,
            };
          }),
      }}
      honest="Runs in this browser with Tesseract (a one-time download of the reading model). Large files take a few seconds per page."
      resultTitle="Searchable PDF ready"
    />
  );
}

/* ------------------------------------------------------------------ PowerPoint → PDF */

export function PptxToPdfTool() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [file, setFile] = useState<{ name: string; bytes: Uint8Array } | null>(null);
  const [working, setWorking] = useState<Working>(null);
  const [result, setResult] = useResult<ResultFile & { notes: string[] }>();
  const charge = useCharge(tool, 'convert', result?.id ?? '', say);

  async function make(f: { name: string; bytes: Uint8Array }) {
    setWorking({ label: 'Reading the slides…' });
    const out = await pptxToPdf(f, setWorking).catch((e: unknown) => {
      say(message(e, 'Could not read this PowerPoint file. It may be damaged, or not a .pptx file.'), 'error');
      return null;
    });
    setWorking(null);
    if (out) setResult(out);
  }

  async function pick(files: File[]) {
    const f = files[0];
    if (/\.ppt$/i.test(f.name)) {
      say(`${f.name} is an old PowerPoint 97–2003 file. Open it in PowerPoint or Google Slides and save it as .pptx first.`, 'error');
      return;
    }
    const next = { name: f.name, bytes: await fileBytes(f) };
    setFile(next);
    setResult(null);
    await make(next);
  }

  return (
    <ToolFrame title="PowerPoint to PDF" caption="Your slides on A4, one slide per page, to print or share." kind="convert" tool={tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          {file ? (
            <FileChip name={file.name} meta={sizeLabel(file.bytes.length)} icon={<Presentation size={20} />} onRemove={() => (setFile(null), setResult(null))} />
          ) : (
            <DropArea accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation" onFiles={(f) => void pick(f)} title="Drop your PowerPoint file here" hint="or click to choose one" types={['PPTX']} />
          )}
          {working ? <Progress label={working.label} done={working.done} total={working.total} /> : null}
          <Honest>Text, bullet points, pictures, shapes and tables come across. Animations, videos, charts and SmartArt are not drawn (charts show as a labelled box). For an exact copy use File → Export → PDF in PowerPoint.</Honest>
          {result?.value.notes.map((n) => (
            <Honest key={n}>{n}</Honest>
          ))}
        </div>
        <div className="pdf-main">
          {result ? (
            <PdfResult file={result.value} charge={charge} onReset={() => (setFile(null), setResult(null))} title={`${result.value.pageCount} ${result.value.pageCount === 1 ? 'slide' : 'slides'} on A4`} />
          ) : (
            <Empty icon={<Presentation size={28} />} title="Slides you can print" text="School projects, seminar decks and business presentations as a PDF handout." />
          )}
        </div>
      </div>
      {toast}
    </ToolFrame>
  );
}
