import { ArrowDown, ArrowUp, Heading, List, Plus, Rows3, Table2, TextCursorInput, Trash2, Type } from '~/components/icons/glyph';
import type { ReactNode } from 'react';

import {
  convertBlock,
  insertBlock,
  moveBlock,
  newBlock,
  removeBlock,
  updateBlock,
  type DocBlock,
  type DocBlockKind,
  type OcrDoc,
} from '@/lib/ocr';

import { TableEditor } from './TableEditor';

const KINDS: { value: DocBlockKind; label: string }[] = [
  { value: 'heading', label: 'Heading' },
  { value: 'paragraph', label: 'Paragraph' },
  { value: 'list', label: 'List' },
  { value: 'table', label: 'Table' },
  { value: 'field', label: 'Field' },
];

const ADD: { kind: DocBlockKind; label: string; icon: ReactNode }[] = [
  { kind: 'paragraph', label: 'Text', icon: <Type size={15} /> },
  { kind: 'heading', label: 'Heading', icon: <Heading size={15} /> },
  { kind: 'list', label: 'List', icon: <List size={15} /> },
  { kind: 'table', label: 'Table', icon: <Table2 size={15} /> },
  { kind: 'field', label: 'Field', icon: <TextCursorInput size={15} /> },
];

/** Below this, the block is flagged "check this" (OCR was unsure). */
export const LOW_CONFIDENCE = 0.62;

export function blockDomId(id: string) {
  return `ocr-block-${id}`;
}

/** The editable document: one card per block, in reading order. */
export function DocEditor({
  doc,
  onChange,
  hoverId,
  onHover,
}: {
  doc: OcrDoc;
  onChange: (doc: OcrDoc) => void;
  hoverId: string | null;
  onHover: (id: string | null) => void;
}) {
  const set = (id: string, patch: Partial<DocBlock>) => onChange(updateBlock(doc, id, patch));

  return (
    <div className="ocr-blocks">
      {doc.blocks.length === 0 ? (
        <div className="ocr-empty">
          <Rows3 size={30} />
          <p>No text in the document. Add a block below, or read a page.</p>
        </div>
      ) : null}
      {doc.blocks.map((block, index) => (
        <div
          key={block.id}
          id={blockDomId(block.id)}
          className="ocr-block"
          data-on={hoverId === block.id}
          onMouseEnter={() => onHover(block.id)}
          onMouseLeave={() => onHover(null)}
          onFocus={() => onHover(block.id)}>
          <div className="ocr-block-bar">
            <select
              aria-label="Block type"
              value={block.kind}
              onChange={(event) => onChange({ ...doc, blocks: doc.blocks.map((item) => (item.id === block.id ? convertBlock(item, event.target.value as DocBlockKind) : item)) })}>
              {KINDS.map((kind) => (
                <option key={kind.value} value={kind.value}>
                  {kind.label}
                </option>
              ))}
            </select>
            {block.kind === 'heading' ? (
              <select aria-label="Heading size" value={block.level} onChange={(event) => set(block.id, { level: Number(event.target.value) as 1 | 2 | 3 })}>
                <option value={1}>Large</option>
                <option value={2}>Medium</option>
                <option value={3}>Small</option>
              </select>
            ) : null}
            {block.kind === 'list' ? (
              <select aria-label="List style" value={block.ordered ? 'ol' : 'ul'} onChange={(event) => set(block.id, { ordered: event.target.value === 'ol' })}>
                <option value="ul">• Bullets</option>
                <option value="ol">1. Numbers</option>
              </select>
            ) : null}
            {block.confidence !== undefined && block.confidence < LOW_CONFIDENCE ? (
              <span className="ocr-low" title={`Read with ${Math.round(block.confidence * 100)}% confidence`}>
                Check this
              </span>
            ) : null}
            <span className="grow" />
            <button type="button" className="ocr-mini" aria-label="Move up" disabled={index === 0} onClick={() => onChange(moveBlock(doc, block.id, -1))}>
              <ArrowUp size={16} />
            </button>
            <button type="button" className="ocr-mini" aria-label="Move down" disabled={index === doc.blocks.length - 1} onClick={() => onChange(moveBlock(doc, block.id, 1))}>
              <ArrowDown size={16} />
            </button>
            <button type="button" className="ocr-mini" aria-label="Add a text block below" onClick={() => onChange(insertBlock(doc, newBlock('paragraph'), block.id))}>
              <Plus size={16} />
            </button>
            <button type="button" className="ocr-mini" aria-label="Delete block" onClick={() => onChange(removeBlock(doc, block.id))}>
              <Trash2 size={16} />
            </button>
          </div>
          <BlockBody block={block} onPatch={(patch) => set(block.id, patch)} />
        </div>
      ))}
      <div className="ocr-add">
        <span>Add</span>
        {ADD.map((item) => (
          <button key={item.kind} type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(insertBlock(doc, newBlock(item.kind)))}>
            {item.icon} {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function BlockBody({ block, onPatch }: { block: DocBlock; onPatch: (patch: Partial<DocBlock>) => void }) {
  const lang = block.lang === 'hi' || block.lang === 'mixed' ? 'hi' : undefined;
  switch (block.kind) {
    case 'heading':
      return (
        <textarea
          lang={lang}
          rows={1}
          className={`ocr-edit h${block.level}`}
          aria-label="Heading"
          value={block.text}
          onChange={(event) => onPatch({ text: event.target.value })}
        />
      );
    case 'list':
      return (
        <textarea
          lang={lang}
          className="ocr-edit"
          aria-label="List items, one per line"
          rows={Math.max(2, block.items.length)}
          value={block.items.join('\n')}
          placeholder="One item per line"
          onChange={(event) => onPatch({ items: event.target.value.split('\n') })}
        />
      );
    case 'table':
      return <TableEditor rows={block.rows} header={block.header} onChange={(rows) => onPatch({ rows })} onHeader={(header) => onPatch({ header })} />;
    case 'field':
      return (
        <div className="ocr-field">
          <input lang={lang} className="ocr-edit" aria-label="Label" value={block.label} placeholder="Label" onChange={(event) => onPatch({ label: event.target.value })} />
          <input lang={lang} className="ocr-edit" aria-label={`${block.label || 'Field'} value`} value={block.value} placeholder="Value" onChange={(event) => onPatch({ value: event.target.value })} />
        </div>
      );
    default:
      return (
        <textarea
          lang={lang}
          className="ocr-edit"
          aria-label="Paragraph"
          rows={Math.min(12, Math.max(2, Math.ceil(block.text.length / 70)))}
          value={block.text}
          placeholder="Type text…"
          onChange={(event) => onPatch({ text: event.target.value })}
        />
      );
  }
}
