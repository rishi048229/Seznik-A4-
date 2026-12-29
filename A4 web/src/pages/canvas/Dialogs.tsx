import { X } from '~/components/icons/glyph';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { A4Preview } from '~/components/A4Preview';
import { PrintBar } from '~/components/ui';
import { designToHtml } from '~/lib/canvas-export';

import { officialMetaOf } from '@/lib/printer/thermal-notice';
import { CUSTOM_LIMITS, PAGE_PRESETS } from '@/lib/canvas/pages';
import { codeProblems } from '@/lib/canvas/code';
import { defaultPrintOptions, imageUris, isFullSheet, offPage, outsideSafe, safeInset, sheetSummary } from '@/lib/canvas/html';
import { DETAIL_FIELDS, EMPTY_DETAILS, hasDetails, MY_DETAILS_KEY, parseDetails, type MyDetails } from '@/lib/canvas/my-details';
import type { SheetMode } from '@/lib/canvas/sheet-layout';
import type { Doc } from '@/lib/canvas/types';

import { Seg } from './controls';

/** A centred modal on desktop and a bottom sheet on phones. Esc and a click outside close it. */
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // A site dialog (Calibrate, a question) opened on top closes first.
      if (event.key === 'Escape' && !document.querySelector('.dlg-root')) {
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

type Choice = { mode: SheetMode; scope: 'all' | 'page'; cutMarks: boolean; edge: boolean; copies: number };

/** How the design sits on the A4 sheet, with a live preview and the print buttons. */
export function PrintDialog({ doc, pageIndex, onClose, onShow, onPng }: { doc: Doc; pageIndex: number; onClose: () => void; onShow: (page: number, id: string) => void; onPng: () => void }) {
  const [choice, setChoice] = useState<Choice>(() => {
    const start = defaultPrintOptions(doc);
    return { mode: start.mode, scope: 'all', cutMarks: start.cutMarks, edge: false, copies: 2 };
  });
  const [html, setHtml] = useState('');
  const [busy, setBusy] = useState(true);

  const full = isFullSheet(doc);
  const margin = choice.edge ? 4 : 8;
  const scope = doc.pages.length > 1 ? choice.scope : 'all';
  const options = useMemo(
    () => ({ mode: choice.mode, cutMarks: choice.cutMarks, margin, copies: choice.copies, pages: scope === 'page' ? [pageIndex] : undefined }),
    [choice.mode, choice.cutMarks, choice.copies, margin, scope, pageIndex],
  );
  const problems = useMemo(() => codeProblems(doc), [doc]);
  const outside = useMemo(() => (choice.mode === 'actual' || !full ? outsideSafe(doc) : []), [doc, choice.mode, full]);
  const past = useMemo(() => offPage(doc), [doc]);
  const photos = useMemo(() => imageUris(doc).length > 0, [doc]);
  const small = doc.w < 200 && doc.h < 280;
  const sheets = scope === 'all' ? doc.pages.length : 1;
  const summary = sheetSummary(doc, options, sheets);

  useEffect(() => {
    let live = true;
    setBusy(true);
    designToHtml(doc, options)
      .then((out) => {
        if (!live) return;
        setHtml(out);
        setBusy(false);
      })
      .catch(() => live && setBusy(false));
    return () => {
      live = false;
    };
  }, [doc, options]);

  const modes: { key: SheetMode; label: string; title?: string }[] = full
    ? [
        { key: 'actual', label: 'Actual size', title: '100%: the very edge of the page may be cut' },
        { key: 'center', label: 'Fit printer margins', title: 'Shrunk a little so nothing is cut' },
        { key: 'copies', label: 'Several per sheet', title: '2 or 4 smaller copies on one sheet' },
      ]
    : [
        { key: 'center', label: 'One, real size' },
        { key: 'repeat', label: small ? 'Fill the sheet' : 'Repeat' },
        { key: 'copies', label: '2 or 4 per sheet' },
        { key: 'fit', label: 'Biggest' },
      ];

  return (
    <Modal title="Print on A4" onClose={onClose} wide>
      <div className="cv-print">
        <div className="cv-print-opts">
          <p className="cv-note">
            Your design is {Math.round(doc.w)} × {Math.round(doc.h)} mm. The printer prints black on white: dark colours print solid, pale colours may not show{photos ? ', and photos are printed as fine dots' : ''}.
          </p>
          {problems.map((problem) => (
            <button key={problem.id} type="button" className="cv-problem" role="alert" onClick={() => onShow(problem.page, problem.id)}>
              Page {problem.page}: {problem.message} Show it
            </button>
          ))}
          <Seg<SheetMode> value={choice.mode} label="Layout on the sheet" options={modes} onChange={(mode) => setChoice({ ...choice, mode, cutMarks: mode === 'actual' ? false : choice.cutMarks })} />
          {choice.mode === 'copies' ? (
            <Seg<string>
              value={String(choice.copies)}
              label="Copies per sheet"
              options={[
                { key: '2', label: '2 per sheet' },
                { key: '4', label: '4 per sheet' },
              ]}
              onChange={(n) => setChoice({ ...choice, copies: Number(n) })}
            />
          ) : null}
          {choice.mode !== 'actual' && past.length > 0 ? (
            <button type="button" className="cv-problem" onClick={() => onShow(past[0].page, past[0].id)}>
              {past.length === 1 ? 'Something runs' : `${past.length} things run`} past the edge of the page and will be cut there. Show it.
            </button>
          ) : null}
          {choice.mode === 'actual' && outside.length > 0 ? (
            <button type="button" className="cv-problem" onClick={() => onShow(outside[0].page, outside[0].id)}>
              {outside.length === 1 ? 'Something is' : `${outside.length} things are`} closer than {safeInset(doc)} mm to the edge and may be cut. Show it, or pick “Fit printer margins”.
            </button>
          ) : null}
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
            <input type="checkbox" checked={choice.cutMarks} disabled={choice.mode === 'actual'} onChange={(event) => setChoice({ ...choice, cutMarks: event.target.checked })} /> Cut marks
          </label>
          {choice.mode !== 'actual' ? (
            <label className="cv-check">
              <input type="checkbox" checked={choice.edge} onChange={(event) => setChoice({ ...choice, edge: event.target.checked })} /> Smaller margins (4 mm)
            </label>
          ) : null}
          <p className="cv-summary">{summary}</p>
          <PrintBar html={html} name={doc.name || 'Design'} kind="canvas" disabled={busy || !html} officialMeta={officialMetaOf(doc)} printOptions={photos ? { dither: true } : undefined} />
          <button type="button" className="btn btn-ghost btn-sm" onClick={onPng}>
            Save this page as a PNG picture instead
          </button>
        </div>
        <div className="cv-print-preview">{html ? <A4Preview html={html} maxHeight={560} /> : <p className="cv-note pad">Getting the sheet ready…</p>}</div>
      </div>
    </Modal>
  );
}

/** Kept in this browser only: name, designation, office… for filling the blanks of templates. */
export function loadMyDetails(): MyDetails {
  try {
    return parseDetails(localStorage.getItem(MY_DETAILS_KEY));
  } catch {
    return { ...EMPTY_DETAILS };
  }
}

export function MyDetailsDialog({ initial, onClose, onFill }: { initial: MyDetails; onClose: () => void; onFill: (details: MyDetails) => void }) {
  const [details, setDetails] = useState<MyDetails>(initial);
  const save = () => {
    try {
      localStorage.setItem(MY_DETAILS_KEY, JSON.stringify(details));
    } catch {
      // Kept for this visit only.
    }
  };
  return (
    <Modal title="My details" onClose={onClose}>
      <p className="cv-note">Type these once. “Fill” writes them into this design’s blanks (Name: ____, Designation: ____, Office, Phone, Date…). They stay in this browser.</p>
      <div className="cv-form">
        {DETAIL_FIELDS.map((field) => (
          <label key={field.key}>
            {field.label}
            <input className="input" value={details[field.key]} placeholder={field.placeholder} onChange={(event) => setDetails({ ...details, [field.key]: event.target.value })} />
          </label>
        ))}
      </div>
      <div className="cv-row">
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={!hasDetails(details)}
          onClick={() => {
            save();
            onFill(details);
          }}>
          Save and fill this design
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            save();
            onClose();
          }}>
          Just save
        </button>
      </div>
    </Modal>
  );
}

