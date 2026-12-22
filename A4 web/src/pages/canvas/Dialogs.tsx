import { X } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { A4Preview } from '~/components/A4Preview';
import { PrintBar } from '~/components/ui';
import { designToHtml } from '~/lib/canvas-export';

import { printableBox } from '@/lib/documents/html';
import { officialMetaOf } from '@/lib/printer/thermal-notice';
import { CUSTOM_LIMITS, PAGE_PRESETS } from '@/lib/canvas/pages';
import { codeProblems } from '@/lib/canvas/code';
import { layoutOnSheet, type SheetMode } from '@/lib/canvas/sheet-layout';
import type { Doc } from '@/lib/canvas/types';

import { Seg } from './controls';

/** A centred modal on desktop and a bottom sheet on phones. Esc and a click outside close it. */
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return createPortal(
    <div className="cv-modal-back" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className={`cv-modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="cv-modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="cv-modal-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

type Choice = { mode: SheetMode; scope: 'all' | 'page'; cutMarks: boolean; edge: boolean };

/** How the design sits on the A4 sheet, with a live preview and the print buttons. */
export function PrintDialog({ doc, pageIndex, onClose }: { doc: Doc; pageIndex: number; onClose: () => void }) {
  const [choice, setChoice] = useState<Choice>({ mode: 'center', scope: 'all', cutMarks: true, edge: false });
  const [html, setHtml] = useState('');
  const [busy, setBusy] = useState(true);

  const margin = choice.edge ? 4 : 8;
  const scope = doc.pages.length > 1 ? choice.scope : 'all';
  const layout = useMemo(() => layoutOnSheet(doc.w, doc.h, { box: printableBox(margin), mode: choice.mode, gap: choice.cutMarks ? 5 : 3 }), [doc.w, doc.h, margin, choice.mode, choice.cutMarks]);
  const problems = useMemo(() => codeProblems(doc), [doc]);
  const small = doc.w < 200 && doc.h < 280;
  const sheets = scope === 'all' ? doc.pages.length : 1;
  const perSheet = layout.cells.length;
  const summary =
    choice.mode === 'repeat'
      ? `${perSheet} per sheet${layout.turned ? ', turned to fit' : ''} · ${sheets} sheet${sheets > 1 ? 's' : ''}`
      : `${Math.round(layout.scale * 100)}% of real size${layout.turned ? ', turned on the sheet' : ''} · ${sheets} sheet${sheets > 1 ? 's' : ''}`;

  useEffect(() => {
    let live = true;
    setBusy(true);
    designToHtml(doc, { mode: choice.mode, cutMarks: choice.cutMarks, margin, pages: scope === 'page' ? [pageIndex] : undefined })
      .then((out) => {
        if (!live) return;
        setHtml(out);
        setBusy(false);
      })
      .catch(() => live && setBusy(false));
    return () => {
      live = false;
    };
  }, [doc, choice.mode, choice.cutMarks, margin, scope, pageIndex]);

  return (
    <Modal title="Print on A4" onClose={onClose} wide>
      <div className="cv-print">
        <div className="cv-print-opts">
          <p className="cv-note">
            Your design is {Math.round(doc.w)} × {Math.round(doc.h)} mm. The printer prints black on white: dark colours print solid, pale colours may not show.
          </p>
          {problems.map((problem) => (
            <p key={problem.id} className="cv-note" role="alert" style={{ color: 'var(--danger, #c93d26)' }}>
              Page {problem.page}: {problem.message}
            </p>
          ))}
          <Seg<SheetMode>
            value={choice.mode}
            label="Layout on the sheet"
            options={[
              { key: 'center', label: 'One, real size' },
              { key: 'repeat', label: small ? 'Fill the sheet' : 'Repeat' },
              { key: 'fit', label: 'Biggest' },
            ]}
            onChange={(mode) => setChoice({ ...choice, mode })}
          />
          {doc.pages.length > 1 ? (
            <Seg<'all' | 'page'>
              value={choice.scope}
              label="Which pages"
              options={[
                { key: 'all', label: `All ${doc.pages.length} pages` },
                { key: 'page', label: `Page ${pageIndex + 1} only` },
              ]}
              onChange={(next) => setChoice({ ...choice, scope: next })}
            />
          ) : null}
          <label className="cv-check">
            <input type="checkbox" checked={choice.cutMarks} onChange={(event) => setChoice({ ...choice, cutMarks: event.target.checked })} /> Cut marks
          </label>
          <label className="cv-check">
            <input type="checkbox" checked={choice.edge} onChange={(event) => setChoice({ ...choice, edge: event.target.checked })} /> Edge to edge (4 mm margin)
          </label>
          <p className="cv-summary">{summary}</p>
          <PrintBar html={html} name={doc.name || 'Design'} kind="canvas" disabled={busy || !html} officialMeta={officialMetaOf(doc)} />
        </div>
        <div className="cv-print-preview">{html ? <A4Preview html={html} maxHeight={560} /> : <p className="cv-note pad">Getting the sheet ready…</p>}</div>
      </div>
    </Modal>
  );
}

/** Page size: the 19 presets by group, or any size from 20 to 420 mm. */
export function SizeDialog({ doc, onPick, onClose }: { doc: Doc; onPick: (w: number, h: number, presetId: string) => void; onClose: () => void }) {
  const [w, setW] = useState(String(Math.round(doc.w)));
  const [h, setH] = useState(String(Math.round(doc.h)));
  const groups = useMemo(() => {
    const out: Record<string, typeof PAGE_PRESETS> = {};
    for (const preset of PAGE_PRESETS) (out[preset.group] ??= []).push(preset);
    return Object.entries(out);
  }, []);
  const nw = Number(w);
  const nh = Number(h);
  const ok = Number.isFinite(nw) && Number.isFinite(nh) && nw >= CUSTOM_LIMITS.min && nw <= CUSTOM_LIMITS.max && nh >= CUSTOM_LIMITS.min && nh <= CUSTOM_LIMITS.max;
  return (
    <Modal title="Page size" onClose={onClose}>
      <p className="cv-note">Changing the size scales your design to fit the new page.</p>
      {groups.map(([group, presets]) => (
        <section key={group} className="cv-size-group">
          <h3>{group}</h3>
          <div className="cv-size-grid">
            {presets.map((preset) => (
              <button key={preset.id} type="button" className={`cv-size${doc.presetId === preset.id ? ' on' : ''}`} onClick={() => onPick(preset.w, preset.h, preset.id)}>
                <span className="cv-size-art" style={{ aspectRatio: `${preset.w} / ${preset.h}` }} />
                <b>{preset.label}</b>
                <small>
                  {preset.w} × {preset.h} mm{preset.note ? ` · ${preset.note}` : ''}
                </small>
              </button>
            ))}
          </div>
        </section>
      ))}
      <section className="cv-size-group">
        <h3>Custom</h3>
        <div className="cv-custom">
          <label>
            Width
            <input className="input" type="number" inputMode="decimal" value={w} min={CUSTOM_LIMITS.min} max={CUSTOM_LIMITS.max} onChange={(event) => setW(event.target.value)} />
          </label>
          <span>×</span>
          <label>
            Height
            <input className="input" type="number" inputMode="decimal" value={h} min={CUSTOM_LIMITS.min} max={CUSTOM_LIMITS.max} onChange={(event) => setH(event.target.value)} />
          </label>
          <em>mm</em>
          <button type="button" className="btn btn-primary btn-sm" disabled={!ok} onClick={() => onPick(Math.round(nw * 10) / 10, Math.round(nh * 10) / 10, 'custom')}>
            Use this size
          </button>
        </div>
        {!ok ? (
          <p className="cv-note">
            Sizes run from {CUSTOM_LIMITS.min} to {CUSTOM_LIMITS.max} mm.
          </p>
        ) : null}
      </section>
    </Modal>
  );
}
