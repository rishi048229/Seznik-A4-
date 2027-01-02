import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, X } from '~/components/icons/glyph';

import { escapeHtml, madeHere, wrapPrintHtml } from '@/lib/documents/html';
import { barcodeSvg, qrSvg } from '@/lib/printables/codes';
import { EditorPage, Group, Segmented, TextField, useStoredState } from '~/components/ui';
import { confirm } from '~/lib/dialog';

import './business.css';
import { FieldError } from './shared';

type Tool = 'text' | 'sticker' | 'barcode' | 'qr' | 'date';
type Item = { id: string; type: Tool; value: string };

const STICKERS = ['⭐', '❤️', '🔥', '✨', '🦋', '🌸', '⚡', '💎', '😊', '🎯'];

const TOOLS: { value: Tool; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'qr', label: 'QR code' },
  { value: 'barcode', label: 'Barcode' },
  { value: 'sticker', label: 'Sticker' },
  { value: 'date', label: 'Date' },
];

const STARTER: Item[] = [
  { id: 'n1', type: 'text', value: 'Scan to visit our website' },
  { id: 'n2', type: 'qr', value: 'https://seznik.in' },
];

/** Same page the phone app's "Text & codes" prints; text is escaped and keeps its line breaks. */
function notesHtml(items: Item[]) {
  const body = items
    .map((item) => {
      if (item.type === 'qr') return `<div>${qrSvg(item.value, 120)}</div>`;
      if (item.type === 'barcode') return `<div>${barcodeSvg(item.value)}</div>`;
      if (item.type === 'sticker') return `<div style="font-size:42px">${item.value}</div>`;
      return `<p style="font-size:18px;white-space:pre-wrap">${escapeHtml(item.value)}</p>`;
    })
    .join('');
  return madeHere(wrapPrintHtml(body || '<p>Empty page</p>'));
}

const PLACEHOLDER: Record<Tool, string> = {
  text: 'Type a note, a list, a message…',
  qr: 'Website, phone, Wi-Fi or any text',
  barcode: 'Code text, e.g. A4PRINT',
  sticker: '',
  date: '',
};

export function Notes() {
  const [items, setItems] = useStoredState<Item[]>('notes.items', STARTER);
  const [tool, setTool] = useState<Tool>('text');
  const [draft, setDraft] = useState('');
  const [missing, setMissing] = useState(false);

  function add(value: string, type: Tool = tool) {
    const next = value.trim();
    if (!next) return;
    setItems((current) => [...current, { id: `${Date.now()}`, type, value: next }]);
    setDraft('');
    setMissing(false);
  }

  function addCurrent() {
    if (tool === 'date') return add(new Date().toLocaleString('en-IN'));
    if (!draft.trim()) return setMissing(true);
    add(draft);
  }

  function move(index: number, by: number) {
    setItems((current) => {
      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(Math.max(0, Math.min(next.length, index + by)), 0, item);
      return next;
    });
  }

  const html = notesHtml(items);

  return (
    <EditorPage
      title="Notes & QR"
      caption="Add text, a QR code, a barcode, stickers or the date, then print."
      back="/workspace"
      html={html}
      fileName="Notes"
      kind="canvas"
      canPrint={items.length > 0}
      whyNot="Add something to the page to print.">
      <Group title="Add to the page">
        <Segmented<Tool> value={tool} onChange={(next) => { setTool(next); setMissing(false); }} options={TOOLS} />
        {tool === 'sticker' ? (
          <div className="biz-chips">
            {STICKERS.map((sticker) => (
              <button key={sticker} type="button" style={{ fontSize: 20 }} aria-label={`Add ${sticker}`} onClick={() => add(sticker, 'sticker')}>
                {sticker}
              </button>
            ))}
          </div>
        ) : tool === 'date' ? (
          <button type="button" className="btn btn-ghost" style={{ justifySelf: 'start' }} onClick={addCurrent}>
            <Plus size={18} /> Add today’s date and time
          </button>
        ) : (
          <>
            <TextField
              label={tool === 'qr' ? 'QR code says' : tool === 'barcode' ? 'Barcode says' : 'Text'}
              value={draft}
              onChange={setDraft}
              placeholder={PLACEHOLDER[tool]}
              multiline={tool === 'text'}
              rows={3}
            />
            <FieldError>{missing && !draft.trim() ? 'Type something in the box first.' : null}</FieldError>
            <button type="button" className="btn btn-primary" style={{ justifySelf: 'start' }} onClick={addCurrent}>
              <Plus size={18} /> Add {tool === 'qr' ? 'QR code' : tool === 'barcode' ? 'barcode' : 'text'}
            </button>
          </>
        )}
      </Group>
      <Group title={`On the page (${items.length})`}>
        {items.length === 0 ? <p className="caption">Nothing yet. Add something above.</p> : null}
        {items.map((item, index) => (
          <div className="biz-note-item" key={item.id}>
            <span className="pill">{TOOLS.find((entry) => entry.value === item.type)?.label}</span>
            <span className="grow">{item.value}</span>
            <button type="button" className="biz-remove" aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)}>
              <ArrowUp size={16} />
            </button>
            <button type="button" className="biz-remove" aria-label="Move down" disabled={index === items.length - 1} onClick={() => move(index, 1)}>
              <ArrowDown size={16} />
            </button>
            <button type="button" className="biz-remove" aria-label="Remove" onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))}>
              <X size={16} />
            </button>
          </div>
        ))}
        {items.length ? (
          <button type="button" className="btn btn-ghost btn-sm" style={{ justifySelf: 'start' }} onClick={() => void confirm({ title: 'Clear the page?', message: 'Everything on it is removed.', confirmLabel: 'Clear it', cancelLabel: 'Keep', tone: 'danger' }).then((yes) => yes && setItems([]))}>
            Clear the page
          </button>
        ) : null}
      </Group>
    </EditorPage>
  );
}
