import { AlertTriangle, Camera, ClipboardCopy, Download, FileText, FileUp, ImagePlus, Languages, RefreshCw, ScanText, Search, Table2, Trash2, Type } from '~/components/icons/glyph';
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';

import {
  appendPages,
  docEntities,
  docFromText,
  docHasHindi,
  docTables,
  docTablesCsv,
  docToMarkdown,
  docToText,
  fromTesseract,
  newBlock,
  insertBlock,
  ocrDocHtml,
  replacePage,
  rowsToCsv,
  toEditableDoc,
  updateBlock,
  type OcrDoc,
  type OcrPrintOptions,
} from '@/lib/ocr';
import { A4Preview } from '~/components/A4Preview';
import { Group, PageHead, PrintBar, Segmented, TextField, Toggle, useStoredState, useToast } from '~/components/ui';
import { dataUrlToCanvas, fileToCanvas, prepare, shrinkDataUrl, straighten, toDataUrl, type Prep } from '~/lib/ocr/image';
import { MAX_PDF_PAGES, pdfToCanvases } from '~/lib/ocr/pdf';
import { readImage, stopOcr, type OcrLangCode, type OcrProgress } from '~/lib/ocr/tesseract';

import { CameraCapture } from './CameraCapture';
import { blockDomId, DocEditor } from './DocEditor';
import { FoundList } from './FoundList';
import { clearWork, forgetSource, loadWork, MAX_PAGES, newSource, originalCanvas, saveWork, type SourcePage } from './model';
import { SourcePane } from './SourcePane';
import { TableEditor } from './TableEditor';
import { confirm } from '~/lib/dialog';

import './extract.css';

type Tab = 'doc' | 'text' | 'tables' | 'found';
type PrintPrefs = Required<Pick<OcrPrintOptions, 'mode' | 'fontSize' | 'hindiFont' | 'showTitle'>>;

const DEFAULT_PRINT: PrintPrefs = { mode: 'reflow', fontSize: 11, hindiFont: 'noto', showTitle: false };
/** Below this the whole page was hard to read: suggest a better photo. */
const POOR_PAGE = 0.5;

function baseName(name: string) {
  return name.replace(/\.[a-z0-9]+$/i, '').trim() || 'Extracted text';
}

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function fileSafe(title: string) {
  return title.replace(/[^\w\- ]+/g, '').trim().slice(0, 40) || 'extracted';
}