/** Page size: the 19 presets by group, or any size from 20 to 420 mm. */
export function SizeDialog({ doc, onPick, onClose }: { doc: Doc; onPick: (w: number, h: number, presetId: string, keepSizes: boolean) => void; onClose: () => void }) {
  const [w, setW] = useState(String(Math.round(doc.w)));
  const [h, setH] = useState(String(Math.round(doc.h)));
  const [how, setHow] = useState<'scale' | 'keep'>('scale');
  const keep = how === 'keep';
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
      <Seg<'scale' | 'keep'>
        value={how}
        label="What happens to the design"
        options={[
          { key: 'scale', label: 'Scale the design' },
          { key: 'keep', label: 'Keep sizes' },
        ]}
        onChange={setHow}
      />
      <p className="cv-note">{keep ? 'Text, pictures and codes keep their real size and move with the page.' : 'Your design grows or shrinks to fit the new page. QR codes and barcodes never shrink below what a phone can scan.'}</p>
      {groups.map(([group, presets]) => (
        <section key={group} className="cv-size-group">
          <h3>{group}</h3>
          <div className="cv-size-grid">
            {presets.map((preset) => (
              <button key={preset.id} type="button" className={`cv-size${doc.presetId === preset.id ? ' on' : ''}`} onClick={() => onPick(preset.w, preset.h, preset.id, keep)}>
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
          <button type="button" className="btn btn-primary btn-sm" disabled={!ok} onClick={() => onPick(Math.round(nw * 10) / 10, Math.round(nh * 10) / 10, 'custom', keep)}>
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
