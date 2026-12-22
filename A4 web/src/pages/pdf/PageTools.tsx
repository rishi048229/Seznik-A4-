import {
  ArrowDownUp,
  Combine,
  Download,
  FileArchive,
  FilePlus2,
  GripVertical,
  Hash,
  Images,
  Minimize2,
  RotateCcw,
  RotateCw,
  Scissors,
  Stamp,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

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
  rasterPagesToPdf,
  splitPdf,
  type NumberFormat,
  type NumberPosition,
  type PageInfo,
  type PagePick,
} from '@/lib/convert/pdf-tools';
import { Segmented, Toggle } from '~/components/ui';
import { canvasBytes, canvasTextRaster, downloadBytes, fileBytes, openPdfjs, renderPdfPage, sizeLabel } from '~/lib/pdf/render';
import { useToolUsage } from '~/lib/tools-usage';

import { DropArea, FileChip, Honest, PdfResult, Progress, ToolFrame, outName, useCharge, useToastLine, type ResultFile } from './parts';

/* ------------------------------------------------------------------ shared */

type LoadedPdf = { key: string; name: string; bytes: Uint8Array; pageCount: number; pages: PageInfo[] };

let keySeq = 0;
const nextKey = () => `k${Date.now().toString(36)}${(keySeq += 1)}`;

async function readPdf(file: File): Promise<LoadedPdf> {
  if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') throw new Error(`${file.name} is not a PDF.`);
  const bytes = await fileBytes(file);
  const info = await pdfInfo(bytes).catch((e: unknown) => {
    throw new Error(e instanceof Error ? e.message.replace(/^This PDF/, file.name) : `${file.name} could not be read.`);
  });
  return { key: nextKey(), name: file.name, bytes, pageCount: info.pageCount, pages: info.pages };
}

const message = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

/** Page pictures of a PDF, drawn one by one so the first ones show quickly. */
function usePageImages(bytes: Uint8Array | null, max = 400, width = 220) {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    if (!bytes) return;
    let cancelled = false;
    const made: string[] = [];
    void (async () => {
      const pdf = await openPdfjs(bytes).catch(() => null);
      if (!pdf) return;
      try {
        for (let i = 0; i < Math.min(max, pdf.numPages) && !cancelled; i += 1) {
          const { canvas } = await renderPdfPage(pdf, i, { maxWidth: width });
          const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.82));
          canvas.width = canvas.height = 0;
          if (!blob || cancelled) break;
          made.push(URL.createObjectURL(blob));
          setUrls([...made]);
        }
      } finally {
        void pdf.loadingTask.destroy();
      }
    })();
    return () => {
      cancelled = true;
      made.forEach((u) => URL.revokeObjectURL(u));
      setUrls([]);
    };
  }, [bytes, max, width]);
  return urls;
}

/** One PDF in: the drop zone, then the file's chip. */
function OnePdf({ loaded, onLoad, onClear, title = 'Drop a PDF here' }: { loaded: LoadedPdf | null; onLoad: (pdf: LoadedPdf) => void; onClear: () => void; title?: string }) {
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
      {error ? <div className="notice">{error}</div> : null}
    </>
  );
}

