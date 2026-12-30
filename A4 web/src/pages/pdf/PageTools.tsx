import {
  ArrowDown,
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Download,
  FileArchive,
  FilePlus2,
  GripVertical,
  Hash,
  Images,
  Minimize2,
  RotateCcw,
  RotateCw,
  Stamp,
  Trash2,
  Undo2,
  Upload,
  SplitPdf as SplitIcon,
  MergePdf,
} from '~/components/icons/glyph';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';

import { compressPdf } from '@/lib/convert/pdf-compress';
import {
  A4_PT,
  addPageNumbers,
  addWatermark,
  assemblePdf,
  groupsOf,
  mergePdfs,
  pageNumberText,
  parsePageRanges,
  pdfInfo,
  splitPdf,
  type NumberFormat,
  type NumberPosition,
  type PageInfo,
  type PagePick,
} from '@/lib/convert/pdf-tools';
import { expectKind, friendlyError } from '@/lib/convert/sniff';
import { NumberInput } from '~/components/form';
import { Segmented, Toggle } from '~/components/ui';
import { recodeImage } from '~/lib/pdf/images';
import { canvasBytes, canvasTextRaster, downloadBytes, fileBytes, openPdfjs, renderPdfPage, sizeLabel } from '~/lib/pdf/render';
import { useToolUsage } from '~/lib/tools-usage';

import { DropArea, FileChip, Honest, PdfResult, Progress, ToolFrame, outName, useCharge, useToastLine, type ResultFile } from './parts';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/* ------------------------------------------------------------------ shared */

export type LoadedPdf = { key: string; name: string; bytes: Uint8Array; pageCount: number; pages: PageInfo[] };

let keySeq = 0;
export const nextKey = () => `k${Date.now().toString(36)}${(keySeq += 1)}`;

export async function readPdf(file: File): Promise<LoadedPdf> {
  const bytes = await fileBytes(file);
  expectKind(bytes, ['pdf'], 'a PDF', file.name);
  const info = await pdfInfo(bytes).catch((e: unknown) => {
    throw new Error(friendlyError(e, `${file.name} could not be read. It may be damaged; try Repair PDF.`, file.name).replace(/^This PDF/, file.name));
  });
  return { key: nextKey(), name: file.name, bytes, pageCount: info.pageCount, pages: info.pages };
}

/** Plain words for an error (never library text, stack lines or URLs). */
export const message = (e: unknown, fallback: string) => friendlyError(e, fallback);

/** Draws up to `max` pages as small JPEGs, handing each over as it is ready. Never throws. */
async function drawThumbs(bytes: Uint8Array, max: number, width: number, cancelled: () => boolean, onUrl: (url: string) => void) {
  const pdf = await openPdfjs(bytes).catch(() => null);
  if (!pdf) return;
  const draw = async () => {
    for (let i = 0; i < Math.min(max, pdf.numPages) && !cancelled(); i += 1) {
      const { canvas } = await renderPdfPage(pdf, i, { maxWidth: width });
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.82));
      canvas.width = canvas.height = 0;
      if (!blob || cancelled()) break;
      onUrl(URL.createObjectURL(blob));
    }
  };
  await draw().catch(() => undefined);
  void pdf.loadingTask.destroy();
}

/** Page pictures of a PDF, drawn one by one so the first ones show quickly. */
export function usePageImages(bytes: Uint8Array | null, max = 400, width = 220) {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    if (!bytes) return;
    let cancelled = false;
    const made: string[] = [];
    void drawThumbs(bytes, max, width, () => cancelled, (url) => {
      made.push(url);
      setUrls([...made]);
    });
    return () => {
      cancelled = true;
      made.forEach((u) => URL.revokeObjectURL(u));
      setUrls([]);
    };
  }, [bytes, max, width]);
  return urls;
}

