import { Copy, Plus, Trash2, ArrowLeft, ArrowRight } from '~/components/icons/glyph';

import { sketchOf } from '@/lib/canvas/ops';
import type { Doc, SketchBox } from '@/lib/canvas/types';

import { IconBtn } from './controls';

/** A light stand-in for a page: coloured boxes where the elements are. No rendering needed. */
export function Sketch({ boxes, bg, w, h, className }: { boxes: SketchBox[]; bg: string; w: number; h: number; className?: string }) {
  return (
    <div className={`cv-sketch${className ? ` ${className}` : ''}`} style={{ background: bg, aspectRatio: `${w} / ${h}` }} aria-hidden>
      {boxes.map((box, index) => (
        <i
          key={index}
          className={`k-${box.kind}`}
          style={{
            left: `${(box.x / w) * 100}%`,
            top: `${(box.y / h) * 100}%`,
            width: `${(box.w / w) * 100}%`,
            height: `${(box.h / h) * 100}%`,
            background: box.kind === 'text' ? 'transparent' : box.color,
            borderColor: box.color,
          }}
        />
      ))}
    </div>
  );
}

export function PageStrip({
  doc,
  index,
  onSelect,
  onAdd,
  onDuplicate,
  onDelete,
  onMove,
}: {
  doc: Doc;
  index: number;
  onSelect: (index: number) => void;
  onAdd: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMove: (to: number) => void;
}) {
  return (
    <div className="cv-strip">
      <div className="cv-strip-pages" role="tablist" aria-label="Pages">
        {doc.pages.map((page, i) => (
          <button key={page.id} type="button" role="tab" aria-selected={i === index} className={`cv-strip-page${i === index ? ' on' : ''}`} onClick={() => onSelect(i)} aria-label={`Page ${i + 1}`}>
            <Sketch boxes={sketchOf(page)} bg={page.bg} w={doc.w} h={doc.h} />
            <span>{i + 1}</span>
          </button>
        ))}
        <button type="button" className="cv-strip-add" onClick={onAdd} aria-label="Add a page">
          <Plus size={18} />
        </button>
      </div>
      <div className="cv-strip-actions">
        <IconBtn label="Move page earlier" disabled={index === 0} onClick={() => onMove(index - 1)}>
          <ArrowLeft size={16} />
        </IconBtn>
        <IconBtn label="Move page later" disabled={index >= doc.pages.length - 1} onClick={() => onMove(index + 1)}>
          <ArrowRight size={16} />
        </IconBtn>
        <IconBtn label="Duplicate page" onClick={onDuplicate}>
          <Copy size={16} />
        </IconBtn>
        <IconBtn label="Delete page" danger disabled={doc.pages.length <= 1} onClick={onDelete}>
          <Trash2 size={16} />
        </IconBtn>
      </div>
    </div>
  );
}