function Empty({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="card pdf-panel">
      <span className="big-ico">{icon}</span>
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}

/** A changing result id, so each new result is charged once. */
function useResult<T>() {
  const [result, setResult] = useState<{ id: string; value: T } | null>(null);
  return [result, (value: T | null) => setResult(value === null ? null : { id: nextKey(), value })] as const;
}

/* ------------------------------------------------------------------ several files out */

type OutFile = { name: string; bytes: Uint8Array; type: string; pages?: number; thumb?: string };

async function zipBytes(files: OutFile[]) {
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

function MultiResult({ files, zipName, charge, onReset, title }: { files: OutFile[]; zipName: string; charge: () => Promise<boolean>; onReset: () => void; title: string }) {
  const [toast, say] = useToastLine();
  const [zipping, setZipping] = useState(false);
  const total = files.reduce((s, f) => s + f.bytes.length, 0);
  async function one(f: OutFile) {
    if (!(await charge())) return;
    downloadBytes(f.bytes, f.name, f.type);
  }
  async function all() {
    if (!(await charge())) return;
    setZipping(true);
    try {
      downloadBytes(await zipBytes(files), zipName, 'application/zip');
      say('Saved to your downloads');
    } catch (e) {
      say(message(e, 'Could not make the ZIP'));
    } finally {
      setZipping(false);
    }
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

/* ------------------------------------------------------------------ merge */

function MergeRow({ pdf, index, drag, setDrag, move, remove }: { pdf: LoadedPdf; index: number; drag: { from: number; over: number } | null; setDrag: (d: { from: number; over: number } | null) => void; move: (from: number, to: number) => void; remove: () => void }) {
  const first = usePageImages(pdf.bytes, 1, 96);
  return (
    <FileChip
      name={pdf.name}
      meta={`${pdf.pageCount} ${pdf.pageCount === 1 ? 'page' : 'pages'} · ${sizeLabel(pdf.bytes.length)}`}
      thumb={first[0]}
      grip={<GripVertical size={16} />}
      draggable
      className={`pdf-file${drag?.from === index ? ' dragging' : ''}${drag && drag.over === index && drag.from !== index ? ' drop-before' : ''}`}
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

export function MergePdfs() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [files, setFiles] = useState<LoadedPdf[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null);
  const [making, setMaking] = useState(false);
  const [result, setResult] = useResult<ResultFile>();
  const charge = useCharge(tool, 'convert', result?.id ?? '', say);
  const pages = files.reduce((s, f) => s + f.pageCount, 0);

  async function add(list: File[]) {
    setLoading(true);
    const errs: string[] = [];
    const ok: LoadedPdf[] = [];
    for (const file of list.slice(0, 50)) {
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
    setFiles((cur) => {
      const next = [...cur];
      const [x] = next.splice(from, 1);
      next.splice(to > from ? to - 1 : to, 0, x);
      return next;
    });
    setResult(null);
  }

  async function make() {
    setMaking(true);
    try {
      const bytes = await mergePdfs(
        files.map((f) => f.bytes),
        files[0].name.replace(/\.pdf$/i, '')
      );
      setResult({ bytes, name: outName(files[0].name, ' merged'), pageCount: pages });
    } catch (e) {
      say(message(e, 'Could not join the files'));
    } finally {
      setMaking(false);
    }
  }

  return (
    <ToolFrame title="Merge PDFs" caption="Join several PDFs into one file, in the order you choose." kind="convert" tool={tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          <DropArea accept=".pdf,application/pdf" multiple title={files.length ? 'Add more PDFs' : 'Drop your PDFs here'} hint="Two or more files; drag the list to set the order" types={['PDF']} icon={<Combine size={28} />} compact={files.length > 0} onFiles={(f) => void add(f)} />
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
                <span className="caption grow">Drag to change the order.</span>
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
              <Combine size={19} /> {making ? 'Joining…' : files.length < 2 ? 'Add one more PDF' : `Merge ${files.length} files · ${pages} pages`}
            </button>
          ) : null}
        </div>
        <div className="pdf-main">
          {result ? (
            <PdfResult file={result.value} charge={charge} onReset={() => setResult(null)} title="Merged" />
          ) : (
            <Empty icon={<Combine size={28} />} title="One file from many" text="Add PDFs, put them in order, then merge. Pages keep their size and text stays selectable." />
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
    try {
      const g = groups();
      const outs = await splitPdf(pdf.bytes, g);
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
    } catch (e) {
      say(message(e, 'Could not split the PDF'));
    } finally {
      setMaking(false);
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
                <Scissors size={17} /> How to split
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
                  <input type="number" min={1} max={pdf.pageCount} value={every} onChange={(e) => (setEvery(Math.max(1, Number(e.target.value) || 1)), setResult(null))} />
                </label>
              ) : null}
              {parsed.error ? <div className="notice">{parsed.error}</div> : null}
              <button type="button" className="btn btn-primary pdf-convert-btn" disabled={!ready || making} onClick={() => void make()}>
                <Scissors size={19} /> {making ? 'Splitting…' : count > 1 ? `Make ${count} files` : mode === 'extract' && parsed.pages.length ? `Extract ${parsed.pages.length} ${parsed.pages.length === 1 ? 'page' : 'pages'}` : 'Choose pages first'}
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
            <Empty icon={<Scissors size={28} />} title="Only the pages you need" text="Open a PDF, click the pages to keep or type ranges like 1-3, 5. Everything happens in this browser." />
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
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null);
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
    update((cur) => {
      const next = [...cur];
      const [x] = next.splice(from, 1);
      next.splice(to > from ? to - 1 : to, 0, x);
      return next;
    });
  }
  const changed = !!pdf && (pages.length !== pdf.pageCount || pages.some((p, i) => p.index !== i || p.rotate));

  async function make() {
    if (!pdf) return;
    setMaking(true);
    try {
      const picks: PagePick[] = pages.map((p, i) => {
        if (p.index !== null) return { src: 0, index: p.index, rotate: p.rotate };
        const near = pages.slice(0, i).reverse().find((q) => q.index !== null) ?? pages.find((q) => q.index !== null);
        const size = near && near.index !== null ? pdf.pages[near.index] : A4_PT;
        return { src: 0, index: null, blankSize: { width: size.width, height: size.height } };
      });
      const bytes = await assemblePdf([pdf.bytes], picks);
      setResult({ bytes, name: outName(pdf.name, ' organised'), pageCount: pages.length });
    } catch (e) {
      say(message(e, 'Could not save the pages'));
    } finally {
      setMaking(false);
    }
  }

  return (
    <ToolFrame title="Organise pages" caption="Drag to reorder. Turn, delete or add blank pages, then save." kind="convert" tool={tool} wide>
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
                  className={`pdf-thumb${sel.has(p.id) ? ' sel' : ''}${drag && drag.over === i && drag.from !== i ? ' drop-before' : ''}`}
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
                    style={{ aspectRatio: ratio, cursor: 'pointer' }}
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
                  <span className="num">{p.index === null ? 'Blank' : `Page ${p.index + 1}`}</span>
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
  strong: { label: 'Smallest', dpi: 96, quality: 0.6, note: 'Fine on a phone screen' },
  balanced: { label: 'Balanced', dpi: 130, quality: 0.72, note: 'Good for WhatsApp and email' },
  light: { label: 'Best quality', dpi: 180, quality: 0.82, note: 'Sharp prints' },
} as const;

export function CompressPdf() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [level, setLevel] = useState<keyof typeof COMPRESS>('balanced');
  const [gray, setGray] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [result, setResult] = useResult<ResultFile>();
  const charge = useCharge(tool, 'convert', result?.id ?? '', say);

  async function make() {
    if (!pdf) return;
    const preset = COMPRESS[level];
    setProgress({ done: 0, total: pdf.pageCount });
    const doc = await openPdfjs(pdf.bytes);
    try {
      const out: { jpeg: Uint8Array; widthPt: number; heightPt: number }[] = [];
      for (let i = 0; i < pdf.pageCount; i += 1) {
        const { canvas, widthPt, heightPt } = await renderPdfPage(doc, i, { scale: preset.dpi / 72 });
        if (gray) {
          const ctx = canvas.getContext('2d')!;
          ctx.globalCompositeOperation = 'saturation';
          ctx.fillStyle = '#000';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        out.push({ jpeg: await canvasBytes(canvas, 'image/jpeg', preset.quality), widthPt, heightPt });
        canvas.width = canvas.height = 0;
        setProgress({ done: i + 1, total: pdf.pageCount });
      }
      const bytes = await rasterPagesToPdf(out, pdf.name.replace(/\.pdf$/i, ''));
      setResult({ bytes, name: outName(pdf.name, ' small'), pageCount: pdf.pageCount });
    } catch (e) {
      say(message(e, 'Could not compress this PDF'));
    } finally {
      void doc.loadingTask.destroy();
      setProgress(null);
    }
  }

  const saved = result && pdf ? 1 - result.value.bytes.length / pdf.bytes.length : 0;

  return (
    <ToolFrame title="Compress PDF" caption="A smaller file for WhatsApp, email and upload forms." kind="convert" tool={tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          <OnePdf
            loaded={pdf}
            onLoad={(p) => (setPdf(p), setResult(null))}
            onClear={() => (setPdf(null), setResult(null))}
          />
          {pdf ? (
            <div className="card pdf-card">
              <h3>
                <Minimize2 size={17} /> Size
              </h3>
              <Segmented value={level} options={(Object.keys(COMPRESS) as (keyof typeof COMPRESS)[]).map((k) => ({ value: k, label: COMPRESS[k].label }))} onChange={(v) => (setLevel(v), setResult(null))} />
              <span className="caption">{COMPRESS[level].note}</span>
              <Toggle label="Black and white (smaller still)" checked={gray} onChange={(v) => (setGray(v), setResult(null))} />
              <button type="button" className="btn btn-primary pdf-convert-btn" disabled={!!progress} onClick={() => void make()}>
                <Minimize2 size={19} /> {progress ? 'Compressing…' : 'Compress'}
              </button>
              <Honest>Pages are redrawn as pictures, so text can no longer be selected or searched. Keep the original for editing.</Honest>
            </div>
          ) : null}
          {progress ? <Progress label="Redrawing pages…" done={progress.done} total={progress.total} /> : null}
        </div>
        <div className="pdf-main">
          {result && pdf ? (
            <PdfResult
              file={result.value}
              charge={charge}
              onReset={() => setResult(null)}
              title={saved > 0.02 ? `${Math.round(saved * 100)}% smaller` : 'Done, but it did not get smaller'}
              note={
                <div className="pdf-stats" style={{ justifyContent: 'flex-start' }}>
                  <div>
                    <b>{sizeLabel(pdf.bytes.length)}</b> before
                  </div>
                  <div className="plus">
                    <b>{sizeLabel(result.value.bytes.length)}</b> after
                  </div>
                  {saved <= 0.02 ? <div>This PDF was already small. Try “Smallest” or keep the original.</div> : null}
                </div>
              }
            />
          ) : (
            <Empty icon={<Minimize2 size={28} />} title="Make it fit" text="Scanned PDFs and photo-heavy files often shrink to a fraction of their size." />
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
    try {
      const bytes = await addPageNumbers(pdf.bytes, { position, format, start, skipFirst, sizePt });
      setResult({ bytes, name: outName(pdf.name, ' numbered'), pageCount: pdf.pageCount });
    } catch (e) {
      say(message(e, 'Could not number the pages'));
    } finally {
      setMaking(false);
    }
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
                <input type="number" min={0} max={9999} value={start} onChange={(e) => (setStart(Math.max(0, Number(e.target.value) || 0)), setResult(null))} />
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
    try {
      const bytes = await addWatermark(pdf.bytes, { text, layout, opacity, angle, color }, canvasTextRaster);
      setResult({ bytes, name: outName(pdf.name, ` ${text.trim().toLowerCase().replace(/\s+/g, '-').slice(0, 20)}`), pageCount: pdf.pageCount });
    } catch (e) {
      say(message(e, 'Could not add the watermark'));
    } finally {
      setMaking(false);
    }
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
    const doc = await openPdfjs(pdf.bytes);
    try {
      const files: OutFile[] = [];
      const base = pdf.name.replace(/\.pdf$/i, '');
      const pad = String(pdf.pageCount).length;
      for (let i = 0; i < pdf.pageCount; i += 1) {
        const { canvas } = await renderPdfPage(doc, i, { scale: dpi / 72 });
        const type = format === 'png' ? 'image/png' : 'image/jpeg';
        const bytes = await canvasBytes(canvas, type, 0.9);
        canvas.width = canvas.height = 0;
        const thumb = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
        urls.current.push(thumb);
        files.push({ name: `${base} page ${String(i + 1).padStart(pad, '0')}.${format}`, bytes, type, thumb });
        setProgress({ done: i + 1, total: pdf.pageCount });
      }
      setResult(files);
    } catch (e) {
      say(message(e, 'Could not draw the pages'));
    } finally {
      void doc.loadingTask.destroy();
      setProgress(null);
    }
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
