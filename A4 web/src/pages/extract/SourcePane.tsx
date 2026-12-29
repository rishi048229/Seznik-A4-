import { Crop, ImageOff, RotateCcw, RotateCw, SlidersHorizontal, Undo2, X } from '~/components/icons/glyph';
import { useEffect, useRef, useState, type PointerEvent } from 'react';

import type { DocBlock } from '@/lib/ocr';
import { DEFAULT_PREP, prepare, toDataUrl, type Crop as CropBox, type Prep } from '~/lib/ocr/image';

import { LOW_CONFIDENCE } from './DocEditor';
import { originalCanvas, type SourcePage } from './model';

const ENHANCE: { value: Prep['enhance']; label: string }[] = [
  { value: 'none', label: 'Original' },
  { value: 'contrast', label: 'Sharper' },
  { value: 'bw', label: 'Black & white' },
];

/** Page strip, the selected page with its adjustments, and (once read) the text boxes over it. */
export function SourcePane({
  sources,
  selectedId,
  onSelect,
  onRemove,
  onPrep,
  blocks,
  hoverId,
  onHover,
  onPickBlock,
}: {
  sources: SourcePage[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onPrep: (id: string, prep: Prep) => void;
  /** Document blocks that came from the selected page. */
  blocks: DocBlock[];
  hoverId: string | null;
  onHover: (id: string | null) => void;
  onPickBlock: (id: string) => void;
}) {
  const page = sources.find((source) => source.id === selectedId) ?? sources[0] ?? null;
  const [adjusting, setAdjusting] = useState(false);
  const [cropping, setCropping] = useState(false);
  const [preview, setPreview] = useState<{ url: string; key: string } | null>(null);
  const [drag, setDrag] = useState<CropBox | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  const read = page !== null && page.docPage !== null && page.view !== null;
  const showResult = read && !adjusting && !page.dirty;
  const prepKey = page ? `${page.id}:${page.original?.length ?? 0}:${page.prep.rotate}:${page.prep.gray}:${page.prep.enhance}` : '';

  // Live preview of the adjustments (rotation and cleaning; the crop is drawn on top).
  useEffect(() => {
    if (!page || showResult) return;
    const source = originalCanvas(page);
    if (!source) return;
    let alive = true;
    void source.then((canvas) => {
      if (!alive) return;
      const out = prepare(canvas, { ...page.prep, crop: null });
      setPreview({ url: toDataUrl(out, 0.8), key: prepKey });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- prepKey captures what matters
  }, [prepKey, showResult]);

  if (!page) return null;

  const setPrep = (patch: Partial<Prep>) => onPrep(page.id, { ...page.prep, ...patch });

  function point(event: PointerEvent) {
    const box = stage.current!.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)),
      y: Math.max(0, Math.min(1, (event.clientY - box.top) / box.height)),
    };
  }
  const rectOf = (a: { x: number; y: number }, b: { x: number; y: number }): CropBox => ({
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  });

  const crop = drag ?? page.prep.crop;
  const previewUrl = preview?.key === prepKey ? preview.url : null;

  return (
    <section className="card ocr-pane" aria-label="Pages">
      {sources.length > 1 ? (
        <div className="ocr-strip" role="list">
          {sources.map((source, index) => (
            <div key={source.id} role="listitem" className="ocr-thumb" data-on={source.id === page.id}>
              <button type="button" className="hit" aria-pressed={source.id === page.id} aria-label={`Page ${index + 1}`} onClick={() => onSelect(source.id)} title={source.name}>
                {source.view || source.original ? <img src={source.view ?? source.original ?? ''} alt="" /> : <ImageOff size={18} />}
              </button>
              <span className="badge" data-read={source.docPage !== null && !source.dirty}>
                {index + 1}
              </span>
              <button type="button" className="x" aria-label={`Remove page ${index + 1}`} onClick={() => onRemove(source.id)}>
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      <div className="ocr-pane-head">
        <h3>{showResult ? 'Read page' : 'Get the page ready'}</h3>
        {showResult ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAdjusting(true)} disabled={!page.original}>
            <SlidersHorizontal size={15} /> Adjust
          </button>
        ) : read && adjusting && !page.dirty ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAdjusting(false)}>
            Done
          </button>
        ) : null}
        {sources.length === 1 ? (
          <button type="button" className="ocr-mini" aria-label="Remove this page" title="Remove this page" onClick={() => onRemove(page.id)}>
            <X size={16} />
          </button>
        ) : null}
      </div>

      {!showResult && page.original ? (
        <div className="ocr-tools">
          <button type="button" className="btn btn-ghost btn-sm" aria-label="Rotate left" title="Rotate left" onClick={() => setPrep({ rotate: (((page.prep.rotate + 270) % 360) as Prep['rotate']), crop: null })}>
            <RotateCcw size={15} />
          </button>
          <button type="button" className="btn btn-ghost btn-sm" aria-label="Rotate right" title="Rotate right" onClick={() => setPrep({ rotate: (((page.prep.rotate + 90) % 360) as Prep['rotate']), crop: null })}>
            <RotateCw size={15} />
          </button>
          <div className="segmented" role="group" aria-label="Clean up">
            {ENHANCE.map((option) => (
              <button key={option.value} type="button" aria-pressed={page.prep.enhance === option.value} onClick={() => setPrep({ enhance: option.value })}>
                {option.label}
              </button>
            ))}
          </div>
          <label className="ocr-check" style={{ padding: '5px 10px', fontSize: 13 }}>
            <input type="checkbox" checked={page.prep.gray} onChange={(event) => setPrep({ gray: event.target.checked })} /> Grey
          </label>
          <button type="button" className="btn btn-ghost btn-sm" aria-pressed={cropping} onClick={() => setCropping((value) => !value)}>
            <Crop size={15} /> {cropping ? 'Drag over the page' : 'Crop'}
          </button>
          {page.prep.crop ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPrep({ crop: null })}>
              Clear crop
            </button>
          ) : null}
          <button type="button" className="ocr-mini" aria-label="Reset adjustments" title="Reset adjustments" onClick={() => setPrep({ ...DEFAULT_PREP })}>
            <Undo2 size={16} />
          </button>
        </div>
      ) : null}

      {showResult ? (
        <div className="ocr-stage">
          <img src={page.view ?? ''} alt={`Page ${sources.indexOf(page) + 1} as read`} />
          <svg viewBox={`0 0 ${page.vw} ${page.vh}`} preserveAspectRatio="none" aria-hidden="true">
            {blocks.map((block) =>
              block.src ? (
                <rect
                  key={block.id}
                  className="ocr-box"
                  data-on={hoverId === block.id}
                  data-low={block.confidence !== undefined && block.confidence < LOW_CONFIDENCE}
                  x={block.src.bbox.x - 3}
                  y={block.src.bbox.y - 3}
                  width={block.src.bbox.w + 6}
                  height={block.src.bbox.h + 6}
                  rx={4}
                  onMouseEnter={() => onHover(block.id)}
                  onMouseLeave={() => onHover(null)}
                  onClick={() => onPickBlock(block.id)}
                />
              ) : null
            )}
          </svg>
        </div>
      ) : page.original ? (
        <div
          ref={stage}
          className="ocr-stage"
          data-cropping={cropping}
          onPointerDown={(event) => {
            if (!cropping) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            start.current = point(event);
            setDrag({ ...start.current, w: 0, h: 0 });
          }}
          onPointerMove={(event) => {
            if (cropping && start.current) setDrag(rectOf(start.current, point(event)));
          }}
          onPointerUp={(event) => {
            if (!cropping || !start.current) return;
            const box = rectOf(start.current, point(event));
            start.current = null;
            setDrag(null);
            if (box.w > 0.04 && box.h > 0.04) {
              setPrep({ crop: box });
              setCropping(false);
            }
          }}>
          {previewUrl ? <img src={previewUrl} alt="Page with adjustments" draggable={false} /> : <div className="ocr-placeholder">Preparing…</div>}
          {crop && previewUrl ? (
            <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
              <path className="ocr-crop-shade" fillRule="evenodd" d={`M0 0H1V1H0Z M${crop.x} ${crop.y}h${crop.w}v${crop.h}h${-crop.w}Z`} />
              <rect className="ocr-crop-rect" x={crop.x} y={crop.y} width={crop.w} height={crop.h} />
            </svg>
          ) : null}
        </div>
      ) : (
        <div className="ocr-stage">
          <div className="ocr-placeholder">
            <ImageOff size={28} />
            This picture was too large to keep in the browser. The text is saved; add the page again to re-read it.
          </div>
        </div>
      )}
      {showResult ? (
        <p className="caption">Hover a box to find its text. Amber boxes were hard to read: check them.</p>
      ) : page.dirty ? (
        <p className="caption">Adjusted. Read it again to update the document.</p>
      ) : (
        <p className="caption">Straighten, crop to the paper and pick “Sharper” or “Black &amp; white” for faint or shadowy photos.</p>
      )}
    </section>
  );
}