/** One PDF in: the drop zone, then the file's chip. */
export function OnePdf({ loaded, onLoad, onClear, title = 'Drop a PDF here' }: { loaded: LoadedPdf | null; onLoad: (pdf: LoadedPdf) => void; onClear: () => void; title?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const first = usePageImages(loaded?.bytes ?? null, 1, 96);
  if (loaded) {
    return (
      <div className="pdf-files">
        <FileChip name={loaded.name} meta={`${loaded.pageCount} ${loaded.pageCount === 1 ? 'page' : 'pages'} · ${sizeLabel(loaded.bytes.length)}`} thumb={first[0]} onRemove={onClear} />
      </div>
    );
  }
  return (
    <>
      <DropArea
        accept=".pdf,application/pdf"
        title={busy ? 'Opening…' : title}
        hint="or click to choose one from this computer"
        types={['PDF']}
        onFiles={(files) => {
          setBusy(true);
          setError(null);
          void readPdf(files[0])
            .then(onLoad)
            .catch((e: unknown) => setError(message(e, 'That file could not be opened.')))
            .finally(() => setBusy(false));
        }}
      />
      {busy ? <Progress label="Opening the PDF…" /> : null}
      {error ? (
        <div className="notice" role="alert">
          {error}
          {/password-protected/i.test(error) ? (
            <>
              {' '}
              <Link to="/pdf/unlock">Open Unlock PDF</Link>
            </>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

export function Empty({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="card pdf-panel">
      <StoryBox className="big-ico">{icon}</StoryBox>
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}

/** A changing result id, so each new result is charged once. */
export function useResult<T>() {
  const [result, setResult] = useState<{ id: string; value: T } | null>(null);
  return [result, (value: T | null) => setResult(value === null ? null : { id: nextKey(), value })] as const;
}

/* ------------------------------------------------------------------ several files out */

export type OutFile = { name: string; bytes: Uint8Array; type: string; pages?: number; thumb?: string };

export async function zipBytes(files: OutFile[]) {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const used = new Set<string>();
  for (const f of files) {
    let name = f.name;
    for (let n = 2; used.has(name); n += 1) name = f.name.replace(/(\.[^.]+)$/, ` (${n})$1`);
    used.add(name);
    zip.file(name, f.bytes);
  }
  return zip.generateAsync({ type: 'uint8array', compression: 'STORE' });
}

export function MultiResult({ files, zipName, charge, onReset, title }: { files: OutFile[]; zipName: string; charge: () => Promise<boolean>; onReset: () => void; title: string }) {
  const [toast, say] = useToastLine();
  const [zipping, setZipping] = useState(false);
  const total = files.reduce((s, f) => s + f.bytes.length, 0);
  async function one(f: OutFile) {
    if (!(await charge())) return;
    downloadBytes(f.bytes, f.name, f.type);
  }
  async function all() {
    if (zipping) return;
    setZipping(true);
    // Packed first, counted once the ZIP exists.
    const zip = await zipBytes(files).catch((e: unknown) => {
      say(message(e, 'Could not make the ZIP'));
      return null;
    });
    if (zip && (await charge())) {
      downloadBytes(zip, zipName, 'application/zip');
      say('Saved to your downloads');
    }
    setZipping(false);
  }
  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div className="pdf-result-head">
        <span className="ok">
          <Download size={20} />
        </span>
        <div className="grow" style={{ minWidth: 0 }}>
          <b>{title}</b>
          <div className="caption">
            {files.length} files · {sizeLabel(total)}
          </div>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
          Start again
        </button>
      </div>
      <div className="pdf-actions">
        <button type="button" className="btn btn-primary" disabled={zipping} onClick={() => void all()}>
          <FileArchive size={18} /> {zipping ? 'Packing…' : `Download all (.zip)`}
        </button>
        <span className="caption">or one by one below</span>
      </div>
      <div className="pdf-pages">
        {files.map((f, i) => (
          <div key={f.name + i} className="pdf-thumb" style={{ animationDelay: `${Math.min(i, 20) * 30}ms` }}>
            <button type="button" className="paper" style={{ border: 0, padding: 0, cursor: 'pointer', minHeight: 80 }} onClick={() => void one(f)} title={`Download ${f.name}`}>
              {f.thumb ? <img src={f.thumb} alt="" /> : <span style={{ padding: 18, color: '#4a5550', fontWeight: 700 }}>PDF · {f.pages} p</span>}
            </button>
            <span className="num" style={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={f.name}>
              {f.name}
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void one(f)}>
              <Download size={14} /> {sizeLabel(f.bytes.length)}
            </button>
          </div>
        ))}
      </div>
      {toast}
    </div>
  );
}

/* ------------------------------------------------------------------ order of a list */

/** The list with one item taken out and put at `to`: dragged down it lands after the item under it, dragged up before. */
export function moved<T>(list: T[], from: number, to: number) {
  const next = [...list];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
}

export type Drag = { from: number; over: number } | null;
/** The green line where the dragged row will land. */
export const dropLine = (drag: Drag, index: number) => (drag && drag.over === index && drag.from < index ? { boxShadow: '0 3px 0 var(--green)' } : undefined);
export const dropClass = (drag: Drag, index: number) => (drag && drag.over === index && drag.from > index ? ' drop-before' : '');

/** Up and down buttons: dragging does not work on a touch screen. */
export function MoveButtons({ name, index, count, move }: { name: string; index: number; count: number; move: (from: number, to: number) => void }) {
  if (count < 2) return null;
  const small = { width: 34, height: 28, borderRadius: 9 };
  return (
    <span style={{ display: 'grid', gap: 2 }}>
      <button type="button" className="icon-btn" style={small} aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => move(index, index - 1)}>
        <ArrowUp size={16} />
      </button>
      <button type="button" className="icon-btn" style={small} aria-label={`Move ${name} down`} disabled={index === count - 1} onClick={() => move(index, index + 1)}>
        <ArrowDown size={16} />
      </button>
    </span>
  );
}

/* ------------------------------------------------------------------ merge */

function MergeRow({ pdf, index, count, drag, setDrag, move, remove }: { pdf: LoadedPdf; index: number; count: number; drag: Drag; setDrag: (d: Drag) => void; move: (from: number, to: number) => void; remove: () => void }) {
  const first = usePageImages(pdf.bytes, 1, 96);
  return (
    <FileChip
      name={pdf.name}
      meta={`${pdf.pageCount} ${pdf.pageCount === 1 ? 'page' : 'pages'} · ${sizeLabel(pdf.bytes.length)}`}
      thumb={first[0]}
      grip={<GripVertical size={16} />}
      draggable
      className={`pdf-file${drag?.from === index ? ' dragging' : ''}${dropClass(drag, index)}`}
      style={dropLine(drag, index)}
      actions={<MoveButtons name={pdf.name} index={index} count={count} move={move} />}
      onDragStart={() => setDrag({ from: index, over: index })}
      onDragOver={(e) => {
        e.preventDefault();
        if (drag && drag.over !== index) setDrag({ ...drag, over: index });
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (drag) move(drag.from, index);
        setDrag(null);
      }}
      onRemove={remove}
    />
  );
}

const MAX_MERGE = 50;

export function MergePdfs() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [files, setFiles] = useState<LoadedPdf[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [drag, setDrag] = useState<Drag>(null);
  const [making, setMaking] = useState(false);
  const [result, setResult] = useResult<ResultFile>();
  const charge = useCharge(tool, 'convert', result?.id ?? '', say);
  const pages = files.reduce((s, f) => s + f.pageCount, 0);

  async function add(list: File[]) {
    setLoading(true);
    const errs: string[] = [];
    const ok: LoadedPdf[] = [];
    if (files.length + list.length > MAX_MERGE) errs.push(`Up to ${MAX_MERGE} files at a time: ${files.length + list.length - MAX_MERGE} were left out.`);
    for (const file of list.slice(0, Math.max(0, MAX_MERGE - files.length))) {
      try {
        ok.push(await readPdf(file));
      } catch (e) {
        errs.push(message(e, `${file.name} could not be opened.`));
      }
    }
    setErrors(errs);
    setFiles((cur) => [...cur, ...ok]);
    setResult(null);
    setLoading(false);
  }

  function move(from: number, to: number) {
    setFiles((cur) => moved(cur, from, to));
    setResult(null);
  }

  async function make() {
    setMaking(true);
    const bytes = await mergePdfs(
      files.map((f) => f.bytes),
      files[0].name.replace(/\.pdf$/i, '')
    ).catch((e: unknown) => {
      say(message(e, 'Could not join the files'));
      return null;
    });
    setMaking(false);
    if (bytes) setResult({ bytes, name: outName(files[0].name, ' merged'), pageCount: pages });
  }

  return (
    <ToolFrame title="Merge PDFs" caption="Join several PDFs into one file, in the order you choose." kind="convert" tool={tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          <DropArea accept=".pdf,application/pdf" multiple title={files.length ? 'Add more PDFs' : 'Drop your PDFs here'} hint="Two or more files; put the list in order" types={['PDF']} icon={<MergePdf size={28} />} compact={files.length > 0} onFiles={(f) => void add(f)} />
          {loading ? <Progress label="Opening files…" /> : null}
          {errors.map((e) => (
            <div key={e} className="notice">
              {e}
            </div>
          ))}
          {files.length ? (
            <div className="pdf-files" onDragEnd={() => setDrag(null)}>
              {files.map((f, i) => (
                <MergeRow
                  key={f.key}
                  pdf={f}
                  index={i}
                  count={files.length}
                  drag={drag}
                  setDrag={setDrag}
                  move={move}
                  remove={() => {
                    setFiles((cur) => cur.filter((x) => x.key !== f.key));
                    setResult(null);
                  }}
                />
              ))}
              <div className="pdf-row">
                <span className="caption grow">Drag, or use the arrows, to change the order.</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setFiles((cur) => [...cur].reverse());
                    setResult(null);
                  }}>
                  <ArrowDownUp size={15} /> Reverse
                </button>
              </div>
            </div>
          ) : null}
          {files.length ? (
            <button type="button" className="btn btn-primary pdf-convert-btn" disabled={files.length < 2 || making} onClick={() => void make()}>
              <MergePdf size={19} /> {making ? 'Joining…' : files.length < 2 ? 'Add one more PDF' : `Merge ${files.length} files · ${pages} pages`}
            </button>
          ) : null}
        </div>
        <div className="pdf-main">
          {result ? (
            <PdfResult file={result.value} charge={charge} onReset={() => setResult(null)} title="Merged" />
          ) : (
            <Empty icon={<MergePdf size={28} />} title="One file from many" text="Add PDFs, put them in order, then merge. Pages keep their size and text stays selectable." />
          )}
        </div>
      </div>
      {toast}
    </ToolFrame>
  );
}

/* ------------------------------------------------------------------ split / extract */

type SplitMode = 'extract' | 'ranges' | 'every' | 'each';

/** [0,1,2,4] → "1-3, 5" */
function rangesText(pages: number[]) {
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j += 1;
    parts.push(i === j ? `${sorted[i] + 1}` : `${sorted[i] + 1}-${sorted[j] + 1}`);
    i = j + 1;
  }
  return parts.join(', ');
}

export function SplitPdf() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [mode, setMode] = useState<SplitMode>('extract');
  const [text, setText] = useState('');
  const [every, setEvery] = useState(2);
  const [making, setMaking] = useState(false);
  const [result, setResult] = useResult<ResultFile | OutFile[]>();
  const charge = useCharge(tool, 'convert', result?.id ?? '', say);
  const thumbs = usePageImages(pdf?.bytes ?? null, 400, 180);

  const parsed = useMemo(() => {
    if (!pdf || (mode !== 'extract' && mode !== 'ranges')) return { pages: [] as number[], error: null as string | null };
    if (!text.trim()) return { pages: [], error: null };
    try {
      return { pages: parsePageRanges(text, pdf.pageCount), error: null };
    } catch (e) {
      return { pages: [], error: message(e, 'Check the pages') };
    }
  }, [pdf, mode, text]);
  const picked = new Set(parsed.pages);

  function toggle(i: number) {
    const next = new Set(picked);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setText(rangesText([...next]));
    setResult(null);
  }

  function groups(): number[][] {
    if (!pdf) return [];
    if (mode === 'each') return groupsOf(pdf.pageCount, 1);
    if (mode === 'every') return groupsOf(pdf.pageCount, Math.max(1, every));
    if (mode === 'extract') return [parsePageRanges(text, pdf.pageCount)];
    return text
      .split(/[,;]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => parsePageRanges(t, pdf.pageCount));
  }

  async function make() {
    if (!pdf) return;
    setMaking(true);
    const made = await Promise.resolve()
      .then(async () => {
        const g = groups();
        return { g, outs: await splitPdf(pdf.bytes, g) };
      })
      .catch((e: unknown) => {
        say(message(e, 'Could not split the PDF'));
        return null;
      });
    setMaking(false);
    if (!made) return;
    const { g, outs } = made;
    if (outs.length === 1) {
      setResult({ bytes: outs[0], name: outName(pdf.name, ` pages ${rangesText(g[0]).replace(/\s/g, '')}`), pageCount: g[0].length });
    } else {
      setResult(
        outs.map((bytes, i) => ({
          bytes,
          type: 'application/pdf',
          pages: g[i].length,
          name: outName(pdf.name, g[i].length === 1 ? ` page ${g[i][0] + 1}` : ` pages ${g[i][0] + 1}-${g[i][g[i].length - 1] + 1}`),
          thumb: thumbs[g[i][0]],
        }))
      );
    }
  }

  const count = !pdf ? 0 : mode === 'each' ? pdf.pageCount : mode === 'every' ? Math.ceil(pdf.pageCount / Math.max(1, every)) : mode === 'extract' ? (parsed.pages.length ? 1 : 0) : text.split(/[,;]+/).filter((t) => t.trim()).length;
  const ready = !!pdf && count > 0 && !parsed.error;

  return (
    <ToolFrame title="Split or extract pages" caption="Take out the pages you need, or cut a PDF into parts." kind="convert" tool={tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          <OnePdf
            loaded={pdf}
            onLoad={(p) => {
              setPdf(p);
              setText('');
              setResult(null);
            }}
            onClear={() => {
              setPdf(null);
              setResult(null);
            }}
          />
          {pdf ? (
            <div className="card pdf-card">
              <h3>
                <SplitIcon size={17} /> How to split
              </h3>
              <Segmented
                value={mode}
                options={[
                  { value: 'extract' as const, label: 'Pick pages' },
                  { value: 'ranges' as const, label: 'By ranges' },
                  { value: 'every' as const, label: 'Every N' },
                  { value: 'each' as const, label: 'Each page' },
                ]}
                onChange={(m) => {
                  setMode(m);
                  setResult(null);
                }}
              />
              {mode === 'extract' || mode === 'ranges' ? (
                <label className="pdf-field">
                  {mode === 'extract' ? 'Pages to keep, in this order (or click them)' : 'One file per range, e.g. 1-3, 4-6, 7-'}
                  <input
                    type="text"
                    value={text}
                    placeholder={mode === 'extract' ? '1-3, 5, 8' : '1-3, 4-6, 7-'}
                    onChange={(e) => {
                      setText(e.target.value);
                      setResult(null);
                    }}
                  />
                </label>
              ) : null}
              {mode === 'every' ? (
                <label className="pdf-field">
                  Pages in each part
                  <NumberInput integer min={1} max={pdf.pageCount} value={every} onChange={(n) => (setEvery(n), setResult(null))} />
                </label>
              ) : null}
              {parsed.error ? <div className="notice">{parsed.error}</div> : null}
              <button type="button" className="btn btn-primary pdf-convert-btn" disabled={!ready || making} onClick={() => void make()}>
                <SplitIcon size={19} /> {making ? 'Splitting…' : count > 1 ? `Make ${count} files` : mode === 'extract' && parsed.pages.length ? `Extract ${parsed.pages.length} ${parsed.pages.length === 1 ? 'page' : 'pages'}` : 'Choose pages first'}
              </button>
            </div>
          ) : null}
        </div>
        <div className="pdf-main">
          {result ? (
            Array.isArray(result.value) ? (
              <MultiResult files={result.value} zipName={outName(pdf?.name ?? 'split', ' split').replace(/\.pdf$/, '.zip')} charge={charge} onReset={() => setResult(null)} title="Your parts are ready" />
            ) : (
              <PdfResult file={result.value} charge={charge} onReset={() => setResult(null)} title="Pages extracted" />
            )
          ) : pdf ? (
            <div className="pdf-pages">
              {Array.from({ length: pdf.pageCount }, (_, i) => (
                <button key={i} type="button" className={`pdf-thumb${picked.has(i) ? ' sel' : ''}`} style={{ border: 0, background: 'none', cursor: mode === 'extract' ? 'pointer' : 'default' }} onClick={() => mode === 'extract' && toggle(i)} aria-pressed={picked.has(i)}>
                  <div className="paper" style={{ aspectRatio: `${pdf.pages[i].width} / ${pdf.pages[i].height}` }}>
                    {thumbs[i] ? <img src={thumbs[i]} alt={`Page ${i + 1}`} /> : null}
                  </div>
                  <span className="num">{i + 1}</span>
                </button>
              ))}
            </div>
          ) : (
            <Empty icon={<SplitIcon size={28} />} title="Only the pages you need" text="Open a PDF, click the pages to keep or type ranges like 1-3, 5. Everything happens in this browser." />
          )}
        </div>
      </div>
      {toast}
    </ToolFrame>
  );
}

/* ------------------------------------------------------------------ organise */

type OrgPage = { id: string; index: number | null; rotate: number };

export function OrganizePdf() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [pages, setPages] = useState<OrgPage[]>([]);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [drag, setDrag] = useState<Drag>(null);
  const [making, setMaking] = useState(false);
  const [result, setResult] = useResult<ResultFile>();
  const charge = useCharge(tool, 'convert', result?.id ?? '', say);
  const thumbs = usePageImages(pdf?.bytes ?? null, 400, 200);

  function load(p: LoadedPdf) {
    setPdf(p);
    setPages(Array.from({ length: p.pageCount }, (_, index) => ({ id: nextKey(), index, rotate: 0 })));
    setSel(new Set());
    setResult(null);
  }
  function update(fn: (cur: OrgPage[]) => OrgPage[]) {
    setPages(fn);
    setResult(null);
  }
  const turn = (ids: Set<string>, by: number) => update((cur) => cur.map((p) => (ids.has(p.id) ? { ...p, rotate: (p.rotate + by + 360) % 360 } : p)));
  const remove = (ids: Set<string>) => {
    update((cur) => cur.filter((p) => !ids.has(p.id)));
    setSel(new Set());
  };
  function insertBlank() {
    update((cur) => {
      const last = cur.reduce((at, p, i) => (sel.has(p.id) ? i : at), cur.length - 1);
      const next = [...cur];
      next.splice(last + 1, 0, { id: nextKey(), index: null, rotate: 0 });
      return next;
    });
  }
  function move(from: number, to: number) {
    update((cur) => moved(cur, from, to));
  }
  const changed = !!pdf && (pages.length !== pdf.pageCount || pages.some((p, i) => p.index !== i || p.rotate));

  async function make() {
    if (!pdf) return;
    setMaking(true);
    const picks: PagePick[] = pages.map((p, i) => {
      if (p.index !== null) return { src: 0, index: p.index, rotate: p.rotate };
      const near = pages.slice(0, i).reverse().find((q) => q.index !== null) ?? pages.find((q) => q.index !== null);
      const size = near && near.index !== null ? pdf.pages[near.index] : A4_PT;
      return { src: 0, index: null, blankSize: { width: size.width, height: size.height } };
    });
    const bytes = await assemblePdf([pdf.bytes], picks).catch((e: unknown) => {
      say(message(e, 'Could not save the pages'));
      return null;
    });
    setMaking(false);
    if (bytes) setResult({ bytes, name: outName(pdf.name, ' organised'), pageCount: pages.length });
  }

  return (
    <ToolFrame title="Organise pages" caption="Drag pages, or use the arrows, to reorder. Turn, delete or add blank pages, then save." kind="convert" tool={tool} wide>
      {!pdf ? (
        <div style={{ maxWidth: 560, margin: '0 auto', display: 'grid', gap: 12 }}>
          <OnePdf loaded={null} onLoad={load} onClear={() => undefined} />
          <Honest>Text, links and form fields stay as they are; only the order and turn of pages change.</Honest>
        </div>
      ) : result ? (
        <PdfResult file={result.value} charge={charge} onReset={() => setResult(null)} title="Pages saved" extra={<button type="button" className="btn btn-ghost btn-sm" onClick={() => setResult(null)}>Back to pages</button>} />
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          <div className="card pdf-row" style={{ padding: 10, position: 'sticky', top: 8, zIndex: 3 }}>
            <FileChip name={pdf.name} meta={`${pages.length} of ${pdf.pageCount} pages`} onRemove={() => (setPdf(null), setPages([]))} />
            <span className="grow" />
            <span className="caption">{sel.size ? `${sel.size} selected` : 'Click pages to select'}</span>
            <button type="button" className="btn btn-ghost btn-sm" disabled={!sel.size} onClick={() => turn(sel, -90)}>
              <RotateCcw size={15} /> Left
            </button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={!sel.size} onClick={() => turn(sel, 90)}>
              <RotateCw size={15} /> Right
            </button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={!sel.size || sel.size >= pages.length} onClick={() => remove(sel)}>
              <Trash2 size={15} /> Delete
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={insertBlank}>
              <FilePlus2 size={15} /> Blank page
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => update((cur) => [...cur].reverse())}>
              <ArrowDownUp size={15} /> Reverse
            </button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={!changed} onClick={() => load(pdf)}>
              <Undo2 size={15} /> Reset
            </button>
            <button type="button" className="btn btn-primary" disabled={!pages.length || making} onClick={() => void make()}>
              {making ? 'Saving…' : 'Save PDF'}
            </button>
          </div>
          <div className="pdf-pages" onDragEnd={() => setDrag(null)}>
            {pages.map((p, i) => {
              const info = p.index !== null ? pdf.pages[p.index] : null;
              const swap = p.rotate % 180 !== 0;
              const ratio = info ? (swap ? `${info.height} / ${info.width}` : `${info.width} / ${info.height}`) : undefined;
              return (
                <div
                  key={p.id}
                  className={`pdf-thumb${sel.has(p.id) ? ' sel' : ''}${dropClass(drag, i)}`}
                  draggable
                  onDragStart={() => setDrag({ from: i, over: i })}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (drag && drag.over !== i) setDrag({ ...drag, over: i });
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (drag) move(drag.from, i);
                    setDrag(null);
                  }}>
                  <div
                    className={`paper${p.index === null ? ' blank' : ''}`}
                    style={{ aspectRatio: ratio, cursor: 'pointer', ...(dropLine(drag, i) && { boxShadow: '4px 0 0 var(--green)' }) }}
                    role="checkbox"
                    aria-checked={sel.has(p.id)}
                    tabIndex={0}
                    aria-label={p.index === null ? 'Blank page' : `Page ${p.index + 1}`}
                    onClick={() =>
                      setSel((cur) => {
                        const next = new Set(cur);
                        if (next.has(p.id)) next.delete(p.id);
                        else next.add(p.id);
                        return next;
                      })
                    }>
                    {p.index !== null && thumbs[p.index] ? (
                      <img
                        src={thumbs[p.index]}
                        alt=""
                        style={swap ? { position: 'absolute', left: '50%', top: '50%', width: `${(info!.width / info!.height) * 100}%`, maxWidth: 'none', transform: `translate(-50%, -50%) rotate(${p.rotate}deg)` } : { transform: p.rotate ? `rotate(${p.rotate}deg)` : undefined }}
                      />
                    ) : null}
                  </div>
                  <span className="tools" style={{ alignItems: 'center' }}>
                    <button type="button" className="icon-btn" aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, i - 1)}>
                      <ArrowLeft size={15} />
                    </button>
                    <span className="num" style={{ minWidth: 48, textAlign: 'center' }}>{p.index === null ? 'Blank' : `Page ${p.index + 1}`}</span>
                    <button type="button" className="icon-btn" aria-label="Move later" disabled={i === pages.length - 1} onClick={() => move(i, i + 1)}>
                      <ArrowRight size={15} />
                    </button>
                  </span>
                  <span className="tools">
                    <button type="button" className="icon-btn" aria-label="Turn left" onClick={() => turn(new Set([p.id]), -90)}>
                      <RotateCcw size={15} />
                    </button>
                    <button type="button" className="icon-btn" aria-label="Turn right" onClick={() => turn(new Set([p.id]), 90)}>
                      <RotateCw size={15} />
                    </button>
                    <button type="button" className="icon-btn" aria-label="Delete page" disabled={pages.length < 2} onClick={() => remove(new Set([p.id]))}>
                      <Trash2 size={15} />
                    </button>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {toast}
    </ToolFrame>
  );
}

/* ------------------------------------------------------------------ compress */

const COMPRESS = {
  strong: { label: 'Smallest', maxSide: 1100, quality: 0.6, note: 'Pictures fine on a phone screen' },
  balanced: { label: 'Balanced', maxSide: 1600, quality: 0.72, note: 'Good for WhatsApp, email and upload forms' },
  light: { label: 'Best quality', maxSide: 2400, quality: 0.82, note: 'Pictures stay sharp in print' },
} as const;

type Compressed = { file: ResultFile; before: number; recoded: number; images: number };

export function CompressPdf() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [level, setLevel] = useState<keyof typeof COMPRESS>('balanced');
  const [gray, setGray] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [result, setResult] = useResult<Compressed>();
  /** "Nothing to gain": shown instead of a result (nothing to download, nothing counted). */
  const [already, setAlready] = useState<string | null>(null);
  const charge = useCharge(tool, 'convert', result?.id ?? '', say);

  async function make() {
    if (!pdf) return;
    const preset = COMPRESS[level];
    setAlready(null);
    setProgress({ done: 0, total: 1 });
    const out = await compressPdf(pdf.bytes, { maxSide: preset.maxSide, quality: preset.quality, gray, onProgress: (done, total) => setProgress({ done, total: Math.max(1, total) }) }, recodeImage).catch((e: unknown) => {
      say(message(e, 'Could not compress this PDF'));
      return null;
    });
    setProgress(null);
    if (!out) return;
    // Never offer (or count) a file that is not really smaller.
    if (out.bytes.length >= pdf.bytes.length * 0.97) {
      setAlready(
        out.images === 0
          ? 'This PDF is already as small as it gets: it has no pictures to shrink, only text and drawings, which are stored compactly. Keep the original.'
          : `This PDF is already as small as it gets at “${preset.label}”${level !== 'strong' ? '. Try “Smallest”' : ''}. Keep the original; nothing was counted.`
      );
      return;
    }
    setResult({ file: { bytes: out.bytes, name: outName(pdf.name, ' small'), pageCount: pdf.pageCount }, before: pdf.bytes.length, recoded: out.recoded, images: out.images });
  }

  const saved = result ? 1 - result.value.file.bytes.length / result.value.before : 0;
  const reset = () => (setResult(null), setAlready(null));

  return (
    <ToolFrame title="Compress PDF" caption="A smaller file for WhatsApp, email and upload forms." kind="convert" tool={tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          <OnePdf loaded={pdf} onLoad={(p) => (setPdf(p), reset())} onClear={() => (setPdf(null), reset())} />
          {pdf ? (
            <div className="card pdf-card">
              <h3>
                <Minimize2 size={17} /> Size
              </h3>
              <Segmented value={level} options={(Object.keys(COMPRESS) as (keyof typeof COMPRESS)[]).map((k) => ({ value: k, label: COMPRESS[k].label }))} onChange={(v) => (setLevel(v), reset())} />
              <span className="caption">{COMPRESS[level].note}</span>
              <Toggle label="Black and white pictures (smaller still)" checked={gray} onChange={(v) => (setGray(v), reset())} />
              <button type="button" className="btn btn-primary pdf-convert-btn" disabled={!!progress} onClick={() => void make()}>
                <Minimize2 size={19} /> {progress ? 'Compressing…' : 'Compress'}
              </button>
              <Honest>Only the pictures are made smaller. Text stays text: still sharp, selectable and searchable.</Honest>
            </div>
          ) : null}
          {progress ? <Progress label="Shrinking pictures…" done={progress.done} total={progress.total} /> : null}
          {already ? (
            <div className="notice" role="status">
              {already}
            </div>
          ) : null}
        </div>
        <div className="pdf-main">
          {result ? (
            <PdfResult
              file={result.value.file}
              charge={charge}
              onReset={reset}
              title={`${Math.round(saved * 100)}% smaller`}
              note={
                <div className="pdf-stats" style={{ justifyContent: 'flex-start' }}>
                  <div>
                    <b>{sizeLabel(result.value.before)}</b> before
                  </div>
                  <div className="plus">
                    <b>{sizeLabel(result.value.file.bytes.length)}</b> after
                  </div>
                  <div>
                    <b>{result.value.recoded}</b> of {result.value.images} {result.value.images === 1 ? 'picture' : 'pictures'} made smaller
                  </div>
                </div>
              }
            />
          ) : (
            <Empty icon={<Minimize2 size={28} />} title="Make it fit" text="Scanned PDFs and photo-heavy files often shrink to a fraction of their size. Files of only text are already small." />
          )}
        </div>
      </div>
      {toast}
    </ToolFrame>
  );
}

/* ------------------------------------------------------------------ page numbers */

export function PageNumbers() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [position, setPosition] = useState<NumberPosition>('bottom-center');
  const [format, setFormat] = useState<NumberFormat>('page-n-of-N');
  const [start, setStart] = useState(1);
  const [skipFirst, setSkipFirst] = useState(false);
  const [sizePt, setSize] = useState(10);
  const [making, setMaking] = useState(false);
  const [result, setResult] = useResult<ResultFile>();
  const charge = useCharge(tool, 'convert', result?.id ?? '', say);
  const reset = <T,>(set: (v: T) => void) => (v: T) => (set(v), setResult(null));
  const total = pdf ? start + pdf.pageCount - (skipFirst ? 2 : 1) : 0;

  async function make() {
    if (!pdf) return;
    setMaking(true);
    const bytes = await addPageNumbers(pdf.bytes, { position, format, start, skipFirst, sizePt }).catch((e: unknown) => {
      say(message(e, 'Could not number the pages'));
      return null;
    });
    setMaking(false);
    if (bytes) setResult({ bytes, name: outName(pdf.name, ' numbered'), pageCount: pdf.pageCount });
  }

  return (
    <ToolFrame title="Add page numbers" caption="1, 2, 3… or “Page 1 of 9”, where you want them." kind="convert" tool={tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          <OnePdf loaded={pdf} onLoad={(p) => (setPdf(p), setResult(null))} onClear={() => (setPdf(null), setResult(null))} />
          {pdf ? (
            <div className="card pdf-card">
              <h3>
                <Hash size={17} /> Numbers
              </h3>
              <Segmented
                label="Style"
                value={format}
                options={(['n', 'n-of-N', 'page-n', 'page-n-of-N'] as const).map((f) => ({ value: f, label: pageNumberText(f, start, Math.max(start, total)) }))}
                onChange={reset(setFormat)}
              />
              <Segmented
                label="Where"
                value={position}
                options={[
                  { value: 'bottom-left' as const, label: '↙ Left' },
                  { value: 'bottom-center' as const, label: '↓ Centre' },
                  { value: 'bottom-right' as const, label: '↘ Right' },
                  { value: 'top-right' as const, label: '↗ Top right' },
                ]}
                onChange={reset(setPosition)}
              />
              <Segmented label="Size" value={sizePt} options={[{ value: 8, label: 'Small' }, { value: 10, label: 'Normal' }, { value: 13, label: 'Large' }]} onChange={reset(setSize)} />
              <label className="pdf-field">
                First number
                <NumberInput integer min={0} max={9999} value={start} onChange={(n) => (setStart(n), setResult(null))} />
              </label>
              <Toggle label="No number on the first page (cover)" checked={skipFirst} onChange={reset(setSkipFirst)} />
              <button type="button" className="btn btn-primary pdf-convert-btn" disabled={making} onClick={() => void make()}>
                <Hash size={19} /> {making ? 'Numbering…' : 'Add numbers'}
              </button>
            </div>
          ) : null}
        </div>
        <div className="pdf-main">
          {result ? (
            <PdfResult file={result.value} charge={charge} onReset={() => setResult(null)} title="Pages numbered" />
          ) : (
            <Empty icon={<Hash size={28} />} title="Numbered, neatly" text="Numbers sit upright even on turned or sideways pages. Text in the PDF stays selectable." />
          )}
        </div>
      </div>
      {toast}
    </ToolFrame>
  );
}

/* ------------------------------------------------------------------ watermark */

const WM_PRESETS = ['COPY', 'CONFIDENTIAL', 'DRAFT', 'ORIGINAL', 'SAMPLE', 'NOT FOR SALE'];
const WM_COLORS = ['#888888', '#d32f2f', '#1565c0', '#00a14b', '#000000'];

export function WatermarkPdf() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [text, setText] = useState('COPY');
  const [layout, setLayout] = useState<'center' | 'tiled'>('center');
  const [opacity, setOpacity] = useState(0.18);
  const [angle, setAngle] = useState(45);
  const [color, setColor] = useState('#888888');
  const [making, setMaking] = useState(false);
  const [result, setResult] = useResult<ResultFile>();
  const charge = useCharge(tool, 'convert', result?.id ?? '', say);
  const reset = <T,>(set: (v: T) => void) => (v: T) => (set(v), setResult(null));

  async function make() {
    if (!pdf) return;
    setMaking(true);
    const bytes = await addWatermark(pdf.bytes, { text, layout, opacity, angle, color }, canvasTextRaster).catch((e: unknown) => {
      say(message(e, 'Could not add the watermark'));
      return null;
    });
    setMaking(false);
    if (bytes) setResult({ bytes, name: outName(pdf.name, ` ${text.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').slice(0, 20)}`), pageCount: pdf.pageCount });
  }

  return (
    <ToolFrame title="Watermark" caption="Stamp COPY, CONFIDENTIAL or your own words across every page." kind="convert" tool={tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          <OnePdf loaded={pdf} onLoad={(p) => (setPdf(p), setResult(null))} onClear={() => (setPdf(null), setResult(null))} />
          {pdf ? (
            <div className="card pdf-card">
              <h3>
                <Stamp size={17} /> Watermark
              </h3>
              <label className="pdf-field">
                Text (any language)
                <input type="text" value={text} maxLength={60} onChange={(e) => (setText(e.target.value), setResult(null))} />
              </label>
              <div className="pdf-row">
                {WM_PRESETS.map((p) => (
                  <button key={p} type="button" className={`pdf-pick${text === p ? ' on' : ''}`} onClick={() => (setText(p), setResult(null))}>
                    {p}
                  </button>
                ))}
              </div>
              <Segmented label="Layout" value={layout} options={[{ value: 'center' as const, label: 'Once, centred' }, { value: 'tiled' as const, label: 'Repeated' }]} onChange={reset(setLayout)} />
              <Segmented label="Angle" value={angle} options={[{ value: 0, label: 'Flat' }, { value: 30, label: '30°' }, { value: 45, label: '45°' }, { value: 90, label: 'Upright' }]} onChange={reset(setAngle)} />
              <label className="pdf-field">
                Strength · {Math.round(opacity * 100)}%
                <input type="range" min={0.06} max={0.6} step={0.02} value={opacity} onChange={(e) => (setOpacity(Number(e.target.value)), setResult(null))} />
              </label>
              <div className="pdf-field">
                Colour
                <div className="pdf-swatches">
                  {WM_COLORS.map((c) => (
                    <button key={c} type="button" aria-label={c} className={`pdf-swatch${color === c ? ' on' : ''}`} style={{ background: c }} onClick={() => (setColor(c), setResult(null))} />
                  ))}
                </div>
              </div>
              <button type="button" className="btn btn-primary pdf-convert-btn" disabled={making || !text.trim()} onClick={() => void make()}>
                <Stamp size={19} /> {making ? 'Stamping…' : 'Add watermark'}
              </button>
            </div>
          ) : null}
        </div>
        <div className="pdf-main">
          {result ? (
            <PdfResult file={result.value} charge={charge} onReset={() => setResult(null)} title="Watermark added" />
          ) : (
            <Empty icon={<Stamp size={28} />} title="Marked as yours" text="Useful for copies of ID cards and certificates you hand over. Hindi and other scripts work too." />
          )}
        </div>
      </div>
      {toast}
    </ToolFrame>
  );
}

/* ------------------------------------------------------------------ PDF → images */

/** Every page of a PDF as an image file, one at a time. */
async function pagesAsImages(bytes: Uint8Array, dpi: number, type: 'image/png' | 'image/jpeg', made: (index: number, bytes: Uint8Array) => OutFile): Promise<OutFile[]> {
  const doc = await openPdfjs(bytes);
  const files: OutFile[] = [];
  const draw = async () => {
    for (let i = 0; i < doc.numPages; i += 1) {
      const { canvas } = await renderPdfPage(doc, i, { scale: dpi / 72 });
      const out = await canvasBytes(canvas, type, 0.9);
      canvas.width = canvas.height = 0;
      files.push(made(i, out));
    }
  };
  const failed = await draw().then(
    () => null,
    (e: unknown) => e
  );
  void doc.loadingTask.destroy();
  if (failed) throw failed;
  return files;
}

export function PdfToImages() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [format, setFormat] = useState<'png' | 'jpg'>('jpg');
  const [dpi, setDpi] = useState(150);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [result, setResult] = useResult<OutFile[]>();
  const charge = useCharge(tool, 'convert', result?.id ?? '', say);
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  async function make() {
    if (!pdf) return;
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current = [];
    setProgress({ done: 0, total: pdf.pageCount });
    const base = pdf.name.replace(/\.pdf$/i, '');
    const pad = String(pdf.pageCount).length;
    const type = format === 'png' ? 'image/png' : 'image/jpeg';
    // Everything inside the catch: a file pdf.js refuses must not leave the spinner running.
    const files = await pagesAsImages(pdf.bytes, dpi, type, (i, bytes) => {
      const thumb = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
      urls.current.push(thumb);
      setProgress({ done: i + 1, total: pdf.pageCount });
      return { name: `${base} page ${String(i + 1).padStart(pad, '0')}.${format}`, bytes, type, thumb };
    }).catch((e: unknown) => {
      say(message(e, 'Could not draw the pages'));
      return null;
    });
    setProgress(null);
    if (files) setResult(files);
  }

  return (
    <ToolFrame title="PDF to images" caption="Every page as a picture, for WhatsApp, slides or forms that want a JPG." kind="convert" tool={tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          <OnePdf loaded={pdf} onLoad={(p) => (setPdf(p), setResult(null))} onClear={() => (setPdf(null), setResult(null))} />
          {pdf ? (
            <div className="card pdf-card">
              <h3>
                <Images size={17} /> Pictures
              </h3>
              <Segmented label="Format" value={format} options={[{ value: 'jpg' as const, label: 'JPG (smaller)' }, { value: 'png' as const, label: 'PNG (sharp)' }]} onChange={(v) => (setFormat(v), setResult(null))} />
              <Segmented label="Quality" value={dpi} options={[{ value: 96, label: 'Screen' }, { value: 150, label: 'Normal' }, { value: 220, label: 'High' }, { value: 300, label: 'Print' }]} onChange={(v) => (setDpi(v), setResult(null))} />
              <button type="button" className="btn btn-primary pdf-convert-btn" disabled={!!progress} onClick={() => void make()}>
                <Images size={19} /> {progress ? 'Drawing pages…' : `Make ${pdf.pageCount} ${pdf.pageCount === 1 ? 'picture' : 'pictures'}`}
              </button>
            </div>
          ) : null}
          {progress ? <Progress label="Drawing pages…" done={progress.done} total={progress.total} /> : null}
        </div>
        <div className="pdf-main">
          {result && pdf ? (
            <MultiResult files={result.value} zipName={`${pdf.name.replace(/\.pdf$/i, '')} images.zip`} charge={charge} onReset={() => setResult(null)} title={result.value.length === 1 ? 'Your picture is ready' : 'Your pictures are ready'} />
          ) : (
            <Empty icon={<Upload size={28} />} title="Pages as pictures" text="Choose JPG for sharing or PNG for crisp text. Download one page or all of them in a ZIP." />
          )}
        </div>
      </div>
      {toast}
    </ToolFrame>
  );
}