/** Photograph or upload a page, read its text, edit it, then print it as a clean A4 page. */
export function Extract() {
  const [restored] = useState(loadWork);
  const [sources, setSources] = useState<SourcePage[]>(restored?.sources ?? []);
  const [doc, setDoc] = useState<OcrDoc | null>(restored?.doc ?? null);
  const [selectedId, setSelectedId] = useState<string | null>(restored?.sources[0]?.id ?? null);
  const [langs, setLangs] = useStoredState<OcrLangCode[]>('extract.langs', ['eng']);
  const [prefs, setPrefs] = useStoredState<PrintPrefs>('extract.print', DEFAULT_PRINT);
  const [tab, setTab] = useState<Tab>('doc');
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [progress, setProgress] = useState<OcrProgress | null>(null);
  const [textDraft, setTextDraft] = useState<string | null>(null);
  const [camera, setCamera] = useState(false);
  const [over, setOver] = useState(false);
  const [showRestored, setShowRestored] = useState(Boolean(restored?.doc || restored?.sources.length));
  const [toast, setToast] = useToast();
  const busy = progress !== null;
  const touch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

  useEffect(() => () => stopOcr(), []);

  /* ---------- Adding pages ---------- */

  const addFiles = useCallback(
    async (files: File[]) => {
      const room = MAX_PAGES - sources.length;
      if (room <= 0) {
        setToast(`Up to ${MAX_PAGES} pages at a time`);
        return;
      }
      const added: SourcePage[] = [];
      try {
        for (const file of files) {
          if (added.length >= room) break;
          const name = baseName(file.name || 'Photo');
          if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
            setProgress({ label: 'Opening the PDF…', fraction: 0 });
            const { canvases, pageCount } = await pdfToCanvases(file, (page, total) => setProgress({ label: `Opening PDF page ${page} of ${total}…`, fraction: page / total }));
            canvases.slice(0, room - added.length).forEach((canvas, index) => added.push(newSource(`${name} · page ${index + 1}`, toDataUrl(canvas))));
            if (pageCount > MAX_PDF_PAGES) setToast(`Only the first ${MAX_PDF_PAGES} pages of the PDF were added`);
          } else if (file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|heic)$/i.test(file.name)) {
            setProgress({ label: 'Opening the picture…', fraction: 0 });
            const canvas = await fileToCanvas(file);
            added.push(newSource(name, toDataUrl(canvas)));
          } else {
            setToast('Pick a photo, a scan or a PDF');
          }
        }
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'Could not open that file');
      } finally {
        setProgress(null);
      }
      if (added.length) {
        setSources((current) => [...current, ...added]);
        setSelectedId(added[0].id);
        setShowRestored(false);
      }
    },
    [sources.length, setToast]
  );

  // Paste a screenshot or copied picture anywhere on the page.
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const files = Array.from(event.clipboardData?.files ?? []).filter((file) => file.type.startsWith('image/') || file.type === 'application/pdf');
      if (files.length) {
        event.preventDefault();
        void addFiles(files);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addFiles]);

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length) void addFiles(files);
  }

  function removeSource(id: string) {
    forgetSource(id);
    setSources((current) => {
      const next = current.filter((source) => source.id !== id);
      if (selectedId === id) setSelectedId(next[0]?.id ?? null);
      return next;
    });
  }

  function setPrep(id: string, prep: Prep) {
    setSources((current) => current.map((source) => (source.id === id ? { ...source, prep, dirty: source.docPage !== null } : source)));
  }

  /* ---------- Reading ---------- */

  const pending = sources.filter((source) => source.original && (source.docPage === null || source.dirty));

  async function read(targets: SourcePage[], fresh: boolean) {
    if (targets.length === 0) return;
    const chosen: OcrLangCode[] = langs.length ? langs : ['eng'];
    let next: OcrDoc | null = fresh ? null : doc;
    let poor = 0;
    let empty = 0;
    try {
      for (let index = 0; index < targets.length; index += 1) {
        const source = targets[index];
        const label = targets.length > 1 ? `Page ${index + 1} of ${targets.length}: ` : '';
        setProgress({ label: `${label}Getting the page ready…`, fraction: index / targets.length });
        const original = await originalCanvas(source);
        if (!original) continue;
        const canvas = prepare(original, source.prep);
        const result = await readImage(canvas, chosen, (step) =>
          setProgress({
            label: `${label}${step.label}`,
            fraction: step.label.startsWith('Reading') ? (index + step.fraction) / targets.length : index / targets.length,
          })
        );
        const shown = straighten(canvas, result.rotateRadians);
        const replacing = !fresh && source.docPage !== null && next !== null;
        const pageIndex = replacing ? (source.docPage as number) : (next?.pages.length ?? 0);
        const page = fromTesseract(result.page, { width: canvas.width, height: canvas.height }, pageIndex);
        if (page.blocks.length === 0) empty += 1;
        else if (page.confidence < POOR_PAGE) poor += 1;
        next = !next ? toEditableDoc([page], baseName(source.name).replace(/ · page \d+$/, '')) : replacing ? replacePage(next, page) : appendPages(next, [page]);
        const view = toDataUrl(shown, 0.85);
        setSources((current) =>
          current.map((item) => (item.id === source.id ? { ...item, view, vw: shown.width, vh: shown.height, docPage: pageIndex, dirty: false } : item))
        );
        setDoc(next);
      }
      setTextDraft(null);
      setShowRestored(false);
      if (empty) setToast(empty === targets.length ? 'No text found. Try a closer, sharper photo.' : `No text found on ${empty} page${empty > 1 ? 's' : ''}`);
      else if (poor) setToast('Some text was hard to read. Try Crop and “Black & white”, or a sharper photo.');
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not read the page');
    } finally {
      setProgress(null);
    }
  }

  async function readAllAgain() {
    if (
      doc &&
      !(await confirm({
        title: 'Read every page again?',
        message: 'Your edits to the text will be replaced.',
        confirmLabel: 'Read again',
        cancelLabel: 'Keep my edits',
        tone: 'danger',
      }))
    )
      return;
    const reset = sources.map((source) => ({ ...source, docPage: null, dirty: false }));
    setSources(reset);
    void read(reset.filter((source) => source.original), true);
  }

  async function startOver() {
    if (
      (doc || sources.length) &&
      !(await confirm({ title: 'Clear the pages and the text?', confirmLabel: 'Clear all', cancelLabel: 'Keep', tone: 'danger' }))
    )
      return;
    sources.forEach((source) => forgetSource(source.id));
    setSources([]);
    setDoc(null);
    setTextDraft(null);
    setSelectedId(null);
    setShowRestored(false);
    clearWork();
  }

  /* ---------- Autosave (text always; pictures only while small) ---------- */

  const smallCache = useRef(new Map<string, string>());
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      const small: Record<string, string> = {};
      for (const source of sources) {
        const src = source.view ?? source.original;
        if (!src) continue;
        const key = `${source.id}:${src.length}`;
        let value = smallCache.current.get(key);
        if (!value) {
          try {
            value = shrinkDataUrl(await dataUrlToCanvas(src));
            smallCache.current.set(key, value);
          } catch {
            continue;
          }
        }
        small[source.id] = value;
      }
      if (!cancelled) saveWork(doc, sources, small);
    }, 900);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [doc, sources]);

  /* ---------- Derived ---------- */

  const selected = sources.find((source) => source.id === selectedId) ?? sources[0] ?? null;
  const pageBlocks = useMemo(
    () => (doc && selected && selected.docPage !== null ? doc.blocks.filter((block) => block.src?.page === selected.docPage) : []),
    [doc, selected]
  );
  const entities = useMemo(() => (doc ? docEntities(doc) : []), [doc]);
  const tables = useMemo(() => (doc ? docTables(doc) : []), [doc]);
  const hindi = useMemo(() => (doc ? docHasHindi(doc) : false), [doc]);
  const html = useMemo(() => (doc ? ocrDocHtml(doc, prefs) : ''), [doc, prefs]);
  const plain = useMemo(() => (doc ? docToText(doc) : ''), [doc]);
  const title = doc?.title || 'Extracted text';

  function showBlock(id: string) {
    const block = doc?.blocks.find((item) => item.id === id);
    if (block?.src) {
      const source = sources.find((item) => item.docPage === block.src?.page);
      if (source) setSelectedId(source.id);
    }
    setTab('doc');
    setHoverId(id);
    requestAnimationFrame(() => document.getElementById(blockDomId(id))?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }

  async function copy(text: string, what = 'Text') {
    try {
      await navigator.clipboard.writeText(text);
      setToast(`${what} copied`);
    } catch {
      setToast('Could not copy. Select the text and copy it instead.');
    }
  }

  const hasText = Boolean(doc && doc.blocks.length);

  return (
    <div className="ocr" onDragOver={(event) => {
      event.preventDefault();
      setOver(true);
    }} onDragLeave={(event) => {
      if (event.currentTarget === event.target) setOver(false);
    }} onDrop={onDrop}>
      <PageHead title="Extract text" caption="Photograph or upload a page, edit the text it finds, then print it as a clean A4 page." back="/studio" />

      <div className="ocr-note" role="note">
        <AlertTriangle size={18} />
        <span>
          Works best on clear, flat, well-lit printed pages. Handwriting and faded or crumpled paper are often misread, so check the text before you print. Reading
          happens in this browser and nothing is uploaded; the first read downloads the reading engine and language data (about 10–20 MB, more with Hindi).
        </span>
      </div>

      {showRestored ? (
        <div className="ocr-banner">
          <span className="grow">Picked up where you left off.</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={startOver}>
            Start over
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowRestored(false)}>
            OK
          </button>
        </div>
      ) : null}

      <section className="ocr-drop" data-over={over} aria-label="Add pages">
        <div className="ocr-drop-head">
          <ScanText size={30} color="var(--green-ink)" />
          <div className="grow">
            <h2>{sources.length ? `${sources.length} page${sources.length > 1 ? 's' : ''}` : 'Add a page'}</h2>
            <p className="caption">Drop photos or a PDF here, paste a screenshot (Ctrl+V), or use the buttons. Up to {MAX_PAGES} pages.</p>
          </div>
          <div className="ocr-sources">
            <label className="btn btn-ghost">
              <ImagePlus size={18} /> Upload
              <input
                type="file"
                accept="image/*,application/pdf"
                multiple
                hidden
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = '';
                  if (files.length) void addFiles(files);
                }}
              />
            </label>
            {touch ? (
              <label className="btn btn-ghost">
                <Camera size={18} /> Camera
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  hidden
                  onChange={(event) => {
                    const files = Array.from(event.target.files ?? []);
                    event.target.value = '';
                    if (files.length) void addFiles(files);
                  }}
                />
              </label>
            ) : typeof navigator !== 'undefined' && 'mediaDevices' in navigator ? (
              <button type="button" className="btn btn-ghost" onClick={() => setCamera(true)}>
                <Camera size={18} /> Camera
              </button>
            ) : null}
            <label className="btn btn-ghost">
              <FileUp size={18} /> PDF
              <input
                type="file"
                accept="application/pdf"
                hidden
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = '';
                  if (files.length) void addFiles(files);
                }}
              />
            </label>
          </div>
        </div>

        <div className="ocr-langs" role="group" aria-label="Languages on the page">
          <span>
            <Languages size={15} style={{ verticalAlign: '-3px', marginRight: 6 }} />
            Language on the page
          </span>
          {(
            [
              { code: 'eng', label: 'English' },
              { code: 'hin', label: 'हिंदी Hindi' },
            ] as const
          ).map((option) => (
            <label key={option.code} className="ocr-check">
              <input
                type="checkbox"
                checked={langs.includes(option.code)}
                onChange={(event) =>
                  setLangs((current) => {
                    const next = event.target.checked ? [...current.filter((code) => code !== option.code), option.code] : current.filter((code) => code !== option.code);
                    return (['eng', 'hin'] as const).filter((code) => next.includes(code));
                  })
                }
              />
              {option.label}
            </label>
          ))}
          {langs.length === 0 ? <span className="caption">Pick at least one (English is used otherwise).</span> : null}
        </div>

        {progress ? (
          <div className="ocr-progress" role="status" aria-live="polite">
            <div className="ocr-progress-bar">
              <span style={{ width: `${Math.round(Math.max(0.03, progress.fraction) * 100)}%` }} />
            </div>
            <p>{progress.label}</p>
          </div>
        ) : sources.length ? (
          <div className="ocr-read-row">
            <button type="button" className="btn btn-primary" disabled={busy || pending.length === 0} onClick={() => void read(pending, false)}>
              <ScanText size={18} />
              {pending.length === 0 ? 'All pages read' : doc ? `Read ${pending.length} page${pending.length > 1 ? 's' : ''}` : `Read text${pending.length > 1 ? ` from ${pending.length} pages` : ''}`}
            </button>
            {doc ? (
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={readAllAgain}>
                <RefreshCw size={16} /> Read all again
              </button>
            ) : null}
            <span className="spacer" style={{ flex: 1 }} />
            <button type="button" className="btn btn-ghost btn-sm" onClick={startOver}>
              <Trash2 size={15} /> Start over
            </button>
          </div>
        ) : null}
      </section>

      {sources.length || doc ? (
        <div className="ocr-work">
          {sources.length ? (
            <SourcePane
              sources={sources}
              selectedId={selected?.id ?? null}
              onSelect={setSelectedId}
              onRemove={removeSource}
              onPrep={setPrep}
              blocks={pageBlocks}
              hoverId={hoverId}
              onHover={setHoverId}
              onPickBlock={showBlock}
            />
          ) : (
            <section className="card ocr-pane">
              <div className="ocr-placeholder">Add the page again to see it here.</div>
            </section>
          )}

          <section className="card ocr-pane" aria-label="Text">
            <div className="ocr-tabs" role="tablist">
              {(
                [
                  { id: 'doc', label: 'Document', icon: <FileText size={16} />, count: doc?.blocks.length },
                  { id: 'text', label: 'Text', icon: <Type size={16} /> },
                  { id: 'tables', label: 'Tables', icon: <Table2 size={16} />, count: tables.length },
                  { id: 'found', label: 'Found', icon: <Search size={16} />, count: entities.length },
                ] as const
              ).map((item) => (
                <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)}>
                  {item.icon} {item.label}
                  {'count' in item && item.count ? <span className="count">{item.count}</span> : null}
                </button>
              ))}
            </div>

            {!doc ? (
              <div className="ocr-empty">
                <ScanText size={30} />
                <p>{busy ? 'Reading…' : 'Press “Read text” and the words, tables and details on the page show up here, ready to edit.'}</p>
              </div>
            ) : tab === 'doc' ? (
              <DocEditor doc={doc} onChange={setDoc} hoverId={hoverId} onHover={setHoverId} />
            ) : tab === 'text' ? (
              <div style={{ display: 'grid', gap: 10 }}>
                {textDraft !== null ? (
                  <div className="ocr-banner">
                    <span className="grow">You edited the plain text.</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setDoc(docFromText(textDraft, doc));
                        setTextDraft(null);
                        setToast('Document updated from the text');
                      }}>
                      Use for the page
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTextDraft(null)}>
                      Undo
                    </button>
                  </div>
                ) : null}
                <textarea
                  className="ocr-textarea"
                  lang={hindi ? 'hi' : undefined}
                  aria-label="All text"
                  value={textDraft ?? plain}
                  onChange={(event) => setTextDraft(event.target.value)}
                />
                <p className="caption">Blank lines split blocks. “Use for the page” rebuilds the document from this text (box links to the photo are lost).</p>
              </div>
            ) : tab === 'tables' ? (
              <div style={{ display: 'grid', gap: 18 }}>
                {tables.length === 0 ? (
                  <div className="ocr-empty">
                    <Table2 size={30} />
                    <p>No tables found. Tables come from text that lines up in rows and columns, like bills and price lists.</p>
                  </div>
                ) : null}
                {tables.map((table, index) => (
                  <div key={table.id} style={{ display: 'grid', gap: 8 }}>
                    <div className="ocr-pane-head">
                      <h3>Table {index + 1}</h3>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => void copy(table.rows.map((row) => row.join('\t')).join('\n'), 'Table')} title="Paste into Excel or Sheets">
                        <ClipboardCopy size={15} /> Copy
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => download(`${fileSafe(title)}-table-${index + 1}.csv`, `﻿${rowsToCsv(table.rows)}`, 'text/csv')}>
                        <Download size={15} /> CSV
                      </button>
                    </div>
                    <TableEditor
                      rows={table.rows}
                      header={table.header}
                      onChange={(rows) => setDoc(updateBlock(doc, table.id, { rows }))}
                      onHeader={(header) => setDoc(updateBlock(doc, table.id, { header }))}
                    />
                  </div>
                ))}
                <button type="button" className="btn btn-ghost btn-sm" style={{ justifySelf: 'start' }} onClick={() => setDoc(insertBlock(doc, newBlock('table')))}>
                  <Table2 size={15} /> Add a table
                </button>
              </div>
            ) : (
              <FoundList entities={entities} onCopy={(text, what) => void copy(text, what)} onShow={showBlock} />
            )}
          </section>
        </div>
      ) : null}

      {doc ? (
        <div className="editor">
          <div className="editor-form">
            <Group title="Print settings">
              <TextField label="Title" value={doc.title} onChange={(value) => setDoc({ ...doc, title: value })} hint="file name and optional heading" />
              <Segmented<PrintPrefs['mode']>
                label="Page"
                value={prefs.mode}
                onChange={(mode) => setPrefs((current) => ({ ...current, mode }))}
                options={[
                  { value: 'reflow', label: 'Clean page' },
                  { value: 'layout', label: 'Keep original layout' },
                ]}
              />
              <p className="caption" style={{ marginTop: -6 }}>
                {prefs.mode === 'reflow'
                  ? 'Text flows neatly onto as many A4 pages as it needs.'
                  : 'Each photo becomes one A4 page with the text where it was. Best when you only fix a few words.'}
              </p>
              <Segmented<number>
                label={prefs.mode === 'reflow' ? 'Text size' : 'Text size (relative)'}
                value={prefs.fontSize}
                onChange={(fontSize) => setPrefs((current) => ({ ...current, fontSize }))}
                options={[
                  { value: 9, label: 'Small' },
                  { value: 11, label: 'Normal' },
                  { value: 13, label: 'Large' },
                  { value: 16, label: 'Larger' },
                ]}
              />
              {prefs.mode === 'reflow' ? <Toggle label="Print the title at the top" checked={prefs.showTitle} onChange={(showTitle) => setPrefs((current) => ({ ...current, showTitle }))} /> : null}
              {hindi ? (
                <Segmented<PrintPrefs['hindiFont']>
                  label="Hindi font"
                  value={prefs.hindiFont}
                  onChange={(hindiFont) => setPrefs((current) => ({ ...current, hindiFont }))}
                  options={[
                    { value: 'noto', label: 'Noto Sans (online)' },
                    { value: 'system', label: 'This device' },
                  ]}
                />
              ) : null}
            </Group>
            <Group title="Copy & save">
              <div className="ocr-actions">
                <button type="button" className="btn btn-ghost btn-sm" disabled={!hasText} onClick={() => void copy(plain, 'All text')}>
                  <ClipboardCopy size={15} /> Copy all text
                </button>
                <button type="button" className="btn btn-ghost btn-sm" disabled={!hasText} onClick={() => download(`${fileSafe(title)}.txt`, plain, 'text/plain')}>
                  <Download size={15} /> .txt
                </button>
                <button type="button" className="btn btn-ghost btn-sm" disabled={!hasText} onClick={() => download(`${fileSafe(title)}.md`, docToMarkdown(doc), 'text/markdown')}>
                  <Download size={15} /> .md
                </button>
                {docTablesCsv(doc).map((table, index) => (
                  <button key={table.id} type="button" className="btn btn-ghost btn-sm" onClick={() => download(table.name, `﻿${table.csv}`, 'text/csv')}>
                    <Download size={15} /> {tables.length > 1 ? `Table ${index + 1} .csv` : '.csv'}
                  </button>
                ))}
              </div>
              <p className="caption">Your text is saved in this browser as you work. Big photos are not kept.</p>
            </Group>
          </div>
          <div className="editor-preview" id="preview">
            <PrintBar html={html} name={fileSafe(title)} kind="document" disabled={!hasText} />
            <A4Preview html={html} />
          </div>
        </div>
      ) : null}

      {camera ? (
        <CameraCapture
          onClose={() => setCamera(false)}
          onShot={(blob) => {
            setCamera(false);
            void addFiles([new File([blob], `Camera ${new Date().toLocaleTimeString('en-IN')}.jpg`, { type: 'image/jpeg' })]);
          }}
        />
      ) : null}
      {toast}
    </div>
  );
}
